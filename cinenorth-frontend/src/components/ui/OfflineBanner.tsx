import { useEffect, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { RefreshCw, WifiOff } from 'lucide-react'
import { Button } from './Button'

export function OfflineBanner() {
  const queryClient = useQueryClient()
  const [online, setOnline] = useState(
    () => typeof navigator === 'undefined' ? true : navigator.onLine,
  )
  const [retrying, setRetrying] = useState(false)

  useEffect(() => {
    const goOnline = () => setOnline(true)
    const goOffline = () => setOnline(false)
    window.addEventListener('online', goOnline)
    window.addEventListener('offline', goOffline)
    return () => {
      window.removeEventListener('online', goOnline)
      window.removeEventListener('offline', goOffline)
    }
  }, [])

  useEffect(() => {
    if (!online) return
    void queryClient.invalidateQueries()
  }, [online, queryClient])

  if (online) return null

  const retry = async () => {
    setRetrying(true)
    await Promise.all([
      queryClient.invalidateQueries(),
      queryClient.resumePausedMutations(),
    ])
    setRetrying(false)
  }

  return (
    <div
      role="alert"
      aria-live="assertive"
      className="sticky top-0 z-50 flex flex-wrap items-center justify-center gap-3 border-b border-warning/40 bg-warning-soft px-4 py-2 text-sm text-warning"
    >
      <WifiOff className="size-4" aria-hidden="true" />
      <span>You’re offline. Some content may be stale until your connection returns.</span>
      <Button
        size="sm"
        variant="secondary"
        loading={retrying}
        onClick={() => void retry()}
        icon={<RefreshCw className="size-3.5" />}
      >
        Retry
      </Button>
    </div>
  )
}
