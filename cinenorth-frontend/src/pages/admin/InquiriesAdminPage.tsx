import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Eye, MessageSquareText } from 'lucide-react'
import { ApiClientError, api, queryKeys } from '../../lib/api'
import { useToast } from '../../components/ui/Toast'
import { Button } from '../../components/ui/Button'
import { Badge, Card, Skeleton } from '../../components/ui/Card'
import { EmptyState, ErrorState } from '../../components/ui/States'
import { FieldWrap, Select, Textarea } from '../../components/ui/Field'
import { Modal } from '../../components/ui/Modal'
import { FilterBar } from '../../components/ui/FilterBar'
import { Pagination } from '../../components/ui/Pagination'
import { useListControls } from '../../lib/useListControls'
import { AdminPageHeader } from './AdminPageHeader'
import { formatDate } from '../../lib/utils'
import type { Inquiry, InquiryStatus } from '../../types'

const allowedTransitions: Record<InquiryStatus, InquiryStatus[]> = {
  new: ['contacted'],
  contacted: ['closed'],
  closed: ['contacted'],
}

function matchInquiry(inquiry: Inquiry, query: string, status: string): boolean {
  const q = query.toLowerCase()
  const matchesQuery =
    !q ||
    inquiry.name.toLowerCase().includes(q) ||
    (inquiry.email ?? '').toLowerCase().includes(q) ||
    (inquiry.projectType ?? '').toLowerCase().includes(q)
  const matchesStatus = status === 'all' || inquiry.status === status
  return matchesQuery && matchesStatus
}

