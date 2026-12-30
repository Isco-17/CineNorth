import { Helmet } from 'react-helmet-async'
import { useQuery } from '@tanstack/react-query'
import { Play } from 'lucide-react'
import { Link } from 'react-router-dom'
import { api, queryKeys } from '../../lib/api'
import { useSeo } from '../../lib/seo'
import { usePageAnalytics } from '../../lib/analytics'
import { Badge, Card, Skeleton } from '../../components/ui/Card'
import { EmptyState } from '../../components/ui/States'

export function ShowreelPage() {
  usePageAnalytics('showreel')
  const seo = useSeo({
    title: 'Showreel',
    description:
      'A curated selection of the best work — acting, directing and cinematography from Northern Uganda.',
  })
  const { data: films, isPending } = useQuery({
    queryKey: queryKeys.showreel,
    queryFn: api.showreel.list,
  })

  return (
    <>
      <Helmet {...seo} />
      <section className="border-b border-line bg-ink-900/50 py-16">
        <div className="container-page space-y-4">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-400">
            Showreel
          </p>
          <h1 className="max-w-3xl font-display text-4xl font-semibold text-balance sm:text-5xl">
            The best of my work, in one place.
          </h1>
          <p className="max-w-2xl text-paper-100/70">
            A hand-picked selection of films that best represent my range as an actor and filmmaker.
            Each one tells a story I am proud of.
          </p>
        </div>
      </section>

      <section className="container-page py-14">
        {isPending && (
          <div className="space-y-10">
            {[0, 1].map((i) => (
              <Skeleton key={i} className="aspect-video w-full" />
            ))}
          </div>
        )}
        {!isPending && (!films || films.length === 0) && (
          <EmptyState
            title="Showreel coming soon"
            description="Films are being curated. Check back shortly."
          />
        )}
        {films && films.length > 0 && (
          <div className="space-y-14">
            {films.map((film, index) => (
              <div
                key={film.id}
                className={`grid gap-8 lg:grid-cols-[1.4fr_0.6fr] ${index % 2 !== 0 ? 'lg:[direction:rtl]' : ''}`}
              >
                <Link
                  to={`/films/${film.slug}`}
                  className="group relative block overflow-hidden rounded-xl border border-line bg-ink-800 [direction:ltr]"
                >
                  <div className="aspect-video">
                    {film.posterUrl ? (
                      <img
                        src={film.posterUrl}
                        alt={film.title}
                        className="size-full object-cover opacity-80 transition-opacity group-hover:opacity-100"
                      />
                    ) : (
                      <div className="grid size-full place-items-center bg-gradient-to-br from-ink-700 to-ink-900 text-paper-100/20">
                        <Play className="size-16" />
                      </div>
                    )}
                    <div className="absolute inset-0 grid place-items-center bg-black/30 opacity-0 transition-opacity group-hover:opacity-100">
                      <span className="grid size-16 place-items-center rounded-full bg-brand-500 text-on-brand">
                        <Play className="size-7 fill-current" />
                      </span>
                    </div>
                  </div>
                </Link>
                <Card className="flex flex-col justify-center gap-4 p-7 [direction:ltr]">
                  <div className="flex flex-wrap gap-2">
                    <Badge>{film.genre}</Badge>
                    <Badge tone="muted">{film.year}</Badge>
                  </div>
                  <h2 className="font-display text-2xl font-semibold">{film.title}</h2>
                  <p className="text-sm leading-relaxed text-paper-100/70">{film.synopsis}</p>
                  {film.credits && film.credits.length > 0 && (
                    <div className="border-t border-line pt-4 text-xs text-paper-100/70">
                      {film.credits.map((c) => (
                        <p key={c.actorId}>
                          <span className="text-paper-100/70">{c.role}</span> — {c.actorName}
                        </p>
                      ))}
                    </div>
                  )}
                  <Link
                    to={`/films/${film.slug}`}
                    className="mt-2 inline-flex items-center gap-2 text-sm font-medium text-brand-300 hover:underline"
                  >
                    <Play className="size-4 fill-current" /> Watch now
                  </Link>
                </Card>
              </div>
            ))}
          </div>
        )}
      </section>
    </>
  )
}
