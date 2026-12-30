import { Helmet } from 'react-helmet-async'
import { useSeo } from '../../lib/seo'
import { usePageAnalytics } from '../../lib/analytics'
import { Card, SectionHeading } from '../../components/ui/Card'

export function TermsPage() {
  usePageAnalytics('terms')
  const seo = useSeo({
    title: 'Terms of Use',
    description: 'Terms governing use of the CineNorth website and its film catalog.',
  })
  return (
    <>
      <Helmet {...seo} />
      <section className="container-page max-w-4xl py-16">
        <SectionHeading
          eyebrow="Legal"
          title="Terms of Use"
          description="Please read these terms before using the website or its content."
        />
        <Card className="mt-10 space-y-5 p-7 text-sm leading-relaxed text-paper-100/70">
          <p>
            All films, posters, writing and other creative material shown on this website remain the
            personal property of the site owner or the relevant rights holders. You may browse and
            watch published films for personal, non-commercial purposes, but you may not copy,
            redistribute or commercially exploit the material without written permission.
          </p>
          <p>
            Sending a message through the contact form does not create any contractual obligation.
            Any collaboration, casting or project arrangement is agreed separately.
          </p>
          <p>
            Embedded videos are hosted by third-party platforms and remain subject to those
            platforms' terms. This site is not responsible for interruptions caused by those
            services.
          </p>
        </Card>
      </section>
    </>
  )
}
