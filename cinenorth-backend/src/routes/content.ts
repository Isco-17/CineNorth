import { Router } from 'express'
import express from 'express'
import { z } from 'zod'
import { prisma } from '../lib/prisma'
import { ok, fail } from '../lib/response'
import { authenticate, requireRole } from '../middleware/auth'
import { sendInquiryNotification } from '../services/email'
import { broadcast } from './realtime'
import { env } from '../lib/env'
import { asyncHandler, isUniqueViolation, parse } from '../lib/http'
import * as s from '../lib/serialize'

export const publicRouter = Router()
export const adminRouter = Router()

const serviceSchema = z.object({
  name: z.string().trim().min(2).max(150),
  slug: z.string().trim().min(2).max(220).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  description: z.string().trim().min(10).max(5000),
  priceFrom: z.number().min(0).nullable().optional(),
  priceUnit: z.string().trim().max(50).optional(),
  currency: z.string().trim().length(3),
  isActive: z.boolean(),
  sortOrder: z.number().int().min(0).max(9999),
})
const testimonialSchema = z.object({
  clientName: z.string().trim().min(2).max(120),
  clientRole: z.string().trim().max(120).optional(),
  quote: z.string().trim().min(10).max(2000),
  photoUrl: z.string().nullable().optional(),
  isPublished: z.boolean(),
  sortOrder: z.number().int().min(0).max(9999),
})
const inquirySchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().email().max(255).optional().or(z.literal('')),
  phone: z.string().trim().min(7).max(20).regex(/^\+?[\d\s()-]+$/, 'Invalid phone number').optional().or(z.literal('')),
  projectType: z.string().trim().max(120).optional(),
  desiredDate: z.string().max(20).optional(),
  budgetRange: z.string().trim().max(80).optional(),
  serviceId: z.string().optional(),
  message: z.string().trim().min(10).max(5000),
  website: z.literal('').optional(),
}).refine((d) => Boolean(d.email || d.phone), {
  message: 'Provide an email or phone number',
  path: ['phone'],
})

const allowedTransitions: Record<'new' | 'contacted' | 'closed', Array<'new' | 'contacted' | 'closed'>> = {
  new: ['contacted'],
  contacted: ['closed'],
  closed: ['contacted'],
}
const settingsSchema = z.object({
  siteName: z.string().trim().min(2).max(150),
  tagline: z.string().trim().max(255).nullable().optional(),
  heroVideoUrl: z.string().nullable().optional(),
  aboutBio: z.string().trim().max(5000).nullable().optional(),
  whatsappNumber: z.string().trim().max(20).nullable().optional(),
  phone: z.string().trim().max(20).nullable().optional(),
  email: z.string().email().max(255).nullable().optional().or(z.literal('')),
  location: z.string().trim().max(255).nullable().optional(),
  facebookUrl: z.string().nullable().optional(),
  instagramUrl: z.string().nullable().optional(),
  youtubeUrl: z.string().nullable().optional(),
  xUrl: z.string().nullable().optional(),
})

publicRouter.get('/services', asyncHandler(async (_req, res) => {
  ok(res, (await prisma.service.findMany({ where: { isActive: true }, orderBy: { sortOrder: 'asc' } })).map(s.service))
}))

publicRouter.get('/testimonials', asyncHandler(async (_req, res) => {
  ok(res, (await prisma.testimonial.findMany({ where: { isPublished: true }, orderBy: { sortOrder: 'asc' } })).map(s.testimonial))
}))

publicRouter.get('/settings', asyncHandler(async (_req, res) => {
  const settings = await prisma.siteSettings.findFirst() ?? await prisma.siteSettings.create({ data: { siteName: 'CineNorth' } })
  ok(res, s.settings(settings))
}))

