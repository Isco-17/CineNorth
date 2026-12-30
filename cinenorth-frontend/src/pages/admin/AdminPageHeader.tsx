import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { Button } from '../../components/ui/Button'

export function AdminPageHeader({
  title,
  description,
  actionLabel,
  actionTo,
  action,
}: {
  title: string
  description: string
  actionLabel?: string
  actionTo?: string
  action?: ReactNode
}) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div className="space-y-2">
        <h1 className="font-display text-3xl font-semibold sm:text-4xl">{title}</h1>
        <p className="max-w-2xl text-sm text-paper-100/70">{description}</p>
      </div>
      {action ? (
        action
      ) : actionLabel && actionTo ? (
        <Link to={actionTo}>
          <Button icon={<Plus className="size-4" />}>{actionLabel}</Button>
        </Link>
      ) : null}
    </div>
  )
}

export function AdminContent({ children }: { children: ReactNode }) {
  return <div className="space-y-6">{children}</div>
}
