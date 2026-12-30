const YOUTUBE_HOSTS = new Set(['youtube.com', 'www.youtube.com', 'm.youtube.com', 'music.youtube.com', 'youtu.be', 'www.youtu.be'])
const VIMEO_HOSTS = new Set(['vimeo.com', 'www.vimeo.com', 'player.vimeo.com'])

export type VideoProvider = 'youtube' | 'vimeo'

export function detectVideoProvider(url: string): VideoProvider | null {
  try {
    const u = new URL(url)
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return null
    if (YOUTUBE_HOSTS.has(u.hostname)) return 'youtube'
    if (VIMEO_HOSTS.has(u.hostname)) return 'vimeo'
    return null
  } catch {
    return null
  }
}

export function extractVideoId(url: string, provider: VideoProvider): string | null {
  try {
    const u = new URL(url)
    if (provider === 'youtube') {
      if (!YOUTUBE_HOSTS.has(u.hostname)) return null
      const id = u.hostname === 'youtu.be' || u.hostname === 'www.youtu.be'
        ? u.pathname.slice(1).split('/')[0]
        : u.searchParams.get('v')
      return id && /^[\w-]{6,20}$/.test(id) ? id : null
    }
    if (!VIMEO_HOSTS.has(u.hostname)) return null
    const id = u.pathname.split('/').filter(Boolean)[0]
    return id && /^\d{6,12}$/.test(id) ? id : null
  } catch {
    return null
  }
}

export function validateEmbedUrl(
  url: string,
  provider: VideoProvider,
): { ok: true; provider: VideoProvider; embedUrl: string } | { ok: false; message: string } {
  const detected = detectVideoProvider(url)
  if (detected !== provider) {
    return { ok: false, message: `URL must be a valid ${provider} link` }
  }
  const id = extractVideoId(url, provider)
  if (!id) return { ok: false, message: `Could not find a valid ${provider} video ID` }
  return {
    ok: true,
    provider,
    embedUrl: provider === 'youtube'
      ? `https://www.youtube-nocookie.com/embed/${id}`
      : `https://player.vimeo.com/video/${id}`,
  }
}