export const sitemapHandler = asyncHandler(async (_req: express.Request, res: express.Response) => {
  const films = await prisma.film.findMany({ where: { isPublished: true }, select: { slug: true, updatedAt: true }, orderBy: { publishedAt: 'desc' } })
  const origin = env.SITE_URL
  const staticPages = [
    { loc: '/', priority: '1.0', changefreq: 'weekly' },
    { loc: '/films', priority: '0.9', changefreq: 'weekly' },
    { loc: '/showreel', priority: '0.8', changefreq: 'monthly' },
    { loc: '/services', priority: '0.8', changefreq: 'monthly' },
    { loc: '/about', priority: '0.7', changefreq: 'monthly' },
    { loc: '/contact', priority: '0.7', changefreq: 'monthly' },
    { loc: '/privacy', priority: '0.3', changefreq: 'yearly' },
    { loc: '/terms', priority: '0.3', changefreq: 'yearly' },
  ]
  const urls = [
    ...staticPages,
    ...films.map((f) => ({ loc: `/films/${f.slug}`, priority: '0.8', changefreq: 'monthly', lastmod: f.updatedAt.toISOString().split('T')[0] })),
  ]
  res.type('application/xml').send([
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls.map((u) => `  <url><loc>${origin}${u.loc}</loc>${'lastmod' in u ? `<lastmod>${u.lastmod}</lastmod>` : ''}<changefreq>${u.changefreq}</changefreq><priority>${u.priority}</priority></url>`),
    '</urlset>',
  ].join('\n'))
})

publicRouter.post('/inquiries', asyncHandler(async (req, res) => {
  if (req.body.website) return fail(res, 'Spam detected', 'SPAM_REJECTED')
  const d = parse(inquirySchema, req, res); if (!d) return
  const inquiry = await prisma.inquiry.create({
    data: { name: d.name, email: d.email || null, phone: d.phone || null, projectType: d.projectType || null, desiredDate: d.desiredDate || null, budgetRange: d.budgetRange || null, serviceId: d.serviceId || null, message: d.message, status: 'new' },
  })
  sendInquiryNotification(inquiry).catch(console.error)
  ok(res, s.inquiry(inquiry), 201)
  broadcast('inquiry.new', { id: inquiry.id, name: inquiry.name })
  broadcast('dashboard.stats_changed', {})
}))

adminRouter.get('/services', authenticate, requireRole('admin'), asyncHandler(async (_req, res) => {
  ok(res, (await prisma.service.findMany({ orderBy: { sortOrder: 'asc' } })).map(s.service))
}))
adminRouter.get('/services/:id', authenticate, requireRole('admin'), asyncHandler(async (req: express.Request<{ id: string }>, res) => {
  const row = await prisma.service.findUnique({ where: { id: req.params.id } })
  if (!row) return fail(res, 'Service not found', 'NOT_FOUND', 404)
  ok(res, s.service(row))
}))
adminRouter.post('/services', authenticate, requireRole('admin'), asyncHandler(async (req, res) => {
  const d = parse(serviceSchema, req, res); if (!d) return
  try {
    const row = await prisma.service.create({ data: { ...d, createdBy: req.user!.sub, priceFrom: d.priceFrom ?? null, priceUnit: d.priceUnit ?? null } })
    ok(res, s.service(row), 201)
    broadcast('content.updated', { kind: 'service', id: row.id, action: 'created' })
  } catch (err) {
    if (isUniqueViolation(err)) return fail(res, 'A service with this slug already exists', 'CONFLICT', 409, [{ field: 'slug', message: 'Must be unique' }])
    throw err
  }
}))
adminRouter.put('/services/:id', authenticate, requireRole('admin'), asyncHandler(async (req: express.Request<{ id: string }>, res) => {
  if (!await prisma.service.findUnique({ where: { id: req.params.id } })) return fail(res, 'Service not found', 'NOT_FOUND', 404)
  const d = parse(serviceSchema, req, res); if (!d) return
  try {
    const row = await prisma.service.update({ where: { id: req.params.id }, data: { ...d, priceFrom: d.priceFrom ?? null, priceUnit: d.priceUnit ?? null } })
    ok(res, s.service(row))
    broadcast('content.updated', { kind: 'service', id: row.id, action: 'updated' })
  } catch (err) {
    if (isUniqueViolation(err)) return fail(res, 'A service with this slug already exists', 'CONFLICT', 409, [{ field: 'slug', message: 'Must be unique' }])
    throw err
  }
}))
adminRouter.delete('/services/:id', authenticate, requireRole('admin'), asyncHandler(async (req: express.Request<{ id: string }>, res) => {
  if (!await prisma.service.findUnique({ where: { id: req.params.id } })) return fail(res, 'Service not found', 'NOT_FOUND', 404)
  await prisma.service.delete({ where: { id: req.params.id } })
  ok(res, { id: req.params.id })
  broadcast('content.updated', { kind: 'service', id: req.params.id, action: 'deleted' })
}))

