import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { Clapperboard, Film, LogOut, Newspaper, Upload, User } from 'lucide-react'
import { Helmet } from 'react-helmet-async'
import { useAuth } from '../../features/auth/AuthProvider'
import { cn } from '../../lib/utils'
import { Button } from '../ui/Button'
import { ThemeToggle } from '../ui/ThemeToggle'
import { OfflineBanner } from '../ui/OfflineBanner'
import { LiveRegion } from '../ui/LiveRegion'

const actorNav = [
  { label: 'My Films', to: '/actor', icon: Film, end: true },
  { label: 'Upload Film', to: '/actor/upload', icon: Upload, end: false },
  { label: 'Profile', to: '/actor/profile', icon: User, end: false },
  { label: 'Press Kit', to: '/actor/presskit', icon: Newspaper, end: false },
]

export function ActorLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  return (
    <div className="min-h-screen bg-ink-950 text-paper-50">
      <LiveRegion />
      <OfflineBanner />
      <Helmet>
        <title>Actor Portal | CineNorth</title>
        <meta name="robots" content="noindex,nofollow" />
      </Helmet>
      <div className="flex">
        <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-line bg-ink-900 px-4 py-6 lg:flex">
          <div className="flex items-center justify-between px-2">
            <div className="flex items-center gap-2 font-display text-xl font-semibold">
              <Clapperboard className="size-6 text-brand-400" />
              Actor Portal
            </div>
            <ThemeToggle />
          </div>
          <nav className="mt-8 flex flex-1 flex-col gap-1" aria-label="Actor navigation">
            {actorNav.map(({ label, to, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 rounded-md px-3 py-2.5 text-sm',
                    isActive
                      ? 'bg-brand-500/15 text-brand-300'
                      : 'text-paper-100/70 hover:bg-hover-soft hover:text-paper-50',
                  )
                }
              >
                <Icon className="size-4" />
                {label}
              </NavLink>
            ))}
          </nav>
          <div className="space-y-3 border-t border-line pt-4">
            <div className="px-2 text-xs text-paper-100/70">
              Signed in as
              <br />
              <span className="text-paper-100">{user?.name ?? 'Actor'}</span>
              <span className="ml-2 rounded-full bg-brand-500/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-brand-300">
                actor
              </span>
            </div>
            <Button
              variant="ghost"
              size="sm"
              fullWidth
              icon={<LogOut className="size-4" />}
              onClick={() => void handleLogout()}
            >
              Log out
            </Button>
          </div>
        </aside>
        <div className="min-w-0 flex-1">
          <header className="flex h-16 items-center justify-between border-b border-line px-4 lg:hidden">
            <div className="flex items-center gap-2 font-display text-lg font-semibold">
              <Clapperboard className="size-5 text-brand-400" />
              Actor Portal
            </div>
            <div className="flex items-center gap-2">
              <ThemeToggle />
              <Button
                variant="ghost"
                size="sm"
                icon={<LogOut className="size-4" />}
                onClick={() => void handleLogout()}
              >
                Log out
              </Button>
            </div>
          </header>
          <nav
            className="flex gap-2 overflow-x-auto border-b border-line px-4 py-3 lg:hidden"
            aria-label="Actor navigation"
          >
            {actorNav.map(({ label, to, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  cn(
                    'shrink-0 rounded-full border px-3 py-1.5 text-xs',
                    isActive
                      ? 'border-brand-400/40 bg-brand-500/15 text-brand-300'
                      : 'border-control text-paper-100/70',
                  )
                }
              >
                {label}
              </NavLink>
            ))}
          </nav>
          <main className="container-page py-8">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  )
}
