export function useSeo({
  title,
  description,
  image,
  type = 'website',
}: {
  title: string
  description: string
  image?: string
  type?: 'website' | 'article'
}) {
  const fullTitle = title.includes('CineNorth') ? title : `${title} | CineNorth`
  const url = typeof window === 'undefined' ? '' : window.location.href

  return {
    title: fullTitle,
    meta: [
      { name: 'description', content: description },
      // Open Graph
      { property: 'og:title', content: fullTitle },
      { property: 'og:description', content: description },
      { property: 'og:type', content: type },
      { property: 'og:url', content: url },
      { property: 'og:site_name', content: 'CineNorth' },
      ...(image ? [{ property: 'og:image', content: image }] : []),
      // Twitter / X
      { name: 'twitter:card', content: image ? 'summary_large_image' : 'summary' },
      { name: 'twitter:title', content: fullTitle },
      { name: 'twitter:description', content: description },
      ...(image ? [{ name: 'twitter:image', content: image }] : []),
    ],
    link: [{ rel: 'canonical', href: url }],
  }
}

export function buildFilmJsonLd(film: {
  title: string
  synopsis: string
  year: number
  genre: string
  durationMinutes?: number | null
  posterUrl?: string | null
  videoUrl: string
  videoFormat: string
  slug: string
}) {
  const origin = typeof window === 'undefined' ? 'https://cinenorth.ug' : window.location.origin
  return JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'Movie',
    name: film.title,
    description: film.synopsis,
    dateCreated: String(film.year),
    genre: film.genre,
    ...(film.durationMinutes
      ? { duration: `PT${film.durationMinutes}M` }
      : {}),
    ...(film.posterUrl ? { image: film.posterUrl } : {}),
    url: `${origin}/films/${film.slug}`,
    video: {
      '@type': 'VideoObject',
      name: film.title,
      description: film.synopsis,
      contentUrl: film.videoUrl,
      encodingFormat: film.videoFormat === 'hls' ? 'application/x-mpegURL' : 'video/mp4',
    },
  })
}

export function buildPersonJsonLd(person: {
  name: string
  bio?: string | null
  location?: string | null
  headshot?: string | null
  id: string
}) {
  const origin = typeof window === 'undefined' ? 'https://cinenorth.ug' : window.location.origin
  return JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: person.name,
    ...(person.bio ? { description: person.bio } : {}),
    ...(person.location ? { address: person.location } : {}),
    ...(person.headshot ? { image: person.headshot } : {}),
    url: `${origin}/actors/${person.id}`,
  })
}