export function InquiriesAdminPage() {
  const queryClient = useQueryClient()
  const { notify } = useToast()
  const [selected, setSelected] = useState<Inquiry | null>(null)
  const [status, setStatus] = useState<InquiryStatus>('new')
  const [notes, setNotes] = useState('')
  const {
    data: inquiries,
    isPending,
    isError,
    refetch,
  } = useQuery({ queryKey: queryKeys.inquiries, queryFn: api.inquiries.listAll })
  const { data: services } = useQuery({
    queryKey: [...queryKeys.services, 'admin'],
    queryFn: api.services.listAll,
  })

  const controls = useListControls({
    storageKey: 'inquiries',
    items: inquiries ?? [],
    matches: matchInquiry,
    defaultStatus: 'all',
    defaultPageSize: 8,
  })

  const openInquiry = (inquiry: Inquiry) => {
    setSelected(inquiry)
    setStatus(inquiry.status)
    setNotes(inquiry.adminNotes ?? '')
  }

  const updateMutation = useMutation({
    mutationFn: () => api.inquiries.update(selected!.id, { status, adminNotes: notes }),
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: queryKeys.inquiries })
      const previous = queryClient.getQueryData<Inquiry[]>(queryKeys.inquiries)
      queryClient.setQueryData<Inquiry[]>(queryKeys.inquiries, (old) =>
        old?.map((i) =>
          i.id === selected!.id ? { ...i, status, adminNotes: notes } : i,
        ),
      )
      return { previous }
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.dashboard })
      notify('Inquiry updated.')
      setSelected(null)
    },
    onError: (error, _vars, ctx) => {
      if (ctx?.previous) queryClient.setQueryData(queryKeys.inquiries, ctx.previous)
      notify(
        error instanceof ApiClientError ? error.message : 'Could not update inquiry.',
        'error',
      )
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.inquiries })
    },
  })

  const purgeMutation = useMutation({
    mutationFn: () => api.inquiries.purge(730),
    onSuccess: (res) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.inquiries })
      void queryClient.invalidateQueries({ queryKey: queryKeys.dashboard })
      notify(`Purged ${res.deleted} old inquiries (>${res.olderThanDays} days).`)
    },
    onError: (error) =>
      notify(error instanceof ApiClientError ? error.message : 'Could not purge inquiries.', 'error'),
  })

  return (
    <div>
      <AdminPageHeader
        title="Inquiries"
        description="Review booking requests, follow up leads and record notes."
        action={
          <Button
            variant="secondary"
            size="sm"
            loading={purgeMutation.isPending}
            onClick={() => { if (confirm('Delete closed/contacted inquiries older than 24 months? This cannot be undone.')) purgeMutation.mutate() }}
          >
            Purge old data
          </Button>
        }
      />
      {isPending && <Skeleton className="h-80" />}
      {isError && <ErrorState message="Could not load inquiries." onRetry={() => void refetch()} />}
      {inquiries && (
        <>
          <FilterBar
            query={controls.query}
            onQueryChange={controls.setQuery}
            placeholder="Search by name, email or project…"
            status={controls.status}
            onStatusChange={controls.setStatus}
            statuses={[
              { value: 'all', label: 'All' },
              { value: 'new', label: 'New' },
              { value: 'contacted', label: 'Contacted' },
              { value: 'closed', label: 'Closed' },
            ]}
            total={controls.total}
            hasFilters={controls.hasFilters}
            onReset={controls.resetFilters}
            isCustomized={controls.isCustomized}
            pageSize={controls.pageSize}
            onPageSizeChange={controls.setPageSize}
          />
          {controls.total === 0 && (
            <EmptyState
              title="No inquiries found"
              description="Try another status filter or search term."
              action={<MessageSquareText className="size-7 text-paper-100/30" />}
            />
          )}
          {controls.total > 0 && (
            <Card className="overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] text-left text-sm">
                  <thead className="bg-hover-soft text-xs uppercase tracking-wide text-paper-100/70">
                    <tr>
                      <th className="px-5 py-3">Client</th>
                      <th className="px-5 py-3">Project</th>
                      <th className="px-5 py-3">Received</th>
                      <th className="px-5 py-3">Status</th>
                      <th className="px-5 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {controls.pageItems.map((inquiry) => (
                      <tr key={inquiry.id} className="hover:bg-hover-subtle">
                        <td className="px-5 py-4">
                          <p className="font-medium">{inquiry.name}</p>
                          <p className="text-xs text-paper-100/70">
                            {inquiry.email ?? inquiry.phone ?? 'No contact details'}
                          </p>
                        </td>
                        <td className="px-5 py-4 text-paper-100/70">
                          {inquiry.projectType ?? 'General inquiry'}
                        </td>
                        <td className="px-5 py-4 text-paper-100/70">{formatDate(inquiry.createdAt)}</td>
                        <td className="px-5 py-4">
                          <Badge
                            tone={
                              inquiry.status === 'new'
                                ? 'warning'
                                : inquiry.status === 'contacted'
                                  ? 'default'
                                  : 'muted'
                            }
                          >
                            {inquiry.status}
                          </Badge>
                        </td>
                        <td className="px-5 py-4 text-right">
                          <Button
                            variant="ghost"
                            size="sm"
                            aria-label={`View inquiry from ${inquiry.name}`}
                            onClick={() => openInquiry(inquiry)}
                          >
                            <Eye className="size-4" />
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}
          <Pagination
            page={controls.page}
            totalPages={controls.totalPages}
            total={controls.total}
            pageSize={controls.pageSize}
            onPageChange={controls.setPage}
          />
        </>
      )}
      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={`Inquiry from ${selected?.name ?? ''}`}
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setSelected(null)}>
              Close
            </Button>
            <Button loading={updateMutation.isPending} onClick={() => updateMutation.mutate()}>
              Save update
            </Button>
          </>
        }
      >
        {selected && (
          <div className="space-y-6">
            <div className="grid gap-4 rounded-lg border border-line bg-hover-subtle p-4 text-sm sm:grid-cols-2">
              <div>
                <p className="text-paper-100/70">Email</p>
                <p>{selected.email ?? '—'}</p>
              </div>
              <div>
                <p className="text-paper-100/70">Phone</p>
                <p>{selected.phone ?? '—'}</p>
              </div>
              <div>
                <p className="text-paper-100/70">Project type</p>
                <p>{selected.projectType ?? '—'}</p>
              </div>
              <div>
                <p className="text-paper-100/70">Preferred date</p>
                <p>{selected.desiredDate ?? '—'}</p>
              </div>
              <div>
                <p className="text-paper-100/70">Budget</p>
                <p>{selected.budgetRange ?? '—'}</p>
              </div>
              <div>
                <p className="text-paper-100/70">Service</p>
                <p>
                  {services?.find((service) => service.id === selected.serviceId)?.name ??
                    'General inquiry'}
                </p>
              </div>
            </div>
            <div>
              <p className="mb-2 text-sm font-medium">Message</p>
              <p className="whitespace-pre-wrap rounded-lg border border-line bg-hover-subtle p-4 text-sm leading-relaxed text-paper-100/75">
                {selected.message}
              </p>
            </div>
            <div className="grid gap-5 sm:grid-cols-2">
              <FieldWrap label="Status" htmlFor="inquiry-status">
                <Select
                  id="inquiry-status"
                  value={status}
                  onChange={(event) => setStatus(event.target.value as InquiryStatus)}
                >
                  {Array.from(new Set<InquiryStatus>([selected.status, ...allowedTransitions[selected.status]])).map(
                    (option) => (
                      <option key={option} value={option}>
                        {option.charAt(0).toUpperCase() + option.slice(1)}
                      </option>
                    ),
                  )}
                </Select>
              </FieldWrap>
              <div className="flex flex-wrap items-end gap-2">
                {selected.phone && (
                  <a
                    className="mb-1 text-sm text-brand-300 hover:underline"
                    href={`tel:${selected.phone.replace(/\s/g, '')}`}
                  >
                    Call client
                  </a>
                )}
                {selected.email && (
                  <a
                    className="mb-1 text-sm text-brand-300 hover:underline"
                    href={`mailto:${selected.email}`}
                  >
                    Email client
                  </a>
                )}
              </div>
            </div>
            <FieldWrap label="Admin notes" htmlFor="inquiry-notes">
              <Textarea
                id="inquiry-notes"
                rows={4}
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                placeholder="Internal notes — not visible to the public"
              />
            </FieldWrap>
          </div>
        )}
      </Modal>
    </div>
  )
}
