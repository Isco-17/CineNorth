import { Helmet } from 'react-helmet-async'
import { useQuery } from '@tanstack/react-query'
import { ArrowRight, Award, Clapperboard, MapPin, Play, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import { api, queryKeys } from '../../lib/api'
import { useSeo } from '../../lib/seo'
import { buildWhatsAppUrl, getVideoEmbedUrl, trackEvent } from '../../lib/utils'
import { usePageAnalytics } from '../../lib/analytics'
import { Button } from '../../components/ui/Button'
import { Card, SectionHeading, Skeleton } from '../../components/ui/Card'
import { FilmCard } from '../../features/films/FilmCard'

export function HomePage() {
  usePageAnalytics('home')
  const seo = useSeo({
    title: 'Actor & Filmmaker from Northern Uganda',
    description:
      'CineNorth is the personal platform of an actor and filmmaker from Lira, Northern Uganda. Watch original films and follow the journey.',
  })
  const { data: settings } = useQuery({
    queryKey: queryKeys.settings,
    queryFn: api.settings.getPublic,
  })
  const { data: films, isLoading } = useQuery({
    queryKey: [...queryKeys.films, 'home'],
    queryFn: () => api.films.listPublic({ limit: 3 }),
  })
  const { data: services } = useQuery({
    queryKey: queryKeys.services,
    queryFn: api.services.listPublic,
  })
  const { data: testimonials } = useQuery({
    queryKey: queryKeys.testimonials,
    queryFn: api.testimonials.listPublic,
  })
  const whatsappUrl = buildWhatsAppUrl(
    settings?.whatsappNumber,
    'Hello, I came across your films on CineNorth and would love to connect.',
  )
  const heroEmbedUrl = settings?.heroVideoUrl
    ? (getVideoEmbedUrl(settings.heroVideoUrl, 'youtube') ??
      getVideoEmbedUrl(settings.heroVideoUrl, 'vimeo'))
    : null

  return (
    <>
      <Helmet {...seo} />
      <section className="relative overflow-hidden border-b border-line">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(217,154,43,0.18),transparent_38%),radial-gradient(circle_at_bottom_left,rgba(255,255,255,0.06),transparent_35%)]" />
        <div className="container-page relative grid gap-12 py-20 lg:grid-cols-[1.05fr_0.95fr] lg:py-28">
          <div className="max-w-2xl space-y-7">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-2 rounded-full border border-brand-400/30 bg-brand-400/10 px-3 py-1.5 text-xs font-semibold text-brand-300">
                <Award className="size-3.5" />
                Actor · Filmmaker
              </span>
              <span className="inline-flex items-center gap-2 text-xs text-paper-100/70">
                <MapPin className="size-3.5" />
                Lira • Northern Uganda
              </span>
            </div>
            <h1 className="font-display text-5xl font-semibold leading-tight tracking-tight text-balance sm:text-6xl lg:text-7xl">
              My films. My stories.{' '}
              <span className="text-brand-400">My world.</span>
            </h1>
            <p className="max-w-xl text-lg leading-relaxed text-paper-100/70">
              {settings?.tagline ??
                'Bold, authentic stories from Northern Uganda. Watch my films, follow my journey and reach out if you want to collaborate.'}
            </p>
            <div className="flex flex-wrap gap-3">
              <Link to="/films">
                <Button size="lg" icon={<Play className="size-4 fill-current" />}>
                  Watch my films
                </Button>
              </Link>
              {whatsappUrl ? (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => trackEvent('cta_whatsapp_click', { location: 'home-hero' })}
                >
                  <Button size="lg" variant="outline">
                    Message me
                  </Button>
                </a>
              ) : (
                <Link to="/contact">
                  <Button size="lg" variant="outline">
                    Get in touch
                  </Button>
                </Link>
              )}
            </div>
            <div className="flex flex-wrap gap-6 border-t border-line pt-6 text-sm text-paper-100/70">
              <span>
                <strong className="mr-1 text-paper-50">01</strong> Actor & filmmaker
              </span>
              <span>
                <strong className="mr-1 text-paper-50">02</strong> Original films online
              </span>
              <span>
                <strong className="mr-1 text-paper-50">03</strong> Open to collaboration
              </span>
            </div>
          </div>
          <div className="relative">
            <Card className="overflow-hidden p-3">
              <div className="aspect-[4/3] overflow-hidden rounded-lg bg-ink-800">
                {heroEmbedUrl ? (
                  <iframe
                    className="size-full"
                    src={heroEmbedUrl}
                    title="CineNorth showreel"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; picture-in-picture"
                    allowFullScreen
                    loading="lazy"
                  />
                ) : films?.items?.[0]?.posterUrl ? (
                  <img
                    src={films.items[0].posterUrl}
                    alt="CineNorth featured film"
                    className="size-full object-cover"
                  />
                ) : (
                  <div className="grid size-full place-items-center bg-gradient-to-br from-ink-700 to-ink-900 text-paper-100/30">
                    <Play className="size-16" />
                  </div>
                )}
              </div>
              <div className="flex items-center justify-between px-3 py-3 text-xs text-paper-100/70">
                <span className="inline-flex items-center gap-2">
                  <Sparkles className="size-3.5 text-brand-400" />
                  Showreel • 2026
                </span>
                <span>Shot in Northern Uganda</span>
              </div>
            </Card>
          </div>
        </div>
      </section>

      <section className="container-page py-20">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <SectionHeading
            eyebrow="Featured work"
            title="Films made to move people"
            description="Original films written, acted and directed from Northern Uganda. Every title streams directly on this platform."
          />
          <Link
            to="/films"
            className="inline-flex items-center gap-1 text-sm font-medium text-brand-300 hover:underline"
          >
            View all films <ArrowRight className="size-4" />
          </Link>
        </div>
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {isLoading && [0, 1, 2].map((key) => <Skeleton key={key} className="aspect-[4/3]" />)}
          {(films?.items ?? []).map((film) => (
            <FilmCard key={film.id} film={film} featured />
          ))}
        </div>
      </section>

      <section className="border-y border-line bg-ink-900/60 py-20">
        <div className="container-page">
          <SectionHeading
            align="center"
            eyebrow="What I do"
            title="Acting. Directing. Storytelling."
            description="The craft behind the films. I wear multiple hats on set and bring the same energy to every role."
          />
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {services?.map((service) => (
              <Card key={service.id} className="flex flex-col gap-4 p-6">
                <Clapperboard className="size-6 text-brand-400" aria-hidden="true" />
                <h3 className="font-display text-xl font-semibold">{service.name}</h3>
                <p className="flex-1 text-sm leading-relaxed text-paper-100/70">
                  {service.description}
                </p>
                <div className="border-t border-line pt-4">
                  <Link to="/contact">
                    <Button size="sm" variant="outline" fullWidth>
                      Get in touch
                    </Button>
                  </Link>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className="container-page py-20">
        <SectionHeading
          align="center"
          eyebrow="People I've worked with"
          title="What collaborators say"
          description="Words from directors, producers and fellow creatives I have had the privilege of working with."
        />
        <div className="mt-10 grid gap-6 md:grid-cols-2">
          {testimonials?.map((testimonial) => (
            <Card key={testimonial.id} className="space-y-4 p-6">
              <div className="flex gap-1 text-brand-400" aria-label="5 out of 5">
                ★★★★★
              </div>
              <blockquote className="text-base leading-relaxed text-paper-100/80">
                “{testimonial.quote}”
              </blockquote>
              <p className="text-sm font-medium">
                {testimonial.clientName}
                <span className="font-normal text-paper-100/70"> — {testimonial.clientRole}</span>
              </p>
            </Card>
          ))}
        </div>
      </section>
    </>
  )
}
