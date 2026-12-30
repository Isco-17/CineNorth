import { Router } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import crypto from 'crypto'
import { z } from 'zod'
import { prisma } from '../lib/prisma'
import { ok, fail } from '../lib/response'
import { authenticate } from '../middleware/auth'
import { env } from '../lib/env'

const router = Router()

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
})

const registerSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().email().max(255),
  password: z.string().min(8).max(128),
  confirmPassword: z.string(),
})

const REFRESH_EXPIRES_DAYS = 30
const ACCESS_EXPIRES = env.JWT_EXPIRES_IN

function signAccessToken(userId: string, role: 'admin' | 'actor'): string {
  return jwt.sign({ sub: userId, role }, env.JWT_SECRET, {
    expiresIn: ACCESS_EXPIRES,
  } as jwt.SignOptions)
}

async function createRefreshToken(userId: string): Promise<string> {
  const raw = crypto.randomBytes(48).toString('hex')
  const tokenHash = crypto.createHash('sha256').update(raw).digest('hex')
  const expiresAt = new Date(Date.now() + REFRESH_EXPIRES_DAYS * 24 * 60 * 60 * 1000)
  // Keep only last 5 refresh tokens per user — prune oldest
  const old = await prisma.refreshToken.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
    skip: 4,
    select: { id: true },
  })
  if (old.length) {
    await prisma.refreshToken.deleteMany({ where: { id: { in: old.map((t) => t.id) } } })
  }
  await prisma.refreshToken.create({ data: { userId, tokenHash, expiresAt } })
  return raw
}

function serializeUser(user: {
  id: string; name: string; email: string; role: string; isActive: boolean
  bio?: string | null; headshot?: string | null; skills?: string[]; location?: string | null
  instagramUrl?: string | null; facebookUrl?: string | null; youtubeUrl?: string | null; xUrl?: string | null
}) {
  return {
    id: user.id, name: user.name, email: user.email, role: user.role, isActive: user.isActive,
    bio: user.bio ?? null, headshot: user.headshot ?? null, skills: user.skills ?? [],
    location: user.location ?? null, instagramUrl: user.instagramUrl ?? null,
    facebookUrl: user.facebookUrl ?? null, youtubeUrl: user.youtubeUrl ?? null, xUrl: user.xUrl ?? null,
  }
}

// POST /auth/login
router.post('/login', async (req, res) => {
  const parsed = loginSchema.safeParse(req.body)
  if (!parsed.success) {
    fail(res, 'Email and password are required', 'VALIDATION_ERROR', 400)
    return
  }
  const { email, password } = parsed.data
  const user = await prisma.user.findUnique({ where: { email } })
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    fail(res, 'Invalid email or password', 'INVALID_CREDENTIALS', 401)
    return
  }
  if (!user.isActive) {
    fail(res, 'Account is disabled', 'ACCOUNT_DISABLED', 403)
    return
  }
  const token = signAccessToken(user.id, user.role)
  const refreshToken = await createRefreshToken(user.id)
  ok(res, { user: serializeUser(user), token, refreshToken })
})

// POST /auth/register
router.post('/register', async (req, res) => {
  const parsed = registerSchema.safeParse(req.body)
  if (!parsed.success) {
    const details = parsed.error.issues.map((i) => ({ field: String(i.path[0]), message: i.message }))
    fail(res, 'Validation failed', 'VALIDATION_ERROR', 400, details)
    return
  }
  const { name, email, password, confirmPassword } = parsed.data
  if (password !== confirmPassword) {
    fail(res, 'Passwords do not match', 'VALIDATION_ERROR', 400, [
      { field: 'confirmPassword', message: 'Passwords do not match' },
    ])
    return
  }
  const existing = await prisma.user.findUnique({ where: { email } })
  if (existing) { fail(res, 'Email already in use', 'EMAIL_TAKEN', 409); return }
  const passwordHash = await bcrypt.hash(password, 12)
  const user = await prisma.user.create({ data: { name, email, passwordHash, role: 'actor' } })
  const token = signAccessToken(user.id, user.role)
  const refreshToken = await createRefreshToken(user.id)
  ok(res, { user: serializeUser(user), token, refreshToken }, 201)
})

// POST /auth/refresh
router.post('/refresh', async (req, res) => {
  const raw = req.body?.refreshToken
  if (!raw || typeof raw !== 'string') {
    fail(res, 'Refresh token required', 'UNAUTHORIZED', 401)
    return
  }
  const tokenHash = crypto.createHash('sha256').update(raw).digest('hex')
  const stored = await prisma.refreshToken.findUnique({ where: { tokenHash } })
  if (!stored || stored.expiresAt < new Date()) {
    if (stored) await prisma.refreshToken.delete({ where: { id: stored.id } })
    fail(res, 'Invalid or expired refresh token', 'UNAUTHORIZED', 401)
    return
  }
  const user = await prisma.user.findUnique({ where: { id: stored.userId } })
  if (!user || !user.isActive) { fail(res, 'Account is unavailable', 'UNAUTHORIZED', 401); return }
  // Rotate: delete old token, issue new pair
  await prisma.refreshToken.delete({ where: { id: stored.id } })
  const token = signAccessToken(user.id, user.role)
  const refreshToken = await createRefreshToken(user.id)
  ok(res, { token, refreshToken })
})

// GET /auth/me
router.get('/me', authenticate, async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.user!.sub } })
  if (!user || !user.isActive) { fail(res, 'Session expired', 'UNAUTHORIZED', 401); return }
  ok(res, serializeUser(user))
})

// POST /auth/logout
router.post('/logout', authenticate, async (req, res) => {
  const raw = req.body?.refreshToken
  if (raw && typeof raw === 'string') {
    const tokenHash = crypto.createHash('sha256').update(raw).digest('hex')
    await prisma.refreshToken.deleteMany({ where: { tokenHash } })
  }
  ok(res, { message: 'Logged out' })
})

export default router
