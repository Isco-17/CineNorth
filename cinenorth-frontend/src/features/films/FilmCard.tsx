import { Play } from 'lucide-react'
import type { Film } from '../../types'
import { Link } from 'react-router-dom'
import { Badge, Card } from '../../components/ui/Card'
import { formatDate } from '../../lib/utils'

export function FilmCard({ film, featured = false }: { film: Film; featured?: boolean }) {
  return (
    <Card className="group overflow-hidden transition-transform duration-300 hover:-translate-y-1 hover:border-brand-400/30">
      <Link to={`/films/${film.slug}`} className="block" aria-label={`View ${film.title}`}>
        <div className="relative aspect-video overflow-hidden bg-ink-800">
          {film.posterUrl ? (
            <img
              src={film.posterUrl}
              alt=""
              loading="lazy"
              className="size-full object-cover opacity-80 transition-opacity group-hover:opacity-100"
            />
          ) : (
            <div className="grid size-full place-items-center bg-gradient-to-br from-ink-700 to-ink-900 text-paper-100/30">
              <Play className="size-10" />
            </div>
          )}
          <div className="absolute inset-0 grid place-items-center bg-black/25 opacity-0 transition-opacity group-hover:opacity-100">
            <span className="grid size-12 place-items-center rounded-full bg-brand-500 text-on-brand">
              <Play className="size-5 fill-current" />
            </span>
          </div>
          <div className="absolute left-3 top-3 flex gap-2">
            <Badge>{film.genre}</Badge>
            {film.isFeatured && featured && <Badge tone="success">Featured</Badge>}
          </div>
        </div>
        <div className="space-y-2 p-5">
          <div className="flex items-center justify-between gap-3 text-xs text-paper-100/70">
            <span>{film.year}</span>
            <span>
              {film.durationMinutes
                ? `${film.durationMinutes} min`
                : formatDate(film.publishedAt ?? film.createdAt)}
            </span>
          </div>
          <h3 className="font-display text-xl font-semibold text-paper-50">{film.title}</h3>
          <p className="line-clamp-3 text-sm leading-relaxed text-paper-100/70">{film.synopsis}</p>
        </div>
      </Link>
    </Card>
  )
}
