import { useState } from 'react'
import { Helmet } from 'react-helmet-async'
import { useQuery } from '@tanstack/react-query'
import { Search } from 'lucide-react'
import { api, queryKeys } from '../../lib/api'
import { useSeo } from '../../lib/seo'
import { usePageAnalytics } from '../../lib/analytics'
import { Button } from '../../components/ui/Button'
import { Card, Skeleton } from '../../components/ui/Card'
import { EmptyState, ErrorState } from '../../components/ui/States'
import { FieldWrap, Input, Select } from '../../components/ui/Field'
import { FilmCard } from '../../features/films/FilmCard'

export function FilmsPage() {
  usePageAnalytics('films')
  const seo = useSeo({
    title: 'Film Catalog',
    description:
      'Watch original action, thriller and drama films by an actor and filmmaker from Lira, Northern Uganda.',
  })
  const [search, setSearch] = useState('')
  const [query, setQuery] = useState('')
  const [genre, setGenre] = useState('')
  const [year, setYear] = useState('')
  const [page, setPage] = useState(1)
  const limit = 9

  const { data, isPending, isError, refetch } = useQuery({
    queryKey: [...queryKeys.films, { query, genre, year, page, limit }],
    queryFn: () => api.films.listPublic({ q: query, genre, year, page, limit }),
    placeholderData: (previous) => previous,
  })

  const years = Array.from(new Set((data?.items ?? []).map((film) => film.year))).sort(
    (a, b) => b - a,
  )
  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.limit)) : 1

  const applyFilters = () => {
    setPage(1)
    setQuery(search.trim())
  }

  return (
    <>
      <Helmet {...seo} />
      <section className="border-b border-line bg-ink-900/50 py-16">
        <div className="container-page space-y-4">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-400">
            Film catalog
          </p>
          <h1 className="max-w-3xl font-display text-4xl font-semibold text-balance sm:text-5xl">
            Stories, chases and characters worth watching.
          </h1>
          <p className="max-w-2xl text-paper-100/70">
            All published films are available to the public. Search by title, filter by genre or
            year, then press play.
          </p>
        </div>
      </section>
      <section className="container-page py-12">
        <Card className="mb-8 p-4">
          <form
            className="grid gap-4 md:grid-cols-[1.4fr_1fr_0.7fr_auto]"
            onSubmit={(event) => {
              event.preventDefault()
              applyFilters()
            }}
          >
            <FieldWrap label="Search films" htmlFor="film-search">
              <div className="relative">
                <Search
                  className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-paper-100/70"
                  aria-hidden="true"
                />
                <Input
                  id="film-search"
                  className="pl-9"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search by title"
                />
              </div>
            </FieldWrap>
            <FieldWrap label="Genre" htmlFor="film-genre">
              <Select
                id="film-genre"
                value={genre}
                onChange={(event) => {
                  setGenre(event.target.value)
                  setPage(1)
                }}
              >
                <option value="">All genres</option>
                {['Action', 'Thriller', 'Drama', 'Documentary'].map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </Select>
            </FieldWrap>
            <FieldWrap label="Year" htmlFor="film-year">
              <Select
                id="film-year"
                value={year}
                onChange={(event) => {
                  setYear(event.target.value)
                  setPage(1)
                }}
              >
                <option value="">All years</option>
                {years.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </Select>
            </FieldWrap>
            <div className="flex items-end">
              <Button type="submit" fullWidth>
                Search
              </Button>
            </div>
          </form>
        </Card>

        {isPending && (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2, 3, 4, 5].map((item) => (
              <Skeleton key={item} className="aspect-[4/3]" />
            ))}
          </div>
        )}
        {isError && (
          <ErrorState
            message="We could not load the film catalog."
            onRetry={() => void refetch()}
          />
        )}
        {data && data.items.length === 0 && (
          <EmptyState
            title="No films found"
            description="Try a different title, genre or year."
            action={
              <Button
                variant="secondary"
                onClick={() => {
                  setSearch('')
                  setQuery('')
                  setGenre('')
                  setYear('')
                  setPage(1)
                }}
              >
                Clear filters
              </Button>
            }
          />
        )}
        {data && data.items.length > 0 && (
          <>
            <p className="mb-5 text-sm text-paper-100/70">
              {data.total} film{data.total === 1 ? '' : 's'} found
            </p>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {data.items.map((film) => (
                <FilmCard key={film.id} film={film} />
              ))}
            </div>
            {totalPages > 1 && (
              <div className="mt-10 flex items-center justify-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((value) => value - 1)}
                >
                  Previous
                </Button>
                <span className="px-3 text-sm text-paper-100/70">
                  Page {page} of {totalPages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= totalPages}
                  onClick={() => setPage((value) => value + 1)}
                >
                  Next
                </Button>
              </div>
            )}
          </>
        )}
      </section>
    </>
  )
}
