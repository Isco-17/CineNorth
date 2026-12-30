import type { Request, Response, NextFunction } from 'express'
import jwt from 'jsonwebtoken'
import { prisma } from '../lib/prisma'
import { fail } from '../lib/response'
import { env } from '../lib/env'

export interface JwtPayload {
  sub: string
  role: 'admin' | 'actor'
  iat: number
  exp: number
}

declare global {
  namespace Express {
    interface Request {
      user?: JwtPayload
    }
  }
}

export async function authenticate(req: Request, res: Response, next: NextFunction): Promise<void> {
  const header = req.headers.authorization
  if (!header?.startsWith('Bearer ')) {
    fail(res, 'Authentication required', 'UNAUTHORIZED', 401)
    return
  }
  const token = header.slice(7)
  try {
    const payload = jwt.verify(token, env.JWT_SECRET) as JwtPayload
    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: { role: true, isActive: true },
    })
    if (!user || !user.isActive) {
      fail(res, 'Account is unavailable', 'UNAUTHORIZED', 401)
      return
    }
    req.user = { ...payload, role: user.role }
    next()
  } catch {
    fail(res, 'Invalid or expired token', 'UNAUTHORIZED', 401)
  }
}

export function requireRole(...roles: Array<'admin' | 'actor'>) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      fail(res, 'Authentication required', 'UNAUTHORIZED', 401)
      return
    }
    if (!roles.includes(req.user.role)) {
      fail(res, 'Insufficient permissions', 'FORBIDDEN', 403)
      return
    }
    next()
  }
}
