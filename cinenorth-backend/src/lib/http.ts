import type { Request, Response, NextFunction, RequestHandler } from 'express'
import { z } from 'zod'
import { fail } from './response'

export const asyncHandler = <P = any>(fn: (req: Request<P>, res: Response, next: NextFunction) => Promise<unknown>): RequestHandler<P> =>
  ((req: Request<P>, res: Response, next: NextFunction) => { void fn(req, res, next).catch(next) }) as RequestHandler<P>

export function parse<T extends z.ZodTypeAny>(schema: T, req: Request<any>, res: Response): z.infer<T> | null {
  const parsed = schema.safeParse(req.body)
  if (parsed.success) return parsed.data
  fail(res, 'Validation failed', 'VALIDATION_ERROR', 400,
    parsed.error.issues.map((i) => ({ field: String(i.path[0] ?? 'body'), message: i.message })))
  return null
}

export function isUniqueViolation(err: unknown): boolean {
  return typeof err === 'object' && err !== null && 'code' in err && (err as { code?: string }).code === 'P2002'
}

export function isForeignKeyViolation(err: unknown): boolean {
  return typeof err === 'object' && err !== null && 'code' in err && (err as { code?: string }).code === 'P2003'
}
