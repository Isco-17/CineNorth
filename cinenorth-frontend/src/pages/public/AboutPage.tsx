import { Helmet } from 'react-helmet-async'
import { useQuery } from '@tanstack/react-query'
import { Award, Clapperboard, Globe2, ShieldCheck } from 'lucide-react'
import { api, queryKeys } from '../../lib/api'
import { useSeo } from '../../lib/seo'
import { usePageAnalytics } from '../../lib/analytics'
import { Card, SectionHeading, Skeleton } from '../../components/ui/Card'

export function AboutPage() {
  usePageAnalytics('about')
  const seo = useSeo({
    title: 'About',
    description:
      'Meet the actor and filmmaker behind CineNorth, based in Lira, Northern Uganda.',
  })
  const { data: settings } = useQuery({
    queryKey: queryKeys.settings,
    queryFn: api.settings.getPublic,
  })
  const { data: testimonials, isPending } = useQuery({
    queryKey: queryKeys.testimonials,
    queryFn: api.testimonials.listPublic,
  })

  return (
    <>
      <Helmet {...seo} />
      <section className="border-b border-line bg-ink-900/50 py-16">
        <div className="container-page grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
          <div className="space-y-5">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-400">
              About me
            </p>
            <h1 className="font-display text-4xl font-semibold text-balance sm:text-5xl">
              Actor. Filmmaker. Northern Uganda.
            </h1>
            <div className="inline-flex items-center gap-2 rounded-full border border-brand-400/30 bg-brand-400/10 px-3 py-1.5 text-xs font-semibold text-brand-300">
              <Award className="size-3.5" />
              Based in Lira, Uganda
            </div>
          </div>
          <div className="space-y-5 text-base leading-relaxed text-paper-100/70">
            <p>
              {settings?.aboutBio ??
                'I am an actor and filmmaker from Lira, Northern Uganda. CineNorth is my personal platform where I share my films and creative work with the world.'}
            </p>
            <p>
              Every film I make is rooted in the people, landscapes and stories of Northern Uganda.
              I act, direct and shoot — always chasing the most honest version of every scene.
            </p>
          </div>
        </div>
      </section>
      <section className="container-page py-16">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: Clapperboard,
              title: 'Actor',
              text: 'Trained in action, drama and character work. Comfortable in lead and supporting roles across film and television.',
            },
            {
              icon: Globe2,
              title: 'Filmmaker',
              text: 'Writer, director and cinematographer. I build stories from the ground up with a strong visual identity.',
            },
            {
              icon: ShieldCheck,
              title: 'Consistent',
              text: 'A growing catalog of completed films, each one a step forward in craft and storytelling.',
            },
            {
              icon: Award,
              title: 'Northern Uganda',
              text: 'Proudly rooted in Lira. Every film carries the texture and truth of this place.',
            },
          ].map(({ icon: Icon, title, text }) => (
            <Card key={title} className="space-y-3 p-6">
              <Icon className="size-6 text-brand-400" />
              <h2 className="font-display text-lg font-semibold">{title}</h2>
              <p className="text-sm text-paper-100/70">{text}</p>
            </Card>
          ))}
        </div>
      </section>
      <section className="border-t border-line bg-ink-900/50 py-16">
        <div className="container-page">
          <SectionHeading eyebrow="Collaborators" title="What people say" />
          <div className="mt-10 grid gap-6 md:grid-cols-2">
            {isPending && [0, 1].map((item) => <Skeleton key={item} className="h-44" />)}
            {testimonials?.map((testimonial) => (
              <Card key={testimonial.id} className="space-y-4 p-6">
                <div className="text-brand-400" aria-label="5 out of 5">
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
        </div>
      </section>
    </>
  )
}
