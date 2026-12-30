import { Router } from 'express'
import path from 'path'
import { prisma } from '../lib/prisma'
import { ok, fail } from '../lib/response'
import { authenticate, requireRole } from '../middleware/auth'
import { uploadImage, uploadVideo } from '../middleware/upload'
import { uploadBuffer } from '../services/storage'
import { asyncHandler } from '../lib/http'
import { broadcast } from './realtime'

const router = Router()

const IMAGE_SIGNATURES: Record<string, number[][]> = {
  'image/jpeg': [[0xff, 0xd8, 0xff]],
  'image/png': [[0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]],
  'image/webp': [[0x52, 0x49, 0x46, 0x46]],
}

function matchesSignature(buffer: Buffer, mime: string): boolean {
  const sigs = IMAGE_SIGNATURES[mime]
  if (!sigs) return false
  return sigs.some((sig) => sig.every((byte, index) => buffer[index] === byte))
}

router.post('/uploads/image', authenticate, requireRole('admin', 'actor'), uploadImage.single('image'), asyncHandler(async (req, res) => {
  if (!req.file) return fail(res, 'No image file provided', 'BAD_REQUEST')
  if (!matchesSignature(req.file.buffer, req.file.mimetype)) {
    return fail(res, 'Image content does not match its file type', 'BAD_REQUEST', 400)
  }
  const { publicUrl } = await uploadBuffer(req.file.buffer, req.file.originalname, req.file.mimetype, 'images')
  ok(res, { url: publicUrl })
}))

router.post('/uploads/video', authenticate, uploadVideo.single('video'), asyncHandler(async (req, res) => {
  if (!req.file) return fail(res, 'No video file provided', 'BAD_REQUEST')
  const ext = path.extname(req.file.originalname).toLowerCase()
  const format = req.file.mimetype.includes('mpegurl') || ext === '.m3u8' ? 'hls' : 'mp4'
  try {
    const { storageKey, publicUrl } = await uploadBuffer(req.file.buffer, req.file.originalname, req.file.mimetype, 'videos')
    const asset = await prisma.videoAsset.create({
      data: {
        ownerId: req.user!.sub, storageKey, playbackUrl: publicUrl,
        fileName: req.file.originalname, mimeType: req.file.mimetype,
        sizeBytes: BigInt(req.file.size), format, status: 'ready',
      },
    })
    ok(res, { assetId: asset.id, playbackUrl: asset.playbackUrl, fileName: asset.fileName, mimeType: asset.mimeType, sizeBytes: Number(asset.sizeBytes), format: asset.format, status: asset.status, storageKey: asset.storageKey }, 201)
    broadcast('video.processing_done', { assetId: asset.id, ownerId: asset.ownerId, status: asset.status })
  } catch (err) {
    broadcast('video.processing_failed', { ownerId: req.user!.sub, fileName: req.file.originalname })
    throw err
  }
}))

export default router
