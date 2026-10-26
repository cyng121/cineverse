// ──────────────────────────────────────────────────────────────
// Watch History Service — Persistent Local Storage with Event Sync
// ──────────────────────────────────────────────────────────────

export interface HistoryItem {
  id: number
  mediaType: 'movie' | 'tv'
  title: string
  poster_path: string | null
  backdrop_path: string | null
  vote_average: number
  season?: number
  episode?: number
  episodeTitle?: string
  watchedAt: number
}

const STORAGE_KEY = 'cineverse_watch_history'
const HISTORY_EVENT = 'cineverse:history-updated'
const MAX_HISTORY_ITEMS = 60

/** Read watch history from localStorage. */
export function getWatchHistory(): HistoryItem[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    return JSON.parse(raw) as HistoryItem[]
  } catch (err) {
    console.error('Failed to read watch history:', err)
    return []
  }
}

/** Record a watch event (movie or episode). */
export function recordWatch(item: Omit<HistoryItem, 'watchedAt'>): void {
  if (typeof window === 'undefined') return
  try {
    const current = getWatchHistory()
    // Remove previous entry for this exact title/episode if exists
    const filtered = current.filter((existing) => {
      if (item.mediaType === 'movie') {
        return !(existing.id === item.id && existing.mediaType === 'movie')
      }
      return !(
        existing.id === item.id &&
        existing.mediaType === 'tv' &&
        existing.season === item.season &&
        existing.episode === item.episode
      )
    })

    const updated: HistoryItem[] = [
      { ...item, watchedAt: Date.now() },
      ...filtered,
    ].slice(0, MAX_HISTORY_ITEMS)

    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated))
    window.dispatchEvent(
      new CustomEvent(HISTORY_EVENT, { detail: { item: updated[0] } }),
    )
  } catch (err) {
    console.error('Failed to record watch history:', err)
  }
}

/** Get the last watched episode for a given TV series. */
export function getLastWatchedEpisode(
  tvId: number,
): { season: number; episode: number } | null {
  const history = getWatchHistory()
  const found = history.find(
    (item) => item.id === tvId && item.mediaType === 'tv' && item.season && item.episode,
  )
  if (found && found.season && found.episode) {
    return { season: found.season, episode: found.episode }
  }
  return null
}

/** Remove an item from history. */
export function removeFromHistory(id: number, mediaType: 'movie' | 'tv'): void {
  if (typeof window === 'undefined') return
  try {
    const current = getWatchHistory()
    const updated = current.filter(
      (item) => !(item.id === id && item.mediaType === mediaType),
    )
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated))
    window.dispatchEvent(new CustomEvent(HISTORY_EVENT))
  } catch (err) {
    console.error('Failed to remove from watch history:', err)
  }
}

/** Clear all history. */
export function clearWatchHistory(): void {
  if (typeof window === 'undefined') return
  try {
    localStorage.removeItem(STORAGE_KEY)
    window.dispatchEvent(new CustomEvent(HISTORY_EVENT))
  } catch (err) {
    console.error('Failed to clear watch history:', err)
  }
}

/** Subscribe to history changes across the application. */
export function subscribeHistory(callback: () => void): () => void {
  if (typeof window === 'undefined') return () => {}
  window.addEventListener(HISTORY_EVENT, callback)
  return () => window.removeEventListener(HISTORY_EVENT, callback)
}
