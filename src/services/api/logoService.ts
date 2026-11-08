import { tmdbFetch, tmdbImage } from '@/services/api/client'
import type { TMDBImagesResponse, TMDBImageItem } from '@/types/api'

// In-memory cache to prevent redundant network calls during slide rotation
const logoCache = new Map<string, string | null>()

/**
 * Synchronous lookup for cached clear logo.
 */
export function getCachedMediaLogo(
  type: 'movie' | 'tv',
  id: number,
  preferredLanguage: string = 'en',
): string | null | undefined {
  const cacheKey = `${type}_${id}_${preferredLanguage}`
  if (logoCache.has(cacheKey)) {
    return logoCache.get(cacheKey) ?? null
  }
  return undefined
}

/**
 * Fetch high-quality clear logo (transparent title art) from TMDB.
 * Prioritizes:
 * 1. Requested language (e.g., 'en', 'es', 'fr')
 * 2. English ('en')
 * 3. Language-neutral (null)
 * 4. First available logo
 * Falls back to null if none is available.
 */
export async function getMediaLogo(
  type: 'movie' | 'tv',
  id: number,
  preferredLanguage: string = 'en',
): Promise<string | null> {
  const cacheKey = `${type}_${id}_${preferredLanguage}`
  if (logoCache.has(cacheKey)) {
    return logoCache.get(cacheKey) ?? null
  }

  try {
    const data = await tmdbFetch<TMDBImagesResponse>(`/${type}/${id}/images`, {
      include_image_language: `${preferredLanguage},en,null`,
    })

    if (!data.logos || data.logos.length === 0) {
      logoCache.set(cacheKey, null)
      return null
    }

    const logos = data.logos

    // Helper to score and rank logos
    const selectBestLogo = (items: TMDBImageItem[]): TMDBImageItem => {
      // 1. Check exact requested language
      const langMatches = items.filter((l) => l.iso_639_1 === preferredLanguage)
      if (langMatches.length > 0) {
        return langMatches.sort((a, b) => b.vote_average - a.vote_average || b.vote_count - a.vote_count)[0]
      }

      // 2. Fall back to English
      if (preferredLanguage !== 'en') {
        const enMatches = items.filter((l) => l.iso_639_1 === 'en')
        if (enMatches.length > 0) {
          return enMatches.sort((a, b) => b.vote_average - a.vote_average || b.vote_count - a.vote_count)[0]
        }
      }

      // 3. Fall back to language-neutral (null)
      const neutralMatches = items.filter((l) => !l.iso_639_1)
      if (neutralMatches.length > 0) {
        return neutralMatches.sort((a, b) => b.vote_average - a.vote_average || b.vote_count - a.vote_count)[0]
      }

      // 4. Any logo with highest vote
      return [...items].sort((a, b) => b.vote_average - a.vote_average || b.vote_count - a.vote_count)[0]
    }

    const chosen = selectBestLogo(logos)
    const logoUrl = chosen?.file_path ? tmdbImage(chosen.file_path, 'w500') : null

    logoCache.set(cacheKey, logoUrl)
    return logoUrl
  } catch (err) {
    console.warn(`[TMDB Clear Logo] Failed to fetch logo for ${type} ${id}:`, err)
    logoCache.set(cacheKey, null)
    return null
  }
}

/**
 * Fetch logos in parallel for multiple items (e.g. Hero slides).
 */
export async function getBatchMediaLogos(
  type: 'movie' | 'tv',
  ids: number[],
  preferredLanguage: string = 'en',
): Promise<Record<number, string | null>> {
  const map: Record<number, string | null> = {}
  await Promise.all(
    ids.map(async (id) => {
      map[id] = await getMediaLogo(type, id, preferredLanguage)
    }),
  )
  return map
}
