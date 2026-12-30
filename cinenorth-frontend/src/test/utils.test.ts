import { describe, expect, it } from 'vitest'
import { buildWhatsAppUrl, getPlaybackFormat, slugify } from '../lib/utils'

describe('getPlaybackFormat', () => {
  it('detects HLS from .m3u8 URLs', () => {
    expect(getPlaybackFormat('https://cdn.example.com/film.m3u8')).toBe('hls')
  })

  it('returns mp4 for non-HLS URLs', () => {
    expect(getPlaybackFormat('https://cdn.example.com/film.mp4')).toBe('mp4')
  })
})

describe('buildWhatsAppUrl', () => {
  it('creates a wa.me link with an encoded message', () => {
    const url = buildWhatsAppUrl('+256 700 000 000', 'Hello there')
    expect(url).toBe('https://wa.me/256700000000?text=Hello%20there')
  })

  it('returns null when no phone is configured', () => {
    expect(buildWhatsAppUrl(null)).toBeNull()
  })
})

describe('slugify', () => {
  it('creates URL-safe slugs', () => {
    expect(slugify('Last Light in Gulu!')).toBe('last-light-in-gulu')
  })
})
