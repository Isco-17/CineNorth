import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from './Button'
import { cn } from '../../lib/utils'

export function Pagination({
  page,
  totalPages,
  total,
  pageSize,
  onPageChange,
}: {
  page: number
  totalPages: number
  total: number
  pageSize: number
  onPageChange: (page: number) => void
}) {
  if (total === 0) return null
  const from = (page - 1) * pageSize + 1
  const to = Math.min(page * pageSize, total)
  const pages = Array.from({ length: totalPages }, (_, index) => index + 1).filter(
    (value) => value === 1 || value === totalPages || Math.abs(value - page) <= 1,
  )

  return (
    <nav
      className="mt-6 flex flex-wrap items-center justify-between gap-3"
      aria-label="Pagination"
    >
      <p className="text-sm text-paper-100/70">
        Showing <span className="text-paper-50">{from}–{to}</span> of{' '}
        <span className="text-paper-50">{total}</span>
      </p>
      <div className="flex items-center gap-1.5">
        <Button
          size="sm"
          variant="secondary"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          aria-label="Previous page"
          icon={<ChevronLeft className="size-4" />}
        />
        {pages.map((value, index) => (
          <span key={value} className="flex items-center gap-1.5">
            {index > 0 && pages[index - 1] !== value - 1 && (
              <span className="px-1 text-paper-100/50">…</span>
            )}
            <Button
              size="sm"
              variant={value === page ? 'primary' : 'ghost'}
              aria-current={value === page ? 'page' : undefined}
              aria-label={`Page ${value}`}
              onClick={() => onPageChange(value)}
              className={cn('min-w-9')}
            >
              {value}
            </Button>
          </span>
        ))}
        <Button
          size="sm"
          variant="secondary"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          aria-label="Next page"
          icon={<ChevronRight className="size-4" />}
        />
      </div>
    </nav>
  )
}
