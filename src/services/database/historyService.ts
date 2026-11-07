// ──────────────────────────────────────────────────────────────
// Watch History Service — Persistent Local Storage with Event Sync & Supabase
// Enforces exactly ONE unique entry per movie or episode, updated on every visit.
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
  watchedAt: number // Timestamp in milliseconds
  last_watched_at?: string // ISO timestamp string
  history_key?: string // Unique identifier: movie_{id} or tv_{id}_s{s}_e{e}
  progress?: number // Playback position in seconds
  duration?: number // Total duration in seconds
  progress_percentage?: number // Percentage 0 - 100
}

const STORAGE_KEY = 'cineverse_watch_history'
const HISTORY_EVENT = 'cineverse:history-updated'
const MAX_HISTORY_ITEMS = 60
const HISTORY_BROADCAST_CHANNEL = 'cineverse_history_sync_channel'

/**
 * Generate a canonical unique identifier for a movie or TV/Anime episode.
 * - Movie: "movie_550"
 * - TV / Anime Episode: "tv_1399_s1_e1"
 * This guarantees watching the same movie or episode updates that single entry,
 * while distinct episodes remain separate entries.
 */
export function getHistoryKey(
  mediaId: number | string,
  mediaType: string,
  season?: number | null,
  episode?: number | null,
): string {
  const normType = mediaType === 'tv' ? 'tv' : 'movie'
  if (normType === 'movie') {
    return `movie_${mediaId}`
  }
  const s = season !== undefined && season !== null ? Number(season) : 1
  const e = episode !== undefined && episode !== null ? Number(episode) : 1
  return `tv_${mediaId}_s${s}_e${e}`
}

/**
 * Deduplicate an array of history items by history_key.
 * Always keeps the newest watched timestamp and merges playback progress.
 */
export function deduplicateHistory(items: HistoryItem[]): HistoryItem[] {
  const map = new Map<string, HistoryItem>()

  for (const item of items) {
    const key =
      item.history_key ||
      getHistoryKey(item.id, item.mediaType, item.season, item.episode)

    const existing = map.get(key)
    if (!existing) {
      map.set(key, { ...item, history_key: key })
    } else {
      // Pick the item with the newest timestamp
      const itemTimestamp = item.watchedAt || 0
      const existingTimestamp = existing.watchedAt || 0
      const isItemNewer = itemTimestamp >= existingTimestamp
      const newer = isItemNewer ? item : existing
      const older = isItemNewer ? existing : item

      map.set(key, {
        ...newer,
        history_key: key,
        // Preserve progress if the newer record omitted it
        progress:
          newer.progress !== undefined ? newer.progress : (older.progress || 0),
        duration: newer.duration || older.duration || 0,
        progress_percentage:
          newer.progress_percentage !== undefined
            ? newer.progress_percentage
            : (older.progress_percentage || 0),
      })
    }
  }

  return Array.from(map.values()).sort(
    (a, b) => (b.watchedAt || 0) - (a.watchedAt || 0),
  )
}

/**
 * Broadcast history update across browser tabs
 */
function broadcastHistoryChange() {
  if (typeof window === 'undefined') return
  try {
    if ('BroadcastChannel' in window) {
      const channel = new BroadcastChannel(HISTORY_BROADCAST_CHANNEL)
      channel.postMessage({ timestamp: Date.now() })
      channel.close()
    }
  } catch {}
}

/** Read watch history from localStorage (always strictly deduplicated). */
export function getWatchHistory(): HistoryItem[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as HistoryItem[]
    const deduped = deduplicateHistory(parsed)

    // Self-heal storage if duplicates existed
    if (deduped.length !== parsed.length) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(deduped))
    }
    return deduped
  } catch (err) {
    console.error('Failed to read watch history:', err)
    return []
  }
}

/**
 * Record or update a watch event for a movie or TV/Anime episode.
 * If this title or episode was previously watched:
 * - Updates `watchedAt` and `last_watched_at` to the current time.
 * - Updates/preserves playback progress and duration.
 * - Moves the entry to the very top of the list.
 * - Strictly maintains ONE entry per movie or episode (zero duplicates).
 */
