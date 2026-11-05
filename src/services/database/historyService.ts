// ──────────────────────────────────────────────────────────────
// Watch History Service — Persistent Local Storage with Event Sync & Supabase
// ──────────────────────────────────────────────────────────────

import { supabase } from '@/utils/supabase/client'
import { getCurrentUser } from '@/services/auth/authService'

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
const CLEANUP_KEY = 'cineverse_mock_purged_v2'

function purgeLegacyMockData() {
  if (typeof window === 'undefined') return
  try {
    if (!localStorage.getItem(CLEANUP_KEY)) {
      localStorage.setItem(CLEANUP_KEY, 'true')
      const raw = localStorage.getItem(STORAGE_KEY)
      if (raw) {
        const items = JSON.parse(raw) as HistoryItem[]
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

/** Read watch history from localStorage. */
export function getWatchHistory(): HistoryItem[] {
  if (typeof window === 'undefined') return []
  try {
    purgeLegacyMockData()
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as HistoryItem[]
    // Strictly exclude legacy mock movies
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
    console.error('Failed to read watch history:', err)
    return []
  }
}

/** Record a watch event (movie or episode) in localStorage and sync with Supabase. */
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

    const newRecord: HistoryItem = { ...item, watchedAt: Date.now() }
    const updated: HistoryItem[] = [newRecord, ...filtered].slice(0, MAX_HISTORY_ITEMS)

    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated))
    window.dispatchEvent(
      new CustomEvent(HISTORY_EVENT, { detail: { item: updated[0] } }),
    )

    // Sync to Supabase watch_history in background if available
    const user = getCurrentUser()
    if (user && supabase) {
      supabase
        .from('watch_history')
        .upsert(
          {
            user_id: user.id || user.email || 'guest',
            media_id: item.id,
            media_type: item.mediaType,
            title: item.title,
            poster_path: item.poster_path,
            backdrop_path: item.backdrop_path,
            vote_average: item.vote_average,
            season: item.season || null,
            episode: item.episode || null,
            episode_title: item.episodeTitle || null,
            watched_at: new Date(newRecord.watchedAt).toISOString(),
          },
          { onConflict: 'user_id,media_id,media_type,season,episode' },
        )
        .then(
          ({ error }) => {
            if (error && error.code !== '42P01') {
              console.debug('Supabase watch_history sync notice:', error.message)
            }
          },
          () => {},
        )
    }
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

    // Sync deletion to Supabase
    const user = getCurrentUser()
    if (user && supabase) {
      supabase
        .from('watch_history')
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
    console.error('Failed to remove from watch history:', err)
  }
}

/** Clear all history. */
export function clearWatchHistory(): void {
  if (typeof window === 'undefined') return
  try {
    localStorage.removeItem(STORAGE_KEY)
    window.dispatchEvent(new CustomEvent(HISTORY_EVENT))

    // Sync clear to Supabase
    const user = getCurrentUser()
    if (user && supabase) {
      supabase
        .from('watch_history')
        .delete()
        .eq('user_id', user.id || user.email || 'guest')
        .then(
          () => {},
          () => {},
        )
    }
  } catch (err) {
    console.error('Failed to clear watch history:', err)
  }
}

/** Fetch and merge history from Supabase for the logged in user. */
export async function syncHistoryFromSupabase(): Promise<HistoryItem[]> {
  const user = getCurrentUser()
  if (!user || !supabase) return getWatchHistory()

  try {
    const { data, error } = await supabase
      .from('watch_history')
      .select('*')
      .eq('user_id', user.id || user.email || 'guest')
      .order('watched_at', { ascending: false })
      .limit(MAX_HISTORY_ITEMS)

    if (error || !data || data.length === 0) {
      return getWatchHistory()
    }

    const remoteItems: HistoryItem[] = data.map((row) => ({
      id: Number(row.media_id),
      mediaType: row.media_type as 'movie' | 'tv',
      title: row.title,
      poster_path: row.poster_path,
      backdrop_path: row.backdrop_path,
      vote_average: Number(row.vote_average) || 0,
      season: row.season ? Number(row.season) : undefined,
      episode: row.episode ? Number(row.episode) : undefined,
      episodeTitle: row.episode_title || undefined,
      watchedAt: new Date(row.watched_at).getTime() || Date.now(),
    }))

    // Save remote items to localStorage
    if (remoteItems.length > 0) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(remoteItems))
      window.dispatchEvent(new CustomEvent(HISTORY_EVENT))
    }

    return remoteItems
  } catch {
    return getWatchHistory()
  }
}

/** Subscribe to history changes across the application. */
export function subscribeHistory(callback: () => void): () => void {
  if (typeof window === 'undefined') return () => {}
  window.addEventListener(HISTORY_EVENT, callback)
  return () => window.removeEventListener(HISTORY_EVENT, callback)
}
