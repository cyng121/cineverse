// ──────────────────────────────────────────────────────────────
// Watchlist Service — Persistent Local Storage with Event Sync & Supabase
// ──────────────────────────────────────────────────────────────

import { supabase } from '@/utils/supabase/client'
import { getCurrentUser } from '@/services/auth/authService'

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
const CLEANUP_KEY = 'cineverse_watchlist_mock_purged_v2'

function purgeLegacyWatchlistMockData() {
  if (typeof window === 'undefined') return
  try {
    if (!localStorage.getItem(CLEANUP_KEY)) {
      localStorage.setItem(CLEANUP_KEY, 'true')
      const raw = localStorage.getItem(STORAGE_KEY)
      if (raw) {
        const items = JSON.parse(raw) as WatchlistItem[]
        const cleaned = items.filter(
          (i) =>
            !(
              i.id === 157336 ||
              i.id === 693134 ||
              i.title === 'Interstellar' ||
              i.title === 'Dune: Part Two'
            ),
        )
        if (cleaned.length === 0) {
          localStorage.removeItem(STORAGE_KEY)
        } else {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(cleaned))
        }
      }
    }
  } catch {
    // Ignore storage errors
  }
}

/** Read watchlist from localStorage. */
export function getWatchlist(): WatchlistItem[] {
  if (typeof window === 'undefined') return []
  try {
    purgeLegacyWatchlistMockData()
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as WatchlistItem[]
    return parsed.filter(
      (i) =>
        !(
          i.id === 157336 ||
          i.id === 693134 ||
          i.title === 'Interstellar' ||
          i.title === 'Dune: Part Two'
        ),
    )
  } catch (err) {
    console.error('Failed to read watchlist:', err)
    return []
  }
}

/** Clear all watchlist items. */
export function clearWatchlist(): void {
  if (typeof window === 'undefined') return
  try {
    localStorage.removeItem(STORAGE_KEY)
    window.dispatchEvent(new CustomEvent(WATCHLIST_EVENT))

    const user = getCurrentUser()
    if (user && supabase) {
      supabase
        .from('watchlist')
        .delete()
        .eq('user_id', user.id || user.email || 'guest')
        .then(
          () => {},
          () => {},
        )
    }
  } catch (err) {
    console.error('Failed to clear watchlist:', err)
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
  const newItem: WatchlistItem = { ...item, addedAt: Date.now() }
  const updated: WatchlistItem[] = [newItem, ...current]
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated))
    window.dispatchEvent(
      new CustomEvent(WATCHLIST_EVENT, {
        detail: { id: item.id, mediaType: item.media_type, action: 'add' },
      }),
    )

    // Sync to Supabase watchlist table in background if available
    const user = getCurrentUser()
    if (user && supabase) {
      supabase
        .from('watchlist')
        .upsert(
          {
            user_id: user.id || user.email || 'guest',
            media_id: item.id,
            media_type: item.media_type,
            title: item.title,
            poster_path: item.poster_path,
            backdrop_path: item.backdrop_path,
            vote_average: item.vote_average,
            release_date: item.release_date || null,
            overview: item.overview || null,
            added_at: new Date(newItem.addedAt).toISOString(),
          },
          { onConflict: 'user_id,media_id,media_type' },
        )
        .then(
          ({ error }) => {
            if (error && error.code !== '42P01') {
              console.debug('Supabase watchlist sync notice:', error.message)
            }
          },
          () => {},
        )
    }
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
    window.dispatchEvent(
      new CustomEvent(WATCHLIST_EVENT, { detail: { id, mediaType, action: 'remove' } }),
    )

    // Sync deletion to Supabase
    const user = getCurrentUser()
    if (user && supabase) {
      supabase
        .from('watchlist')
        .delete()
        .eq('user_id', user.id || user.email || 'guest')
        .eq('media_id', id)
        .eq('media_type', mediaType)
        .then(
          () => {},
          () => {},
        )
    }
  } catch (err) {
    console.error('Failed to remove from watchlist:', err)
  }
}

/** Fetch and merge watchlist from Supabase for the logged in user. */
export async function syncWatchlistFromSupabase(): Promise<WatchlistItem[]> {
  const user = getCurrentUser()
  if (!user || !supabase) return getWatchlist()

  try {
    const { data, error } = await supabase
      .from('watchlist')
      .select('*')
      .eq('user_id', user.id || user.email || 'guest')
      .order('added_at', { ascending: false })

    if (error || !data || data.length === 0) {
      return getWatchlist()
    }

    const remoteItems: WatchlistItem[] = data.map((row) => ({
      id: Number(row.media_id),
      media_type: row.media_type as 'movie' | 'tv',
      title: row.title,
      poster_path: row.poster_path,
      backdrop_path: row.backdrop_path,
      vote_average: Number(row.vote_average) || 0,
      release_date: row.release_date || undefined,
      overview: row.overview || undefined,
      addedAt: new Date(row.added_at).getTime() || Date.now(),
    }))

    if (remoteItems.length > 0) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(remoteItems))
      window.dispatchEvent(new CustomEvent(WATCHLIST_EVENT))
    }

    return remoteItems
  } catch {
    return getWatchlist()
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
