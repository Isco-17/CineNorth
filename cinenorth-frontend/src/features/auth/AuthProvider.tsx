import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useLocation, useNavigate } from 'react-router-dom'
import { api, queryKeys } from '../../lib/api'
import { realtime, type RealtimeEvent } from '../../lib/realtime'
import { useToast } from '../../components/ui/Toast'
import type { User } from '../../types'

interface AuthContextValue {
  user: User | null
  isAuthenticated: boolean
  isLoading: boolean
  isRestoring: boolean
  login: (email: string, password: string) => Promise<void>
  register: (input: import('../../lib/schemas').RegisterInput) => Promise<void>
  logout: () => Promise<void>
  setUser: (user: User | null) => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [isRestoring, setIsRestoring] = useState(() =>
    Boolean(sessionStorage.getItem('cinenorth_access_token')),
  )
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const location = useLocation()
  const { notify } = useToast()

  useEffect(() => {
    const token = sessionStorage.getItem('cinenorth_access_token')
    if (!token) {
      realtime.connect(null)
      return
    }
    let active = true
    api.auth
      .me()
      .then((restored) => {
        if (active) {
          setUser(restored)
          const current = sessionStorage.getItem('cinenorth_access_token')
          realtime.connect(current)
        }
      })
      .catch(() => {
        sessionStorage.removeItem('cinenorth_access_token')
        sessionStorage.removeItem('cinenorth_refresh_token')
        realtime.connect(null)
      })
      .finally(() => {
        if (active) setIsRestoring(false)
      })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    let active = true

    const syncRole = async (reason: string) => {
      const fresh = await api.auth.me()
      if (!active) return
      setUser(fresh)
      queryClient.setQueryData(queryKeys.me, fresh)
      if (reason === 'changed') {
        notify(`Your role is now ${fresh.role}`, 'info')
      }
      if (location.pathname.startsWith('/admin') && fresh.role !== 'admin') {
        navigate('/actor', { replace: true })
      } else if (location.pathname.startsWith('/actor') && fresh.role !== 'actor') {
        navigate('/admin', { replace: true })
      }
    }

    const onEvent = (event: RealtimeEvent) => {
      if (event.type === 'connected') {
        const authoritativeRole = event.payload.role
        if (
          authoritativeRole &&
          authoritativeRole !== 'public' &&
          authoritativeRole !== user?.role
        ) {
          void syncRole('changed')
        }
      } else if (event.type === 'user.role_changed') {
        void syncRole('changed')
      } else if (event.type === 'admin.users_changed') {
        void queryClient.invalidateQueries({ queryKey: queryKeys.users })
      } else if (
        event.type === 'inquiry.new' ||
        event.type === 'inquiry.updated' ||
        event.type === 'dashboard.stats_changed'
      ) {
        void queryClient.invalidateQueries({ queryKey: queryKeys.dashboard })
        void queryClient.invalidateQueries({ queryKey: queryKeys.inquiries })
      } else if (event.type === 'film.status_changed' || event.type.startsWith('video.')) {
        void queryClient.invalidateQueries({ queryKey: queryKeys.films })
        void queryClient.invalidateQueries({ queryKey: queryKeys.adminFilms })
        void queryClient.invalidateQueries({ queryKey: queryKeys.showreel })
        void queryClient.invalidateQueries({ queryKey: ['actor', 'films'] })
        void queryClient.invalidateQueries({ queryKey: queryKeys.dashboard })
      } else if (event.type === 'actor.profile_updated') {
        void queryClient.invalidateQueries({ queryKey: queryKeys.actors })
      } else if (event.type === 'actor.followers_changed') {
        const actorId = event.payload.actorId
        if (actorId) {
          void queryClient.invalidateQueries({ queryKey: ['actor', actorId, 'follow-status'] })
          void queryClient.invalidateQueries({ queryKey: ['actor', actorId, 'follower-count'] })
        }
      } else if (event.type === 'settings.updated') {
        void queryClient.invalidateQueries({ queryKey: queryKeys.settings })
      } else if (event.type === 'content.updated') {
        const kind = event.payload.kind
        if (kind === 'service' || kind === undefined) {
          void queryClient.invalidateQueries({ queryKey: queryKeys.services })
        }
        if (kind === 'testimonial' || kind === undefined) {
          void queryClient.invalidateQueries({ queryKey: queryKeys.testimonials })
        }
      }
    }

    const unsubscribe = realtime.subscribe(onEvent)
    return () => {
      active = false
      unsubscribe()
    }
  }, [location.pathname, navigate, notify, queryClient, user?.role])

  const login = useCallback(
    async (email: string, password: string) => {
      setIsLoading(true)
      try {
        const result = await api.auth.login(email, password)
        sessionStorage.setItem('cinenorth_access_token', result.token)
        sessionStorage.setItem('cinenorth_refresh_token', result.refreshToken)
        realtime.connect(result.token)
        setUser(result.user)
        queryClient.setQueryData(queryKeys.me, result.user)
      } finally {
        setIsLoading(false)
      }
    },
    [queryClient],
  )

  const register = useCallback(
    async (input: import('../../lib/schemas').RegisterInput) => {
      setIsLoading(true)
      try {
        const result = await api.auth.register(input)
        sessionStorage.setItem('cinenorth_access_token', result.token)
        sessionStorage.setItem('cinenorth_refresh_token', result.refreshToken)
        realtime.connect(result.token)
        setUser(result.user)
        queryClient.setQueryData(queryKeys.me, result.user)
      } finally {
        setIsLoading(false)
      }
    },
    [queryClient],
  )

  const logout = useCallback(async () => {
    const refreshToken = sessionStorage.getItem('cinenorth_refresh_token') ?? undefined
    await api.auth.logout(refreshToken)
    sessionStorage.removeItem('cinenorth_access_token')
    sessionStorage.removeItem('cinenorth_refresh_token')
    setUser(null)
    realtime.connect(null)
    queryClient.removeQueries({ queryKey: ['admin'] })
    queryClient.clear()
  }, [queryClient])

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isLoading,
      isRestoring,
      login,
      register,
      logout,
      setUser,
    }),
    [user, isLoading, isRestoring, login, register, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within AuthProvider')
  return context
}
