import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'

function describePath(pathname: string): string {
  if (pathname === '/') return 'Home'
  const segments = pathname.split('/').filter(Boolean)
  const labels: Record<string, string> = {
    films: 'Films',
    showreel: 'Showreel',
    services: 'Services',
    about: 'About',
    contact: 'Contact',
    login: 'Sign in',
    register: 'Create account',
    privacy: 'Privacy policy',
    terms: 'Terms of service',
    admin: 'Admin',
    actor: 'Actor portal',
    users: 'User roles',
    inquiries: 'Inquiries',
    settings: 'Site settings',
    upload: 'Upload a film',
    profile: 'Profile',
    presskit: 'Press kit',
  }
  return segments.map((segment) => labels[segment] ?? segment.replace(/[-_]/g, ' ')).join(' ') || 'Page'
}

export function LiveRegion() {
  const { pathname } = useLocation()
  const [message, setMessage] = useState('')

  useEffect(() => {
    const timer = window.setTimeout(() => setMessage(`Navigated to ${describePath(pathname)}`), 120)
    return () => window.clearTimeout(timer)
  }, [pathname])

  return (
    <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
      {message}
    </div>
  )
}
