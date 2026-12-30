import { Link } from 'react-router-dom'
import { Button } from '../../components/ui/Button'

export function NotFoundPage() {
  return (
    <div className="container-page grid min-h-[60vh] place-items-center py-20 text-center">
      <div className="max-w-xl space-y-5">
        <p className="font-display text-7xl font-semibold text-brand-400">404</p>
        <h1 className="font-display text-3xl font-semibold">This scene doesn't exist.</h1>
        <p className="text-paper-100/70">
          The page you are looking for may have moved or been unpublished.
        </p>
        <Link to="/">
          <Button size="lg">Return home</Button>
        </Link>
      </div>
    </div>
  )
}
