import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Clapperboard, Clock, Film, Loader, MessageSquareText, Users, Wrench } from 'lucide-react'
import { api, queryKeys } from '../../lib/api'
import { formatDate } from '../../lib/utils'
import { AdminPageHeader } from './AdminPageHeader'
import { Badge, Card, Skeleton } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'

export function DashboardPage() {
  const { data: stats, isPending } = useQuery({
    queryKey: queryKeys.dashboard,
    queryFn: api.dashboard.stats,
  })
  const { data: inquiries } = useQuery({
    queryKey: queryKeys.inquiries,
    queryFn: api.inquiries.listAll,
  })

  const cards = [
    { label: 'Total films', value: stats?.films, icon: Film, to: '/admin/films' },
    { label: 'Published', value: stats?.publishedFilms, icon: Clapperboard, to: '/admin/films' },
    {
      label: 'Pending review',
      value: stats?.pendingReview,
      icon: Clock,
      to: '/admin/films',
      highlight: Boolean(stats?.pendingReview),
    },
    {
      label: 'Processing videos',
      value: stats?.processingVideos,
      icon: Loader,
      to: '/admin/films',
      highlight: Boolean(stats?.processingVideos),
    },
    { label: 'Active services', value: stats?.services, icon: Wrench, to: '/admin/services' },
    {
      label: 'New inquiries',
      value: stats?.newInquiries,
      icon: MessageSquareText,
      to: '/admin/inquiries',
      highlight: Boolean(stats?.newInquiries),
    },
  ]

  return (
    <div>
      <AdminPageHeader
        title="Dashboard"
        description="A quick view of your catalog, actor submissions, services and incoming leads."
      />
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {isPending && [0, 1, 2, 3, 4, 5].map((item) => <Skeleton key={item} className="h-32" />)}
        {!isPending &&
          cards.map(({ label, value, icon: Icon, to, highlight }) => (
            <Link key={label} to={to}>
              <Card
                className={`space-y-4 p-5 transition-colors hover:border-brand-400/30 ${highlight ? 'border-brand-400/40' : ''}`}
              >
                <div className="flex items-center justify-between">
                  <Icon className={`size-5 ${highlight ? 'text-brand-300' : 'text-brand-400'}`} />
                  <span className="text-xs text-paper-100/70">View →</span>
                </div>
                <div>
                  <p className="font-display text-3xl font-semibold">{value ?? '—'}</p>
                  <p className="text-sm text-paper-100/70">{label}</p>
                </div>
              </Card>
            </Link>
          ))}
      </div>
      <div className="mt-8 grid gap-6 lg:grid-cols-[1.4fr_0.6fr]">
        <Card className="overflow-hidden">
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <h2 className="text-lg font-semibold">Recent inquiries</h2>
            <Link to="/admin/inquiries" className="text-xs text-brand-300 hover:underline">
              View all
            </Link>
          </div>
          <div className="divide-y divide-line">
            {inquiries?.slice(0, 5).map((inquiry) => (
              <div
                key={inquiry.id}
                className="flex flex-wrap items-center justify-between gap-3 px-5 py-4"
              >
                <div>
                  <p className="text-sm font-medium">{inquiry.name}</p>
                  <p className="text-xs text-paper-100/70">
                    {inquiry.projectType ?? 'General inquiry'} • {formatDate(inquiry.createdAt)}
                  </p>
                </div>
                <Badge
                  tone={
                    inquiry.status === 'new'
                      ? 'warning'
                      : inquiry.status === 'contacted'
                        ? 'default'
                        : 'muted'
                  }
                >
                  {inquiry.status}
                </Badge>
              </div>
            ))}
            {inquiries?.length === 0 && (
              <p className="px-5 py-8 text-center text-sm text-paper-100/70">No inquiries yet.</p>
            )}
          </div>
        </Card>
        <Card className="space-y-4 p-5">
          <div className="flex items-center gap-2">
            <Users className="size-5 text-brand-400" />
            <h2 className="text-lg font-semibold">Next steps</h2>
          </div>
          <ul className="space-y-3 text-sm text-paper-100/70">
            <li className="rounded-md border border-line p-3">
              Review actor film submissions and publish approved ones.
            </li>
            <li className="rounded-md border border-line p-3">
              Check processing videos — mark failed ones for re-upload.
            </li>
            <li className="rounded-md border border-line p-3">
              Reply to new inquiries and update their status.
            </li>
            <li className="rounded-md border border-line p-3">
              Update your WhatsApp number so CTAs work site-wide.
            </li>
          </ul>
          <Link to="/admin/films">
            <Button variant="outline" fullWidth>
              Review films
            </Button>
          </Link>
        </Card>
      </div>
    </div>
  )
}
