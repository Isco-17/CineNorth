import { Router } from 'express'
import express from 'express'
import { z } from 'zod'
import type { FilmStatus, VideoAssetStatus, VideoFormat } from '@prisma/client'
import { prisma } from '../lib/prisma'
import { ok, paginated, fail } from '../lib/response'
import { authenticate, requireRole } from '../middleware/auth'
import { asyncHandler, isUniqueViolation, parse } from '../lib/http'
import { film as toFilm } from '../lib/serialize'
import { validateEmbedUrl } from '../lib/video'
import { broadcast } from './realtime'

export const filmsRouter = Router()
export const adminFilmsRouter = Router()

const httpUrl = z.string().url().refine((v) => v.startsWith('http://') || v.startsWith('https://'), {
  message: 'Only http(s) URLs are allowed',
})

const filmSchema = z.object({
  title: z.string().trim().min(2).max(200),
  slug: z.string().trim().min(2).max(220).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  synopsis: z.string().trim().min(20).max(5000),
  genre: z.string().trim().min(2).max(80),
  year: z.number().int().min(1900).max(new Date().getFullYear() + 1),
  durationMinutes: z.number().int().min(1).max(600).nullable().optional(),
  posterUrl: httpUrl.nullable().optional().or(z.literal('')),
  trailerUrl: httpUrl.nullable().optional().or(z.literal('')),
  videoProvider: z.enum(['youtube', 'vimeo']).nullable().optional(),
  videoAssetId: z.string().nullable().optional(),
  videoUrl: httpUrl.optional().or(z.literal('')),
  videoFormat: z.enum(['hls', 'mp4', 'youtube', 'vimeo']).optional(),
  isPublished: z.boolean(),
  isFeatured: z.boolean(),
  isShowreel: z.boolean().optional(),
}).superRefine((d, ctx) => {
  if (d.trailerUrl && d.videoProvider) {
    const result = validateEmbedUrl(d.trailerUrl, d.videoProvider)
    if (!result.ok) {
      ctx.addIssue({ code: 'custom', path: ['trailerUrl'], message: result.message })
    }
  } else if (!(d.videoAssetId && d.videoUrl)) {
    ctx.addIssue({
      code: 'custom',
      path: ['trailerUrl'],
      message: 'Provide either a YouTube/Vimeo URL or an uploaded video asset',
    })
  }
})

const creditsSelect = { credits: { select: { actorId: true, actorName: true, role: true } } } as const
const creditSchema = z.object({
  actorId: z.string().uuid(),
  actorName: z.string().trim().min(2).max(120),
  role: z.string().trim().min(2).max(120),
})

function canManage(req: express.Request, film: { createdBy: string }) {
  return req.user!.role === 'admin' || film.createdBy === req.user!.sub
}

async function resolveVideoAsset(
  req: express.Request,
  input: z.infer<typeof filmSchema>,
  currentFilmId?: string,
): Promise<{ asset: Awaited<ReturnType<typeof prisma.videoAsset.findUnique>>; error?: never } | { asset?: never; error: { message: string; status: number } }> {
  if (input.trailerUrl && input.videoProvider) return { asset: null }
  const asset = await prisma.videoAsset.findUnique({ where: { id: input.videoAssetId! } })
  if (!asset) return { error: { message: 'Video asset not found', status: 404 } }
  if (asset.status === 'failed') return { error: { message: 'Video asset failed processing', status: 400 } }
  if (asset.status !== 'ready') return { error: { message: 'Video asset is not ready yet', status: 400 } }
  if (req.user!.role !== 'admin' && asset.ownerId !== req.user!.sub) {
    return { error: { message: 'You do not own this video asset', status: 403 } }
  }
  const linked = await prisma.film.findUnique({ where: { videoAssetId: asset.id }, select: { id: true } })
  if (linked && linked.id !== currentFilmId) {
    return { error: { message: 'Video asset is already linked to another film', status: 409 } }
  }
  return { asset }
}

function conflictResponse(res: express.Response, err: unknown, field = 'slug') {
  if (isUniqueViolation(err)) {
    fail(res, `A record with this ${field} already exists`, 'CONFLICT', 409, [
      { field, message: 'Must be unique' },
    ])
    return true
  }
  return false
}