export function recordWatch(
  item: Omit<HistoryItem, 'watchedAt' | 'last_watched_at' | 'history_key'> & {
    watchedAt?: number
    last_watched_at?: string
    progress?: number
    duration?: number
  },
): void {
  if (typeof window === 'undefined') return
  try {
    const current = getWatchHistory()
    const historyKey = getHistoryKey(
      item.id,
      item.mediaType,
      item.season,
      item.episode,
    )

    // Check for existing entry to preserve previous playback progress if not supplied
    const existing = current.find(
      (i) =>
        (i.history_key ||
          getHistoryKey(i.id, i.mediaType, i.season, i.episode)) === historyKey,
    )

    const now = Date.now()
    const nowIso = new Date(now).toISOString()

    const finalProgress =
      item.progress !== undefined ? item.progress : (existing?.progress || 0)
    const finalDuration = item.duration || existing?.duration || 0
    const progressPercentage =
      finalDuration > 0
        ? Math.min(100, Math.round((finalProgress / finalDuration) * 100))
        : (existing?.progress_percentage || 0)

    const updatedRecord: HistoryItem = {
      ...item,
      watchedAt: now,
      last_watched_at: nowIso,
      history_key: historyKey,
      progress: finalProgress,
      duration: finalDuration,
      progress_percentage: progressPercentage,
    }

    // Filter out previous occurrence of this exact movie or episode
    const remaining = current.filter(
      (existingItem) =>
        (existingItem.history_key ||
          getHistoryKey(
            existingItem.id,
            existingItem.mediaType,
            existingItem.season,
            existingItem.episode,
          )) !== historyKey,
    )

    // Prepend updated record to top and enforce cap
    const updatedList = [updatedRecord, ...remaining].slice(0, MAX_HISTORY_ITEMS)

    localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedList))
    window.dispatchEvent(
      new CustomEvent(HISTORY_EVENT, { detail: { item: updatedRecord } }),
    )
    broadcastHistoryChange()

    // Sync to Supabase watch_history table using the unique history_key
    syncWatchRecordToSupabase(updatedRecord)
  } catch (err) {
    console.error('Failed to record watch history:', err)
  }
}

/**
 * Update playback progress (e.g. current seconds watched & total duration)
 * for an existing history entry without duplicating.
 */
export function updateWatchProgress(
  mediaId: number,
  mediaType: 'movie' | 'tv',
  options: {
    season?: number
    episode?: number
    progress: number
    duration?: number
    title?: string
    poster_path?: string | null
    backdrop_path?: string | null
    vote_average?: number
  },
): void {
  if (typeof window === 'undefined') return
  try {
    const current = getWatchHistory()
    const historyKey = getHistoryKey(
      mediaId,
      mediaType,
      options.season,
      options.episode,
    )

    const existingIndex = current.findIndex(
      (i) =>
        (i.history_key ||
          getHistoryKey(i.id, i.mediaType, i.season, i.episode)) === historyKey,
    )

    const now = Date.now()
    const nowIso = new Date(now).toISOString()
    const duration = options.duration || (existingIndex >= 0 ? current[existingIndex].duration : 0) || 0
    const progressPercentage =
      duration > 0 ? Math.min(100, Math.round((options.progress / duration) * 100)) : 0

    let updatedItem: HistoryItem

    if (existingIndex >= 0) {
      const existing = current[existingIndex]
      updatedItem = {
        ...existing,
        progress: options.progress,
        duration,
        progress_percentage: progressPercentage,
        watchedAt: now,
        last_watched_at: nowIso,
      }
      current.splice(existingIndex, 1)
      current.unshift(updatedItem)
    } else {
      updatedItem = {
        id: mediaId,
        mediaType,
        title: options.title || 'Unknown Title',
        poster_path: options.poster_path || null,
        backdrop_path: options.backdrop_path || null,
        vote_average: options.vote_average || 0,
        season: options.season,
        episode: options.episode,
        watchedAt: now,
        last_watched_at: nowIso,
        history_key: historyKey,
        progress: options.progress,
        duration,
        progress_percentage: progressPercentage,
      }
      current.unshift(updatedItem)
    }

    const deduped = deduplicateHistory(current).slice(0, MAX_HISTORY_ITEMS)
    localStorage.setItem(STORAGE_KEY, JSON.stringify(deduped))
    window.dispatchEvent(
      new CustomEvent(HISTORY_EVENT, { detail: { item: updatedItem } }),
    )

    syncWatchRecordToSupabase(updatedItem)
  } catch (err) {
    console.error('Failed to update watch progress:', err)
  }
}

