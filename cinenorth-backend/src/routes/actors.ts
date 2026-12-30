import { Router } from 'express'
import express from 'express'
import { z } from 'zod'
import { prisma } from '../lib/prisma'
import { ok, fail } from '../lib/response'
import { authenticate } from '../middleware/auth'
import { asyncHandler, parse } from '../lib/http'
import { film as toFilm, user as toUser } from '../lib/serialize'
import { broadcast } from './realtime'

const router = Router()

const profileSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  bio: z.string().trim().max(2000).optional().nullable(),
  headshot: z.string().max(500).optional().nullable(),
  skills: z.array(z.string().trim().max(80)).optional(),
  location: z.string().trim().max(255).optional().nullable(),
  instagramUrl: z.string().max(500).optional().nullable(),
  facebookUrl: z.string().max(500).optional().nullable(),
  youtubeUrl: z.string().max(500).optional().nullable(),
  xUrl: z.string().max(500).optional().nullable(),
})

router.get('/', asyncHandler(async (_req, res) => {
  const actors = await prisma.user.findMany({ where: { isActive: true }, orderBy: { name: 'asc' } })
  ok(res, actors.map(toUser))
}))

export const showreelHandler = asyncHandler(async (_req, res) => {
  const films = await prisma.film.findMany({ where: { isPublished: true, isShowreel: true }, include: { credits: { select: { actorId: true, actorName: true, role: true } } }, orderBy: { year: 'desc' } })
  ok(res, films.map(toFilm))
})

router.get('/showreel/list', showreelHandler)

router.get('/:id', asyncHandler(async (req: express.Request<{ id: string }>, res) => {
  const actor = await prisma.user.findUnique({ where: { id: req.params.id, isActive: true } })
  if (!actor) return fail(res, 'Actor not found', 'NOT_FOUND', 404)
  ok(res, toUser(actor))
}))

router.patch('/:id', authenticate, asyncHandler(async (req: express.Request<{ id: string }>, res) => {
  if (req.user!.sub !== req.params.id && req.user!.role !== 'admin') return fail(res, 'Forbidden', 'FORBIDDEN', 403)
  const data = parse(profileSchema, req, res); if (!data) return
  const actor = await prisma.user.update({ where: { id: req.params.id }, data })
  ok(res, toUser(actor))
  broadcast('actor.profile_updated', { id: actor.id })
}))

router.get('/:id/films', asyncHandler(async (req: express.Request<{ id: string }>, res) => {
  const films = await prisma.film.findMany({
    where: { isPublished: true, OR: [{ createdBy: req.params.id }, { credits: { some: { actorId: req.params.id } } }] },
    include: { credits: { select: { actorId: true, actorName: true, role: true } } },
    orderBy: { year: 'desc' },
  })
  ok(res, films.map(toFilm))
}))

router.post('/:id/follow', authenticate, asyncHandler(async (req: express.Request<{ id: string }>, res) => {
  if (req.user!.sub === req.params.id) return fail(res, 'Cannot follow yourself', 'VALIDATION_ERROR', 400)
  const actor = await prisma.user.findUnique({ where: { id: req.params.id, isActive: true } })
  if (!actor) return fail(res, 'Actor not found', 'NOT_FOUND', 404)
  await prisma.follow.upsert({ where: { followerId_actorId: { followerId: req.user!.sub, actorId: req.params.id } }, create: { followerId: req.user!.sub, actorId: req.params.id }, update: {} })
  const count = await prisma.follow.count({ where: { actorId: req.params.id } })
  ok(res, { following: true, count })
  broadcast('actor.followers_changed', { actorId: req.params.id, followerId: req.user!.sub, count })
}))

router.delete('/:id/follow', authenticate, asyncHandler(async (req: express.Request<{ id: string }>, res) => {
  await prisma.follow.deleteMany({ where: { followerId: req.user!.sub, actorId: req.params.id } })
  const count = await prisma.follow.count({ where: { actorId: req.params.id } })
  ok(res, { following: false, count })
  broadcast('actor.followers_changed', { actorId: req.params.id, followerId: req.user!.sub, count })
}))

router.get('/:id/follow-status', authenticate, asyncHandler(async (req: express.Request<{ id: string }>, res) => {
  const follow = await prisma.follow.findUnique({ where: { followerId_actorId: { followerId: req.user!.sub, actorId: req.params.id } } })
  ok(res, { following: Boolean(follow) })
}))

router.get('/:id/follower-count', asyncHandler(async (req: express.Request<{ id: string }>, res) => {
  ok(res, { count: await prisma.follow.count({ where: { actorId: req.params.id } }) })
}))

export default router
