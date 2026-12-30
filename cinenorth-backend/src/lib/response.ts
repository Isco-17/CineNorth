import type { Response } from 'express'

export function ok<T>(res: Response, data: T, status = 200) {
  return res.status(status).json({ success: true, data })
}

export function paginated<T>(
  res: Response,
  items: T[],
  total: number,
  page: number,
  limit: number,
) {
  return res.json({ success: true, data: items, meta: { page, limit, total } })
}

export function fail(
  res: Response,
  message: string,
  code = 'BAD_REQUEST',
  status = 400,
  details?: Array<{ field: string; message: string }>,
) {
  return res.status(status).json({ success: false, error: { code, message, details } })
}
