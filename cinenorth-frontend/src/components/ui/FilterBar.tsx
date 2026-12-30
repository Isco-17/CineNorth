import { RotateCcw, Search, SlidersHorizontal } from 'lucide-react'
import { Button } from './Button'
import { Card } from './Card'
import { Input } from './Field'

export function FilterBar({
  query,
  onQueryChange,
  placeholder = 'Search…',
  status,
  onStatusChange,
  statuses,
  total,
  hasFilters,
  onReset,
  isCustomized,
  pageSize,
  onPageSizeChange,
}: {
  query: string
  onQueryChange: (value: string) => void
  placeholder?: string
  status?: string
  onStatusChange?: (value: string) => void
  statuses?: Array<{ value: string; label: string }>
  total: number
  hasFilters: boolean
  onReset: () => void
  isCustomized?: boolean
  pageSize?: number
  onPageSizeChange?: (value: number) => void
}) {
  return (
    <Card className="mb-6 flex flex-wrap items-center gap-3 p-4">
      <div className="relative min-w-[200px] flex-1">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-paper-100/50"
          aria-hidden="true"
        />
        <Input
          type="search"
          aria-label={placeholder}
          placeholder={placeholder}
          className="pl-9"
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
        />
      </div>
      {statuses && onStatusChange && (
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by status">
          {statuses.map((option) => (
            <Button
              key={option.value}
              size="sm"
              variant={status === option.value ? 'primary' : 'secondary'}
              aria-pressed={status === option.value}
              onClick={() => onStatusChange(option.value)}
            >
              {option.label}
            </Button>
          ))}
        </div>
      )}
      <div className="flex items-center gap-3 text-sm text-paper-100/70">
        {isCustomized && (
          <span className="inline-flex items-center gap-1 text-xs text-brand-300">
            <SlidersHorizontal className="size-3.5" />
            Saved
          </span>
        )}
        <span>
          {total} result{total === 1 ? '' : 's'}
        </span>
        {hasFilters && (
          <Button size="sm" variant="ghost" onClick={onReset} icon={<RotateCcw className="size-3.5" />}>
            Reset
          </Button>
        )}
        {pageSize && onPageSizeChange && (
          <label className="flex items-center gap-2 text-xs">
            <span className="sr-only sm:not-sr-only">Per page</span>
            <select
              className="rounded-md border border-control bg-ink-900 px-2 py-1 text-xs text-paper-50 focus:outline-none focus:ring-2 focus:ring-brand-400"
              value={pageSize}
              onChange={(event) => onPageSizeChange(Number(event.target.value))}
            >
              {[5, 8, 12, 24].map((size) => (
                <option key={size} value={size}>
                  {size} / page
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
    </Card>
  )
}