adminRouter.get('/testimonials', authenticate, requireRole('admin'), asyncHandler(async (_req, res) => {
  ok(res, (await prisma.testimonial.findMany({ orderBy: { sortOrder: 'asc' } })).map(s.testimonial))
}))
adminRouter.get('/testimonials/:id', authenticate, requireRole('admin'), asyncHandler(async (req: express.Request<{ id: string }>, res) => {
  const row = await prisma.testimonial.findUnique({ where: { id: req.params.id } })
  if (!row) return fail(res, 'Testimonial not found', 'NOT_FOUND', 404)
  ok(res, s.testimonial(row))
}))
adminRouter.post('/testimonials', authenticate, requireRole('admin'), asyncHandler(async (req, res) => {
  const d = parse(testimonialSchema, req, res); if (!d) return
  const row = await prisma.testimonial.create({ data: { ...d, createdBy: req.user!.sub, clientRole: d.clientRole || null, photoUrl: d.photoUrl || null } })
  ok(res, s.testimonial(row), 201)
  broadcast('content.updated', { kind: 'testimonial', id: row.id, action: 'created' })
}))
adminRouter.put('/testimonials/:id', authenticate, requireRole('admin'), asyncHandler(async (req: express.Request<{ id: string }>, res) => {
  if (!await prisma.testimonial.findUnique({ where: { id: req.params.id } })) return fail(res, 'Testimonial not found', 'NOT_FOUND', 404)
  const d = parse(testimonialSchema, req, res); if (!d) return
  const row = await prisma.testimonial.update({ where: { id: req.params.id }, data: { ...d, clientRole: d.clientRole || null, photoUrl: d.photoUrl || null } })
  ok(res, s.testimonial(row))
  broadcast('content.updated', { kind: 'testimonial', id: row.id, action: 'updated' })
}))
adminRouter.delete('/testimonials/:id', authenticate, requireRole('admin'), asyncHandler(async (req: express.Request<{ id: string }>, res) => {
  if (!await prisma.testimonial.findUnique({ where: { id: req.params.id } })) return fail(res, 'Testimonial not found', 'NOT_FOUND', 404)
  await prisma.testimonial.delete({ where: { id: req.params.id } })
  ok(res, { id: req.params.id })
  broadcast('content.updated', { kind: 'testimonial', id: req.params.id, action: 'deleted' })
}))

