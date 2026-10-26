// ──────────────────────────────────────────────────────────────
// Watchlist Service — Persistent Local Storage with Event Sync
// ──────────────────────────────────────────────────────────────

export interface WatchlistItem {
  id: number
  title: string
  poster_path: string | null
  backdrop_path: string | null
  vote_average: number
  release_date?: string
  media_type: 'movie' | 'tv'
  overview?: string
  addedAt: number
}

const STORAGE_KEY = 'cineverse_watchlist_items'
const WATCHLIST_EVENT = 'cineverse:watchlist-updated'

/** Read watchlist from localStorage. */
export function getWatchlist(): WatchlistItem[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    return JSON.parse(raw) as WatchlistItem[]
  } catch (err) {
    console.error('Failed to read watchlist:', err)
    return []
  }
}

/** Check if item is currently in watchlist. */
export function isInWatchlist(id: number, mediaType: 'movie' | 'tv'): boolean {
  const items = getWatchlist()
  return items.some((item) => item.id === id && item.media_type === mediaType)
}

/** Add item to watchlist. */
export function addToWatchlist(item: Omit<WatchlistItem, 'addedAt'>): void {
  if (typeof window === 'undefined') return
  const current = getWatchlist()
  if (current.some((i) => i.id === item.id && i.media_type === item.media_type)) {
    return
  }
  const updated: WatchlistItem[] = [{ ...item, addedAt: Date.now() }, ...current]
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated))
    window.dispatchEvent(new CustomEvent(WATCHLIST_EVENT, { detail: { id: item.id, mediaType: item.media_type, action: 'add' } }))
  } catch (err) {
    console.error('Failed to save to watchlist:', err)
  }
}

/** Remove item from watchlist. */
export function removeFromWatchlist(id: number, mediaType: 'movie' | 'tv'): void {
  if (typeof window === 'undefined') return
  const current = getWatchlist()
  const updated = current.filter((i) => !(i.id === id && i.media_type === mediaType))
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated))
    window.dispatchEvent(new CustomEvent(WATCHLIST_EVENT, { detail: { id, mediaType, action: 'remove' } }))
  } catch (err) {
    console.error('Failed to remove from watchlist:', err)
  }
}

/** Toggle item in watchlist. Returns new presence status (true if added, false if removed). */
export function toggleWatchlist(item: Omit<WatchlistItem, 'addedAt'>): boolean {
  if (isInWatchlist(item.id, item.media_type)) {
    removeFromWatchlist(item.id, item.media_type)
    return false
  } else {
    addToWatchlist(item)
    return true
  }
}

/** Subscribe to watchlist changes. Returns unsubscribe cleanup. */
export function subscribeWatchlist(callback: () => void): () => void {
  if (typeof window === 'undefined') return () => {}
  window.addEventListener(WATCHLIST_EVENT, callback)
  window.addEventListener('storage', callback)
  return () => {
    window.removeEventListener(WATCHLIST_EVENT, callback)
    window.removeEventListener('storage', callback)
  }
}
