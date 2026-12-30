import { useEffect, useRef } from 'react'
import Hls from 'hls.js'
import type { Film } from '../../types'
import { getVideoEmbedUrl, trackEvent } from '../../lib/utils'

export function VideoEmbed({ film }: { film: Film }) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const isEmbed = film.videoFormat === 'youtube' || film.videoFormat === 'vimeo'
  const embedUrl = isEmbed
    ? (getVideoEmbedUrl(film.videoUrl, film.videoFormat as 'youtube' | 'vimeo') ?? null)
    : null

  useEffect(() => {
    const video = videoRef.current
    if (!video || film.videoFormat !== 'hls') return
    if (Hls.isSupported()) {
      const hls = new Hls({ startLevel: -1 })
      hls.loadSource(film.videoUrl)
      hls.attachMedia(video)
      return () => hls.destroy()
    }
    if (video.canPlayType('application/vnd.apple.mpegurl')) {
      video.src = film.videoUrl
    }
  }, [film.videoUrl, film.videoFormat])

  return (
    <div className="aspect-video overflow-hidden rounded-xl border border-line bg-black">
      {isEmbed ? (
        embedUrl ? (
          <iframe
            className="size-full"
            src={embedUrl}
            title={film.title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"
            allowFullScreen
            loading="lazy"
            onLoad={() => trackEvent('film_play', { film: film.slug, provider: film.videoFormat })}
          />
        ) : (
          <div className="grid size-full place-items-center px-6 text-center text-sm text-paper-100/70">
            <div className="space-y-2">
              <p>Video embed unavailable.</p>
              <a
                href={film.videoUrl}
                target="_blank"
                rel="noreferrer"
                className="text-brand-300 hover:underline"
              >
                Watch on {film.videoFormat === 'youtube' ? 'YouTube' : 'Vimeo'} →
              </a>
            </div>
          </div>
        )
      ) : film.videoStatus === 'ready' ? (
        <video
          ref={videoRef}
          className="size-full"
          src={film.videoFormat === 'mp4' ? film.videoUrl : undefined}
          controls
          preload="metadata"
          poster={film.posterUrl ?? undefined}
          onPlay={() => trackEvent('film_play', { film: film.slug, format: film.videoFormat })}
        />
      ) : (
        <div className="grid size-full place-items-center px-6 text-center text-sm text-paper-100/70">
          {film.videoStatus === 'processing'
            ? 'Video is still processing. Check back shortly.'
            : 'Video is unavailable.'}
        </div>
      )}
    </div>
  )
}
