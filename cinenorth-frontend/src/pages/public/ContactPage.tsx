import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { Helmet } from 'react-helmet-async'
import { useQuery } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { CheckCircle2, Mail, MapPin, MessageCircle, Phone } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { ApiClientError, api, queryKeys } from '../../lib/api'
import { inquirySchema, type InquiryInput } from '../../lib/schemas'
import { useSeo } from '../../lib/seo'
import { usePageAnalytics } from '../../lib/analytics'
import { buildWhatsAppUrl, trackEvent } from '../../lib/utils'
import { useToast } from '../../components/ui/Toast'
import { Button } from '../../components/ui/Button'
import { Card, SectionHeading } from '../../components/ui/Card'
import { FieldWrap, Input, Select, Textarea } from '../../components/ui/Field'

export function ContactPage() {
  usePageAnalytics('contact')
  const seo = useSeo({
    title: 'Contact & Collaborate',
    description:
      'Reach out to collaborate, cast, or just say hello. Based in Lira, Northern Uganda.',
  })
  const [searchParams] = useSearchParams()
  const serviceParam = searchParams.get('service') ?? ''
  const { data: settings } = useQuery({
    queryKey: queryKeys.settings,
    queryFn: api.settings.getPublic,
  })
  const { data: services } = useQuery({
    queryKey: queryKeys.services,
    queryFn: api.services.listPublic,
  })
  const { notify } = useToast()
  const [success, setSuccess] = useState(false)
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting, isSubmitted },
  } = useForm<InquiryInput>({
    resolver: zodResolver(inquirySchema),
    defaultValues: {
      name: '',
      email: '',
      phone: '',
      projectType: '',
      desiredDate: '',
      budgetRange: '',
      serviceId: serviceParam,
      message: '',
      website: '',
    },
  })
  const whatsappUrl = buildWhatsAppUrl(
    settings?.whatsappNumber,
    'Hello, I came across your films on CineNorth and would love to connect.',
  )

  const onSubmit = async (values: InquiryInput) => {
    setSuccess(false)
    try {
      await api.inquiries.submit(values)
      trackEvent('inquiry_submit', { service: values.serviceId || 'general' })
      notify('Your inquiry has been sent. We will be in touch shortly.')
      setSuccess(true)
      reset({
        name: '',
        email: '',
        phone: '',
        projectType: '',
        desiredDate: '',
        budgetRange: '',
        serviceId: '',
        message: '',
        website: '',
      })
    } catch (error) {
      const message =
        error instanceof ApiClientError ? error.message : 'We could not send your inquiry.'
      notify(message, 'error')
    }
  }

  return (
    <>
      <Helmet {...seo} />
      <section className="border-b border-line bg-ink-900/50 py-16">
        <div className="container-page">
          <SectionHeading
            eyebrow="Contact & collaborate"
            title="Let's create something together."
            description="Whether you want to cast me, collaborate on a film, or just say hello — I read every message."
          />
        </div>
      </section>
      <section className="container-page grid gap-10 py-14 lg:grid-cols-[1.25fr_0.75fr]">
        <Card className="p-6 sm:p-8">
          {success && (
            <div className="mb-6 flex items-start gap-3 rounded-lg border border-success/40 bg-success-soft p-4 text-sm text-success">
              <CheckCircle2 className="mt-0.5 size-5 shrink-0" />
              <div>
                <p className="font-semibold">Inquiry sent.</p>
                <p className="mt-1 text-success/80">
                  Thank you for reaching out. We will contact you soon.
                </p>
              </div>
            </div>
          )}
          <form
            className="space-y-5"
            noValidate
            onSubmit={(event) => {
              void handleSubmit(onSubmit)(event)
            }}
          >
            <div className="grid gap-5 sm:grid-cols-2">
              <FieldWrap
                label="Full name"
                htmlFor="inquiry-name"
                required
                error={errors.name?.message}
              >
                <Input
                  id="inquiry-name"
                  autoComplete="name"
                  aria-invalid={Boolean(errors.name)}
                  {...register('name')}
                />
              </FieldWrap>
              <FieldWrap
                label="Reason for reaching out"
                htmlFor="inquiry-service"
                hint="Optional"
              >
                <Select id="inquiry-service" defaultValue={serviceParam} {...register('serviceId')}>
                  <option value="">General message</option>
                  {services?.map((service) => (
                    <option key={service.id} value={service.id}>
                      {service.name}
                    </option>
                  ))}
                </Select>
              </FieldWrap>
              <FieldWrap label="Email" htmlFor="inquiry-email" error={errors.email?.message}>
                <Input
                  id="inquiry-email"
                  type="email"
                  autoComplete="email"
                  aria-invalid={Boolean(errors.email)}
                  {...register('email')}
                />
              </FieldWrap>
              <FieldWrap label="Phone" htmlFor="inquiry-phone" error={errors.phone?.message}>
                <Input
                  id="inquiry-phone"
                  type="tel"
                  autoComplete="tel"
                  aria-invalid={Boolean(errors.phone)}
                  {...register('phone')}
                />
              </FieldWrap>
              <FieldWrap label="Project type" htmlFor="inquiry-project">
                <Input
                  id="inquiry-project"
                  placeholder="e.g. Feature film, short film, music video"
                  {...register('projectType')}
                />
              </FieldWrap>
              <FieldWrap label="Preferred date" htmlFor="inquiry-date">
                <Input id="inquiry-date" type="date" {...register('desiredDate')} />
              </FieldWrap>
            </div>
            <FieldWrap label="Budget range" htmlFor="inquiry-budget">
              <Input id="inquiry-budget" placeholder="e.g. UGX 3-5m" {...register('budgetRange')} />
            </FieldWrap>
            <FieldWrap
              label="Your message"
              htmlFor="inquiry-message"
              required
              error={errors.message?.message}
            >
              <Textarea
                id="inquiry-message"
                rows={6}
                aria-invalid={Boolean(errors.message)}
                placeholder="Tell me about your project, idea or what you have in mind."
                {...register('message')}
              />
            </FieldWrap>
            <div className="absolute -left-[9999px]" aria-hidden="true">
              <label htmlFor="inquiry-website">Leave this field empty</label>
              <input
                id="inquiry-website"
                tabIndex={-1}
                autoComplete="off"
                {...register('website')}
              />
            </div>
            <Button type="submit" size="lg" fullWidth loading={isSubmitting}>
              Send message
            </Button>
            {isSubmitted && !success && (
              <p className="text-center text-xs text-error">
                Please check the highlighted fields and try again.
              </p>
            )}
          </form>
        </Card>
        <div className="space-y-6">
          <Card className="space-y-5 p-6">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-400">
              Direct contact
            </p>
            {settings?.whatsappNumber && whatsappUrl && (
              <a
                className="flex items-start gap-3 rounded-lg p-2 hover:bg-hover-soft"
                href={whatsappUrl}
                target="_blank"
                rel="noreferrer"
                onClick={() => trackEvent('cta_whatsapp_click', { location: 'contact' })}
              >
                <MessageCircle className="mt-0.5 size-5 text-brand-400" />
                <div>
                  <p className="text-sm font-medium">WhatsApp</p>
                  <p className="text-sm text-paper-100/70">{settings.whatsappNumber}</p>
                </div>
              </a>
            )}
            {settings?.phone && (
              <div className="flex items-start gap-3 p-2">
                <Phone className="mt-0.5 size-5 text-brand-400" />
                <div>
                  <p className="text-sm font-medium">Phone</p>
                  <a
                    className="text-sm text-paper-100/70 hover:text-brand-300"
                    href={`tel:${settings.phone.replace(/\s/g, '')}`}
                    onClick={() => trackEvent('cta_call_click', { location: 'contact' })}
                  >
                    {settings.phone}
                  </a>
                </div>
              </div>
            )}
            {settings?.email && (
              <div className="flex items-start gap-3 p-2">
                <Mail className="mt-0.5 size-5 text-brand-400" />
                <div>
                  <p className="text-sm font-medium">Email</p>
                  <a
                    className="text-sm text-paper-100/70 hover:text-brand-300"
                    href={`mailto:${settings.email}`}
                  >
                    {settings.email}
                  </a>
                </div>
              </div>
            )}
            {settings?.location && (
              <div className="flex items-start gap-3 p-2">
                <MapPin className="mt-0.5 size-5 text-brand-400" />
                <div>
                  <p className="text-sm font-medium">Based in</p>
                  <p className="text-sm text-paper-100/70">{settings.location}</p>
                </div>
              </div>
            )}
          </Card>
          <Card className="space-y-3 bg-brand-500/10 p-6">
            <p className="font-display text-xl font-semibold">
              Open to collaboration
            </p>
            <p className="text-sm leading-relaxed text-paper-100/70">
              Based in Lira but open to projects across Uganda and beyond. Remote communication
              works well — reach out from anywhere.
            </p>
          </Card>
        </div>
      </section>
    </>
  )
}
