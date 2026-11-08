// ──────────────────────────────────────────────────────────────
// Ratings Service (Supabase + Local Storage)
// ──────────────────────────────────────────────────────────────

import { supabase } from '@/utils/supabase/client'
import { getCurrentUser } from '@/services/auth/authService'

export interface UserRating {
  mediaId: number
  mediaType: 'movie' | 'tv'
  rating: number
}

const RATINGS_KEY = 'cineverse_user_ratings'

export function getLocalRatings(): Record<string, number> {
  if (typeof window === 'undefined') return {}
  try {
    const raw = localStorage.getItem(RATINGS_KEY)
    return raw ? JSON.parse(raw) : {}
  } catch {
    return {}
  }
}

export function getMediaRatingKey(mediaType: 'movie' | 'tv', mediaId: number): string {
  return `${mediaType}_${mediaId}`
}

export async function getUserRating(
  mediaId: number,
  mediaType: 'movie' | 'tv',
): Promise<number | null> {
  const localMap = getLocalRatings()
  const key = getMediaRatingKey(mediaType, mediaId)
  if (localMap[key]) return localMap[key]

  const user = getCurrentUser()
  if (!user || !supabase) return null

  try {
    const { data } = await supabase
      .from('user_ratings')
      .select('rating')
      .eq('user_id', user.id)
      .eq('media_id', mediaId)
      .eq('media_type', mediaType)
      .maybeSingle()

    if (data?.rating) {
      localMap[key] = data.rating
      localStorage.setItem(RATINGS_KEY, JSON.stringify(localMap))
      return data.rating
    }
  } catch {}

  return null
}

export async function setUserRating(
  mediaId: number,
  mediaType: 'movie' | 'tv',
  rating: number,
): Promise<{ success: boolean; error?: string }> {
  const user = getCurrentUser()
  if (!user) {
    return { success: false, error: 'Please sign in to rate this title.' }
  }

  // Save locally
  const localMap = getLocalRatings()
  const key = getMediaRatingKey(mediaType, mediaId)
  localMap[key] = rating
  try {
    localStorage.setItem(RATINGS_KEY, JSON.stringify(localMap))
  } catch {}

  if (supabase) {
    try {
      await supabase.from('user_ratings').upsert(
        {
          user_id: user.id || user.email || 'guest',
          media_id: mediaId,
          media_type: mediaType,
          rating,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'user_id,media_id,media_type' },
      )
    } catch (err) {
      console.debug('Error saving rating to Supabase:', err)
    }
  }

  return { success: true }
}