adminRouter.get('/inquiries', authenticate, requireRole('admin'), asyncHandler(async (_req, res) => {
  ok(res, (await prisma.inquiry.findMany({ orderBy: { createdAt: 'desc' } })).map(s.inquiry))
}))
adminRouter.get('/inquiries/:id', authenticate, requireRole('admin'), asyncHandler(async (req: express.Request<{ id: string }>, res) => {
  const row = await prisma.inquiry.findUnique({ where: { id: req.params.id } })
  if (!row) return fail(res, 'Inquiry not found', 'NOT_FOUND', 404)
  ok(res, s.inquiry(row))
}))
adminRouter.patch('/inquiries/:id', authenticate, requireRole('admin'), asyncHandler(async (req: express.Request<{ id: string }>, res) => {
  const existing = await prisma.inquiry.findUnique({ where: { id: req.params.id } })
  if (!existing) return fail(res, 'Inquiry not found', 'NOT_FOUND', 404)
  const patch = z.object({ status: z.enum(['new', 'contacted', 'closed']).optional(), adminNotes: z.string().max(5000).optional() }).safeParse(req.body)
  if (!patch.success) return fail(res, 'Validation failed', 'VALIDATION_ERROR', 400)
  if (patch.data.status && patch.data.status !== existing.status) {
    if (!allowedTransitions[existing.status].includes(patch.data.status)) {
      return fail(res, `Cannot change status from ${existing.status} to ${patch.data.status}`, 'INVALID_TRANSITION', 409)
    }
  }
  const updated = await prisma.inquiry.update({ where: { id: req.params.id }, data: { ...(patch.data.status && { status: patch.data.status }), ...(patch.data.adminNotes !== undefined && { adminNotes: patch.data.adminNotes }) } })
  ok(res, s.inquiry(updated))
  broadcast('inquiry.updated', { id: updated.id, status: updated.status })
  broadcast('dashboard.stats_changed', {})
}))
adminRouter.delete('/inquiries/:id', authenticate, requireRole('admin'), asyncHandler(async (req: express.Request<{ id: string }>, res) => {
  if (!await prisma.inquiry.findUnique({ where: { id: req.params.id } })) return fail(res, 'Inquiry not found', 'NOT_FOUND', 404)
  await prisma.inquiry.delete({ where: { id: req.params.id } })
  ok(res, { id: req.params.id })
  broadcast('dashboard.stats_changed', {})
}))
adminRouter.post('/inquiries/purge', authenticate, requireRole('admin'), asyncHandler(async (req, res) => {
  const body = z.object({ olderThanDays: z.number().int().min(30).max(3650).default(730) }).safeParse(req.body ?? {})
  const days = body.success ? body.data.olderThanDays : 730
  const cutoff = new Date(Date.now() - days * 24 * 60 * 60 * 1000)
  const result = await prisma.inquiry.deleteMany({ where: { createdAt: { lt: cutoff }, status: { in: ['contacted', 'closed'] } } })
  ok(res, { deleted: result.count, olderThanDays: days, cutoff: cutoff.toISOString() })
  broadcast('dashboard.stats_changed', {})
}))

adminRouter.get('/settings', authenticate, requireRole('admin'), asyncHandler(async (_req, res) => {
  const settings = await prisma.siteSettings.findFirst() ?? await prisma.siteSettings.create({ data: { siteName: 'CineNorth' } })
  ok(res, s.settings(settings))
}))
adminRouter.put('/settings', authenticate, requireRole('admin'), asyncHandler(async (req, res) => {
  const d = parse(settingsSchema, req, res); if (!d) return
  const existing = await prisma.siteSettings.findFirst()
  const data = { ...d, heroVideoUrl: d.heroVideoUrl || null, aboutBio: d.aboutBio || null, whatsappNumber: d.whatsappNumber || null, phone: d.phone || null, email: d.email || null, location: d.location || null, facebookUrl: d.facebookUrl || null, instagramUrl: d.instagramUrl || null, youtubeUrl: d.youtubeUrl || null, xUrl: d.xUrl || null }
  const settings = existing ? await prisma.siteSettings.update({ where: { id: existing.id }, data }) : await prisma.siteSettings.create({ data })
  ok(res, s.settings(settings))
  broadcast('settings.updated', { id: settings.id })
}))

adminRouter.get('/dashboard', authenticate, requireRole('admin'), asyncHandler(async (_req, res) => {
  const [films, publishedFilms, pendingReview, processingVideos, services, totalInquiries, newInquiries] = await Promise.all([
    prisma.film.count(), prisma.film.count({ where: { isPublished: true } }), prisma.film.count({ where: { status: 'pending_review' } }),
    prisma.videoAsset.count({ where: { status: { in: ['uploading', 'processing'] } } }),
    prisma.service.count({ where: { isActive: true } }),
    prisma.inquiry.count(), prisma.inquiry.count({ where: { status: 'new' } }),
  ])
  ok(res, { films, publishedFilms, pendingReview, processingVideos, services, totalInquiries, newInquiries })
}))
