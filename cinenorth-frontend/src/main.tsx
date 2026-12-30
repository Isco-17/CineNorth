import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

const ga4Id = import.meta.env.VITE_GA4_ID

if (ga4Id && !ga4Id.includes('XXXX')) {
  const gtagWindow = window as unknown as {
    dataLayer: unknown[]
    gtag?: (command: string, action: string, params?: Record<string, unknown>) => void
  }
  gtagWindow.dataLayer = gtagWindow.dataLayer ?? []
  gtagWindow.gtag = function gtag(
    command: string,
    action: string,
    params?: Record<string, unknown>,
  ) {
    gtagWindow.dataLayer.push([command, action, params])
  }
  gtagWindow.gtag('js', new Date().toISOString())
  gtagWindow.gtag('config', ga4Id)

  const script = document.createElement('script')
  script.async = true
  script.src = `https://www.googletagmanager.com/gtag/js?id=${ga4Id}`
  document.head.appendChild(script)
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {})
  })
}