/**
 * Get resume position and progress for a movie or TV episode.
 */
export function getResumePosition(
  mediaId: number,
  mediaType: 'movie' | 'tv',
  season?: number,
  episode?: number,
): {
  progress: number
  duration: number
  progress_percentage: number
  lastWatchedAt?: number
} | null {
  const current = getWatchHistory()
  const historyKey = getHistoryKey(mediaId, mediaType, season, episode)

  const found = current.find(
    (i) =>
      (i.history_key ||
        getHistoryKey(i.id, i.mediaType, i.season, i.episode)) === historyKey,
  )

  if (found && (found.progress || found.duration)) {
    return {
      progress: found.progress || 0,
      duration: found.duration || 0,
      progress_percentage: found.progress_percentage || 0,
      lastWatchedAt: found.watchedAt,
    }
  }
  return null
}

/**
 * Helper to sync a single watch record to Supabase with upsert on history_key.
 */
async function syncWatchRecordToSupabase(item: HistoryItem): Promise<void> {
  const user = getCurrentUser()
  if (!user || !supabase) return

  const historyKey =
    item.history_key ||
    getHistoryKey(item.id, item.mediaType, item.season, item.episode)

  const payload = {
    user_id: user.id || user.email || 'guest',
    history_key: historyKey,
    media_id: item.id,
    media_type: item.mediaType,
    title: item.title,
    poster_path: item.poster_path,
    backdrop_path: item.backdrop_path,
    vote_average: item.vote_average,
    season: item.season || null,
    episode: item.episode || null,
    episode_title: item.episodeTitle || null,
    watched_at: new Date(item.watchedAt).toISOString(),
    last_watched_at: item.last_watched_at || new Date(item.watchedAt).toISOString(),
    progress: item.progress || 0,
    duration: item.duration || 0,
    progress_percentage: item.progress_percentage || 0,
  }

  try {
    // 1. Primary path: upsert using onConflict history_key
    const { error } = await supabase
      .from('watch_history')
      .upsert(payload, { onConflict: 'user_id,history_key' })

    if (error) {
      // If history_key column doesn't exist yet in user's Supabase schema, fallback gracefully
      if (error.code === '42703' || error.message.includes('history_key')) {
        await fallbackSupabaseUpsert(user.id || user.email || 'guest', item)
      } else {
        console.debug('Supabase watch_history upsert note:', error.message)
      }
    }
  } catch (err) {
    console.debug('Failed to sync watch history to Supabase:', err)
  }
}

/**
 * Fallback upsert for schemas without history_key column:
 * Checks for existing row by (user_id, media_id, media_type, season, episode) and updates it.
 */
async function fallbackSupabaseUpsert(userId: string, item: HistoryItem) {
  if (!supabase) return
  try {
    let query = supabase
      .from('watch_history')
      .select('id')
      .eq('user_id', userId)
      .eq('media_id', item.id)
      .eq('media_type', item.mediaType)

    if (item.mediaType === 'tv') {
      if (item.season !== undefined) query = query.eq('season', item.season)
      if (item.episode !== undefined) query = query.eq('episode', item.episode)
    }

    const { data } = await query.maybeSingle()

    if (data?.id) {
      await supabase
        .from('watch_history')
        .update({
          watched_at: new Date(item.watchedAt).toISOString(),
          title: item.title,
          poster_path: item.poster_path,
          backdrop_path: item.backdrop_path,
        })
        .eq('id', data.id)
    } else {
      await supabase.from('watch_history').insert({
        user_id: userId,
        media_id: item.id,
        media_type: item.mediaType,
        title: item.title,
        poster_path: item.poster_path,
        backdrop_path: item.backdrop_path,
        vote_average: item.vote_average,
        season: item.season || null,
        episode: item.episode || null,
        episode_title: item.episodeTitle || null,
        watched_at: new Date(item.watchedAt).toISOString(),
      })
    }
  } catch {}
}

