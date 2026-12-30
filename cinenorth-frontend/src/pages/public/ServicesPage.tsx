import { Helmet } from 'react-helmet-async'
import { useQuery } from '@tanstack/react-query'
import { ArrowRight, CheckCircle2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { api, queryKeys } from '../../lib/api'
import { useSeo } from '../../lib/seo'
import { usePageAnalytics } from '../../lib/analytics'
import { Button } from '../../components/ui/Button'
import { Card, Skeleton } from '../../components/ui/Card'

export function ServicesPage() {
  usePageAnalytics('services')
  const seo = useSeo({
    title: 'What I Do',
    description:
      'Acting, directing and cinematography by a filmmaker from Northern Uganda. Open to collaboration on film, television and creative projects.',
  })
  const { data: services, isPending } = useQuery({
    queryKey: queryKeys.services,
    queryFn: api.services.listPublic,
  })

  return (
    <>
      <Helmet {...seo} />
      <section className="border-b border-line bg-ink-900/50 py-16">
        <div className="container-page space-y-4">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-400">
            What I do
          </p>
          <h1 className="max-w-3xl font-display text-4xl font-semibold text-balance sm:text-5xl">
            Acting, directing and telling stories that matter.
          </h1>
          <p className="max-w-2xl text-paper-100/70">
            These are the crafts I bring to every project. If you are working on something and think
            I could be a good fit, reach out — I am always open to the right collaboration.
          </p>
        </div>
      </section>
      <section className="container-page py-14">
        <div className="grid gap-6 lg:grid-cols-3">
          {isPending && [0, 1, 2].map((item) => <Skeleton key={item} className="h-80" />)}
          {services?.map((service, index) => (
            <Card key={service.id} className="flex flex-col gap-5 p-7">
              <div className="flex items-center justify-between">
                <span className="font-display text-3xl text-brand-400/80" aria-hidden="true">
                  0{index + 1}
                </span>
                <CheckCircle2 className="size-5 text-success" aria-hidden="true" />
              </div>
              <h2 className="font-display text-2xl font-semibold">{service.name}</h2>
              <p className="flex-1 text-sm leading-relaxed text-paper-100/70">
                {service.description}
              </p>
              <div className="border-t border-line pt-5">
                <Link to="/contact">
                  <Button fullWidth icon={<ArrowRight className="size-4" />}>
                    Get in touch
                  </Button>
                </Link>
              </div>
            </Card>
          ))}
        </div>
      </section>
    </>
  )
}
