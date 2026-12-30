import { Router } from 'express'
import { z } from 'zod'
import { prisma } from '../lib/prisma'
import { ok, fail } from '../lib/response'
import { authenticate, requireRole } from '../middleware/auth'
import { broadcast, updateClientRole } from './realtime'
import { asyncHandler, parse } from '../lib/http'
import { user as toUser } from '../lib/serialize'

const router = Router()
const roleSchema = z.object({ role: z.enum(['admin', 'actor']) })

router.get('/', authenticate, requireRole('admin'), asyncHandler(async (_req, res) => {
  const users = await prisma.user.findMany({ orderBy: [{ role: 'asc' }, { name: 'asc' }] })
  ok(res, users.map(toUser))
}))

router.patch('/:id/role', authenticate, requireRole('admin'), asyncHandler(async (req, res) => {
  const userId = String(req.params.id)
  const body = parse(roleSchema, req, res); if (!body) return
  const target = await prisma.user.findUnique({ where: { id: userId } })
  if (!target) return fail(res, 'User not found', 'NOT_FOUND', 404)
  if (target.role === 'admin' && body.role === 'actor') {
    const adminCount = await prisma.user.count({ where: { role: 'admin', isActive: true } })
    if (adminCount <= 1) return fail(res, 'At least one admin is required', 'CONFLICT', 409)
  }
  const updated = await prisma.user.update({ where: { id: target.id }, data: { role: body.role } })
  updateClientRole(updated.id, updated.role)
  broadcast('user.role_changed', { userId: updated.id, role: updated.role, name: updated.name }, (c) => c.userId === updated.id)
  broadcast('admin.users_changed', { userId: updated.id, role: updated.role }, (c) => c.role === 'admin')
  ok(res, toUser(updated))
}))

export default router
