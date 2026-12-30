import { Download, FileText } from 'lucide-react'
import { useAuth } from '../../features/auth/AuthProvider'
import { useQuery } from '@tanstack/react-query'
import { api, queryKeys } from '../../lib/api'
import { Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'

function generateBioText(
  name: string,
  bio: string,
  skills: string[],
  location: string,
  films: { title: string; year: number; genre: string }[],
): string {
  const lines: string[] = []
  lines.push(`PRESS BIO — ${name.toUpperCase()}`)
  lines.push('='.repeat(50))
  lines.push('')
  if (location) lines.push(`Based in: ${location}`)
  if (skills.length) lines.push(`Skills: ${skills.join(', ')}`)
  lines.push('')
  lines.push(bio || 'No bio provided.')
  lines.push('')
  if (films.length) {
    lines.push('FILMOGRAPHY')
    lines.push('-'.repeat(30))
    films.forEach((f) => lines.push(`• ${f.title} (${f.year}) — ${f.genre}`))
  }
  lines.push('')
  lines.push('Generated from CineNorth — cinenorth.ug')
  return lines.join('\n')
}

function downloadText(content: string, filename: string) {
  const blob = new Blob([content], { type: 'text/plain' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

export function ActorPressKitPage() {
  const { user } = useAuth()
  const { data: films } = useQuery({
    queryKey: queryKeys.actorFilmsByActor(user?.id ?? ''),
    queryFn: () => api.actors.filmsByActor(user!.id),
    enabled: Boolean(user?.id),
  })

  const handleDownload = () => {
    if (!user) return
    const content = generateBioText(
      user.name,
      user.bio ?? '',
      user.skills ?? [],
      user.location ?? '',
      films ?? [],
    )
    downloadText(content, `${user.name.replace(/\s+/g, '-').toLowerCase()}-press-bio.txt`)
  }

  const filmList = films ?? []

  return (
    <div>
      <div className="mb-8">
        <h1 className="font-display text-3xl font-semibold">Press & Media Kit</h1>
        <p className="mt-1 text-sm text-paper-100/70">
          Download your bio and filmography for casting directors, press and collaborators.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_0.4fr]">
        <Card className="space-y-6 p-6 sm:p-8">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-400">
              Press bio preview
            </p>
            <h2 className="font-display text-2xl font-semibold">{user?.name}</h2>
            {user?.location && (
              <p className="text-sm text-paper-100/70">{user.location}</p>
            )}
          </div>

          {user?.skills && user.skills.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {user.skills.map((skill) => (
                <span
                  key={skill}
                  className="rounded-full border border-brand-400/30 bg-brand-400/10 px-3 py-1 text-xs font-medium text-brand-300"
                >
                  {skill}
                </span>
              ))}
            </div>
          )}

          <p className="text-sm leading-relaxed text-paper-100/70">
            {user?.bio || (
              <span className="italic text-paper-100/70">
                No bio yet — add one in your{' '}
                <a href="/actor/profile" className="text-brand-300 hover:underline">
                  Profile
                </a>
                .
              </span>
            )}
          </p>

          {filmList.length > 0 && (
            <div className="border-t border-line pt-5">
              <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-brand-400">
                Filmography
              </p>
              <ul className="space-y-2">
                {filmList.map((film) => (
                  <li key={film.id} className="flex items-center gap-3 text-sm">
                    <FileText className="size-4 shrink-0 text-brand-400/60" />
                    <span className="font-medium">{film.title}</span>
                    <span className="text-paper-100/70">
                      {film.year} · {film.genre}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Card>

        <div className="space-y-4">
          <Card className="space-y-4 p-6">
            <p className="text-sm font-medium">Download options</p>
            <Button
              fullWidth
              icon={<Download className="size-4" />}
              onClick={handleDownload}
            >
              Download bio (.txt)
            </Button>
            <p className="text-xs text-paper-100/70">
              Includes your name, location, skills, bio and full filmography.
            </p>
          </Card>
          <Card className="space-y-3 bg-brand-500/10 p-5">
            <p className="text-sm font-semibold">Keep your profile updated</p>
            <p className="text-xs leading-relaxed text-paper-100/70">
              Your press kit is generated from your profile. Make sure your bio, skills and
              filmography are current before sharing.
            </p>
            <a href="/actor/profile" className="text-xs text-brand-300 hover:underline">
              Edit profile →
            </a>
          </Card>
        </div>
      </div>
    </div>
  )
}
