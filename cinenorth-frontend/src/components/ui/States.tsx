import type { ReactNode } from 'react'
import { AlertCircle, Inbox } from 'lucide-react'
import { Button } from './Button'
import { Card } from './Card'

export function ErrorState({
  message = 'Something went wrong.',
  onRetry,
  retryLabel = 'Try again',
}: {
  message?: string
  onRetry?: () => void
  retryLabel?: string
}) {
  return (
    <Card className="flex flex-col items-center gap-3 px-6 py-10 text-center">
      <AlertCircle className="size-7 text-error" aria-hidden="true" />
      <p className="text-sm text-paper-100/80">{message}</p>
      {onRetry && (
        <Button variant="secondary" size="sm" onClick={onRetry}>
          {retryLabel}
        </Button>
      )}
    </Card>
  )
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string
  description: string
  action?: ReactNode
}) {
  return (
    <Card className="flex flex-col items-center gap-3 px-6 py-12 text-center">
      <Inbox className="size-7 text-paper-100/70" aria-hidden="true" />
      <div className="space-y-1">
        <h3 className="text-base font-semibold">{title}</h3>
        <p className="text-sm text-paper-100/70">{description}</p>
      </div>
      {action}
    </Card>
  )
}
