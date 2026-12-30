import { Helmet } from 'react-helmet-async'
import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, CalendarDays, Clock, Share2, Users } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { api, queryKeys } from '../../lib/api'
import { useSeo, buildFilmJsonLd } from '../../lib/seo'
import { usePageAnalytics } from '../../lib/analytics'
import { Button } from '../../components/ui/Button'
import { Badge, Card, Skeleton } from '../../components/ui/Card'
import { ErrorState } from '../../components/ui/States'
import { VideoEmbed } from '../../features/films/VideoEmbed'

export function FilmDetailPage() {
  const { slug = '' } = useParams()
  usePageAnalytics('film-detail')
  const {
    data: film,
    isPending,
    isError,
    refetch,
  } = useQuery({
    queryKey: queryKeys.film(slug),
    queryFn: () => api.films.getBySlug(slug),
    enabled: Boolean(slug),
  })
  const seo = useSeo({
    title: film?.title ?? 'Film',
    description: film?.synopsis ?? 'Watch a CineNorth film.',
    image: film?.posterUrl ?? undefined,
    type: 'article',
  })

  const share = async () => {
    if (navigator.share) {
      await navigator.share({ title: film?.title, text: film?.synopsis, url: window.location.href })
    } else if (navigator.clipboard) {
      await navigator.clipboard.writeText(window.location.href)
    }
  }

  return (
    <>
      <Helmet {...seo}>
        {film && (
          <script type="application/ld+json">{buildFilmJsonLd(film)}</script>
        )}
      </Helmet>
      <section className="container-page py-10">
        <Link
          to="/films"
          className="mb-8 inline-flex items-center gap-2 text-sm text-paper-100/70 hover:text-brand-300"
        >
          <ArrowLeft className="size-4" />
          Back to films
        </Link>
        {isPending && (
          <div className="grid gap-8 lg:grid-cols-[1.5fr_0.5fr]">
            <Skeleton className="aspect-video" />
            <Skeleton className="h-64" />
          </div>
        )}
        {isError && (
          <ErrorState
            message="This film could not be loaded. It may have been unpublished."
            onRetry={() => void refetch()}
          />
        )}
        {film && (
          <div className="grid gap-10 lg:grid-cols-[1.55fr_0.45fr]">
            <div className="space-y-6">
              <VideoEmbed film={film} />
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-3">
                  <Badge>{film.genre}</Badge>
                  {film.isFeatured && <Badge tone="success">Featured</Badge>}
                </div>
                <h1 className="font-display text-4xl font-semibold sm:text-5xl">{film.title}</h1>
                <div className="flex flex-wrap gap-5 text-sm text-paper-100/70">
                  <span className="inline-flex items-center gap-2">
                    <CalendarDays className="size-4" />
                    {film.year}
                  </span>
                  {film.durationMinutes && (
                    <span className="inline-flex items-center gap-2">
                      <Clock className="size-4" />
                      {film.durationMinutes} minutes
                    </span>
                  )}
                </div>
                <p className="max-w-3xl text-base leading-relaxed text-paper-100/70">
                  {film.synopsis}
                </p>
              </div>
            </div>
            <Card className="h-fit space-y-5 p-6">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-400">
                  About this film
                </p>
                <p className="mt-3 text-sm leading-relaxed text-paper-100/70">
                  Written, acted and directed in Northern Uganda. This film is part
                  of a personal catalog of authentic African stories.
                </p>
              </div>
              {film.credits && film.credits.length > 0 && (
                <div className="border-t border-line pt-5">
                  <p className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-brand-400">
                    <Users className="size-3.5" /> Credits
                  </p>
                  <ul className="space-y-2">
                    {film.credits.map((credit) => (
                      <li key={credit.actorId} className="text-sm">
                        <Link
                          to={`/actors/${credit.actorId}`}
                          className="font-medium hover:text-brand-300"
                        >
                          {credit.actorName}
                        </Link>
                        <span className="ml-2 text-paper-100/70">{credit.role}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <div className="border-t border-line pt-5">
                <Button
                  variant="outline"
                  fullWidth
                  icon={<Share2 className="size-4" />}
                  onClick={() => void share()}
                >
                  Share this film
                </Button>
              </div>
              <div className="border-t border-line pt-5 text-sm text-paper-100/70">
                <p>Available to watch publicly.</p>
                <p className="mt-1">Format: {film.videoFormat.toUpperCase()}</p>
              </div>
            </Card>
          </div>
        )}
      </section>
    </>
  )
}
