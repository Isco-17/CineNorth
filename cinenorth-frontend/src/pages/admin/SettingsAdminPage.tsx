import { useEffect } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Save } from 'lucide-react'
import { ApiClientError, api, queryKeys } from '../../lib/api'
import { settingsSchema, type SettingsInput } from '../../lib/schemas'
import { getVideoEmbedUrl } from '../../lib/utils'
import { useToast } from '../../components/ui/Toast'
import { Button } from '../../components/ui/Button'
import { Card, Skeleton } from '../../components/ui/Card'
import { ErrorState } from '../../components/ui/States'
import { FieldWrap, Input, Textarea } from '../../components/ui/Field'
import { AdminPageHeader } from './AdminPageHeader'

const toInput = (settings: {
  siteName: string
  tagline?: string | null
  heroVideoUrl?: string | null
  aboutBio?: string | null
  whatsappNumber?: string | null
  phone?: string | null
  email?: string | null
  location?: string | null
  facebookUrl?: string | null
  instagramUrl?: string | null
  youtubeUrl?: string | null
  xUrl?: string | null
}): SettingsInput => ({
  siteName: settings.siteName,
  tagline: settings.tagline ?? '',
  heroVideoUrl: settings.heroVideoUrl ?? '',
  aboutBio: settings.aboutBio ?? '',
  whatsappNumber: settings.whatsappNumber ?? '',
  phone: settings.phone ?? '',
  email: settings.email ?? '',
  location: settings.location ?? '',
  facebookUrl: settings.facebookUrl ?? '',
  instagramUrl: settings.instagramUrl ?? '',
  youtubeUrl: settings.youtubeUrl ?? '',
  xUrl: settings.xUrl ?? '',
})

export function SettingsAdminPage() {
  const queryClient = useQueryClient()
  const { notify } = useToast()
  const {
    data: settings,
    isPending,
    isError,
    refetch,
  } = useQuery({ queryKey: queryKeys.settings, queryFn: api.settings.getPublic })
  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<SettingsInput>({
    resolver: zodResolver(settingsSchema),
    defaultValues: toInput({ siteName: 'CineNorth' }),
  })
  const heroVideoUrl = watch('heroVideoUrl') ?? ''
  const heroEmbedUrl =
    getVideoEmbedUrl(heroVideoUrl, 'youtube') ?? getVideoEmbedUrl(heroVideoUrl, 'vimeo')

  useEffect(() => {
    if (settings) reset(toInput(settings))
  }, [settings, reset])

  const saveMutation = useMutation({
    mutationFn: api.settings.update,
    onMutate: async (input) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.settings })
      const previous = queryClient.getQueryData(queryKeys.settings)
      queryClient.setQueryData(queryKeys.settings, (old: typeof settings) =>
        old ? { ...old, ...input } : old,
      )
      return { previous }
    },
    onSuccess: () => {
      notify('Site settings saved.')
    },
    onError: (error, _vars, ctx) => {
      if (ctx?.previous) queryClient.setQueryData(queryKeys.settings, ctx.previous)
      notify(error instanceof ApiClientError ? error.message : 'Could not save settings.', 'error')
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.settings })
    },
  })

  return (
    <div>
      <AdminPageHeader
        title="Site settings"
        description="Update the contact details, social links and showreel used across the public website."
      />
      {isPending && <Skeleton className="h-96" />}
      {isError && <ErrorState message="Could not load settings." onRetry={() => void refetch()} />}
      {settings && (
        <Card className="p-6 sm:p-8">
          <form
            id="settings-form"
            className="space-y-7"
            noValidate
            onSubmit={(event) => {
              void handleSubmit((values) => saveMutation.mutate(values))(event)
            }}
          >
            <div className="grid gap-5 sm:grid-cols-2">
              <FieldWrap
                label="Site name"
                htmlFor="settings-name"
                required
                error={errors.siteName?.message}
              >
                <Input id="settings-name" {...register('siteName')} />
              </FieldWrap>
              <FieldWrap label="Tagline" htmlFor="settings-tagline" error={errors.tagline?.message}>
                <Input id="settings-tagline" {...register('tagline')} />
              </FieldWrap>
            </div>
            <FieldWrap
              label="About biography"
              htmlFor="settings-bio"
              error={errors.aboutBio?.message}
            >
              <Textarea id="settings-bio" rows={6} {...register('aboutBio')} />
            </FieldWrap>
            <div className="space-y-2">
              <FieldWrap
                label="Hero showreel URL"
                htmlFor="settings-hero"
                error={errors.heroVideoUrl?.message}
                hint="YouTube or Vimeo link"
              >
                <Input id="settings-hero" {...register('heroVideoUrl')} />
              </FieldWrap>
              {heroVideoUrl && (
                <p className={`text-xs ${heroEmbedUrl ? 'text-success' : 'text-warning'}`}>
                  {heroEmbedUrl
                    ? `Embed ready: ${heroEmbedUrl}`
                    : 'Use a valid YouTube or Vimeo URL.'}
                </p>
              )}
            </div>
            <div className="grid gap-5 sm:grid-cols-2">
              <FieldWrap
                label="WhatsApp number"
                htmlFor="settings-whatsapp"
                error={errors.whatsappNumber?.message}
              >
                <Input
                  id="settings-whatsapp"
                  placeholder="+256700000000"
                  {...register('whatsappNumber')}
                />
              </FieldWrap>
              <FieldWrap label="Phone" htmlFor="settings-phone" error={errors.phone?.message}>
                <Input id="settings-phone" {...register('phone')} />
              </FieldWrap>
              <FieldWrap label="Email" htmlFor="settings-email" error={errors.email?.message}>
                <Input id="settings-email" type="email" {...register('email')} />
              </FieldWrap>
              <FieldWrap
                label="Location"
                htmlFor="settings-location"
                error={errors.location?.message}
              >
                <Input id="settings-location" {...register('location')} />
              </FieldWrap>
            </div>
            <div className="grid gap-5 sm:grid-cols-2">
              <FieldWrap
                label="Facebook URL"
                htmlFor="settings-facebook"
                error={errors.facebookUrl?.message}
              >
                <Input id="settings-facebook" {...register('facebookUrl')} />
              </FieldWrap>
              <FieldWrap
                label="Instagram URL"
                htmlFor="settings-instagram"
                error={errors.instagramUrl?.message}
              >
                <Input id="settings-instagram" {...register('instagramUrl')} />
              </FieldWrap>
              <FieldWrap
                label="YouTube URL"
                htmlFor="settings-youtube"
                error={errors.youtubeUrl?.message}
              >
                <Input id="settings-youtube" {...register('youtubeUrl')} />
              </FieldWrap>
              <FieldWrap label="X URL" htmlFor="settings-x" error={errors.xUrl?.message}>
                <Input id="settings-x" {...register('xUrl')} />
              </FieldWrap>
            </div>
            <div className="flex justify-end border-t border-line pt-5">
              <Button
                type="submit"
                size="lg"
                icon={<Save className="size-4" />}
                loading={saveMutation.isPending || isSubmitting}
              >
                Save settings
              </Button>
            </div>
          </form>
        </Card>
      )}
    </div>
  )
}
