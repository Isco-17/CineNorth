import { useCallback, useEffect, useState, type ChangeEvent } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Edit, Plus, Trash2, Upload } from 'lucide-react'
import { ApiClientError, api, queryKeys } from '../../lib/api'
import { imageUploadSchema, testimonialSchema, type TestimonialInput } from '../../lib/schemas'
import { useToast } from '../../components/ui/Toast'
import { Button } from '../../components/ui/Button'
import { Badge, Card, Skeleton } from '../../components/ui/Card'
import { EmptyState, ErrorState } from '../../components/ui/States'
import { FieldWrap, Input, Textarea } from '../../components/ui/Field'
import { ConfirmDialog, Modal } from '../../components/ui/Modal'
import { AdminPageHeader } from './AdminPageHeader'
import type { Testimonial } from '../../types'

const emptyTestimonial: TestimonialInput = {
  clientName: '',
  clientRole: '',
  quote: '',
  photoUrl: '',
  isPublished: true,
  sortOrder: 0,
}

export function TestimonialsAdminPage() {
  const queryClient = useQueryClient()
  const { notify } = useToast()
  const [editing, setEditing] = useState<Testimonial | null>(null)
  const [deleting, setDeleting] = useState<Testimonial | null>(null)
  const [modalOpen, setModalOpen] = useState(false)
  const closeModal = useCallback(() => {
    setModalOpen(false)
    setEditing(null)
  }, [])
  const {
    data: testimonials,
    isPending,
    isError,
    refetch,
  } = useQuery({
    queryKey: [...queryKeys.testimonials, 'admin'],
    queryFn: api.testimonials.listAll,
  })
  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<TestimonialInput>({
    resolver: zodResolver(testimonialSchema),
    defaultValues: emptyTestimonial,
  })

  useEffect(() => {
    if (!modalOpen) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeModal()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [modalOpen, closeModal])

  const saveMutation = useMutation({
    mutationFn: (values: TestimonialInput) =>
      editing ? api.testimonials.update(editing.id, values) : api.testimonials.create(values),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: [...queryKeys.testimonials] })
      notify(editing ? 'Testimonial updated.' : 'Testimonial created.')
      closeModal()
    },
    onError: (error) =>
      notify(
        error instanceof ApiClientError ? error.message : 'Could not save testimonial.',
        'error',
      ),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.testimonials.remove(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: [...queryKeys.testimonials] })
      notify('Testimonial deleted.')
      setDeleting(null)
    },
    onError: (error) =>
      notify(
        error instanceof ApiClientError ? error.message : 'Could not delete testimonial.',
        'error',
      ),
  })

  const openCreate = () => {
    setEditing(null)
    reset(emptyTestimonial)
    setModalOpen(true)
  }
  const openEdit = (testimonial: Testimonial) => {
    setEditing(testimonial)
    reset({
      clientName: testimonial.clientName,
      clientRole: testimonial.clientRole ?? '',
      quote: testimonial.quote,
      photoUrl: testimonial.photoUrl ?? '',
      isPublished: testimonial.isPublished,
      sortOrder: testimonial.sortOrder,
    })
    setModalOpen(true)
  }
  const handlePhotoUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return
    try {
      imageUploadSchema.parse({ type: file.type, size: file.size })
      const result = await api.uploads.image(file)
      setValue('photoUrl', result.url, { shouldValidate: true })
      notify('Photo uploaded.')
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
        title="Testimonials"
        description="Add client feedback and reviews shown on the Home and About pages."
      />
      {isPending && <Skeleton className="h-72" />}
      {isError && (
        <ErrorState message="Could not load testimonials." onRetry={() => void refetch()} />
      )}
      {testimonials?.length === 0 && (
        <EmptyState
          title="No testimonials yet"
          description="Add a client quote to build credibility."
          action={<Button onClick={openCreate}>Add testimonial</Button>}
        />
      )}
      {testimonials && testimonials.length > 0 && (
        <Card className="overflow-hidden">
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <p className="text-sm text-paper-100/70">{testimonials.length} testimonials</p>
            <Button size="sm" icon={<Plus className="size-4" />} onClick={openCreate}>
              Add testimonial
            </Button>
          </div>
          <div className="divide-y divide-line">
            {testimonials.map((testimonial) => (
              <div
                key={testimonial.id}
                className="flex flex-wrap items-start justify-between gap-4 px-5 py-4"
              >
                <div className="max-w-3xl space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-medium">{testimonial.clientName}</p>
                    <Badge tone={testimonial.isPublished ? 'success' : 'muted'}>
                      {testimonial.isPublished ? 'Published' : 'Draft'}
                    </Badge>
                  </div>
                  <p className="text-sm text-paper-100/70">{testimonial.clientRole}</p>
                  <p className="text-sm italic text-paper-100/70">“{testimonial.quote}”</p>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label={`Edit ${testimonial.clientName}`}
                    onClick={() => openEdit(testimonial)}
                  >
                    <Edit className="size-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label={`Delete ${testimonial.clientName}`}
                    onClick={() => setDeleting(testimonial)}
                  >
                    <Trash2 className="size-4 text-error" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}
      <Modal
        open={modalOpen}
        onClose={closeModal}
        title={editing ? `Edit ${editing.clientName}` : 'Add a testimonial'}
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={closeModal}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="testimonial-form"
              loading={saveMutation.isPending || isSubmitting}
            >
              Save testimonial
            </Button>
          </>
        }
      >
        <form
          id="testimonial-form"
          className="space-y-5"
          noValidate
          onSubmit={(event) => {
            void handleSubmit((values) => saveMutation.mutate(values))(event)
          }}
        >
          <div className="grid gap-5 sm:grid-cols-2">
            <FieldWrap
              label="Client name"
              htmlFor="testimonial-name"
              required
              error={errors.clientName?.message}
            >
              <Input id="testimonial-name" {...register('clientName')} />
            </FieldWrap>
            <FieldWrap
              label="Role / company"
              htmlFor="testimonial-role"
              error={errors.clientRole?.message}
            >
              <Input id="testimonial-role" {...register('clientRole')} />
            </FieldWrap>
          </div>
          <FieldWrap
            label="Quote"
            htmlFor="testimonial-quote"
            required
            error={errors.quote?.message}
          >
            <Textarea id="testimonial-quote" rows={5} {...register('quote')} />
          </FieldWrap>
          <div className="space-y-2">
            <FieldWrap
              label="Photo URL"
              htmlFor="testimonial-photo"
              error={errors.photoUrl?.message}
            >
              <Input id="testimonial-photo" {...register('photoUrl')} />
            </FieldWrap>
            <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-brand-300">
              <Upload className="size-4" />
              Upload photo
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                onChange={(event) => void handlePhotoUpload(event)}
              />
            </label>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <FieldWrap
              label="Sort order"
              htmlFor="testimonial-order"
              error={errors.sortOrder?.message}
            >
              <Input
                id="testimonial-order"
                type="number"
                {...register('sortOrder', { setValueAs: Number })}
              />
            </FieldWrap>
            <label className="flex items-end gap-2 pb-2 text-sm">
              <Input type="checkbox" className="size-4" {...register('isPublished')} />
              Published
            </label>
          </div>
        </form>
      </Modal>
      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete testimonial?"
        description={`This will permanently remove the quote from "${deleting?.clientName ?? ''}".`}
        loading={deleteMutation.isPending}
        onCancel={() => setDeleting(null)}
        onConfirm={() => deleting && deleteMutation.mutate(deleting.id)}
      />
    </div>
  )
}
