import axios, { AxiosError, type AxiosInstance, type AxiosRequestConfig } from 'axios'
import type {
  AdminUser,
  DashboardStats,
  Film,
  Inquiry,
  Paginated,
  Service,
  SiteSettings,
  Testimonial,
  User,
  UserRole,
  VideoAsset,
  VideoUploadResult,
} from '../types'
import { mockEmit, realtime } from './realtime'
import type {
  FilmInput,
  InquiryInput,
  RegisterInput,
  ServiceInput,
  SettingsInput,
  TestimonialInput,
} from './schemas'
import {
  mockFilms,
  mockInquiries,
  mockServices,
  mockSettings,
  mockTestimonials,
  mockUser,
  mockVideoAssets,
  mockActorUser,
} from './mockData'

const API_URL = import.meta.env.VITE_API_URL ?? (import.meta.env.DEV ? 'http://localhost:4001/api/v1' : '/api/v1')
const useMocks = import.meta.env.DEV && !import.meta.env.VITE_API_URL

const http: AxiosInstance = axios.create({
  baseURL: API_URL,
  timeout: 12000,
  headers: { 'Content-Type': 'application/json' },
})

http.interceptors.request.use((config) => {
  const token = sessionStorage.getItem('cinenorth_access_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

let refreshPromise: Promise<string> | null = null

async function doRefresh(): Promise<string> {
  const raw = sessionStorage.getItem('cinenorth_refresh_token')
  if (!raw) throw new Error('No refresh token')
  const response = await http.post<{
    success: boolean
    data?: { token: string; refreshToken: string }
  }>('/auth/refresh', { refreshToken: raw })
  if (!response.data.success || !response.data.data) throw new Error('Refresh failed')
  const { token, refreshToken } = response.data.data
  sessionStorage.setItem('cinenorth_access_token', token)
  sessionStorage.setItem('cinenorth_refresh_token', refreshToken)
  realtime.connect(token)
  return token
}

http.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as (typeof error.config & { _retry?: boolean }) | undefined
    const url = original?.url ?? ''
    const isAuthEndpoint = url.includes('/auth/login') || url.includes('/auth/register') || url.includes('/auth/refresh')
    if (error.response?.status === 401 && original && !original._retry && !isAuthEndpoint) {
      original._retry = true
      try {
        if (!refreshPromise) refreshPromise = doRefresh().finally(() => { refreshPromise = null })
        const newToken = await refreshPromise
        original.headers = original.headers ?? {}
        original.headers.Authorization = `Bearer ${newToken}`
        return http.request(original)
      } catch {
        sessionStorage.removeItem('cinenorth_access_token')
        sessionStorage.removeItem('cinenorth_refresh_token')
      }
    }
    return Promise.reject(error)
  },
)

export class ApiClientError extends Error {
  code: string
  details?: Array<{ field: string; message: string }>
  status?: number

  constructor(
    message: string,
    code = 'UNKNOWN_ERROR',
    status?: number,
    details?: Array<{ field: string; message: string }>,
  ) {
    super(message)
    this.name = 'ApiClientError'
    this.code = code
    this.status = status
    this.details = details
  }
}

export type UploadOptions = {
  onProgress?: (percent: number) => void
  signal?: AbortSignal
}

async function request<T>(
  config: AxiosRequestConfig & { onProgress?: UploadOptions['onProgress'] },
): Promise<T> {
  const { onProgress, ...axiosConfig } = config
  try {
    const response = await http.request<{
      success: boolean
      data?: T
      meta?: { page: number; limit: number; total: number }
      error?: { code: string; message: string; details?: Array<{ field: string; message: string }> }
    }>({
      ...axiosConfig,
      ...(onProgress
        ? {
            onUploadProgress: (event) => {
              if (event.total) {
                onProgress(Math.min(100, Math.round((event.loaded * 100) / event.total)))
              }
            },
          }
        : {}),
    })
    const payload = response.data
    if (!payload.success || payload.data === undefined) {
      throw new ApiClientError(
        payload.error?.message ?? 'Something went wrong',
        payload.error?.code ?? 'UNKNOWN_ERROR',
        response.status,
        payload.error?.details,
      )
    }
    // Merge meta into data for paginated responses
    if (payload.meta && typeof payload.data === 'object' && payload.data !== null) {
      if (Array.isArray(payload.data)) {
        return { items: payload.data, ...payload.meta } as T
      }
      return { ...(payload.data as object), ...payload.meta } as T
    }
    return payload.data
  } catch (error) {
    if (error instanceof ApiClientError) throw error
    if (error instanceof AxiosError) {
      if (error.code === 'ERR_CANCELED') {
        throw new ApiClientError('Upload cancelled.', 'UPLOAD_CANCELLED')
      }
      const body = error.response?.data
      if (body && typeof body === 'object' && 'error' in body) {
        const apiError = body.error as {
          code?: string
          message?: string
          details?: Array<{ field: string; message: string }>
        }
        throw new ApiClientError(
          apiError.message ?? error.message,
          apiError.code ?? 'REQUEST_FAILED',
          error.response?.status,
          apiError.details,
        )
      }
      throw new ApiClientError(error.message, 'NETWORK_ERROR', error.response?.status)
    }
    throw new ApiClientError('Something went wrong', 'UNKNOWN_ERROR')
  }
}

const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T
const delay = (ms = 180) => new Promise((resolve) => setTimeout(resolve, ms))
async function simulateUpload(options?: UploadOptions, durationMs = 400): Promise<void> {
  if (options?.signal?.aborted) throw new ApiClientError('Upload cancelled.', 'UPLOAD_CANCELLED')
  for (let step = 25; step <= 100; step += 25) {
    await delay(durationMs / 4)
    if (options?.signal?.aborted) throw new ApiClientError('Upload cancelled.', 'UPLOAD_CANCELLED')
    options?.onProgress?.(step)
  }
}
const makeId = () => `id-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`

function mockPaginated<T>(items: T[], page: number, limit: number): Paginated<T> {
  const start = (page - 1) * limit
  return { items: items.slice(start, start + limit), page, limit, total: items.length }
}

let filmsDb = clone(mockFilms)
let videoAssetsDb = clone(mockVideoAssets)
let servicesDb = clone(mockServices)
let usersDb: User[] = clone([mockUser, mockActorUser])
let testimonialsDb = clone(mockTestimonials)
let inquiriesDb = clone(mockInquiries)
let settingsDb = clone(mockSettings)
let authenticated = false
let followsDb: Set<string> = new Set()
  // key = `${followerId}:${actorId}`

function findOrThrow<T>(items: T[], id: string, label: string): T {
  const item = items.find((record) => (record as { id: string }).id === id)
  if (!item) throw new ApiClientError(`${label} not found`, 'NOT_FOUND', 404)
  return item
}

export const api = {
  auth: {
    async login(email: string, password: string): Promise<{ user: User; token: string; refreshToken: string }> {
      if (useMocks) {
        await delay()
        if (!email || !password)
          throw new ApiClientError('Email and password are required', 'VALIDATION_ERROR', 400)
        const found = usersDb.find((u) => u.email === email)
        if (!found || password.length < 6) {
          throw new ApiClientError('Invalid email or password', 'INVALID_CREDENTIALS', 401)
        }
        if (!found.isActive)
          throw new ApiClientError('Account is disabled', 'ACCOUNT_DISABLED', 403)
        authenticated = true
        return { user: clone(found), token: `mock-token-${found.id}`, refreshToken: `mock-refresh-${found.id}` }
      }
      return request({ method: 'POST', url: '/auth/login', data: { email, password } })
    },
    async register(input: RegisterInput): Promise<{ user: User; token: string; refreshToken: string }> {
      if (useMocks) {
        await delay()
        if (usersDb.some((u) => u.email === input.email))
          throw new ApiClientError('Email already in use', 'EMAIL_TAKEN', 409)
        const user: User = {
          id: makeId(),
          name: input.name,
          email: input.email,
          role: 'actor',
          isActive: true,
          bio: null,
          headshot: null,
          skills: [],
          location: null,
        }
        usersDb = [...usersDb, user]
        authenticated = true
        return { user: clone(user), token: `mock-token-${user.id}`, refreshToken: `mock-refresh-${user.id}` }
      }
      return request({ method: 'POST', url: '/auth/register', data: input })
    },
    async me(): Promise<User> {
      if (useMocks) {
        await delay(80)
        const token = sessionStorage.getItem('cinenorth_access_token')
        const hasSession = authenticated || Boolean(token)
        if (!hasSession) throw new ApiClientError('Session expired', 'UNAUTHORIZED', 401)
        authenticated = true
        // derive user id from token format mock-token-{id}
        const id = token?.replace('mock-token-', '')
        const found = id ? usersDb.find((u) => u.id === id) : null
        return clone(found ?? mockUser)
      }
      return request({ method: 'GET', url: '/auth/me' })
    },
    async logout(refreshToken?: string): Promise<void> {
      if (useMocks) {
        authenticated = false
        return
      }
      await request({ method: 'POST', url: '/auth/logout', data: { refreshToken } })
    },
  },
  films: {
    async listPublic(
      params: {
        q?: string
        genre?: string
        year?: number | string
        page?: number
        limit?: number
      } = {},
    ): Promise<Paginated<Film>> {
      if (useMocks) {
        await delay()
        const q = (params.q ?? '').toLowerCase().trim()
        const items = filmsDb
          .filter((film) => film.isPublished)
          .filter((film) => !q || film.title.toLowerCase().includes(q))
          .filter((film) => !params.genre || film.genre === params.genre)
          .filter((film) => !params.year || film.year === Number(params.year))
          .sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured) || b.year - a.year)
        return mockPaginated(clone(items), params.page ?? 1, params.limit ?? 12)
      }
      return request({ method: 'GET', url: '/films', params })
    },
    async getBySlug(slug: string): Promise<Film> {
      if (useMocks) {
        await delay()
        const film = filmsDb.find((item) => item.slug === slug && item.isPublished)
        if (!film) throw new ApiClientError('Film not found', 'NOT_FOUND', 404)
        return clone(film)
      }
      return request({ method: 'GET', url: `/films/${slug}` })
    },
    async listAll(): Promise<Film[]> {
      if (useMocks) {
        await delay()
        return clone(filmsDb)
      }
      return request({ method: 'GET', url: '/admin/films' })
    },
    async get(id: string): Promise<Film> {
      if (useMocks) {
        await delay()
        return clone(findOrThrow(filmsDb, id, 'Film'))
      }
      return request({ method: 'GET', url: `/admin/films/${id}` })
    },
    async create(input: FilmInput): Promise<Film> {
      if (useMocks) {
        await delay()
        const now = new Date().toISOString()
        const asset = videoAssetsDb.find((a) => a.id === input.videoAssetId)
        const film: Film = {
          ...input,
          id: makeId(),
          createdBy: mockUser.id,
          posterUrl: input.posterUrl ?? null,
          durationMinutes: input.durationMinutes ?? null,
          trailerUrl: input.trailerUrl ?? null,
          videoProvider: input.videoProvider ?? null,
          videoAssetId: input.trailerUrl ? null : (input.videoAssetId ?? null),
          videoUrl: (input.trailerUrl || input.videoUrl || '') as string,
          videoFormat: (input.trailerUrl ? (input.videoProvider ?? 'youtube') : (input.videoFormat ?? 'mp4')) as Film['videoFormat'],
          videoStatus: (asset?.status ?? 'ready') as Film['videoStatus'],
          status: input.isPublished ? 'published' : 'draft',
          publishedAt: input.isPublished ? now : null,
          createdAt: now,
          updatedAt: now,
        }
        filmsDb = [film, ...filmsDb]
        mockEmit({ type: 'film.status_changed', payload: { id: film.id, status: film.status } })
        mockEmit({ type: 'dashboard.stats_changed', payload: {} })
        return clone(film)
      }
      return request({ method: 'POST', url: '/admin/films', data: input })
    },
    async update(id: string, input: FilmInput): Promise<Film> {
      if (useMocks) {
        await delay()
        const existing = findOrThrow(filmsDb, id, 'Film')
        const asset = videoAssetsDb.find((a) => a.id === input.videoAssetId)
        const updated: Film = {
          ...existing,
          ...input,
          posterUrl: input.posterUrl ?? null,
          durationMinutes: input.durationMinutes ?? null,
          trailerUrl: input.trailerUrl ?? null,
          videoProvider: input.videoProvider ?? null,
          videoAssetId: input.trailerUrl ? null : (input.videoAssetId ?? existing.videoAssetId),
          videoUrl: (input.trailerUrl || input.videoUrl || existing.videoUrl) as string,
          videoFormat: (input.trailerUrl ? (input.videoProvider ?? 'youtube') : (input.videoFormat ?? existing.videoFormat)) as Film['videoFormat'],
          videoStatus: (asset?.status ?? existing.videoStatus) as Film['videoStatus'],
          status: input.isPublished
            ? 'published'
            : existing.status === 'published'
              ? 'draft'
              : existing.status,
          publishedAt: input.isPublished
            ? (existing.publishedAt ?? new Date().toISOString())
            : null,
          updatedAt: new Date().toISOString(),
        }
        filmsDb = filmsDb.map((film) => (film.id === id ? updated : film))
        mockEmit({ type: 'film.status_changed', payload: { id, status: updated.status } })
        mockEmit({ type: 'dashboard.stats_changed', payload: {} })
        return clone(updated)
      }
      return request({ method: 'PUT', url: `/admin/films/${id}`, data: input })
    },
    async remove(id: string): Promise<void> {
      if (useMocks) {
        await delay()
        findOrThrow(filmsDb, id, 'Film')
        filmsDb = filmsDb.filter((film) => film.id !== id)
        mockEmit({ type: 'film.status_changed', payload: { id, deleted: true } })
        mockEmit({ type: 'dashboard.stats_changed', payload: {} })
        return
      }
      await request({ method: 'DELETE', url: `/admin/films/${id}` })
    },
  },
  actors: {
    async list(): Promise<User[]> {
      if (useMocks) {
        await delay()
        return clone(usersDb.filter((u) => u.isActive))
      }
      return request({ method: 'GET', url: '/actors' })
    },
    async get(id: string): Promise<User> {
      if (useMocks) {
        await delay()
        return clone(findOrThrow(usersDb, id, 'Actor'))
      }
      return request({ method: 'GET', url: `/actors/${id}` })
    },
    async updateProfile(id: string, input: Partial<Pick<User, 'bio' | 'headshot' | 'skills' | 'location' | 'instagramUrl' | 'facebookUrl' | 'youtubeUrl' | 'xUrl' | 'name'>>): Promise<User> {
      if (useMocks) {
        await delay()
        const existing = findOrThrow(usersDb, id, 'Actor')
        const updated: User = { ...existing, ...input }
        usersDb = usersDb.map((u) => (u.id === id ? updated : u))
        return clone(updated)
      }
      return request({ method: 'PATCH', url: `/actors/${id}`, data: input })
    },
    async filmsByActor(actorId: string): Promise<Film[]> {
      if (useMocks) {
        await delay()
        return clone(
          filmsDb.filter(
            (f) =>
              f.isPublished &&
              (f.createdBy === actorId ||
                f.credits?.some((c) => c.actorId === actorId)),
          ),
        )
      }
      return request({ method: 'GET', url: `/actors/${actorId}/films` })
    },
    async follow(actorId: string, followerId: string): Promise<{ following: boolean; count: number }> {
      if (useMocks) {
        await delay(80)
        followsDb.add(`${followerId}:${actorId}`)
        const count = [...followsDb].filter((k) => k.endsWith(`:${actorId}`)).length
        mockEmit({ type: 'actor.followers_changed', payload: { actorId, followerId, count } })
        return { following: true, count }
      }
      return request({ method: 'POST', url: `/actors/${actorId}/follow` })
    },
    async unfollow(actorId: string, followerId: string): Promise<{ following: boolean; count: number }> {
      if (useMocks) {
        await delay(80)
        followsDb.delete(`${followerId}:${actorId}`)
        const count = [...followsDb].filter((k) => k.endsWith(`:${actorId}`)).length
        mockEmit({ type: 'actor.followers_changed', payload: { actorId, followerId, count } })
        return { following: false, count }
      }
      return request({ method: 'DELETE', url: `/actors/${actorId}/follow` })
    },
    async followStatus(actorId: string): Promise<{ following: boolean }> {
      if (useMocks) {
        await delay(60)
        return { following: followsDb.has(`${mockUser.id}:${actorId}`) }
      }
      return request({ method: 'GET', url: `/actors/${actorId}/follow-status` })
    },
    async followerCount(actorId: string): Promise<{ count: number }> {
      if (useMocks) {
        await delay(60)
        return { count: [...followsDb].filter((k) => k.endsWith(`:${actorId}`)).length }
      }
      return request({ method: 'GET', url: `/actors/${actorId}/follower-count` })
    },
    isFollowing(actorId: string, followerId: string): boolean {
      return followsDb.has(`${followerId}:${actorId}`)
    },
  },
  showreel: {
    async list(): Promise<Film[]> {
      if (useMocks) {
        await delay()
        return clone(filmsDb.filter((f) => f.isPublished && f.isShowreel))
      }
      return request({ method: 'GET', url: '/showreel' })
    },
  },
  services: {
    async listPublic(): Promise<Service[]> {
      if (useMocks) {
        await delay()
        return clone(
          servicesDb
            .filter((service) => service.isActive)
            .sort((a, b) => a.sortOrder - b.sortOrder),
        )
      }
      return request({ method: 'GET', url: '/services' })
    },
    async listAll(): Promise<Service[]> {
      if (useMocks) {
        await delay()
        return clone(servicesDb)
      }
      return request({ method: 'GET', url: '/admin/services' })
    },
    async get(id: string): Promise<Service> {
      if (useMocks) {
        await delay()
        return clone(findOrThrow(servicesDb, id, 'Service'))
      }
      return request({ method: 'GET', url: `/admin/services/${id}` })
    },
    async create(input: ServiceInput): Promise<Service> {
      if (useMocks) {
        await delay()
        const now = new Date().toISOString()
        const service: Service = {
          ...input,
          id: makeId(),
          createdBy: mockUser.id,
          priceFrom: input.priceFrom ?? null,
          priceUnit: input.priceUnit || null,
          createdAt: now,
          updatedAt: now,
        }
        servicesDb = [...servicesDb, service]
        mockEmit({ type: 'content.updated', payload: { kind: 'service', id: service.id, action: 'created' } })
        return clone(service)
      }
      return request({ method: 'POST', url: '/admin/services', data: input })
    },
    async update(id: string, input: ServiceInput): Promise<Service> {
      if (useMocks) {
        await delay()
        const existing = findOrThrow(servicesDb, id, 'Service')
        const updated: Service = {
          ...existing,
          ...input,
          priceFrom: input.priceFrom ?? null,
          priceUnit: input.priceUnit || null,
          updatedAt: new Date().toISOString(),
        }
        servicesDb = servicesDb.map((service) => (service.id === id ? updated : service))
        mockEmit({ type: 'content.updated', payload: { kind: 'service', id, action: 'updated' } })
        return clone(updated)
      }
      return request({ method: 'PUT', url: `/admin/services/${id}`, data: input })
    },
    async remove(id: string): Promise<void> {
      if (useMocks) {
        await delay()
        findOrThrow(servicesDb, id, 'Service')
        servicesDb = servicesDb.filter((service) => service.id !== id)
        inquiriesDb = inquiriesDb.map((inquiry) =>
          inquiry.serviceId === id ? { ...inquiry, serviceId: null } : inquiry,
        )
        mockEmit({ type: 'content.updated', payload: { kind: 'service', id, action: 'deleted' } })
        return
      }
      await request({ method: 'DELETE', url: `/admin/services/${id}` })
    },
  },
  testimonials: {
    async listPublic(): Promise<Testimonial[]> {
      if (useMocks) {
        await delay()
        return clone(
          testimonialsDb
            .filter((item) => item.isPublished)
            .sort((a, b) => a.sortOrder - b.sortOrder),
        )
      }
      return request({ method: 'GET', url: '/testimonials' })
    },
    async listAll(): Promise<Testimonial[]> {
      if (useMocks) {
        await delay()
        return clone(testimonialsDb)
      }
      return request({ method: 'GET', url: '/admin/testimonials' })
    },
    async get(id: string): Promise<Testimonial> {
      if (useMocks) {
        await delay()
        return clone(findOrThrow(testimonialsDb, id, 'Testimonial'))
      }
      return request({ method: 'GET', url: `/admin/testimonials/${id}` })
    },
    async create(input: TestimonialInput): Promise<Testimonial> {
      if (useMocks) {
        await delay()
        const now = new Date().toISOString()
        const testimonial: Testimonial = {
          ...input,
          id: makeId(),
          createdBy: mockUser.id,
          clientRole: input.clientRole || null,
          photoUrl: input.photoUrl || null,
          createdAt: now,
          updatedAt: now,
        }
        testimonialsDb = [...testimonialsDb, testimonial]
        mockEmit({ type: 'content.updated', payload: { kind: 'testimonial', id: testimonial.id, action: 'created' } })
        return clone(testimonial)
      }
      return request({ method: 'POST', url: '/admin/testimonials', data: input })
    },
    async update(id: string, input: TestimonialInput): Promise<Testimonial> {
      if (useMocks) {
        await delay()
        const existing = findOrThrow(testimonialsDb, id, 'Testimonial')
        const updated: Testimonial = {
          ...existing,
          ...input,
          clientRole: input.clientRole || null,
          photoUrl: input.photoUrl || null,
          updatedAt: new Date().toISOString(),
        }
        testimonialsDb = testimonialsDb.map((item) => (item.id === id ? updated : item))
        mockEmit({ type: 'content.updated', payload: { kind: 'testimonial', id, action: 'updated' } })
        return clone(updated)
      }
      return request({ method: 'PUT', url: `/admin/testimonials/${id}`, data: input })
    },
    async remove(id: string): Promise<void> {
      if (useMocks) {
        await delay()
        findOrThrow(testimonialsDb, id, 'Testimonial')
        testimonialsDb = testimonialsDb.filter((item) => item.id !== id)
        mockEmit({ type: 'content.updated', payload: { kind: 'testimonial', id, action: 'deleted' } })
        return
      }
      await request({ method: 'DELETE', url: `/admin/testimonials/${id}` })
    },
  },
  inquiries: {
    async submit(input: InquiryInput): Promise<Inquiry> {
      if (useMocks) {
        await delay()
        if (input.website) throw new ApiClientError('Spam detected', 'SPAM_REJECTED', 400)
        const now = new Date().toISOString()
        const inquiry: Inquiry = {
          ...input,
          id: makeId(),
          email: input.email || null,
          phone: input.phone || null,
          projectType: input.projectType || null,
          desiredDate: input.desiredDate || null,
          budgetRange: input.budgetRange || null,
          status: 'new',
          adminNotes: null,
          createdAt: now,
          updatedAt: now,
        }
        inquiriesDb = [inquiry, ...inquiriesDb]
        mockEmit({ type: 'inquiry.new', payload: { id: inquiry.id, name: inquiry.name } })
        mockEmit({ type: 'dashboard.stats_changed', payload: {} })
        return clone(inquiry)
      }
      return request({ method: 'POST', url: '/inquiries', data: input })
    },
    async listAll(): Promise<Inquiry[]> {
      if (useMocks) {
        await delay()
        return clone(inquiriesDb.sort((a, b) => b.createdAt.localeCompare(a.createdAt)))
      }
      return request({ method: 'GET', url: '/admin/inquiries' })
    },
    async get(id: string): Promise<Inquiry> {
      if (useMocks) {
        await delay()
        return clone(findOrThrow(inquiriesDb, id, 'Inquiry'))
      }
      return request({ method: 'GET', url: `/admin/inquiries/${id}` })
    },
    async update(
      id: string,
      patch: { status: Inquiry['status']; adminNotes?: string },
    ): Promise<Inquiry> {
      if (useMocks) {
        await delay()
        const existing = findOrThrow(inquiriesDb, id, 'Inquiry')
        const updated: Inquiry = {
          ...existing,
          ...patch,
          adminNotes: patch.adminNotes ?? existing.adminNotes,
          updatedAt: new Date().toISOString(),
        }
        inquiriesDb = inquiriesDb.map((item) => (item.id === id ? updated : item))
        mockEmit({ type: 'dashboard.stats_changed', payload: {} })
        return clone(updated)
      }
      return request({ method: 'PATCH', url: `/admin/inquiries/${id}`, data: patch })
    },
    async purge(olderThanDays = 730): Promise<{ deleted: number; olderThanDays: number }> {
      if (useMocks) {
        await delay()
        const cutoff = Date.now() - olderThanDays * 24 * 60 * 60 * 1000
        const before = inquiriesDb.length
        inquiriesDb = inquiriesDb.filter(
          (i) => !(new Date(i.createdAt).getTime() < cutoff && i.status !== 'new'),
        )
        mockEmit({ type: 'dashboard.stats_changed', payload: {} })
        return { deleted: before - inquiriesDb.length, olderThanDays }
      }
      return request({ method: 'POST', url: '/admin/inquiries/purge', data: { olderThanDays } })
    },
  },
  settings: {
    async getPublic(): Promise<SiteSettings> {
      if (useMocks) {
        await delay()
        return clone(settingsDb)
      }
      return request({ method: 'GET', url: '/settings' })
    },
    async update(input: SettingsInput): Promise<SiteSettings> {
      if (useMocks) {
        await delay()
        settingsDb = {
          ...settingsDb,
          ...input,
          tagline: input.tagline || null,
          heroVideoUrl: input.heroVideoUrl || null,
          aboutBio: input.aboutBio || null,
          whatsappNumber: input.whatsappNumber || null,
          phone: input.phone || null,
          email: input.email || null,
          location: input.location || null,
          facebookUrl: input.facebookUrl || null,
          instagramUrl: input.instagramUrl || null,
          youtubeUrl: input.youtubeUrl || null,
          xUrl: input.xUrl || null,
          updatedAt: new Date().toISOString(),
        }
        mockEmit({ type: 'settings.updated', payload: { id: settingsDb.id } })
        return clone(settingsDb)
      }
      return request({ method: 'PUT', url: '/admin/settings', data: input })
    },
  },
  dashboard: {
    async stats(): Promise<DashboardStats> {
      if (useMocks) {
        await delay()
        return {
          films: filmsDb.length,
          publishedFilms: filmsDb.filter((film) => film.isPublished).length,
          pendingReview: filmsDb.filter((film) => film.status === 'pending_review').length,
          processingVideos: videoAssetsDb.filter((a) => a.status === 'processing').length,
          services: servicesDb.length,
          newInquiries: inquiriesDb.filter((inquiry) => inquiry.status === 'new').length,
        }
      }
      return request({ method: 'GET', url: '/admin/dashboard' })
    },
  },
  uploads: {
    async image(
      file: File,
      options?: UploadOptions,
    ): Promise<{ url: string }> {
      if (useMocks) {
        await simulateUpload(options)
        return { url: URL.createObjectURL(file) }
      }
      const form = new FormData()
      form.append('image', file)
      return request({
        method: 'POST',
        url: '/admin/uploads/image',
        data: form,
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 0,
        signal: options?.signal,
        onProgress: options?.onProgress,
      })
    },
    async video(file: File, options?: UploadOptions): Promise<VideoUploadResult> {
      if (useMocks) {
        await simulateUpload(options, 600)
        const now = new Date().toISOString()
        const isHls = file.name.endsWith('.m3u8') || file.type.includes('mpegurl')
        const asset: VideoAsset = {
          id: makeId(),
          ownerId: mockUser.id,
          storageKey: `films/${file.name}`,
          playbackUrl: URL.createObjectURL(file),
          fileName: file.name,
          mimeType: file.type,
          sizeBytes: file.size,
          format: isHls ? 'hls' : 'mp4',
          status: 'ready',
          durationSeconds: null,
          createdAt: now,
          updatedAt: now,
        }
        videoAssetsDb = [...videoAssetsDb, asset]
        return {
          assetId: asset.id,
          playbackUrl: asset.playbackUrl,
          fileName: asset.fileName,
          mimeType: asset.mimeType,
          sizeBytes: asset.sizeBytes,
          format: asset.format,
          status: asset.status,
          storageKey: asset.storageKey,
        }
      }
      const form = new FormData()
      form.append('video', file)
      return request({
        method: 'POST',
        url: '/admin/uploads/video',
        data: form,
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 0,
        signal: options?.signal,
        onProgress: options?.onProgress,
      })
    },
  },
  users: {
    async list(): Promise<AdminUser[]> {
      if (useMocks) {
        await delay()
        return clone(usersDb) as AdminUser[]
      }
      return request({ method: 'GET', url: '/admin/users' })
    },
    async updateRole(id: string, role: UserRole): Promise<AdminUser> {
      if (useMocks) {
        await delay()
        const found = findOrThrow(usersDb, id, 'User')
        if (found.role === 'admin' && role === 'actor') {
          const admins = usersDb.filter((u) => u.role === 'admin')
          if (admins.length <= 1) {
            throw new ApiClientError('At least one admin is required', 'CONFLICT', 409)
          }
        }
        found.role = role
        mockEmit({ type: 'user.role_changed', payload: { userId: id, role, name: found.name } })
        mockEmit({ type: 'admin.users_changed', payload: { userId: id, role } })
        return clone(found) as AdminUser
      }
      return request({ method: 'PATCH', url: `/admin/users/${id}/role`, data: { role } })
    },
  },
  health: async (): Promise<{ status: string; timestamp: string }> => {
    if (useMocks) return { status: 'ok', timestamp: new Date().toISOString() }
    return request({ method: 'GET', url: '/health' })
  },
}

export const queryKeys = {
  films: ['films'] as const,
  film: (slug: string) => ['films', slug] as const,
  adminFilms: ['admin', 'films'] as const,
  adminFilm: (id: string) => ['admin', 'films', id] as const,
  actorFilms: (userId: string) => ['actor', 'films', userId] as const,
  services: ['services'] as const,
  testimonials: ['testimonials'] as const,
  inquiries: ['admin', 'inquiries'] as const,
  settings: ['settings'] as const,
  dashboard: ['admin', 'dashboard'] as const,
  me: ['auth', 'me'] as const,
  actors: ['actors'] as const,
  actor: (id: string) => ['actors', id] as const,
  actorFilmsByActor: (id: string) => ['actors', id, 'films'] as const,
  showreel: ['showreel'] as const,
  users: ['admin', 'users'] as const,
}

export const isUsingMocks = useMocks
