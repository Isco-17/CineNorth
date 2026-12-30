import { useState, type FormEvent } from 'react'
import { Helmet } from 'react-helmet-async'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { Clapperboard, UserPlus } from 'lucide-react'
import { useAuth } from '../../features/auth/AuthProvider'
import { ApiClientError } from '../../lib/api'
import { registerSchema } from '../../lib/schemas'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { FieldWrap, Input } from '../../components/ui/Field'
import { ThemeToggle } from '../../components/ui/ThemeToggle'

export function RegisterPage() {
  const { register, isAuthenticated, isLoading, user } = useAuth()
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  if (isAuthenticated) {
    return <Navigate to={user?.role === 'admin' ? '/admin' : '/actor'} replace />
  }

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setError('')
    setFieldErrors({})
    const parsed = registerSchema.safeParse({ name, email, password, confirmPassword })
    if (!parsed.success) {
      const errs: Record<string, string> = {}
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as string
        if (!errs[key]) errs[key] = issue.message
      }
      setFieldErrors(errs)
      return
    }
    try {
      await register(parsed.data)
      navigate('/actor', { replace: true })
    } catch (caught) {
      setError(caught instanceof ApiClientError ? caught.message : 'Could not create account.')
    }
  }

  return (
    <div className="relative grid min-h-screen place-items-center bg-ink-950 px-4 py-12">
      <Helmet>
        <title>Create Actor Account | CineNorth</title>
        <meta name="robots" content="noindex,nofollow" />
      </Helmet>
      <ThemeToggle className="absolute right-4 top-4" />
      <Card className="w-full max-w-md space-y-6 p-7">
        <div className="space-y-3 text-center">
          <div className="mx-auto grid size-12 place-items-center rounded-lg bg-brand-500/15 text-brand-400">
            <Clapperboard className="size-6" />
          </div>
          <h1 className="font-display text-2xl font-semibold">Join CineNorth</h1>
          <p className="text-sm text-paper-100/70">
            Create an account to upload and manage your films.
          </p>
        </div>
        <form className="space-y-4" onSubmit={(event) => void onSubmit(event)} noValidate>
          <FieldWrap label="Full name" htmlFor="reg-name" required error={fieldErrors.name}>
            <Input
              id="reg-name"
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </FieldWrap>
          <FieldWrap label="Email" htmlFor="reg-email" required error={fieldErrors.email}>
            <Input
              id="reg-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </FieldWrap>
          <FieldWrap label="Password" htmlFor="reg-password" required error={fieldErrors.password}>
            <Input
              id="reg-password"
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </FieldWrap>
          <FieldWrap
            label="Confirm password"
            htmlFor="reg-confirm"
            required
            error={fieldErrors.confirmPassword}
          >
            <Input
              id="reg-confirm"
              type="password"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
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
            icon={<UserPlus className="size-4" />}
          >
            Create account
          </Button>
        </form>
        <p className="text-center text-sm text-paper-100/70">
          Already have an account?{' '}
          <Link to="/login" className="text-brand-300 hover:underline">
            Sign in
          </Link>
        </p>
      </Card>
    </div>
  )
}
