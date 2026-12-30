import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

export function usePageAnalytics(pageName: string) {
  const location = useLocation()

  useEffect(() => {
    if (typeof window === 'undefined') return
    const dataLayer = (window as unknown as { dataLayer?: unknown[] }).dataLayer
    dataLayer?.push({ event: 'page_view', page_name: pageName, page_path: location.pathname })
  }, [pageName, location.pathname])
}

export function useScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
}
