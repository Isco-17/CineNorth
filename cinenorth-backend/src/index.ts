import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import morgan from 'morgan'
import path from 'path'
import rateLimit from 'express-rate-limit'
import { env } from './lib/env'
import authRouter from './routes/auth'
import { filmsRouter, adminFilmsRouter } from './routes/films'
import uploadsRouter from './routes/uploads'
import { publicRouter, adminRouter, sitemapHandler } from './routes/content'
import actorsRouter, { showreelHandler } from './routes/actors'
import realtimeRouter, { broadcast } from './routes/realtime'
import usersRouter from './routes/users'
import { fail } from './lib/response'
import multer from 'multer'

const app = express()
const PORT = env.PORT
const API = '/api/v1'

app.disable('x-powered-by')
if (env.NODE_ENV === 'production') app.set('trust proxy', 1)

// ─── CORS ─────────────────────────────────────────────────────────────────────
const allowedOrigins = env.CORS_ORIGIN
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean)

app.use(
  cors({
    origin: (origin, callback) => {
      // allow server-to-server requests (no origin) and listed origins
      if (!origin || allowedOrigins.includes(origin)) return callback(null, true)
      callback(new Error(`CORS: origin ${origin} not allowed`))
    },
    credentials: true,
  }),
)

// ─── Security & logging ───────────────────────────────────────────────────────
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }))
app.use(morgan(env.NODE_ENV === 'production' ? 'combined' : 'dev'))
app.use(express.json({ limit: '1mb' }))
app.use(express.urlencoded({ extended: true }))

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, error: { code: 'RATE_LIMITED', message: 'Too many requests, please try again later.' } },
})

// ─── Rate limiters ────────────────────────────────────────────────────────────
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, error: { code: 'RATE_LIMITED', message: 'Too many attempts, please try again later.' } },
})

const inquiryLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, error: { code: 'RATE_LIMITED', message: 'Too many submissions, please try again later.' } },
})


// ─── Static uploads (local dev fallback when R2 is not configured) ───────────
app.use('/uploads', express.static(path.resolve(process.cwd(), 'uploads')))

// ─── Routes ───────────────────────────────────────────────────────────────────
app.use(API, apiLimiter)
app.use(`${API}/auth`, authLimiter, authRouter)
app.use(`${API}/films`, filmsRouter)
app.use(`${API}/admin`, adminFilmsRouter)
app.use(`${API}/admin`, uploadsRouter)
app.use(`${API}/admin`, adminRouter)
app.use(`${API}/admin/users`, usersRouter)
app.use(`${API}/actors`, actorsRouter)
app.get(`${API}/showreel`, showreelHandler)
app.use(`${API}/realtime`, realtimeRouter)
app.get(`${API}/sitemap.xml`, sitemapHandler)
app.get('/sitemap.xml', sitemapHandler)
app.use(`${API}/inquiries`, inquiryLimiter)
app.use(API, publicRouter)

// ─── Health ───────────────────────────────────────────────────────────────────
app.get(`${API}/health`, (_req, res) => {
  res.json({ success: true, data: { status: 'ok', timestamp: new Date().toISOString() } })
})

// ─── 404 ──────────────────────────────────────────────────────────────────────
app.use((_req, res) => {
  fail(res, 'Route not found', 'NOT_FOUND', 404)
})

// ─── Global error handler ─────────────────────────────────────────────────────
app.use((err: Error, req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(err)
  // Optional Sentry reporting (no SDK dependency; uses Sentry store endpoint when SENTRY_DSN is set)
  const dsn = env.SENTRY_DSN
  if (dsn) {
    try {
      const m = dsn.match(/^(https?):\/\/([^@]+)@([^/]+)\/(.+)$/)
      if (m) {
        const [, proto, key, host, project] = m
        const body = JSON.stringify({
          message: err.message,
          level: 'error',
          platform: 'node',
          environment: env.NODE_ENV,
          request: { url: req.originalUrl, method: req.method },
          extra: { stack: err.stack },
        })
        fetch(`${proto}://${host}/api/${project}/store/`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-Sentry-Auth': `Sentry sentry_version=7, sentry_key=${key}, sentry_client=cinenorth/1.0` },
          body,
        }).catch(() => {})
      }
    } catch {}
  }
  if (err.message?.startsWith('CORS:')) {
    fail(res, 'CORS policy violation', 'FORBIDDEN', 403)
    return
  }
  if (req.path.includes('/uploads/')) {
    broadcast('video.processing_failed', { path: req.path, message: err.message })
  }
  if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
    fail(res, 'File is too large', 'FILE_TOO_LARGE', 413)
    return
  }
  const isFileError =
    err.message?.startsWith('Invalid file type') || err.message?.includes('File too large')
  if (isFileError) {
    fail(res, err.message, 'BAD_REQUEST', 400)
    return
  }
  fail(res, 'Internal server error', 'INTERNAL_ERROR', 500)
})

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`CineNorth API running on port ${PORT}${API}`)
  })
}

export default app
