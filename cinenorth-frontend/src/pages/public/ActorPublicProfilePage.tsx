import { Helmet } from 'react-helmet-async'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Film, MapPin, UserCheck, UserPlus } from 'lucide-react'
import { useParams } from 'react-router-dom'
import { useState } from 'react'
import { api, queryKeys } from '../../lib/api'
import { useSeo, buildPersonJsonLd } from '../../lib/seo'
import { usePageAnalytics } from '../../lib/analytics'
import { useAuth } from '../../features/auth/AuthProvider'
import { Badge, Skeleton } from '../../components/ui/Card'
import { ErrorState } from '../../components/ui/States'
import { Button } from '../../components/ui/Button'
import { FilmCard } from '../../features/films/FilmCard'

export function ActorPublicProfilePage() {
  const { id = '' } = useParams()
  const queryClient = useQueryClient()
  usePageAnalytics('actor-profile')

  const { data: actor, isPending, isError } = useQuery({
    queryKey: queryKeys.actor(id),
    queryFn: () => api.actors.get(id),
    enabled: Boolean(id),
  })
  const { data: films, isPending: filmsLoading } = useQuery({
    queryKey: queryKeys.actorFilmsByActor(id),
    queryFn: () => api.actors.filmsByActor(id),
    enabled: Boolean(id),
  })

  const seo = useSeo({
    title: actor?.name ?? 'Actor Profile',
    description: actor?.bio ?? `Films and profile for ${actor?.name ?? 'this actor'} on CineNorth.`,
  })

  const { user } = useAuth()
  const { data: followStatus } = useQuery({
    queryKey: ['actor', id, 'follow-status'],
    queryFn: () => api.actors.followStatus(id),
    enabled: Boolean(id && user?.id),
  })
  const { data: followerCount } = useQuery({
    queryKey: ['actor', id, 'follower-count'],
    queryFn: () => api.actors.followerCount(id),
    enabled: Boolean(id),
  })
  const following = Boolean(followStatus?.following)
  const [followLoading, setFollowLoading] = useState(false)

  const toggleFollow = async () => {
    if (!actor || !user) return
    setFollowLoading(true)
    try {
      const result = following
        ? await api.actors.unfollow(actor.id, user.id)
        : await api.actors.follow(actor.id, user.id)
      queryClient.setQueryData(['actor', actor.id, 'follow-status'], { following: result.following })
      queryClient.setQueryData(['actor', actor.id, 'follower-count'], { count: result.count })
    } finally {
      setFollowLoading(false)
    }
  }

  const socialLinks = actor
    ? [
        { label: 'Instagram', href: actor.instagramUrl },
        { label: 'YouTube', href: actor.youtubeUrl },
        { label: 'Facebook', href: actor.facebookUrl },
        { label: 'X', href: actor.xUrl },
      ].filter((s) => s.href)
    : []

  return (
    <>
      <Helmet {...seo}>
        {actor && (
          <script type="application/ld+json">{buildPersonJsonLd(actor)}</script>
        )}
      </Helmet>
      {isPending && (
        <div className="container-page space-y-6 py-16">
          <Skeleton className="h-40 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      )}
      {isError && (
        <div className="container-page py-16">
          <ErrorState message="This actor profile could not be loaded." />
        </div>
      )}
      {actor && (
        <>
          <section className="border-b border-line bg-ink-900/50 py-14">
            <div className="container-page flex flex-col gap-8 sm:flex-row sm:items-start">
              <div className="grid size-28 shrink-0 place-items-center rounded-2xl bg-brand-500/15 text-brand-400 text-4xl font-display font-bold">
                {actor.headshot ? (
                  <img
                    src={actor.headshot}
                    alt={actor.name}
                    className="size-full rounded-2xl object-cover"
                  />
                ) : (
                  actor.name.charAt(0).toUpperCase()
                )}
              </div>
              <div className="flex-1 space-y-4">
                <div>
                  <h1 className="font-display text-3xl font-semibold sm:text-4xl">{actor.name}</h1>
                  {actor.location && (
                    <p className="mt-1 flex items-center gap-1.5 text-sm text-paper-100/70">
                      <MapPin className="size-3.5" />
                      {actor.location}
                    </p>
                  )}
                </div>
                {actor.skills && actor.skills.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {actor.skills.map((skill) => (
                      <Badge key={skill} tone="muted">{skill}</Badge>
                    ))}
                  </div>
                )}
                {actor.bio && (
                  <p className="max-w-2xl text-sm leading-relaxed text-paper-100/70">{actor.bio}</p>
                )}
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <Button
                    size="sm"
                    variant={following ? 'secondary' : 'primary'}
                    icon={following ? <UserCheck className="size-4" /> : <UserPlus className="size-4" />}
                    loading={followLoading}
                    onClick={() => void toggleFollow()}
                  >
                    {following ? 'Following' : 'Follow'}
                  </Button>
                  {followerCount && followerCount.count > 0 && (
                    <span className="text-xs text-paper-100/70">
                      {followerCount.count} {followerCount.count === 1 ? 'follower' : 'followers'}
                    </span>
                  )}
                  {socialLinks.map((s) => (
                    <a
                      key={s.label}
                      href={s.href!}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs text-paper-100/70 hover:text-brand-300"
                    >
                      {s.label}
                    </a>
                  ))}
                </div>
              </div>
            </div>
          </section>

          <section className="container-page py-12">
            <div className="mb-8 flex items-center gap-3">
              <Film className="size-5 text-brand-400" />
              <h2 className="font-display text-2xl font-semibold">Films</h2>
            </div>
            {filmsLoading && (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {[0, 1, 2].map((i) => <Skeleton key={i} className="aspect-[4/3]" />)}
              </div>
            )}
            {!filmsLoading && films && films.length === 0 && (
              <p className="text-sm text-paper-100/70">No published films yet.</p>
            )}
            {films && films.length > 0 && (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {films.map((film) => (
                  <FilmCard key={film.id} film={film} />
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </>
  )
}
