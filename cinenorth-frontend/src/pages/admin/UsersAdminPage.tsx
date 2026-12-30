import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ShieldCheck, Users } from 'lucide-react'
import { api, ApiClientError, queryKeys } from '../../lib/api'
import { useAuth } from '../../features/auth/AuthProvider'
import { useToast } from '../../components/ui/Toast'
import { Badge, Card, Skeleton } from '../../components/ui/Card'
import { ErrorState } from '../../components/ui/States'
import { Select } from '../../components/ui/Field'
import { FilterBar } from '../../components/ui/FilterBar'
import { Pagination } from '../../components/ui/Pagination'
import { useListControls } from '../../lib/useListControls'
import { AdminPageHeader } from './AdminPageHeader'
import type { AdminUser, UserRole } from '../../types'

function matchUser(user: AdminUser, query: string, status: string): boolean {
  const q = query.toLowerCase()
  const matchesQuery =
    !q || user.name.toLowerCase().includes(q) || user.email.toLowerCase().includes(q)
  const matchesStatus = status === 'all' || user.role === status
  return matchesQuery && matchesStatus
}

export function UsersAdminPage() {
  const { user: currentUser } = useAuth()
  const { notify } = useToast()
  const queryClient = useQueryClient()

  const {
    data: users,
    isPending,
    isError,
    refetch,
  } = useQuery({
    queryKey: queryKeys.users,
    queryFn: api.users.list,
  })

  const controls = useListControls({
    storageKey: 'users',
    items: users ?? [],
    matches: matchUser,
    defaultStatus: 'all',
    defaultPageSize: 8,
  })

  const mutation = useMutation({
    mutationFn: ({ id, role }: { id: string; role: UserRole }) => api.users.updateRole(id, role),
    onMutate: async ({ id, role }) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.users })
      const previous = queryClient.getQueryData<AdminUser[]>(queryKeys.users)
      queryClient.setQueryData<AdminUser[]>(queryKeys.users, (old) =>
        old?.map((u) => (u.id === id ? { ...u, role } : u)),
      )
      return { previous }
    },
    onSuccess: (updated) => {
      notify(`${updated.name} is now ${updated.role}`, 'success')
    },
    onError: (error, _vars, ctx) => {
      if (ctx?.previous) queryClient.setQueryData(queryKeys.users, ctx.previous)
      notify(
        error instanceof ApiClientError ? error.message : 'Could not update role.',
        'error',
      )
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.users })
    },
  })

  return (
    <div>
      <AdminPageHeader
        title="User Roles"
        description="Assign admin or actor access. Changes take effect immediately in connected sessions."
      />
      {isPending && <Skeleton className="h-64" />}
      {isError && (
        <ErrorState message="Could not load users." onRetry={() => void refetch()} />
      )}
      {users && (
        <>
          <FilterBar
            query={controls.query}
            onQueryChange={controls.setQuery}
            placeholder="Search by name or email…"
            status={controls.status}
            onStatusChange={controls.setStatus}
            statuses={[
              { value: 'all', label: 'All' },
              { value: 'admin', label: 'Admin' },
              { value: 'actor', label: 'Actor' },
            ]}
            total={controls.total}
            hasFilters={controls.hasFilters}
            onReset={controls.resetFilters}
            isCustomized={controls.isCustomized}
            pageSize={controls.pageSize}
            onPageSizeChange={controls.setPageSize}
          />
          <Card className="overflow-hidden">
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <p className="text-sm text-paper-100/70">{controls.total} users</p>
              <Badge tone="default">
                <ShieldCheck className="mr-1.5 size-3.5" />
                Live role sync
              </Badge>
            </div>
            <div className="divide-y divide-line">
              {controls.pageItems.map((person) => {
                const isSelf = person.id === currentUser?.id
                return (
                  <div
                    key={person.id}
                    className="flex flex-wrap items-center justify-between gap-4 px-5 py-4"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="grid size-10 shrink-0 place-items-center rounded-full bg-hover text-brand-300">
                        <Users className="size-5" />
                      </div>
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-medium">{person.name}</p>
                          {isSelf && <Badge tone="muted">You</Badge>}
                          {!person.isActive && <Badge tone="warning">Disabled</Badge>}
                        </div>
                        <p className="truncate text-sm text-paper-100/70">{person.email}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <label className="sr-only" htmlFor={`role-${person.id}`}>
                        Role for {person.name}
                      </label>
                      <Select
                        id={`role-${person.id}`}
                        className="w-36"
                        value={person.role}
                        disabled={mutation.isPending}
                        onChange={(event) =>
                          mutation.mutate({ id: person.id, role: event.target.value as UserRole })
                        }
                      >
                        <option value="actor">actor</option>
                        <option value="admin">admin</option>
                      </Select>
                    </div>
                  </div>
                )
              })}
              {controls.pageItems.length === 0 && (
                <p className="px-5 py-8 text-center text-sm text-paper-100/70">No users match your search.</p>
              )}
            </div>
          </Card>
          <Pagination
            page={controls.page}
            totalPages={controls.totalPages}
            total={controls.total}
            pageSize={controls.pageSize}
            onPageChange={controls.setPage}
          />
        </>
      )}
    </div>
  )
}
