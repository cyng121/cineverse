import { useEffect } from 'react'

const PING_INTERVAL_MS = 10_000
const STORAGE_KEY = 'anixtv_live_visitor_id'
let memoryVisitorId: string | null = null

function getVisitorId(): string {
  try {
    const existing = localStorage.getItem(STORAGE_KEY)
    if (existing && /^[A-Za-z0-9_-]{8,64}$/.test(existing)) return existing
    const id =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 14)}`
    localStorage.setItem(STORAGE_KEY, id)
    return id
  } catch {
    if (!memoryVisitorId) {
      memoryVisitorId = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 14)}`
    }
    return memoryVisitorId
  }
}

/**
 * Invisible anonymous heartbeat while the tab is visible.
 * Powers the private live-visitor count in the Telegram bot; it renders nothing
 * on the public site and never sends personal data.
 */
export default function PresenceTracker() {
  useEffect(() => {
    const id = getVisitorId()
    let timer: number | undefined

    const ping = () => {
      if (document.visibilityState !== 'visible') return
      void fetch('/api/presence/ping', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
        cache: 'no-store',
        keepalive: true,
      }).catch(() => {})
    }

    const start = () => {
      ping()
      if (timer === undefined) timer = window.setInterval(ping, PING_INTERVAL_MS)
    }

    const stop = () => {
      if (timer !== undefined) {
        window.clearInterval(timer)
        timer = undefined
      }
    }

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') start()
      else stop()
    }

    if (document.visibilityState === 'visible') start()
    document.addEventListener('visibilitychange', onVisibilityChange)

    return () => {
      stop()
      document.removeEventListener('visibilitychange', onVisibilityChange)
    }
  }, [])

  return null
}
