import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { CheckCircle2, Upload } from 'lucide-react'
import { Link } from 'react-router-dom'
import { ApiClientError, api, queryKeys } from '../../lib/api'
import { filmSchema, imageUploadSchema, type FilmInput } from '../../lib/schemas'
import { slugify } from '../../lib/utils'
import { useToast } from '../../components/ui/Toast'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { FieldWrap, Input, Textarea } from '../../components/ui/Field'
import { VideoUploadField } from '../../components/ui/VideoUploadField'
import type { VideoUploadResult } from '../../types'
import { useState } from 'react'

const emptyFilm: FilmInput = {
  title: '',
  slug: '',
  synopsis: '',
  genre: '',
  year: new Date().getFullYear(),
  durationMinutes: null,
  posterUrl: '',
  trailerUrl: '',
  videoProvider: null,
  videoAssetId: '',
  videoUrl: '',
  videoFormat: 'youtube',
  isPublished: false,
  isFeatured: false,
}

export function ActorUploadPage() {
  const queryClient = useQueryClient()
  const { notify } = useToast()
  const [submitted, setSubmitted] = useState(false)

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<FilmInput>({ resolver: zodResolver(filmSchema), defaultValues: emptyFilm })

  const videoAssetId = watch('videoAssetId')
  const trailerUrl = watch('trailerUrl')
  const videoProvider = watch('videoProvider')
  const videoMode = trailerUrl || videoProvider || (!videoAssetId && !watch('videoUrl')) ? 'embed' : 'upload'

  const submitMutation = useMutation({
    mutationFn: (values: FilmInput) =>
      api.films.create({ ...values, isPublished: false, isFeatured: false }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.adminFilms })
      setSubmitted(true)
    },
    onError: (error) =>
      notify(error instanceof ApiClientError ? error.message : 'Could not submit film.', 'error'),
  })

  const handleVideoUploaded = (result: VideoUploadResult | null) => {
    setValue('videoAssetId', result?.assetId ?? '', { shouldValidate: true })
    setValue('videoUrl', result?.playbackUrl ?? '', { shouldValidate: true })
    setValue('videoFormat', result?.format ?? 'mp4', { shouldValidate: true })
  }

  const handlePosterUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return
    try {
      imageUploadSchema.parse({ type: file.type, size: file.size })
      const result = await api.uploads.image(file)
      setValue('posterUrl', result.url, { shouldValidate: true })
      notify('Poster uploaded.')
    } catch (error) {
      notify(
        error instanceof ApiClientError ? error.message : 'Use a JPG, PNG or WebP under 5 MB.',
        'error',
      )
    }
  }

  if (submitted) {
    return (
      <div className="flex flex-col items-center gap-6 py-20 text-center">
        <CheckCircle2 className="size-14 text-success" />
        <div className="space-y-2">
          <h1 className="font-display text-2xl font-semibold">Film submitted!</h1>
          <p className="max-w-sm text-sm text-paper-100/70">
            Your film has been sent for admin review. You'll see it listed as{' '}
            <span className="text-paper-100">pending review</span> in your dashboard.
          </p>
        </div>
        <div className="flex gap-3">
          <Link to="/actor">
            <Button variant="secondary">Back to my films</Button>
          </Link>
          <Button onClick={() => setSubmitted(false)}>Upload another</Button>
        </div>
      </div>
    )
  }

  return (
    <div>
      <div className="mb-8">
        <h1 className="font-display text-3xl font-semibold">Upload a Film</h1>
        <p className="mt-1 text-sm text-paper-100/70">
          Upload your video and fill in the details. An admin will review it before it goes public.
        </p>
      </div>

      <Card className="p-6 sm:p-8">
        <form
          id="upload-form"
          className="space-y-6"
          noValidate
          onSubmit={(e) => void handleSubmit((values) => submitMutation.mutate(values))(e)}
        >
          <div className="space-y-3">
            <p className="text-sm font-medium text-paper-100">Video source <span className="text-brand-400">*</span></p>
            <div className="flex gap-2">
              <button type="button" onClick={() => { setValue('trailerUrl', ''); setValue('videoProvider', null) }}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${videoMode === 'upload' ? 'bg-brand-500 text-on-brand' : 'bg-hover text-paper-100/70 hover:text-paper-100'}`}>
                Upload file
              </button>
              <button type="button" onClick={() => { setValue('videoAssetId', ''); setValue('videoUrl', ''); handleVideoUploaded(null) }}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${videoMode === 'embed' ? 'bg-brand-500 text-on-brand' : 'bg-hover text-paper-100/70 hover:text-paper-100'}`}>
                YouTube / Vimeo
              </button>
            </div>
            {videoMode === 'embed' ? (
              <div className="grid gap-4 sm:grid-cols-2">
                <FieldWrap label="YouTube or Vimeo URL" htmlFor="up-trailer" required error={errors.trailerUrl?.message}>
                  <Input id="up-trailer" placeholder="https://youtube.com/watch?v=…"
                    {...register('trailerUrl')}
                    onChange={(e) => { register('trailerUrl').onChange(e); const url=e.target.value; if (url.includes('youtube')||url.includes('youtu.be')) { setValue('videoProvider','youtube'); setValue('videoFormat','youtube'); } else if (url.includes('vimeo')) { setValue('videoProvider','vimeo'); setValue('videoFormat','vimeo'); } }} />
                </FieldWrap>
                <FieldWrap label="Provider" htmlFor="up-provider">
                  <select id="up-provider" className="w-full rounded-md border border-control bg-ink-900 px-3 py-2 text-sm"
                    value={videoProvider ?? ''} onChange={(e) => setValue('videoProvider', e.target.value as 'youtube' | 'vimeo')}>
                    <option value="">Auto-detect</option>
                    <option value="youtube">YouTube</option>
                    <option value="vimeo">Vimeo</option>
                  </select>
                </FieldWrap>
              </div>
            ) : (
              <>
                <VideoUploadField value={videoAssetId ?? ''} onUploaded={handleVideoUploaded} disabled={submitMutation.isPending || isSubmitting} />
                {(errors.videoAssetId || errors.trailerUrl) && (
                  <p className="text-xs text-error" role="alert">{errors.videoAssetId?.message || errors.trailerUrl?.message}</p>
                )}
              </>
            )}
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <FieldWrap label="Title" htmlFor="up-title" required error={errors.title?.message}>
              <Input
                id="up-title"
                {...register('title', {
                  onChange: (e) => setValue('slug', slugify(e.target.value as string)),
                })}
              />
            </FieldWrap>
            <FieldWrap
              label="Slug"
              htmlFor="up-slug"
              required
              error={errors.slug?.message}
              hint="Auto-generated from title"
            >
              <Input id="up-slug" {...register('slug')} />
            </FieldWrap>
          </div>

          <FieldWrap
            label="Synopsis"
            htmlFor="up-synopsis"
            required
            error={errors.synopsis?.message}
          >
            <Textarea id="up-synopsis" rows={4} {...register('synopsis')} />
          </FieldWrap>

          <div className="grid gap-5 sm:grid-cols-3">
            <FieldWrap label="Genre" htmlFor="up-genre" required error={errors.genre?.message}>
              <Input id="up-genre" placeholder="Action, Drama…" {...register('genre')} />
            </FieldWrap>
            <FieldWrap label="Year" htmlFor="up-year" required error={errors.year?.message}>
              <Input id="up-year" type="number" {...register('year', { setValueAs: Number })} />
            </FieldWrap>
            <FieldWrap
              label="Duration (minutes)"
              htmlFor="up-duration"
              error={errors.durationMinutes?.message}
            >
              <Input
                id="up-duration"
                type="number"
                {...register('durationMinutes', {
                  setValueAs: (v) => (v === '' ? null : Number(v)),
                })}
              />
            </FieldWrap>
          </div>

          <div className="space-y-2">
            <FieldWrap
              label="Poster image"
              htmlFor="up-poster"
              error={errors.posterUrl?.message}
              hint="Optional — JPG, PNG or WebP under 5 MB"
            >
              <Input id="up-poster" placeholder="https://…" {...register('posterUrl')} />
            </FieldWrap>
            <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-brand-300">
              <Upload className="size-4" />
              Upload poster image
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                onChange={(e) => void handlePosterUpload(e)}
              />
            </label>
          </div>

          <div className="flex justify-end border-t border-line pt-4">
            <Button
              type="submit"
              size="lg"
              loading={submitMutation.isPending || isSubmitting}
              disabled={!(videoAssetId || (trailerUrl && videoProvider))}
            >
              Submit for review
            </Button>
          </div>
        </form>
      </Card>
    </div>
  )
}
