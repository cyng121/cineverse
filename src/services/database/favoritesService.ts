// ──────────────────────────────────────────────────────────────
// Favorites Service — Persistent Local Storage with Event Sync & Supabase
// ──────────────────────────────────────────────────────────────

import { supabase } from '@/utils/supabase/client'
import { getCurrentUser } from '@/services/auth/authService'

export interface FavoriteItem {
  id: number
  title: string
  poster_path: string | null
  backdrop_path: string | null
  vote_average: number
  release_date?: string
  media_type: 'movie' | 'tv'
  overview?: string
  createdAt: number
}

const STORAGE_KEY = 'cineverse_favorites_items'
const FAVORITES_EVENT = 'cineverse:favorites-updated'

/** Read favorites from localStorage. Zero mock data. */
export function getFavorites(): FavoriteItem[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as FavoriteItem[]
    // Strictly exclude any legacy mock movies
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
    console.error('Failed to read favorites:', err)
    return []
  }
}

/** Check if item is currently in favorites. */
export function isFavorite(id: number, mediaType: 'movie' | 'tv'): boolean {
  const items = getFavorites()
  return items.some((item) => item.id === id && item.media_type === mediaType)
}

/** Add item to favorites and sync with Supabase. */
export function addToFavorites(item: Omit<FavoriteItem, 'createdAt'>): void {
  if (typeof window === 'undefined') return
  const current = getFavorites()
  if (current.some((i) => i.id === item.id && i.media_type === item.media_type)) {
    return
  }

  const newItem: FavoriteItem = { ...item, createdAt: Date.now() }
  const updated: FavoriteItem[] = [newItem, ...current]

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated))
    window.dispatchEvent(
      new CustomEvent(FAVORITES_EVENT, {
        detail: { id: item.id, mediaType: item.media_type, action: 'add' },
      }),
    )

    // Sync to Supabase favorites table in background
    const user = getCurrentUser()
    if (user && supabase) {
      supabase
        .from('favorites')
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
            created_at: new Date(newItem.createdAt).toISOString(),
          },
          { onConflict: 'user_id,media_id,media_type' },
        )
        .then(
          ({ error }) => {
            if (error && error.code !== '42P01') {
              console.debug('Supabase favorites sync notice:', error.message)
            }
          },
          () => {},
        )
    }
  } catch (err) {
    console.error('Failed to save to favorites:', err)
  }
}

/** Remove item from favorites and sync with Supabase. */
export function removeFromFavorites(id: number, mediaType: 'movie' | 'tv'): void {
  if (typeof window === 'undefined') return
  const current = getFavorites()
  const updated = current.filter((i) => !(i.id === id && i.media_type === mediaType))

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated))
    window.dispatchEvent(
      new CustomEvent(FAVORITES_EVENT, { detail: { id, mediaType, action: 'remove' } }),
    )

    // Sync deletion to Supabase
    const user = getCurrentUser()
    if (user && supabase) {
      supabase
        .from('favorites')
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
    console.error('Failed to remove from favorites:', err)
  }
}

/** Clear all favorites. */
export function clearFavorites(): void {
  if (typeof window === 'undefined') return
  try {
    localStorage.removeItem(STORAGE_KEY)
    window.dispatchEvent(new CustomEvent(FAVORITES_EVENT))

    const user = getCurrentUser()
    if (user && supabase) {
      supabase
        .from('favorites')
        .delete()
        .eq('user_id', user.id || user.email || 'guest')
        .then(
          () => {},
          () => {},
        )
    }
  } catch (err) {
    console.error('Failed to clear favorites:', err)
  }
}

/** Toggle item in favorites. Returns new presence status (true if favorited, false if unfavorited). */
export function toggleFavorite(item: Omit<FavoriteItem, 'createdAt'>): boolean {
  if (isFavorite(item.id, item.media_type)) {
    removeFromFavorites(item.id, item.media_type)
    return false
  } else {
    addToFavorites(item)
    return true
  }
}

/** Fetch and merge favorites from Supabase for the logged in user. */
export async function syncFavoritesFromSupabase(): Promise<FavoriteItem[]> {
  const user = getCurrentUser()
  if (!user || !supabase) return getFavorites()

  try {
    const { data, error } = await supabase
      .from('favorites')
      .select('*')
      .eq('user_id', user.id || user.email || 'guest')
      .order('created_at', { ascending: false })

    if (error || !data || data.length === 0) {
      return getFavorites()
    }

    const remoteItems: FavoriteItem[] = data.map((row) => ({
      id: Number(row.media_id),
      media_type: row.media_type as 'movie' | 'tv',
      title: row.title,
      poster_path: row.poster_path,
      backdrop_path: row.backdrop_path,
      vote_average: Number(row.vote_average) || 0,
      release_date: row.release_date || undefined,
      overview: row.overview || undefined,
      createdAt: new Date(row.created_at).getTime() || Date.now(),
    }))

    if (remoteItems.length > 0) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(remoteItems))
      window.dispatchEvent(new CustomEvent(FAVORITES_EVENT))
    }

    return remoteItems
  } catch {
    return getFavorites()
  }
}

/** Subscribe to favorites changes across the app. */
export function subscribeFavorites(callback: () => void): () => void {
  if (typeof window === 'undefined') return () => {}
  window.addEventListener(FAVORITES_EVENT, callback)
  window.addEventListener('storage', callback)
  return () => {
    window.removeEventListener(FAVORITES_EVENT, callback)
    window.removeEventListener('storage', callback)
  }
}
