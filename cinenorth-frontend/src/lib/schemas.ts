import { z } from 'zod'

export const emailSchema = z.email('Enter a valid email address').max(255)
export const phoneSchema = z
  .string()
  .trim()
  .min(7, 'Enter a valid phone number')
  .max(20, 'Phone number is too long')
  .regex(/^\+?[\d\s()-]+$/, 'Use digits only with optional +, spaces or hyphens')
export const urlSchema = z
  .url('Enter a valid URL')
  .refine(
    (value) => value.startsWith('http://') || value.startsWith('https://'),
    'Only http(s) URLs are allowed',
  )
export const playbackUrlSchema = z
  .url('Enter a valid video URL')
  .refine(
    (value) =>
      value.startsWith('http://') || value.startsWith('https://') || value.startsWith('blob:'),
    'Only http(s) or local blob video URLs are allowed',
  )
export const slugSchema = z
  .string()
  .trim()
  .min(2)
  .max(220)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use lowercase letters, numbers and hyphens')

export const inquirySchema = z
  .object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters').max(120),
    email: z.union([z.literal(''), emailSchema]).optional(),
    phone: z.union([z.literal(''), phoneSchema]).optional(),
    projectType: z.string().trim().max(120).optional(),
    desiredDate: z.string().max(20).optional(),
    budgetRange: z.string().trim().max(80).optional(),
    serviceId: z.string().optional(),
    message: z.string().trim().min(10, 'Please add a little more detail').max(5000),
    website: z.literal('').optional(),
  })
  .refine((data) => Boolean(data.email || data.phone), {
    message: 'Provide an email or phone number',
    path: ['phone'],
  })

export type InquiryInput = z.infer<typeof inquirySchema>

const YOUTUBE_HOSTS = new Set(['youtube.com', 'www.youtube.com', 'm.youtube.com', 'music.youtube.com', 'youtu.be', 'www.youtu.be'])
const VIMEO_HOSTS = new Set(['vimeo.com', 'www.vimeo.com', 'player.vimeo.com'])

export const filmSchema = z
  .object({
    title: z.string().trim().min(2).max(200),
    slug: slugSchema,
    synopsis: z.string().trim().min(20).max(5000),
    genre: z.string().trim().min(2).max(80),
    year: z
      .number()
      .int()
      .min(1900)
      .max(new Date().getFullYear() + 1),
    durationMinutes: z.number().int().min(1).max(600).optional().nullable(),
    posterUrl: z
      .union([z.literal(''), urlSchema])
      .optional()
      .nullable(),
    // Embed mode
    trailerUrl: z.union([z.literal(''), urlSchema]).optional().nullable(),
    videoProvider: z.enum(['youtube', 'vimeo']).optional().nullable(),
    // Upload mode
    videoAssetId: z.string().optional().nullable(),
    videoUrl: z.union([z.literal(''), playbackUrlSchema]).optional().nullable(),
    videoFormat: z.enum(['hls', 'mp4', 'youtube', 'vimeo']).optional(),
    isPublished: z.boolean(),
    isFeatured: z.boolean(),
    isShowreel: z.boolean().optional(),
  })
  .superRefine((d, ctx) => {
    if (d.trailerUrl && d.videoProvider) {
      try {
        const host = new URL(d.trailerUrl).hostname
        const valid = d.videoProvider === 'youtube' ? YOUTUBE_HOSTS.has(host) : VIMEO_HOSTS.has(host)
        if (!valid) {
          ctx.addIssue({
            code: 'custom',
            path: ['trailerUrl'],
            message: `Enter a valid ${d.videoProvider} URL`,
          })
        }
      } catch {
        ctx.addIssue({ code: 'custom', path: ['trailerUrl'], message: 'Enter a valid video URL' })
      }
    } else if (!(d.videoAssetId && d.videoUrl)) {
      ctx.addIssue({
        code: 'custom',
        path: ['trailerUrl'],
        message: 'Provide a YouTube/Vimeo URL or upload a video file',
      })
    }
  })

export type FilmInput = z.infer<typeof filmSchema>

export const serviceSchema = z.object({
  name: z.string().trim().min(2).max(150),
  slug: slugSchema,
  description: z.string().trim().min(10).max(5000),
  priceFrom: z.number().min(0).optional().nullable(),
  priceUnit: z.string().trim().max(50).optional(),
  currency: z.string().trim().length(3),
  isActive: z.boolean(),
  sortOrder: z.number().int().min(0).max(9999),
})

export type ServiceInput = z.infer<typeof serviceSchema>

export const testimonialSchema = z.object({
  clientName: z.string().trim().min(2).max(120),
  clientRole: z.string().trim().max(120).optional(),
  quote: z.string().trim().min(10).max(2000),
  photoUrl: z.union([z.literal(''), urlSchema]).optional(),
  isPublished: z.boolean(),
  sortOrder: z.number().int().min(0).max(9999),
})

export type TestimonialInput = z.infer<typeof testimonialSchema>

export const settingsSchema = z.object({
  siteName: z.string().trim().min(2).max(150),
  tagline: z.string().trim().max(255).optional(),
  heroVideoUrl: z.union([z.literal(''), playbackUrlSchema]).optional(),
  aboutBio: z.string().trim().min(20).max(5000).optional(),
  whatsappNumber: z.union([z.literal(''), phoneSchema]).optional(),
  phone: z.union([z.literal(''), phoneSchema]).optional(),
  email: z.union([z.literal(''), emailSchema]).optional(),
  location: z.string().trim().max(255).optional(),
  facebookUrl: z.union([z.literal(''), urlSchema]).optional(),
  instagramUrl: z.union([z.literal(''), urlSchema]).optional(),
  youtubeUrl: z.union([z.literal(''), urlSchema]).optional(),
  xUrl: z.union([z.literal(''), urlSchema]).optional(),
})

export type SettingsInput = z.infer<typeof settingsSchema>

export const imageUploadSchema = z.object({
  type: z.enum(['image/jpeg', 'image/png', 'image/webp']),
  size: z.number().max(5 * 1024 * 1024, 'Image must be 5 MB or less'),
})

export const registerSchema = z
  .object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters').max(120),
    email: emailSchema,
    password: z.string().min(8, 'Password must be at least 8 characters').max(128),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  })

export type RegisterInput = z.infer<typeof registerSchema>

export const videoUploadSchema = z.object({
  type: z.enum([
    'video/mp4',
    'video/webm',
    'video/ogg',
    'video/quicktime',
    'application/x-mpegurl',
    'application/vnd.apple.mpegurl',
  ]),
  size: z
    .number()
    .min(1, 'Video file is empty')
    .max(2 * 1024 * 1024 * 1024, 'Video must be 2 GB or less'),
})
