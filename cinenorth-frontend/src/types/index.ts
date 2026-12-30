export type InquiryStatus = 'new' | 'contacted' | 'closed'
export type UserRole = 'admin' | 'actor'
export type VideoFormat = 'hls' | 'mp4' | 'youtube' | 'vimeo'
export type VideoAssetStatus = 'uploading' | 'processing' | 'ready' | 'failed'
export type FilmStatus = 'draft' | 'processing' | 'pending_review' | 'published'

export interface User {
  id: string
  name: string
  email: string
  role: UserRole
  isActive: boolean
  bio?: string | null
  headshot?: string | null
  skills?: string[]
  location?: string | null
  instagramUrl?: string | null
  facebookUrl?: string | null
  youtubeUrl?: string | null
  xUrl?: string | null
}

export interface FilmCredit {
  actorId: string
  actorName: string
  role: string
}

export interface VideoAsset {
  id: string
  ownerId: string
  storageKey: string
  playbackUrl: string
  fileName: string
  mimeType: string
  sizeBytes: number
  format: VideoFormat
  status: VideoAssetStatus
  durationSeconds?: number | null
  createdAt: string
  updatedAt: string
}

export interface Film {
  id: string
  createdBy: string
  title: string
  slug: string
  synopsis: string
  genre: string
  year: number
  durationMinutes?: number | null
  posterUrl?: string | null
  videoAssetId?: string | null
  videoUrl: string
  videoFormat: VideoFormat
  videoStatus: VideoAssetStatus
  trailerUrl?: string | null
  videoProvider?: string | null
  status: FilmStatus
  isPublished: boolean
  isFeatured: boolean
  isShowreel?: boolean
  credits?: FilmCredit[]
  publishedAt?: string | null
  createdAt: string
  updatedAt: string
}

export interface Service {
  id: string
  createdBy?: string | null
  name: string
  slug: string
  description: string
  priceFrom?: number | null
  priceUnit?: string | null
  currency: string
  isActive: boolean
  sortOrder: number
  createdAt: string
  updatedAt: string
}

export interface Testimonial {
  id: string
  createdBy?: string | null
  clientName: string
  clientRole?: string | null
  quote: string
  photoUrl?: string | null
  isPublished: boolean
  sortOrder: number
  createdAt: string
  updatedAt: string
}

export interface Inquiry {
  id: string
  serviceId?: string | null
  name: string
  email?: string | null
  phone?: string | null
  projectType?: string | null
  desiredDate?: string | null
  budgetRange?: string | null
  message: string
  status: InquiryStatus
  adminNotes?: string | null
  createdAt: string
  updatedAt: string
}

export interface SiteSettings {
  id: string
  siteName: string
  tagline?: string | null
  heroVideoUrl?: string | null
  aboutBio?: string | null
  whatsappNumber?: string | null
  phone?: string | null
  email?: string | null
  location?: string | null
  facebookUrl?: string | null
  instagramUrl?: string | null
  youtubeUrl?: string | null
  xUrl?: string | null
  updatedAt: string
}

export interface DashboardStats {
  films: number
  publishedFilms: number
  pendingReview: number
  processingVideos: number
  services: number
  newInquiries: number
}

export interface Paginated<T> {
  items: T[]
  page: number
  limit: number
  total: number
}

export interface ApiSuccess<T> {
  success: true
  data: T
  meta?: Paginated<never> | { page: number; limit: number; total: number }
}

export interface ApiErrorShape {
  success: false
  error: {
    code: string
    message: string
    details?: Array<{ field: string; message: string }>
  }
}

export type ApiResponse<T> = ApiSuccess<T> | ApiErrorShape

export interface AdminUser {
  id: string
  name: string
  email: string
  role: UserRole
  isActive: boolean
  bio: string | null
  location: string | null
  createdAt: string
}

export interface VideoUploadResult {
  assetId: string
  playbackUrl: string
  fileName: string
  mimeType: string
  sizeBytes: number
  format: VideoFormat
  status: VideoAssetStatus
  storageKey: string
}
