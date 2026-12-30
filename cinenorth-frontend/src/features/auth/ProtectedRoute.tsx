import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from './AuthProvider'
import { Skeleton } from '../../components/ui/Card'
import type { UserRole } from '../../types'

export function ProtectedRoute({ role }: { role?: UserRole }) {
  const { isAuthenticated, isRestoring, user } = useAuth()
  const location = useLocation()

  if (isRestoring) {
    return (
      <div className="grid min-h-screen place-items-center">
        <Skeleton className="h-10 w-48" />
      </div>
    )
  }

  if (!isAuthenticated) return <Navigate to="/login" replace state={{ from: location.pathname }} />

  if (role && user?.role !== role) {
    const home = user?.role === 'admin' ? '/admin' : '/actor'
    return <Navigate to={home} replace />
  }

  return <Outlet />
}
