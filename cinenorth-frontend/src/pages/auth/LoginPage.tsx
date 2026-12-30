import { useState, type FormEvent } from 'react'
import { Helmet } from 'react-helmet-async'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { Clapperboard, LockKeyhole } from 'lucide-react'
import { useAuth } from '../../features/auth/AuthProvider'
import { ApiClientError } from '../../lib/api'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { FieldWrap, Input } from '../../components/ui/Field'
import { ThemeToggle } from '../../components/ui/ThemeToggle'

export function LoginPage() {
  const { login, isAuthenticated, isLoading, user } = useAuth()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const from = (location.state as { from?: string } | null)?.from ?? null

  if (isAuthenticated) {
    const dest = from ?? (user?.role === 'admin' ? '/admin' : '/actor')
    return <Navigate to={dest} replace />
  }

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setError('')
    try {
      await login(email, password)
      // navigate handled by the redirect above on re-render
    } catch (caught) {
      setError(caught instanceof ApiClientError ? caught.message : 'Could not sign in.')
    }
  }

  return (
    <div className="relative grid min-h-screen place-items-center bg-ink-950 px-4 py-12">
      <Helmet>
        <title>Sign In | CineNorth</title>
        <meta name="robots" content="noindex,nofollow" />
      </Helmet>
      <ThemeToggle className="absolute right-4 top-4" />
      <Card className="w-full max-w-md space-y-6 p-7">
        <div className="space-y-3 text-center">
          <div className="mx-auto grid size-12 place-items-center rounded-lg bg-brand-500/15 text-brand-400">
            <Clapperboard className="size-6" />
          </div>
          <h1 className="font-display text-2xl font-semibold">CineNorth</h1>
          <p className="text-sm text-paper-100/70">Sign in to your account.</p>
        </div>
        <form className="space-y-4" onSubmit={(event) => void onSubmit(event)} noValidate>
          <FieldWrap label="Email" htmlFor="login-email" required>
            <Input
              id="login-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </FieldWrap>
          <FieldWrap label="Password" htmlFor="login-password" required>
            <Input
              id="login-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </FieldWrap>
          {error && (
            <p
              className="rounded-md border border-error/40 bg-error-soft px-3 py-2 text-sm text-error"
              role="alert"
            >
              {error}
            </p>
          )}
          <Button
            type="submit"
            fullWidth
            size="lg"
            loading={isLoading}
            icon={<LockKeyhole className="size-4" />}
          >
            Sign in
          </Button>
        </form>
        <p className="text-center text-sm text-paper-100/70">
          New actor?{' '}
          <Link to="/register" className="text-brand-300 hover:underline">
            Create an account
          </Link>
        </p>
      </Card>
    </div>
  )
}
