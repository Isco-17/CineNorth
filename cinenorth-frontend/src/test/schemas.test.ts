import { describe, expect, it } from 'vitest'
import { filmSchema, inquirySchema, serviceSchema } from '../lib/schemas'

describe('inquirySchema', () => {
  const valid = {
    name: 'Moses Okello',
    email: 'moses@example.com',
    phone: '',
    projectType: 'Action film',
    desiredDate: '',
    budgetRange: '',
    serviceId: '',
    message: 'We need a director for a short action film in Gulu.',
    website: '',
  }

  it('accepts a valid inquiry', () => {
    expect(inquirySchema.safeParse(valid).success).toBe(true)
  })

  it('rejects inquiries without a contact method', () => {
    const result = inquirySchema.safeParse({ ...valid, email: '', phone: '' })
    expect(result.success).toBe(false)
  })

  it('rejects short messages', () => {
    expect(inquirySchema.safeParse({ ...valid, message: 'Hi' }).success).toBe(false)
  })
})

describe('filmSchema', () => {
  const valid = {
    title: 'Northern Flame',
    slug: 'northern-flame',
    synopsis: 'A high-octane action drama set in Northern Uganda with a compelling lead character.',
    genre: 'Action',
    year: 2026,
    durationMinutes: 24,
    posterUrl: '',
    videoAssetId: 'asset-abc123',
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
    videoFormat: 'mp4' as const,
    isPublished: true,
    isFeatured: false,
  }

  it('accepts a valid film', () => {
    expect(filmSchema.safeParse(valid).success).toBe(true)
  })

  it('rejects missing videoAssetId', () => {
    expect(filmSchema.safeParse({ ...valid, videoAssetId: '' }).success).toBe(false)
  })

  it('rejects invalid slugs', () => {
    expect(filmSchema.safeParse({ ...valid, slug: 'Northern Flame' }).success).toBe(false)
  })
})

describe('serviceSchema', () => {
  it('accepts a valid service', () => {
    const result = serviceSchema.safeParse({
      name: 'Film Production',
      slug: 'film-production',
      description: 'End-to-end production services for narrative and commercial films.',
      priceFrom: 1000000,
      priceUnit: 'project',
      currency: 'UGX',
      isActive: true,
      sortOrder: 1,
    })
    expect(result.success).toBe(true)
  })
})
