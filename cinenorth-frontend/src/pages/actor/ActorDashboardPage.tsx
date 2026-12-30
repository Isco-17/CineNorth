import { useQuery } from '@tanstack/react-query'
import { Film, Plus } from 'lucide-react'
import { Link } from 'react-router-dom'
import { api, queryKeys } from '../../lib/api'
import { useAuth } from '../../features/auth/AuthProvider'
import { formatDate } from '../../lib/utils'
import { Badge, Card, Skeleton } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { EmptyState, ErrorState } from '../../components/ui/States'

export function ActorDashboardPage() {
  const { user } = useAuth()
  const {
    data: films,
    isPending,
    isError,
    refetch,
  } = useQuery({
    queryKey: queryKeys.adminFilms,
    queryFn: api.films.listAll,
  })

  const myFilms = films?.filter((f) => f.createdBy === user?.id) ?? []

  return (
    <div>
      <div className="mb-8">
        <h1 className="font-display text-3xl font-semibold">My Films</h1>
        <p className="mt-1 text-sm text-paper-100/70">
          Films you have uploaded. Submitted films are reviewed by an admin before publishing.
        </p>
      </div>
      {isPending && <Skeleton className="h-64" />}
      {isError && (
        <ErrorState message="Could not load your films." onRetry={() => void refetch()} />
      )}
      {!isPending && !isError && myFilms.length === 0 && (
        <EmptyState
          title="No films yet"
          description="Upload your first film reel to get started."
          action={
            <Link to="/actor/upload">
              <Button icon={<Plus className="size-4" />}>Upload a film</Button>
            </Link>
          }
        />
      )}
      {myFilms.length > 0 && (
        <Card className="overflow-hidden">
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <p className="text-sm text-paper-100/70">
              {myFilms.length} film{myFilms.length !== 1 ? 's' : ''}
            </p>
            <Link to="/actor/upload">
              <Button size="sm" icon={<Plus className="size-4" />}>
                Upload film
              </Button>
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] text-left text-sm">
              <thead className="bg-hover-soft text-xs uppercase tracking-wide text-paper-100/70">
                <tr>
                  <th className="px-5 py-3">Title</th>
                  <th className="px-5 py-3">Genre / Year</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Uploaded</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {myFilms.map((film) => (
                  <tr key={film.id} className="hover:bg-hover-subtle">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <Film className="size-4 shrink-0 text-brand-400" />
                        <div>
                          <p className="font-medium">{film.title}</p>
                          <p className="text-xs text-paper-100/70">/{film.slug}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-paper-100/70">
                      {film.genre} • {film.year}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex flex-wrap gap-2">
                        <Badge
                          tone={
                            film.status === 'published'
                              ? 'success'
                              : film.status === 'pending_review'
                                ? 'warning'
                                : 'muted'
                          }
                        >
                          {film.status.replace('_', ' ')}
                        </Badge>
                        {film.videoStatus !== 'ready' && (
                          <Badge tone="warning">{film.videoStatus}</Badge>
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-4 text-paper-100/70">{formatDate(film.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  )
}