/** Get the last watched episode for a given TV series. */
export function getLastWatchedEpisode(
  tvId: number,
): { season: number; episode: number } | null {
  const history = getWatchHistory()
  const found = history.find(
    (item) =>
      item.id === tvId &&
      item.mediaType === 'tv' &&
      item.season !== undefined &&
      item.episode !== undefined,
  )
  if (found && found.season !== undefined && found.episode !== undefined) {
    return { season: found.season, episode: found.episode }
  }
  return null
}

/**
 * Remove a specific item from history.
 * If season/episode are passed, removes ONLY that specific episode!
 * If not passed and it's a movie, removes that movie.
 */
export function removeFromHistory(
  id: number,
  mediaType: 'movie' | 'tv',
  season?: number,
  episode?: number,
): void {
  if (typeof window === 'undefined') return
  try {
    const current = getWatchHistory()
    const targetKey = getHistoryKey(id, mediaType, season, episode)

    const updated = current.filter((item) => {
      const itemKey =
        item.history_key ||
        getHistoryKey(item.id, item.mediaType, item.season, item.episode)
      return itemKey !== targetKey
    })

    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated))
    window.dispatchEvent(new CustomEvent(HISTORY_EVENT))
    broadcastHistoryChange()

    // Sync deletion to Supabase
    const user = getCurrentUser()
    if (user && supabase) {
      let query = supabase
        .from('watch_history')
        .delete()
        .eq('user_id', user.id || user.email || 'guest')
        .eq('media_id', id)
        .eq('media_type', mediaType)

      if (mediaType === 'tv') {
        if (season !== undefined) query = query.eq('season', season)
        if (episode !== undefined) query = query.eq('episode', episode)
      }

      query.then(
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
    broadcastHistoryChange()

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

/** Fetch and merge history from Supabase for the logged in user, strictly deduplicated. */
export async function syncHistoryFromSupabase(): Promise<HistoryItem[]> {
  const user = getCurrentUser()
  if (!user || !supabase) return getWatchHistory()

  try {
    const { data, error } = await supabase
      .from('watch_history')
      .select('*')
      .eq('user_id', user.id || user.email || 'guest')
      .order('watched_at', { ascending: false })
      .limit(MAX_HISTORY_ITEMS * 2) // Fetch generous window to deduplicate any older remote duplicates

    if (error || !data || data.length === 0) {
      return getWatchHistory()
    }

    const remoteItems: HistoryItem[] = data.map((row) => {
      const season = row.season ? Number(row.season) : undefined
      const episode = row.episode ? Number(row.episode) : undefined
      const mediaType = row.media_type as 'movie' | 'tv'
      const key =
        row.history_key || getHistoryKey(row.media_id, mediaType, season, episode)

      return {
        id: Number(row.media_id),
        mediaType,
        title: row.title,
        poster_path: row.poster_path,
        backdrop_path: row.backdrop_path,
        vote_average: Number(row.vote_average) || 0,
        season,
        episode,
        episodeTitle: row.episode_title || undefined,
        watchedAt: new Date(row.last_watched_at || row.watched_at).getTime() || Date.now(),
        last_watched_at: row.last_watched_at || row.watched_at,
        history_key: key,
        progress: Number(row.progress) || 0,
        duration: Number(row.duration) || 0,
        progress_percentage: Number(row.progress_percentage) || 0,
      }
    })

    // Strict deduplication ensures only one entry per movie or episode
    const dedupedRemote = deduplicateHistory(remoteItems).slice(0, MAX_HISTORY_ITEMS)

    // Save remote items to localStorage
    if (dedupedRemote.length > 0) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(dedupedRemote))
      window.dispatchEvent(new CustomEvent(HISTORY_EVENT))
    }

    return dedupedRemote
  } catch {
    return getWatchHistory()
  }
}

/** Subscribe to history changes across the application and multi-tab BroadcastChannel. */
export function subscribeHistory(callback: () => void): () => void {
  if (typeof window === 'undefined') return () => {}

  window.addEventListener(HISTORY_EVENT, callback)

  let channel: BroadcastChannel | null = null
  if ('BroadcastChannel' in window) {
    try {
      channel = new BroadcastChannel(HISTORY_BROADCAST_CHANNEL)
      channel.onmessage = () => {
        callback()
      }
    } catch {}
  }

  return () => {
    window.removeEventListener(HISTORY_EVENT, callback)
    if (channel) {
      channel.close()
    }
  }
}
