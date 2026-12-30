import { useCallback, useEffect, useState, type ChangeEvent } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Edit, Eye, Plus, Trash2, Upload } from 'lucide-react'
import { ApiClientError, api, queryKeys } from '../../lib/api'
import { filmSchema, imageUploadSchema, type FilmInput } from '../../lib/schemas'
import { formatDate, slugify } from '../../lib/utils'
import { useToast } from '../../components/ui/Toast'
import { Button } from '../../components/ui/Button'
import { Badge, Card, Skeleton } from '../../components/ui/Card'
import { EmptyState, ErrorState } from '../../components/ui/States'
import { FieldWrap, Input, Textarea } from '../../components/ui/Field'
import { ConfirmDialog, Modal } from '../../components/ui/Modal'
import { VideoUploadField } from '../../components/ui/VideoUploadField'
import { AdminPageHeader } from './AdminPageHeader'
import type { Film, VideoUploadResult } from '../../types'

const emptyFilm: FilmInput = {
  title: '',
  slug: '',
  synopsis: '',
  genre: 'Action',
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
  isShowreel: false,
}

export function FilmsAdminPage() {
  const queryClient = useQueryClient()
  const { notify } = useToast()
  const [editing, setEditing] = useState<Film | null>(null)
  const [deleting, setDeleting] = useState<Film | null>(null)
  const [modalOpen, setModalOpen] = useState(false)
  const closeModal = useCallback(() => {
    setModalOpen(false)
    setEditing(null)
  }, [])
  const {
    data: films,
    isPending,
    isError,
    refetch,
  } = useQuery({ queryKey: queryKeys.adminFilms, queryFn: api.films.listAll })
  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<FilmInput>({ resolver: zodResolver(filmSchema), defaultValues: emptyFilm })
  const videoAssetId = watch('videoAssetId')
  const videoUrl = watch('videoUrl')
  const trailerUrl = watch('trailerUrl')
  const videoProvider = watch('videoProvider')
  const videoMode = trailerUrl || videoProvider || (!videoAssetId && !videoUrl) ? 'embed' : 'upload'

  const handleVideoUploaded = (result: VideoUploadResult | null) => {
    setValue('videoAssetId', result?.assetId ?? '', { shouldValidate: true })
    setValue('videoUrl', result?.playbackUrl ?? '', { shouldValidate: true })
    setValue('videoFormat', result?.format ?? 'mp4', { shouldValidate: true })
  }

  useEffect(() => {
    if (!modalOpen) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeModal()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [modalOpen, closeModal])

  const saveMutation = useMutation({
    mutationFn: (values: FilmInput) =>
      editing ? api.films.update(editing.id, values) : api.films.create(values),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.adminFilms })
      void queryClient.invalidateQueries({ queryKey: [...queryKeys.films] })
      notify(editing ? 'Film updated.' : 'Film created.')
      closeModal()
    },
    onError: (error) =>
      notify(error instanceof ApiClientError ? error.message : 'Could not save film.', 'error'),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.films.remove(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.adminFilms })
      void queryClient.invalidateQueries({ queryKey: [...queryKeys.films] })
      notify('Film deleted.')
      setDeleting(null)
    },
    onError: (error) =>
      notify(error instanceof ApiClientError ? error.message : 'Could not delete film.', 'error'),
  })

  const openCreate = () => {
    setEditing(null)
    reset(emptyFilm)
    setModalOpen(true)
  }

  const openEdit = (film: Film) => {
    setEditing(film)
    reset({
      title: film.title,
      slug: film.slug,
      synopsis: film.synopsis,
      genre: film.genre,
      year: film.year,
      durationMinutes: film.durationMinutes,
      posterUrl: film.posterUrl ?? '',
      trailerUrl: film.trailerUrl ?? '',
      videoProvider: (film.videoProvider as 'youtube' | 'vimeo' | null) ?? null,
      videoAssetId: film.videoAssetId ?? '',
      videoUrl: film.videoUrl,
      videoFormat: film.videoFormat,
      isPublished: film.isPublished,
      isFeatured: film.isFeatured,
      isShowreel: film.isShowreel ?? false,
    })
    setModalOpen(true)
  }

  const handlePosterUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return
    try {
      imageUploadSchema.parse({ type: file.type, size: file.size })
      const result = await api.uploads.image(file)
      setValue('posterUrl', result.url, { shouldValidate: true })
      notify('Poster uploaded.')
    } catch (error) {
      notify(
        error instanceof ApiClientError
          ? error.message
          : 'Use a JPG, PNG or WebP image under 5 MB.',
        'error',
      )
    }
  }

  return (
    <div>
      <AdminPageHeader
        title="Films"
        description="Add, publish and organize films in the public catalog."
      />
      {isPending && <Skeleton className="h-80" />}
      {isError && <ErrorState message="Could not load films." onRetry={() => void refetch()} />}
      {films?.length === 0 && (
        <EmptyState
          title="No films yet"
          description="Add your first film to populate the public catalog."
          action={<Button onClick={openCreate}>Add film</Button>}
        />
      )}
      {films && films.length > 0 && (
        <Card className="overflow-hidden">
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <p className="text-sm text-paper-100/70">{films.length} films</p>
            <Button size="sm" icon={<Plus className="size-4" />} onClick={openCreate}>
              Add film
            </Button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="bg-hover-soft text-xs uppercase tracking-wide text-paper-100/70">
                <tr>
                  <th className="px-5 py-3">Film</th>
                  <th className="px-5 py-3">Genre / Year</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Updated</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {films.map((film) => (
                  <tr key={film.id} className="hover:bg-hover-subtle">
                    <td className="px-5 py-4">
                      <p className="font-medium">{film.title}</p>
                      <p className="text-xs text-paper-100/70">/{film.slug}</p>
                    </td>
                    <td className="px-5 py-4 text-paper-100/70">
                      {film.genre} • {film.year}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex flex-wrap gap-2">
                        <Badge tone={film.isPublished ? 'success' : 'muted'}>
                          {film.isPublished ? 'Published' : film.status}
                        </Badge>
                        {film.videoStatus !== 'ready' && (
                          <Badge tone="warning">{film.videoStatus}</Badge>
                        )}
                        {film.isFeatured && <Badge>Featured</Badge>}
                      </div>
                    </td>
                    <td className="px-5 py-4 text-paper-100/70">{formatDate(film.updatedAt)}</td>
                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">
                        {film.isPublished && (
                          <a href={`/films/${film.slug}`} target="_blank" rel="noreferrer">
                            <Button variant="ghost" size="sm" aria-label={`View ${film.title}`}>
                              <Eye className="size-4" />
                            </Button>
                          </a>
                        )}
                        <Button
                          variant="ghost"
                          size="sm"
                          aria-label={`Edit ${film.title}`}
                          onClick={() => openEdit(film)}
                        >
                          <Edit className="size-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          aria-label={`Delete ${film.title}`}
                          onClick={() => setDeleting(film)}
                        >
                          <Trash2 className="size-4 text-error" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Modal
        open={modalOpen}
        onClose={closeModal}
        title={editing ? `Edit ${editing.title}` : 'Add a new film'}
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={closeModal}>
              Cancel
            </Button>
            <Button type="submit" form="film-form" loading={saveMutation.isPending || isSubmitting}>
              {editing ? 'Save changes' : 'Create film'}
            </Button>
          </>
        }
      >
        <form
          id="film-form"
          className="space-y-5"
          noValidate
          onSubmit={(event) => {
            void handleSubmit((values) => saveMutation.mutate(values))(event)
          }}
        >
          <div className="grid gap-5 sm:grid-cols-2">
            <FieldWrap label="Title" htmlFor="film-title" required error={errors.title?.message}>
              <Input
                id="film-title"
                {...register('title', {
                  onChange: (event) => {
                    if (!editing) setValue('slug', slugify(event.target.value))
                  },
                })}
              />
            </FieldWrap>
            <FieldWrap
              label="Slug"
              htmlFor="film-slug"
              required
              error={errors.slug?.message}
              hint="Used in the public URL"
            >
              <Input id="film-slug" {...register('slug')} />
            </FieldWrap>
          </div>
          <FieldWrap
            label="Synopsis"
            htmlFor="film-synopsis"
            required
            error={errors.synopsis?.message}
          >
            <Textarea id="film-synopsis" rows={5} {...register('synopsis')} />
          </FieldWrap>
          <div className="grid gap-5 sm:grid-cols-3">
            <FieldWrap label="Genre" htmlFor="film-genre" required error={errors.genre?.message}>
              <Input id="film-genre" {...register('genre')} />
            </FieldWrap>
            <FieldWrap label="Year" htmlFor="film-year" required error={errors.year?.message}>
              <Input id="film-year" type="number" {...register('year', { setValueAs: Number })} />
            </FieldWrap>
            <FieldWrap
              label="Duration (minutes)"
              htmlFor="film-duration"
              error={errors.durationMinutes?.message}
            >
              <Input
                id="film-duration"
                type="number"
                {...register('durationMinutes', {
                  setValueAs: (value) => (value === '' ? null : Number(value)),
                })}
              />
            </FieldWrap>
          </div>
          <div className="space-y-3">
            <p className="text-sm font-medium text-paper-100">Video source <span className="text-brand-400">*</span></p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => { setValue('trailerUrl', ''); setValue('videoProvider', null) }}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  videoMode === 'upload' ? 'bg-brand-500 text-on-brand' : 'bg-hover text-paper-100/70 hover:text-paper-100'
                }`}
              >
                Upload file
              </button>
              <button
                type="button"
                onClick={() => { setValue('videoAssetId', ''); setValue('videoUrl', ''); handleVideoUploaded(null) }}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  videoMode === 'embed' ? 'bg-brand-500 text-on-brand' : 'bg-hover text-paper-100/70 hover:text-paper-100'
                }`}
              >
                YouTube / Vimeo
              </button>
            </div>
            {videoMode === 'embed' ? (
              <div className="grid gap-4 sm:grid-cols-2">
                <FieldWrap label="YouTube or Vimeo URL" htmlFor="film-trailer" required error={errors.trailerUrl?.message}>
                  <Input
                    id="film-trailer"
                    placeholder="https://youtube.com/watch?v=… or https://vimeo.com/…"
                    {...register('trailerUrl')}
                    onChange={(e) => {
                      register('trailerUrl').onChange(e)
                      const url = e.target.value
                      if (url.includes('youtube') || url.includes('youtu.be')) {
                        setValue('videoProvider', 'youtube')
                        setValue('videoFormat', 'youtube')
                      } else if (url.includes('vimeo')) {
                        setValue('videoProvider', 'vimeo')
                        setValue('videoFormat', 'vimeo')
                      }
                    }}
                  />
                </FieldWrap>
                <FieldWrap label="Provider" htmlFor="film-provider" error={errors.videoProvider?.message}>
                  <select
                    id="film-provider"
                    className="w-full rounded-md border border-control bg-ink-900 px-3 py-2 text-sm"
                    value={videoProvider ?? ''}
                    onChange={(e) => setValue('videoProvider', e.target.value as 'youtube' | 'vimeo')}
                  >
                    <option value="">Auto-detect</option>
                    <option value="youtube">YouTube</option>
                    <option value="vimeo">Vimeo</option>
                  </select>
                </FieldWrap>
              </div>
            ) : (
              <>
                <VideoUploadField
                  value={videoAssetId ?? ''}
                  onUploaded={handleVideoUploaded}
                  disabled={saveMutation.isPending || isSubmitting}
                />
                {errors.trailerUrl && (
                  <p className="text-xs text-error" role="alert">{errors.trailerUrl.message}</p>
                )}
                {videoUrl && (
                  <video
                    className="mt-2 max-h-40 w-full rounded-lg border border-line bg-black"
                    src={videoUrl}
                    controls={false}
                    preload="metadata"
                  />
                )}
              </>
            )}
          </div>
          <div className="space-y-2">
            <FieldWrap label="Poster URL" htmlFor="film-poster" error={errors.posterUrl?.message}>
              <Input id="film-poster" {...register('posterUrl')} />
            </FieldWrap>
            <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-brand-300">
              <Upload className="size-4" />
              Upload poster
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                onChange={(event) => void handlePosterUpload(event)}
              />
            </label>
          </div>
          <div className="flex flex-wrap gap-6 border-t border-line pt-4">
            <label className="flex items-center gap-2 text-sm">
              <Input type="checkbox" className="size-4" {...register('isPublished')} />
              Published
            </label>
            <label className="flex items-center gap-2 text-sm">
              <Input type="checkbox" className="size-4" {...register('isFeatured')} />
              Featured
            </label>
            <label className="flex items-center gap-2 text-sm">
              <Input type="checkbox" className="size-4" {...register('isShowreel')} />
              Include in showreel
            </label>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete film?"
        description={`This will permanently remove "${deleting?.title ?? ''}" from the catalog.`}
        loading={deleteMutation.isPending}
        onCancel={() => setDeleting(null)}
        onConfirm={() => deleting && deleteMutation.mutate(deleting.id)}
      />
    </div>
  )
}
