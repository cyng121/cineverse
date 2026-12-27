import { tmdbBackdrop, tmdbFetch, tmdbImage } from '@/services/api/client'
import type { TMDBImagesResponse, TMDBImageItem } from '@/types/api'

export interface MediaBannerAssets {
  logo: string | null
  backdrop: string | null
}

// In-memory caches to prevent redundant network calls during slide rotation
const logoCache = new Map<string, string | null>()
const backdropCache = new Map<string, string | null>()
const inFlightAssets = new Map<string, Promise<MediaBannerAssets>>()

function resolutionTier(item: TMDBImageItem): number {
  const width = item.width || 0
  if (width >= 3840) return 3
  if (width >= 1920) return 2
  if (width >= 1280) return 1
  return 0
}

function scoreBackdrop(a: TMDBImageItem, b: TMDBImageItem): number {
  // 1. Resolution tier first (4K > 1080p > 720p > smaller)
  const tierDiff = resolutionTier(b) - resolutionTier(a)
  if (tierDiff !== 0) return tierDiff

  // 2. Exact pixel area (width * height)
  const areaA = (a.width || 0) * (a.height || 0)
  const areaB = (b.width || 0) * (b.height || 0)
  if (areaB !== areaA) return areaB - areaA

  // 3. Aspect ratio closest to standard 16:9 widescreen
  const idealRatio = 16 / 9
  const ratioDiffA = Math.abs((a.aspect_ratio || idealRatio) - idealRatio)
  const ratioDiffB = Math.abs((b.aspect_ratio || idealRatio) - idealRatio)
  if (Math.abs(ratioDiffA - ratioDiffB) > 0.08) return ratioDiffA - ratioDiffB

  // 4. Community quality score
  if (b.vote_average !== a.vote_average) return b.vote_average - a.vote_average
  return (b.vote_count || 0) - (a.vote_count || 0)
}

/**
 * Pick the highest-quality widescreen backdrop path from TMDB's images gallery.
 * Prioritizes textless (null language) 4K/1080p landscape artwork so banners stay
 * razor-sharp and never clash with the overlaid clear title logo.
 */
export function selectBestBackdropPath(
  backdrops?: TMDBImageItem[] | null,
  fallbackPath?: string | null,
): string | null {
  if (!backdrops || backdrops.length === 0) {
    return fallbackPath ?? null
  }

  const valid = backdrops.filter((b) => Boolean(b.file_path))
  if (valid.length === 0) {
    return fallbackPath ?? null
  }

  const widescreen = valid.filter((b) => b.aspect_ratio >= 1.55 && b.aspect_ratio <= 2.4)
  const pool = widescreen.length > 0 ? widescreen : valid

  // Prefer clean, textless backdrops first (iso_639_1 === null)
  const textless = pool.filter((b) => !b.iso_639_1)
  const rankedPool = textless.length > 0 ? textless : pool

  const best = [...rankedPool].sort(scoreBackdrop)[0]
  return best?.file_path ?? fallbackPath ?? null
}

/**
 * Pick the highest-quality transparent clear logo path from TMDB's images gallery.
 */
export function selectBestLogoPath(
  logos?: TMDBImageItem[] | null,
  preferredLanguage: string = 'en',
): string | null {
  if (!logos || logos.length === 0) return null

  const rank = (items: TMDBImageItem[]) =>
    [...items].sort((a, b) => {
      if (b.vote_average !== a.vote_average) return b.vote_average - a.vote_average
      if ((b.vote_count || 0) !== (a.vote_count || 0)) {
        return (b.vote_count || 0) - (a.vote_count || 0)
      }
      return (b.width || 0) - (a.width || 0)
    })[0]

  const langMatches = logos.filter((l) => l.iso_639_1 === preferredLanguage)
  if (langMatches.length > 0) return rank(langMatches)?.file_path ?? null

  if (preferredLanguage !== 'en') {
    const enMatches = logos.filter((l) => l.iso_639_1 === 'en')
    if (enMatches.length > 0) return rank(enMatches)?.file_path ?? null
  }

  const neutralMatches = logos.filter((l) => !l.iso_639_1)
  if (neutralMatches.length > 0) return rank(neutralMatches)?.file_path ?? null

  return rank(logos)?.file_path ?? null
}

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
 * Fetch both the highest-resolution clear logo and best textless backdrop
 * in a single TMDB `/images` request.
 */
export async function getMediaBannerAssets(
  type: 'movie' | 'tv',
  id: number,
  preferredLanguage: string = 'en',
): Promise<MediaBannerAssets> {
  const cacheKey = `${type}_${id}_${preferredLanguage}`
  if (logoCache.has(cacheKey) && backdropCache.has(cacheKey)) {
    return {
      logo: logoCache.get(cacheKey) ?? null,
      backdrop: backdropCache.get(cacheKey) ?? null,
    }
  }

  const existing = inFlightAssets.get(cacheKey)
  if (existing) return existing

  const promise = (async (): Promise<MediaBannerAssets> => {
    try {
      const data = await tmdbFetch<TMDBImagesResponse>(`/${type}/${id}/images`, {
        include_image_language: `${preferredLanguage},en,null`,
      })

      const bestLogoPath = selectBestLogoPath(data.logos, preferredLanguage)
      const bestBackdropPath = selectBestBackdropPath(data.backdrops, null)

      const logoUrl = bestLogoPath ? tmdbImage(bestLogoPath, 'original') : null
      const backdropUrl = bestBackdropPath ? tmdbBackdrop(bestBackdropPath, 'original') : null

      logoCache.set(cacheKey, logoUrl)
      backdropCache.set(cacheKey, backdropUrl)
      return { logo: logoUrl, backdrop: backdropUrl }
    } catch {
      logoCache.set(cacheKey, null)
      backdropCache.set(cacheKey, null)
      return { logo: null, backdrop: null }
    } finally {
      inFlightAssets.delete(cacheKey)
    }
  })()

  inFlightAssets.set(cacheKey, promise)
  return promise
}

/**
 * Fetch high-quality clear logo (original resolution transparent title art) from TMDB.
 */
export async function getMediaLogo(
  type: 'movie' | 'tv',
  id: number,
  preferredLanguage: string = 'en',
): Promise<string | null> {
  const assets = await getMediaBannerAssets(type, id, preferredLanguage)
  return assets.logo
}

/**
 * Fetch logos and highest-quality textless backdrops in parallel for Hero slides
 * without issuing duplicate requests.
 */
export async function getBatchMediaAssets(
  type: 'movie' | 'tv',
  ids: number[],
  preferredLanguage: string = 'en',
): Promise<{
  logos: Record<number, string | null>
  backdrops: Record<number, string | null>
}> {
  const logos: Record<number, string | null> = {}
  const backdrops: Record<number, string | null> = {}
  await Promise.all(
    ids.map(async (id) => {
      const assets = await getMediaBannerAssets(type, id, preferredLanguage)
      logos[id] = assets.logo
      backdrops[id] = assets.backdrop
    }),
  )
  return { logos, backdrops }
}

/**
 * Fetch logos in parallel for multiple items (e.g. Hero slides).
 */
export async function getBatchMediaLogos(
  type: 'movie' | 'tv',
  ids: number[],
  preferredLanguage: string = 'en',
): Promise<Record<number, string | null>> {
  const { logos } = await getBatchMediaAssets(type, ids, preferredLanguage)
  return logos
}
