import { clsx, type ClassValue } from 'clsx'

export function cn(...inputs: ClassValue[]) {
  return clsx(inputs)
}

export function formatDate(value: string) {
  return new Intl.DateTimeFormat('en-UG', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(new Date(value))
}

export function formatCurrency(amount: number | null | undefined, currency = 'UGX') {
  if (amount == null) return 'On request'
  return new Intl.NumberFormat('en-UG', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(amount)
}

export function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

const YOUTUBE_HOSTS = new Set(['youtube.com', 'www.youtube.com', 'm.youtube.com', 'music.youtube.com', 'youtu.be', 'www.youtu.be'])
const VIMEO_HOSTS = new Set(['vimeo.com', 'www.vimeo.com', 'player.vimeo.com'])

export function getVideoEmbedUrl(url: string, provider: 'youtube' | 'vimeo'): string | null {
  try {
    const u = new URL(url)
    if (provider === 'youtube' && YOUTUBE_HOSTS.has(u.hostname)) {
      const id = u.hostname === 'youtu.be' || u.hostname === 'www.youtu.be'
        ? u.pathname.slice(1).split('/')[0]
        : u.searchParams.get('v')
      return id && /^[\w-]{6,20}$/.test(id) ? `https://www.youtube-nocookie.com/embed/${id}` : null
    }
    if (provider === 'vimeo' && VIMEO_HOSTS.has(u.hostname)) {
      const id = u.pathname.split('/').filter(Boolean)[0]
      return id && /^\d{6,12}$/.test(id) ? `https://player.vimeo.com/video/${id}` : null
    }
    return null
  } catch {
    return null
  }
}

export function isHlsUrl(url: string) {
  return /\.m3u8(?:[?#]|$)/i.test(url.trim())
}

export function getPlaybackFormat(url: string) {
  return isHlsUrl(url) ? 'hls' : 'mp4'
}

export function buildWhatsAppUrl(
  phone: string | null | undefined,
  message = 'Hello CineNorth, I have a project inquiry.',
) {
  if (!phone) return null
  const digits = phone.replace(/[^\d]/g, '')
  if (digits.length < 7) return null
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`
}

export function trackEvent(event: string, payload?: Record<string, string | number | boolean>) {
  if (typeof window === 'undefined') return
  const analyticsWindow = window as unknown as {
    dataLayer?: unknown[]
    gtag?: (command: string, action: string, params?: Record<string, unknown>) => void
  }
  if (analyticsWindow.gtag) {
    analyticsWindow.gtag('event', event, payload)
    return
  }
  if (analyticsWindow.dataLayer) analyticsWindow.dataLayer.push({ event, ...payload })
}
