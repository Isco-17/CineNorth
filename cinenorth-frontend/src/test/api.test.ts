import { beforeEach, describe, expect, it } from 'vitest'
import { api, isUsingMocks } from '../lib/api'
import { filmSchema, registerSchema } from '../lib/schemas'

describe('mock API contracts', () => {
  beforeEach(() => {
    sessionStorage.clear()
  })

  it('runs in mock mode without a backend URL', () => {
    expect(isUsingMocks).toBe(true)
  })

  it('authenticates the demo admin', async () => {
    await expect(api.auth.login('owner@cinenorth.ug', 'password123')).resolves.toMatchObject({
      user: { role: 'admin' },
    })
  })

  it('authenticates the demo actor', async () => {
    await expect(api.auth.login('actor@cinenorth.ug', 'password123')).resolves.toMatchObject({
      user: { role: 'actor' },
    })
  })

  it('rejects invalid credentials', async () => {
    await expect(api.auth.login('owner@cinenorth.ug', 'wrong')).rejects.toMatchObject({
      code: 'INVALID_CREDENTIALS',
    })
  })

  it('registers a new actor account', async () => {
    const input = registerSchema.parse({
      name: 'New Actor',
      email: 'newactor@cinenorth.ug',
      password: 'password123',
      confirmPassword: 'password123',
    })
    await expect(api.auth.register(input)).resolves.toMatchObject({
      user: { role: 'actor', email: 'newactor@cinenorth.ug' },
    })
  })

  it('rejects duplicate email on register', async () => {
    const input = registerSchema.parse({
      name: 'Duplicate',
      email: 'owner@cinenorth.ug',
      password: 'password123',
      confirmPassword: 'password123',
    })
    await expect(api.auth.register(input)).rejects.toMatchObject({
      code: 'EMAIL_TAKEN',
    })
  })

  it('creates and publishes a film in the catalog', async () => {
    const film = filmSchema.parse({
      title: 'Test Premiere',
      slug: 'test-premiere',
      synopsis: 'A test film used to verify the admin publishing flow end to end.',
      genre: 'Action',
      year: 2026,
      durationMinutes: 10,
      posterUrl: '',
      videoAssetId: 'asset-abc123',
      videoUrl:
        'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
      videoFormat: 'mp4',
      isPublished: true,
      isFeatured: false,
    })
    await api.films.create(film)
    const result = await api.films.listPublic({ q: 'Test Premiere' })
    expect(result.items.some((item) => item.slug === 'test-premiere')).toBe(true)
  })
})
