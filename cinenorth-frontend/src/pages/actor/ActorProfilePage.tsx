import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { CheckCircle2 } from 'lucide-react'
import { api, queryKeys } from '../../lib/api'
import { useAuth } from '../../features/auth/AuthProvider'
import { ApiClientError } from '../../lib/api'
import { urlSchema } from '../../lib/schemas'
import { useToast } from '../../components/ui/Toast'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { FieldWrap, Input, Textarea } from '../../components/ui/Field'

const profileSchema = z.object({
  name: z.string().trim().min(2).max(120),
  bio: z.string().trim().max(2000).optional(),
  location: z.string().trim().max(120).optional(),
  skills: z.string().trim().max(300).optional(),
  instagramUrl: z.union([z.literal(''), urlSchema]).optional(),
  facebookUrl: z.union([z.literal(''), urlSchema]).optional(),
  youtubeUrl: z.union([z.literal(''), urlSchema]).optional(),
  xUrl: z.union([z.literal(''), urlSchema]).optional(),
})

type ProfileInput = z.infer<typeof profileSchema>

export function ActorProfilePage() {
  const { user } = useAuth()
  const { notify } = useToast()
  const queryClient = useQueryClient()

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ProfileInput>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: user?.name ?? '',
      bio: user?.bio ?? '',
      location: user?.location ?? '',
      skills: user?.skills?.join(', ') ?? '',
      instagramUrl: user?.instagramUrl ?? '',
      facebookUrl: user?.facebookUrl ?? '',
      youtubeUrl: user?.youtubeUrl ?? '',
      xUrl: user?.xUrl ?? '',
    },
  })

  useEffect(() => {
    if (user) {
      reset({
        name: user.name,
        bio: user.bio ?? '',
        location: user.location ?? '',
        skills: user.skills?.join(', ') ?? '',
        instagramUrl: user.instagramUrl ?? '',
        facebookUrl: user.facebookUrl ?? '',
        youtubeUrl: user.youtubeUrl ?? '',
        xUrl: user.xUrl ?? '',
      })
    }
  }, [user, reset])

  const mutation = useMutation({
    mutationFn: (values: ProfileInput) =>
      api.actors.updateProfile(user!.id, {
        name: values.name,
        bio: values.bio || null,
        location: values.location || null,
        skills: values.skills ? values.skills.split(',').map((s) => s.trim()).filter(Boolean) : [],
        instagramUrl: values.instagramUrl || null,
        facebookUrl: values.facebookUrl || null,
        youtubeUrl: values.youtubeUrl || null,
        xUrl: values.xUrl || null,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.me })
      notify('Profile updated.')
    },
    onError: (error) =>
      notify(error instanceof ApiClientError ? error.message : 'Could not save profile.', 'error'),
  })

  return (
    <div>
      <div className="mb-8">
        <h1 className="font-display text-3xl font-semibold">My Profile</h1>
        <p className="mt-1 text-sm text-paper-100/70">
          This information appears on your public actor profile page.
        </p>
      </div>
      <Card className="p-6 sm:p-8">
        <form
          className="space-y-6"
          noValidate
          onSubmit={(e) => void handleSubmit((v) => mutation.mutate(v))(e)}
        >
          <div className="grid gap-5 sm:grid-cols-2">
            <FieldWrap label="Full name" htmlFor="prof-name" required error={errors.name?.message}>
              <Input id="prof-name" autoComplete="name" {...register('name')} />
            </FieldWrap>
            <FieldWrap label="Location" htmlFor="prof-location" error={errors.location?.message}>
              <Input id="prof-location" placeholder="e.g. Kampala, Uganda" {...register('location')} />
            </FieldWrap>
          </div>

          <FieldWrap
            label="Bio"
            htmlFor="prof-bio"
            error={errors.bio?.message}
            hint="A short paragraph about yourself — shown on your public profile"
          >
            <Textarea id="prof-bio" rows={4} {...register('bio')} />
          </FieldWrap>

          <FieldWrap
            label="Skills"
            htmlFor="prof-skills"
            error={errors.skills?.message}
            hint="Comma-separated — e.g. Acting, Directing, Stunts"
          >
            <Input id="prof-skills" placeholder="Acting, Directing, Stunts" {...register('skills')} />
          </FieldWrap>

          <div className="space-y-2 border-t border-line pt-5">
            <p className="text-sm font-medium text-paper-100">Social links</p>
            <div className="grid gap-4 sm:grid-cols-2">
              <FieldWrap label="Instagram" htmlFor="prof-ig" error={errors.instagramUrl?.message}>
                <Input id="prof-ig" placeholder="https://instagram.com/…" {...register('instagramUrl')} />
              </FieldWrap>
              <FieldWrap label="YouTube" htmlFor="prof-yt" error={errors.youtubeUrl?.message}>
                <Input id="prof-yt" placeholder="https://youtube.com/…" {...register('youtubeUrl')} />
              </FieldWrap>
              <FieldWrap label="Facebook" htmlFor="prof-fb" error={errors.facebookUrl?.message}>
                <Input id="prof-fb" placeholder="https://facebook.com/…" {...register('facebookUrl')} />
              </FieldWrap>
              <FieldWrap label="X (Twitter)" htmlFor="prof-x" error={errors.xUrl?.message}>
                <Input id="prof-x" placeholder="https://x.com/…" {...register('xUrl')} />
              </FieldWrap>
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-line pt-4">
            {user && (
              <a
                href={`/actors/${user.id}`}
                target="_blank"
                rel="noreferrer"
                className="text-sm text-brand-300 hover:underline"
              >
                View public profile →
              </a>
            )}
            <Button
              type="submit"
              size="lg"
              loading={mutation.isPending || isSubmitting}
              icon={<CheckCircle2 className="size-4" />}
            >
              Save profile
            </Button>
          </div>
        </form>
      </Card>
    </div>
  )
}