filmsRouter.get('/', asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page ?? 1))
  const limit = Math.min(50, Math.max(1, Number(req.query.limit ?? 12)))
  const q = String(req.query.q ?? '').trim()
  const genre = String(req.query.genre ?? '').trim()
  const year = req.query.year ? Number(req.query.year) : undefined
  const where = { isPublished: true, ...(q && { title: { contains: q, mode: 'insensitive' as const } }), ...(genre && { genre }), ...(year && { year }) }
  const [total, items] = await Promise.all([
    prisma.film.count({ where }),
    prisma.film.findMany({ where, include: creditsSelect, orderBy: [{ isFeatured: 'desc' }, { year: 'desc' }], skip: (page - 1) * limit, take: limit }),
  ])
  paginated(res, items.map(toFilm), total, page, limit)
}))

filmsRouter.get('/:slug', asyncHandler(async (req: express.Request<{ slug: string }>, res) => {
  const film = await prisma.film.findFirst({ where: { slug: req.params.slug, isPublished: true }, include: creditsSelect })
  if (!film) return fail(res, 'Film not found', 'NOT_FOUND', 404)
  ok(res, toFilm(film))
}))

adminFilmsRouter.get('/films', authenticate, requireRole('admin', 'actor'), asyncHandler(async (req, res) => {
  const where = req.user!.role === 'actor' ? { createdBy: req.user!.sub } : {}
  const films = await prisma.film.findMany({ where, include: creditsSelect, orderBy: { createdAt: 'desc' } })
  ok(res, films.map(toFilm))
}))

adminFilmsRouter.get('/films/:id', authenticate, requireRole('admin', 'actor'), asyncHandler(async (req: express.Request<{ id: string }>, res) => {
  const film = await prisma.film.findUnique({ where: { id: req.params.id }, include: creditsSelect })
  if (!film) return fail(res, 'Film not found', 'NOT_FOUND', 404)
  if (!canManage(req, film)) return fail(res, 'Forbidden', 'FORBIDDEN', 403)
  ok(res, toFilm(film))
}))

adminFilmsRouter.post('/films', authenticate, requireRole('admin', 'actor'), asyncHandler(async (req, res) => {
  const input = parse(filmSchema, req, res); if (!input) return
  const resolved = await resolveVideoAsset(req, input)
  if (resolved.error) return fail(res, resolved.error.message, 'BAD_REQUEST', resolved.error.status)
  const isEmbed = Boolean(input.trailerUrl && input.videoProvider)
  const isAdmin = req.user!.role === 'admin'
  const status: FilmStatus = isAdmin && input.isPublished ? 'published' : isAdmin ? 'draft' : 'pending_review'
  try {
    const film = await prisma.film.create({
      data: {
        title: input.title, slug: input.slug, synopsis: input.synopsis, genre: input.genre, year: input.year,
        durationMinutes: input.durationMinutes ?? null, posterUrl: input.posterUrl || null, createdBy: req.user!.sub,
        trailerUrl: isEmbed ? input.trailerUrl! : null, videoProvider: isEmbed ? input.videoProvider! : null,
        videoAssetId: isEmbed ? null : input.videoAssetId!, videoUrl: isEmbed ? input.trailerUrl! : input.videoUrl!,
        videoFormat: (isEmbed ? input.videoProvider! : (input.videoFormat ?? 'mp4')) as VideoFormat,
        videoStatus: (isEmbed ? 'ready' : resolved.asset!.status) as VideoAssetStatus,
        isShowreel: input.isShowreel ?? false, status, isPublished: isAdmin ? input.isPublished : false,
        publishedAt: isAdmin && input.isPublished ? new Date() : null,
      },
      include: creditsSelect,
    })
    ok(res, toFilm(film), 201)
    broadcast('film.status_changed', { id: film.id, status: film.status })
    broadcast('dashboard.stats_changed', {})
  } catch (err) {
    if (!conflictResponse(res, err)) throw err
  }
}))

