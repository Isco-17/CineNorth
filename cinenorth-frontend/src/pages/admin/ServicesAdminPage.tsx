import { useCallback, useEffect, useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Edit, Plus, Trash2 } from 'lucide-react'
import { ApiClientError, api, queryKeys } from '../../lib/api'
import { serviceSchema, type ServiceInput } from '../../lib/schemas'
import { formatCurrency, slugify } from '../../lib/utils'
import { useToast } from '../../components/ui/Toast'
import { Button } from '../../components/ui/Button'
import { Badge, Card, Skeleton } from '../../components/ui/Card'
import { EmptyState, ErrorState } from '../../components/ui/States'
import { FieldWrap, Input, Textarea } from '../../components/ui/Field'
import { ConfirmDialog, Modal } from '../../components/ui/Modal'
import { AdminPageHeader } from './AdminPageHeader'
import type { Service } from '../../types'

const emptyService: ServiceInput = {
  name: '',
  slug: '',
  description: '',
  priceFrom: null,
  priceUnit: '',
  currency: 'UGX',
  isActive: true,
  sortOrder: 0,
}

export function ServicesAdminPage() {
  const queryClient = useQueryClient()
  const { notify } = useToast()
  const [editing, setEditing] = useState<Service | null>(null)
  const [deleting, setDeleting] = useState<Service | null>(null)
  const [modalOpen, setModalOpen] = useState(false)
  const closeModal = useCallback(() => {
    setModalOpen(false)
    setEditing(null)
  }, [])
  const {
    data: services,
    isPending,
    isError,
    refetch,
  } = useQuery({ queryKey: [...queryKeys.services, 'admin'], queryFn: api.services.listAll })
  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<ServiceInput>({ resolver: zodResolver(serviceSchema), defaultValues: emptyService })

  useEffect(() => {
    if (!modalOpen) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeModal()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [modalOpen, closeModal])

  const saveMutation = useMutation({
    mutationFn: (values: ServiceInput) =>
      editing ? api.services.update(editing.id, values) : api.services.create(values),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: [...queryKeys.services] })
      notify(editing ? 'Service updated.' : 'Service created.')
      closeModal()
    },
    onError: (error) =>
      notify(error instanceof ApiClientError ? error.message : 'Could not save service.', 'error'),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.services.remove(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: [...queryKeys.services] })
      notify('Service deleted. Linked inquiries were preserved.')
      setDeleting(null)
    },
    onError: (error) =>
      notify(
        error instanceof ApiClientError ? error.message : 'Could not delete service.',
        'error',
      ),
  })

  const openCreate = () => {
    setEditing(null)
    reset(emptyService)
    setModalOpen(true)
  }
  const openEdit = (service: Service) => {
    setEditing(service)
    reset({
      name: service.name,
      slug: service.slug,
      description: service.description,
      priceFrom: service.priceFrom,
      priceUnit: service.priceUnit ?? '',
      currency: service.currency,
      isActive: service.isActive,
      sortOrder: service.sortOrder,
    })
    setModalOpen(true)
  }
  return (
    <div>
      <AdminPageHeader
        title="Services"
        description="Manage the service packages shown on the public Services page."
      />
      {isPending && <Skeleton className="h-72" />}
      {isError && <ErrorState message="Could not load services." onRetry={() => void refetch()} />}
      {services?.length === 0 && (
        <EmptyState
          title="No services yet"
          description="Add a service package to start receiving quote requests."
          action={<Button onClick={openCreate}>Add service</Button>}
        />
      )}
      {services && services.length > 0 && (
        <Card className="overflow-hidden">
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <p className="text-sm text-paper-100/70">{services.length} services</p>
            <Button size="sm" icon={<Plus className="size-4" />} onClick={openCreate}>
              Add service
            </Button>
          </div>
          <div className="divide-y divide-line">
            {services.map((service) => (
              <div
                key={service.id}
                className="flex flex-wrap items-center justify-between gap-4 px-5 py-4"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-medium">{service.name}</p>
                    <Badge tone={service.isActive ? 'success' : 'muted'}>
                      {service.isActive ? 'Active' : 'Inactive'}
                    </Badge>
                  </div>
                  <p className="max-w-2xl text-sm text-paper-100/70">{service.description}</p>
                </div>
                <div className="flex items-center gap-4">
                  <p className="text-sm text-paper-100/70">
                    {formatCurrency(service.priceFrom, service.currency)}
                    {service.priceUnit ? ` / ${service.priceUnit}` : ''}
                  </p>
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label={`Edit ${service.name}`}
                    onClick={() => openEdit(service)}
                  >
                    <Edit className="size-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label={`Delete ${service.name}`}
                    onClick={() => setDeleting(service)}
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
        title={editing ? `Edit ${editing.name}` : 'Add a service'}
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={closeModal}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="service-form"
              loading={saveMutation.isPending || isSubmitting}
            >
              Save service
            </Button>
          </>
        }
      >
        <form
          id="service-form"
          className="space-y-5"
          noValidate
          onSubmit={(event) => {
            void handleSubmit((values) => saveMutation.mutate(values))(event)
          }}
        >
          <div className="grid gap-5 sm:grid-cols-2">
            <FieldWrap label="Name" htmlFor="service-name" required error={errors.name?.message}>
              <Input
                id="service-name"
                {...register('name', {
                  onChange: (event) => {
                    if (!editing) setValue('slug', slugify(event.target.value))
                  },
                })}
              />
            </FieldWrap>
            <FieldWrap label="Slug" htmlFor="service-slug" required error={errors.slug?.message}>
              <Input id="service-slug" {...register('slug')} />
            </FieldWrap>
          </div>
          <FieldWrap
            label="Description"
            htmlFor="service-description"
            required
            error={errors.description?.message}
          >
            <Textarea id="service-description" rows={5} {...register('description')} />
          </FieldWrap>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <FieldWrap label="Price from" htmlFor="service-price" error={errors.priceFrom?.message}>
              <Input
                id="service-price"
                type="number"
                {...register('priceFrom', {
                  setValueAs: (value) => (value === '' ? null : Number(value)),
                })}
              />
            </FieldWrap>
            <FieldWrap label="Price unit" htmlFor="service-unit" error={errors.priceUnit?.message}>
              <Input id="service-unit" placeholder="project / day" {...register('priceUnit')} />
            </FieldWrap>
            <FieldWrap
              label="Currency"
              htmlFor="service-currency"
              required
              error={errors.currency?.message}
            >
              <Input id="service-currency" {...register('currency')} />
            </FieldWrap>
            <FieldWrap label="Sort order" htmlFor="service-order" error={errors.sortOrder?.message}>
              <Input
                id="service-order"
                type="number"
                {...register('sortOrder', { setValueAs: Number })}
              />
            </FieldWrap>
          </div>
          <label className="flex items-center gap-2 border-t border-line pt-4 text-sm">
            <Input type="checkbox" className="size-4" {...register('isActive')} />
            Active on public site
          </label>
        </form>
      </Modal>
      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete service?"
        description={`This will remove "${deleting?.name ?? ''}". Existing inquiries will be kept.`}
        loading={deleteMutation.isPending}
        onCancel={() => setDeleting(null)}
        onConfirm={() => deleting && deleteMutation.mutate(deleting.id)}
      />
    </div>
  )
}
