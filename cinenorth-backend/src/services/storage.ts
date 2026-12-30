import {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand,
} from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'
import { v4 as uuid } from 'uuid'
import path from 'path'
import fs from 'fs'
import { env } from '../lib/env'

// ─── Detect whether real R2 credentials are present ─────────────────────────

const R2_ACCOUNT_ID = env.R2_ACCOUNT_ID ?? ''
const R2_ACCESS_KEY = env.R2_ACCESS_KEY_ID ?? ''
const R2_SECRET_KEY = env.R2_SECRET_ACCESS_KEY ?? ''
const R2_PUBLIC_URL = env.R2_PUBLIC_URL ?? ''
const BUCKET = env.R2_BUCKET ?? 'cinenorth-media'

const hasR2 =
  R2_ACCOUNT_ID.length > 0 &&
  !R2_ACCOUNT_ID.startsWith('<') &&
  R2_ACCESS_KEY.length > 0 &&
  !R2_ACCESS_KEY.startsWith('<') &&
  R2_SECRET_KEY.length > 0 &&
  !R2_SECRET_KEY.startsWith('<')

// ─── R2 / S3 client (only used when credentials are present) ─────────────────

const s3 = hasR2
  ? new S3Client({
      region: 'auto',
      endpoint: `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId: R2_ACCESS_KEY,
        secretAccessKey: R2_SECRET_KEY,
      },
    })
  : null

// ─── Local disk fallback ─────────────────────────────────────────────────────

const LOCAL_UPLOADS_DIR = path.resolve(process.cwd(), 'uploads')
const LOCAL_BASE_URL = `${(env.API_PUBLIC_URL ?? `http://localhost:${env.PORT}`).replace(/\/$/, '')}/uploads`

function ensureUploadsDir(folder: string) {
  const dir = path.join(LOCAL_UPLOADS_DIR, folder)
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true })
  return dir
}

// ─── Public API ───────────────────────────────────────────────────────────────

export async function uploadBuffer(
  buffer: Buffer,
  originalName: string,
  mimeType: string,
  folder: 'images' | 'videos',
): Promise<{ storageKey: string; publicUrl: string }> {
  const ext = path.extname(originalName).toLowerCase()
  const storageKey = `${folder}/${uuid()}${ext}`

  if (hasR2 && s3) {
    await s3.send(
      new PutObjectCommand({
        Bucket: BUCKET,
        Key: storageKey,
        Body: buffer,
        ContentType: mimeType,
        CacheControl: 'public, max-age=31536000',
      }),
    )
    return { storageKey, publicUrl: `${R2_PUBLIC_URL}/${storageKey}` }
  }

  // ── Local disk fallback ──
  const dir = ensureUploadsDir(folder)
  const fileName = path.basename(storageKey)
  fs.writeFileSync(path.join(dir, fileName), buffer)
  console.log(`[storage] R2 not configured — saved to local disk: uploads/${storageKey}`)
  return { storageKey, publicUrl: `${LOCAL_BASE_URL}/${storageKey}` }
}

export async function deleteObject(storageKey: string): Promise<void> {
  if (hasR2 && s3) {
    await s3.send(new DeleteObjectCommand({ Bucket: BUCKET, Key: storageKey }))
    return
  }
  const filePath = path.join(LOCAL_UPLOADS_DIR, storageKey)
  if (fs.existsSync(filePath)) fs.unlinkSync(filePath)
}

export async function getPresignedUploadUrl(
  storageKey: string,
  mimeType: string,
  expiresIn = 3600,
): Promise<string> {
  if (!hasR2 || !s3) {
    throw new Error('R2 credentials not configured — presigned URLs unavailable in local mode')
  }
  return getSignedUrl(
    s3,
    new PutObjectCommand({ Bucket: BUCKET, Key: storageKey, ContentType: mimeType }),
    { expiresIn },
  )
}

export { hasR2 }
