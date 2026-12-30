import { Helmet } from 'react-helmet-async'
import { useQuery } from '@tanstack/react-query'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { Film, Menu, MessageCircle, UserPlus, X } from 'lucide-react'
import { useState } from 'react'
import { api, queryKeys } from '../../lib/api'
import { buildWhatsAppUrl, cn, trackEvent } from '../../lib/utils'
import { useScrollToTop } from '../../lib/analytics'
import { useAuth } from '../../features/auth/AuthProvider'
import { Button } from '../ui/Button'
import { ThemeToggle } from '../ui/ThemeToggle'
import { OfflineBanner } from '../ui/OfflineBanner'
import { LiveRegion } from '../ui/LiveRegion'

const currentYear = new Date().getFullYear()

const navItems = [
  { label: 'Home', to: '/' },
  { label: 'Films', to: '/films' },
  { label: 'Showreel', to: '/showreel' },
  { label: 'What I Do', to: '/services' },
  { label: 'About', to: '/about' },
  { label: 'Contact', to: '/contact' },
]

export function PublicLayout() {
  const [open, setOpen] = useState(false)
  const location = useLocation()
  useScrollToTop()
  const { data: settings } = useQuery({
    queryKey: queryKeys.settings,
    queryFn: api.settings.getPublic,
    staleTime: 5 * 60 * 1000,
  })
  const { isAuthenticated, user } = useAuth()
  const whatsappUrl = buildWhatsAppUrl(settings?.whatsappNumber)

  return (
    <div className="flex min-h-screen flex-col bg-ink-950 text-paper-50">
      <LiveRegion />
      <OfflineBanner />
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-brand-500 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-on-brand"
      >
        Skip to content
      </a>
      <Helmet>
        <title>
          {settings?.siteName
            ? `${settings.siteName} — Actor & Filmmaker`
            : 'CineNorth — Actor & Filmmaker'}
        </title>
      </Helmet>
      <header className="sticky top-0 z-40 border-b border-line bg-ink-950/85 backdrop-blur">
        <div className="container-page flex h-16 items-center justify-between">
          <Link
            to="/"
            className="flex items-center gap-2 font-display text-xl font-semibold tracking-tight"
            onClick={() => setOpen(false)}
          >
            <Film className="size-6 text-brand-400" aria-hidden="true" />
            {settings?.siteName ?? 'CineNorth'}
          </Link>
          <nav className="hidden items-center gap-6 md:flex" aria-label="Main navigation">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  cn(
                    'text-sm transition-colors hover:text-brand-300',
                    isActive ? 'text-brand-300' : 'text-paper-100/70',
                  )
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
          <div className="hidden items-center gap-3 md:flex">
            <ThemeToggle />
            {isAuthenticated ? (
              <Link to={user?.role === 'admin' ? '/admin' : '/actor'}>
                <Button size="sm" variant="secondary">
                  Dashboard
                </Button>
              </Link>
            ) : (
              <>
                <Link to="/login">
                  <Button size="sm" variant="ghost">
                    Sign in
                  </Button>
                </Link>
                <Link to="/register">
                  <Button size="sm" icon={<UserPlus className="size-4" />}>
                    Join the platform
                  </Button>
                </Link>
              </>
            )}
            {whatsappUrl && (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noreferrer"
                onClick={() => trackEvent('cta_whatsapp_click', { location: location.pathname })}
              >
                <Button size="sm" variant="outline" icon={<MessageCircle className="size-4" />}>
                  WhatsApp
                </Button>
              </a>
            )}
          </div>
          <div className="flex items-center gap-2 md:hidden">
            <ThemeToggle />
            <button
              type="button"
              className="rounded-md p-2 text-paper-100"
              aria-label={open ? 'Close menu' : 'Open menu'}
              aria-expanded={open}
              onClick={() => setOpen((value) => !value)}
            >
              {open ? <X className="size-5" /> : <Menu className="size-5" />}
            </button>
          </div>
        </div>
        {open && (
          <nav
            className="border-t border-line bg-ink-900 px-4 py-4 md:hidden"
            aria-label="Mobile navigation"
          >
            <div className="flex flex-col gap-1">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  onClick={() => setOpen(false)}
                  className={({ isActive }) =>
                    cn(
                      'rounded-md px-3 py-2 text-sm',
                      isActive ? 'bg-hover text-brand-300' : 'text-paper-100/75',
                    )
                  }
                >
                  {item.label}
                </NavLink>
              ))}
              <div className="mt-3 flex flex-col gap-2 border-t border-line pt-3">
                {isAuthenticated ? (
                  <Link
                    to={user?.role === 'admin' ? '/admin' : '/actor'}
                    onClick={() => setOpen(false)}
                  >
                    <Button size="sm" variant="secondary" fullWidth>
                      Dashboard
                    </Button>
                  </Link>
                ) : (
                  <>
                    <Link to="/login" onClick={() => setOpen(false)}>
                      <Button size="sm" variant="ghost" fullWidth>
                        Sign in
                      </Button>
                    </Link>
                    <Link to="/register" onClick={() => setOpen(false)}>
                      <Button size="sm" fullWidth icon={<UserPlus className="size-4" />}>
                        Join the platform
                      </Button>
                    </Link>
                  </>
                )}
              </div>
            </div>
          </nav>
        )}
      </header>
      <main id="main-content" className="flex-1">
        <Outlet />
      </main>
      <footer className="border-t border-line bg-ink-900">
        <div className="container-page grid gap-8 py-12 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-3">
            <p className="font-display text-xl font-semibold">
              {settings?.siteName ?? 'CineNorth'}
            </p>
            <p className="text-sm text-paper-100/70">
              {settings?.tagline ?? 'Bold African stories from Northern Uganda.'}
            </p>
          </div>
          <div className="space-y-2 text-sm text-paper-100/70">
            <p className="font-semibold text-paper-100">Explore</p>
            {navItems.map((item) => (
              <Link key={item.to} to={item.to} className="block hover:text-brand-300">
                {item.label}
              </Link>
            ))}
          </div>
          <div className="space-y-2 text-sm text-paper-100/70">
            <p className="font-semibold text-paper-100">Actors</p>
            <Link to="/register" className="block hover:text-brand-300">
              Join the platform
            </Link>
            <Link to="/login" className="block hover:text-brand-300">
              Sign in
            </Link>
          </div>
          <div className="space-y-2 text-sm text-paper-100/70">
            <p className="font-semibold text-paper-100">Contact</p>
            {settings?.location && <p>{settings.location}</p>}
            {settings?.email && (
              <a className="block hover:text-brand-300" href={`mailto:${settings.email}`}>
                {settings.email}
              </a>
            )}
            {settings?.phone && (
              <a
                className="block hover:text-brand-300"
                href={`tel:${settings.phone.replace(/\s/g, '')}`}
                onClick={() => trackEvent('cta_call_click', { location: 'footer' })}
              >
                {settings.phone}
              </a>
            )}
          </div>
          <div className="space-y-2 text-sm text-paper-100/70">
            <p className="font-semibold text-paper-100">Follow</p>
            {[
              ['Facebook', settings?.facebookUrl],
              ['Instagram', settings?.instagramUrl],
              ['YouTube', settings?.youtubeUrl],
              ['X', settings?.xUrl],
            ].map(([label, href]) =>
              href ? (
                <a
                  key={label}
                  className="block hover:text-brand-300"
                  href={href}
                  target="_blank"
                  rel="noreferrer"
                >
                  {label}
                </a>
              ) : null,
            )}
          </div>
        </div>
        <div className="container-page flex flex-col gap-2 border-t border-line py-5 text-xs text-paper-100/70 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {currentYear} {settings?.siteName ?? 'CineNorth'}. All rights reserved.
          </p>
          <div className="flex flex-wrap gap-4">
            <span>Actor · Filmmaker · Northern Uganda</span>
            <Link to="/privacy" className="hover:text-brand-300">
              Privacy
            </Link>
            <Link to="/terms" className="hover:text-brand-300">
              Terms
            </Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
