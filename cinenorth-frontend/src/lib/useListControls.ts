import { useEffect, useMemo, useState } from 'react'
import { useDebouncedValue } from './useDebouncedValue'

export interface SavedListFilters {
  query: string
  status: string
  pageSize: number
}

function readSavedFilters(key: string, fallback: SavedListFilters): SavedListFilters {
  try {
    const raw = window.localStorage.getItem(`cinenorth:filters:${key}`)
    if (!raw) return fallback
    const parsed = JSON.parse(raw) as Partial<SavedListFilters>
    return {
      query: typeof parsed.query === 'string' ? parsed.query : fallback.query,
      status: typeof parsed.status === 'string' ? parsed.status : fallback.status,
      pageSize:
        typeof parsed.pageSize === 'number' && parsed.pageSize > 0
          ? parsed.pageSize
          : fallback.pageSize,
    }
  } catch {
    return fallback
  }
}

export function useListControls<T>({
  storageKey,
  items,
  matches,
  defaultStatus = 'all',
  defaultPageSize = 8,
}: {
  storageKey: string
  items: T[]
  matches: (item: T, query: string, status: string) => boolean
  defaultStatus?: string
  defaultPageSize?: number
}) {
  const fallback: SavedListFilters = { query: '', status: defaultStatus, pageSize: defaultPageSize }
  const [saved, setSaved] = useState<SavedListFilters>(() =>
    readSavedFilters(storageKey, fallback),
  )
  const [query, setQuery] = useState(saved.query)
  const [status, setStatus] = useState(saved.status)
  const [pageSize, setPageSize] = useState(saved.pageSize)
  const [page, setPage] = useState(1)
  const debouncedQuery = useDebouncedValue(query, 250)

  useEffect(() => {
    const next = { query: debouncedQuery, status, pageSize }
    setSaved(next)
    try {
      window.localStorage.setItem(`cinenorth:filters:${storageKey}`, JSON.stringify(next))
    } catch {
      return
    }
  }, [storageKey, debouncedQuery, status, pageSize])

  useEffect(() => {
    setPage(1)
  }, [debouncedQuery, status, pageSize])

  const filtered = useMemo(
    () => items.filter((item) => matches(item, debouncedQuery.trim().toLowerCase(), status)),
    [items, matches, debouncedQuery, status],
  )

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const safePage = Math.min(page, totalPages)
  const pageItems = filtered.slice((safePage - 1) * pageSize, safePage * pageSize)

  const resetFilters = () => {
    setQuery('')
    setStatus(defaultStatus)
    setPageSize(defaultPageSize)
    setPage(1)
  }

  return {
    query,
    setQuery,
    debouncedQuery,
    status,
    setStatus,
    page: safePage,
    setPage,
    pageSize,
    setPageSize,
    filtered,
    pageItems,
    total: filtered.length,
    totalPages,
    hasFilters: Boolean(debouncedQuery) || status !== defaultStatus,
    isCustomized:
      Boolean(saved.query) || saved.status !== defaultStatus || saved.pageSize !== defaultPageSize,
    resetFilters,
  }
}
