export type RealtimeEventType =
  | 'connected'
  | 'inquiry.new'
  | 'inquiry.updated'
  | 'film.status_changed'
  | 'video.processing_done'
  | 'video.processing_failed'
  | 'dashboard.stats_changed'
  | 'user.role_changed'
  | 'admin.users_changed'
  | 'settings.updated'
  | 'content.updated'
  | 'actor.profile_updated'
  | 'actor.followers_changed'

export interface RealtimeEvent {
  type: RealtimeEventType
  payload: Record<string, unknown>
}

type Listener = (event: RealtimeEvent) => void

const API_URL =
  import.meta.env.VITE_API_URL ?? (import.meta.env.DEV ? 'http://localhost:4001/api/v1' : '/api/v1')
const useMocks = import.meta.env.DEV && !import.meta.env.VITE_API_URL

const listeners = new Set<Listener>()

function emit(event: RealtimeEvent) {
  listeners.forEach((fn) => fn(event))
}

export function mockEmit(event: RealtimeEvent) {
  if (!useMocks) return
  setTimeout(() => emit(event), 0)
}

let sse: EventSource | null = null
let reconnectTimer: number | null = null
let lastToken: string | null = null

function clearReconnect() {
  if (reconnectTimer !== null) {
    window.clearTimeout(reconnectTimer)
    reconnectTimer = null
  }
}

function connectSSE(token?: string | null) {
  if (sse) return
  clearReconnect()
  lastToken = token ?? null
  const url = token
    ? `${API_URL}/realtime/events?token=${encodeURIComponent(token)}`
    : `${API_URL}/realtime/events`
  sse = new EventSource(url)

  sse.onmessage = (raw) => {
    try {
      const event = JSON.parse(raw.data as string) as RealtimeEvent
      emit(event)
    } catch {
      return
    }
  }

  sse.onerror = () => {
    sse?.close()
    sse = null
    reconnectTimer = window.setTimeout(() => {
      reconnectTimer = null
      const currentToken = sessionStorage.getItem('cinenorth_access_token') ?? lastToken
      connectSSE(currentToken)
    }, 3_000)
  }
}

function disconnectSSE() {
  clearReconnect()
  sse?.close()
  sse = null
}

export const realtime = {
  connect(token?: string | null) {
    if (useMocks) return
    // reconnect when auth state changes (anon <-> authed)
    const next = token ?? null
    if (sse && next !== lastToken) {
      disconnectSSE()
    }
    connectSSE(next)
  },

  disconnect() {
    if (useMocks) return
    lastToken = null
    disconnectSSE()
  },

  subscribe(listener: Listener): () => void {
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  },
}