adminFilmsRouter.put('/films/:id', authenticate, requireRole('admin', 'actor'), asyncHandler(async (req: express.Request<{ id: string }>, res) => {
  const existing = await prisma.film.findUnique({ where: { id: req.params.id } })
  if (!existing) return fail(res, 'Film not found', 'NOT_FOUND', 404)
  if (!canManage(req, existing)) return fail(res, 'Forbidden', 'FORBIDDEN', 403)
  const input = parse(filmSchema, req, res); if (!input) return
  const resolved = await resolveVideoAsset(req, input, existing.id)
  if (resolved.error) return fail(res, resolved.error.message, 'BAD_REQUEST', resolved.error.status)
  const isAdmin = req.user!.role === 'admin'
  const isEmbed = Boolean(input.trailerUrl && input.videoProvider)
  try {
    const film = await prisma.film.update({
      where: { id: req.params.id },
      data: {
        title: input.title, slug: input.slug, synopsis: input.synopsis, genre: input.genre, year: input.year,
        durationMinutes: input.durationMinutes ?? null, posterUrl: input.posterUrl || null,
        trailerUrl: isEmbed ? input.trailerUrl! : null, videoProvider: isEmbed ? input.videoProvider! : null,
        videoAssetId: isEmbed ? null : (input.videoAssetId ?? existing.videoAssetId),
        videoUrl: isEmbed ? input.trailerUrl! : (input.videoUrl ?? existing.videoUrl),
        videoFormat: (isEmbed ? input.videoProvider! : (input.videoFormat ?? existing.videoFormat)) as VideoFormat,
        isShowreel: input.isShowreel ?? existing.isShowreel,
        isPublished: isAdmin ? input.isPublished : existing.isPublished,
        status: isAdmin ? (input.isPublished ? 'published' : existing.status === 'published' ? 'draft' : existing.status) : existing.status,
        publishedAt: isAdmin && input.isPublished ? (existing.publishedAt ?? new Date()) : isAdmin ? null : existing.publishedAt,
      },
      include: creditsSelect,
    })
    ok(res, toFilm(film))
    broadcast('film.status_changed', { id: film.id, status: film.status })
    broadcast('dashboard.stats_changed', {})
  } catch (err) {
    if (!conflictResponse(res, err)) throw err
  }
}))

adminFilmsRouter.delete('/films/:id', authenticate, requireRole('admin'), asyncHandler(async (req: express.Request<{ id: string }>, res) => {
  const existing = await prisma.film.findUnique({ where: { id: req.params.id } })
  if (!existing) return fail(res, 'Film not found', 'NOT_FOUND', 404)
  await prisma.film.delete({ where: { id: req.params.id } })
  ok(res, { id: req.params.id })
  broadcast('film.status_changed', { id: req.params.id, deleted: true })
  broadcast('dashboard.stats_changed', {})
}))

adminFilmsRouter.post('/films/:id/credits', authenticate, asyncHandler(async (req: express.Request<{ id: string }>, res) => {
  const film = await prisma.film.findUnique({ where: { id: req.params.id } })
  if (!film) return fail(res, 'Film not found', 'NOT_FOUND', 404)
  if (req.user!.role !== 'admin' && film.createdBy !== req.user!.sub) return fail(res, 'Forbidden', 'FORBIDDEN', 403)
  const data = parse(creditSchema, req, res); if (!data) return
  const credit = await prisma.filmCredit.upsert({
    where: { filmId_actorId: { filmId: req.params.id, actorId: data.actorId } },
    create: { filmId: req.params.id, actorId: data.actorId, actorName: data.actorName, role: data.role },
    update: { actorName: data.actorName, role: data.role },
  })
  ok(res, credit, 201)
  broadcast('film.status_changed', { id: film.id, credits: true })
}))

adminFilmsRouter.delete('/films/:id/credits/:actorId', authenticate, asyncHandler(async (req: express.Request<{ id: string; actorId: string }>, res) => {
  const film = await prisma.film.findUnique({ where: { id: req.params.id } })
  if (!film) return fail(res, 'Film not found', 'NOT_FOUND', 404)
  if (req.user!.role !== 'admin' && film.createdBy !== req.user!.sub) return fail(res, 'Forbidden', 'FORBIDDEN', 403)
  await prisma.filmCredit.deleteMany({ where: { filmId: req.params.id, actorId: req.params.actorId } })
  ok(res, { removed: true })
  broadcast('film.status_changed', { id: film.id, credits: true })
}))
