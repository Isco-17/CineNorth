import { Helmet } from 'react-helmet-async'
import { useSeo } from '../../lib/seo'
import { usePageAnalytics } from '../../lib/analytics'
import { Card, SectionHeading } from '../../components/ui/Card'

export function PrivacyPage() {
  usePageAnalytics('privacy')
  const seo = useSeo({
    title: 'Privacy Notice',
    description: 'How CineNorth handles information submitted through the website.',
  })
  return (
    <>
      <Helmet {...seo} />
      <section className="container-page max-w-4xl py-16">
        <SectionHeading
          eyebrow="Legal"
          title="Privacy Notice"
          description="We collect the minimum information needed to respond to project inquiries."
        />
        <Card className="mt-10 space-y-5 p-7 text-sm leading-relaxed text-paper-100/70">
          <p>
            This website collects information you submit through the contact form, such as your
            name, email address, phone number and message. This information is used only to respond
            to your message or discuss a potential collaboration.
          </p>
          <p>
            Your information is not sold or shared with third parties. Messages are visible only to
            the site owner. Please use the contact details on the{' '}
            <a className="text-brand-300 hover:underline" href="/contact">
              Contact page
            </a>{' '}
            to request correction or deletion of your information.
          </p>
          <p>
            The website may use analytics tools to understand site usage and improve the experience.
            Embedded videos are served by YouTube or Vimeo and may apply their own privacy policies.
          </p>
        </Card>
      </section>
    </>
  )
}
