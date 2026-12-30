/**
 * GET /api/v1/realtime/events
 *
 * Server-Sent Events endpoint. Clients connect here and receive push events
 * whenever data changes on the server.
 *
 * Event types emitted:
 *   connected                — connection confirmed (includes role when authenticated)
 *   inquiry.new              — a new contact form submission arrived (admin only)
 *   film.status_changed      — a film was created, updated, or published
 *   video.processing_done    — a video asset finished processing
 *   video.processing_failed  — a video asset failed processing
 *   dashboard.stats_changed  — any stat-affecting mutation occurred (admin only)
 *   inquiry.updated          — an inquiry's status/notes changed (admin only)
 *   user.role_changed        — the signed-in user's role changed
 *   admin.users_changed      — a user's role was changed by an admin (admin only)
 *   settings.updated         — site settings changed
 *   content.updated          — services/testimonials changed
 *   actor.profile_updated    — an actor profile changed
 *   actor.followers_changed  — an actor's follower count changed
 *
 * Auth: Bearer token in Authorization header OR ?token= query param.
 * Anonymous connections are allowed and receive only public events.
 */

import { Router } from 'express'
import jwt from 'jsonwebtoken'
import type { Response } from 'express'
import { prisma } from '../lib/prisma'
import type { JwtPayload } from '../middleware/auth'

const router = Router()

// ─── Client registry ─────────────────────────────────────────────────────────

interface SseClient {
  id: string
  res: Response
  role: 'admin' | 'actor' | 'public'
  userId: string | null
}

const clients = new Map<string, SseClient>()

let clientCounter = 0

const PUBLIC_EVENTS = new Set([
  'connected',
  'film.status_changed',
  'settings.updated',
  'content.updated',
  'actor.profile_updated',
  'actor.followers_changed',
])
const ADMIN_EVENTS = new Set([
  'inquiry.new',
  'inquiry.updated',
  'dashboard.stats_changed',
  'admin.users_changed',
])

/** Broadcast an event to all connected clients (or a filtered subset). */
export function broadcast(
  type: string,
  payload: Record<string, unknown>,
  filter?: (client: SseClient) => boolean,
) {
  const frame = `data: ${JSON.stringify({ type, payload })}\n\n`
  for (const client of clients.values()) {
    if (client.role === 'public' && !PUBLIC_EVENTS.has(type)) continue
    if (ADMIN_EVENTS.has(type) && client.role !== 'admin') continue
    if (!filter || filter(client)) {
      try {
        client.res.write(frame)
      } catch {
        clients.delete(client.id)
      }
    }
  }
}

export function updateClientRole(userId: string, role: 'admin' | 'actor') {
  for (const client of clients.values()) {
    if (client.userId === userId) client.role = role
  }
}

// ─── Route ───────────────────────────────────────────────────────────────────

router.get('/events', async (req, res) => {
  // Accept token from Authorization header or ?token= query param
  const header = req.headers.authorization
  const queryToken = typeof req.query.token === 'string' ? req.query.token : null
  const raw = header?.startsWith('Bearer ') ? header.slice(7) : queryToken

  let role: SseClient['role'] = 'public'
  let userId: string | null = null
  if (raw) {
    try {
      const payload = jwt.verify(raw, process.env.JWT_SECRET ?? '') as JwtPayload
      const user = await prisma.user.findUnique({
        where: { id: payload.sub },
        select: { role: true, isActive: true },
      })
      if (user?.isActive) {
        role = user.role
        userId = payload.sub
      }
      // invalid/expired token falls back to public (keeps public pages live)
    } catch {
      // fall back to public
    }
  }

  // SSE headers
  res.setHeader('Content-Type', 'text/event-stream')
  res.setHeader('Cache-Control', 'no-cache, no-transform')
  res.setHeader('Connection', 'keep-alive')
  res.setHeader('X-Accel-Buffering', 'no') // disable nginx buffering
  res.flushHeaders()

  const id = `${++clientCounter}-${Date.now()}`
  const client: SseClient = { id, res, role, userId }
  clients.set(id, client)

  // Send a connected confirmation with the authoritative role
  res.write(`data: ${JSON.stringify({ type: 'connected', payload: { clientId: id, role, userId } })}\n\n`)

  // Heartbeat every 25 s to keep the connection alive through proxies
  const heartbeat = setInterval(() => {
    try {
      res.write(': heartbeat\n\n')
    } catch {
      clearInterval(heartbeat)
      clients.delete(id)
    }
  }, 25_000)

  req.on('close', () => {
    clearInterval(heartbeat)
    clients.delete(id)
  })
})

export default router
