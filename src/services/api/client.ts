// ──────────────────────────────────────────────────────────────
// TMDB API Client with Graceful In-Memory Fallback
// ──────────────────────────────────────────────────────────────

import {
  MOCK_MOVIES,
  MOCK_HOLIDAY_MOVIES,
  MOCK_TV_SHOWS,
  getMockSeasonDetails,
  MOCK_IMAGES_RESPONSE,
  toPaginatedResponse,
} from './mockData'

const ALL_MOVIES = [...MOCK_MOVIES, ...MOCK_HOLIDAY_MOVIES]

const TMDB_BASE_URL =
  import.meta.env.VITE_TMDB_API_BASE_URL ||
  'https://tmdb-proxy.arcreborn540.workers.dev/api'
const TMDB_IMAGE_BASE =
  import.meta.env.VITE_TMDB_IMAGE_BASE_URL ||
  'https://tmdb-proxy.arcreborn540.workers.dev/image'

function getReadAccessToken(): string {
  return import.meta.env.VITE_TMDB_READ_ACCESS_TOKEN ?? ''
}

function getApiKey(): string {
  return import.meta.env.VITE_TMDB_API_KEY ?? ''
}

export interface TMDBFetchOptions {
  signal?: AbortSignal
  cache?: RequestCache
}

let warnedFallback = false

/** Fallback resolver when TMDB credentials are not provided or reject authorization */
function resolveMockResponse<T>(endpoint: string, params: Record<string, string> = {}): T {
  if (!warnedFallback) {
    console.info(
      '[AI Studio] No TMDB API credentials provided or request unauthorized — serving high-fidelity local catalog.',
    )
    warnedFallback = true
  }

  // Season episodes: /tv/{id}/season/{season_number}
  const seasonMatch = endpoint.match(/^\/tv\/(\d+)\/season\/(\d+)$/)
  if (seasonMatch) {
    const tvId = Number(seasonMatch[1])
    const seasonNumber = Number(seasonMatch[2])
    return getMockSeasonDetails(tvId, seasonNumber) as unknown as T
  }

  // Videos: /{movie|tv}/{id}/videos
  const videosMatch = endpoint.match(/^\/(movie|tv)\/(\d+)\/videos$/)
  if (videosMatch) {
    const type = videosMatch[1]
    const id = Number(videosMatch[2])
    const item =
      type === 'movie'
        ? MOCK_MOVIES.find((m) => m.id === id) || MOCK_MOVIES[0]
        : MOCK_TV_SHOWS.find((s) => s.id === id) || MOCK_TV_SHOWS[0]
    return { results: item.videos?.results || [] } as unknown as T
  }

  // Credits: /{movie|tv}/{id}/credits
  const creditsMatch = endpoint.match(/^\/(movie|tv)\/(\d+)\/credits$/)
  if (creditsMatch) {
    const type = creditsMatch[1]
    const id = Number(creditsMatch[2])
    const item =
      type === 'movie'
        ? MOCK_MOVIES.find((m) => m.id === id) || MOCK_MOVIES[0]
        : MOCK_TV_SHOWS.find((s) => s.id === id) || MOCK_TV_SHOWS[0]
    return (item.credits || { cast: [], crew: [] }) as unknown as T
  }

  // Similar / recommendations: /{movie|tv}/{id}/(similar|recommendations)
  const similarMatch = endpoint.match(/^\/(movie|tv)\/(\d+)\/(similar|recommendations)$/)
  if (similarMatch) {
    const type = similarMatch[1]
    const id = Number(similarMatch[2])
    if (type === 'movie') {
      return toPaginatedResponse(MOCK_MOVIES.filter((m) => m.id !== id)) as unknown as T
    }
    return toPaginatedResponse(MOCK_TV_SHOWS.filter((s) => s.id !== id)) as unknown as T
  }

  // Images: /{movie|tv}/{id}/images
  if (endpoint.includes('/images')) {
    return MOCK_IMAGES_RESPONSE as unknown as T
  }

  // Single Movie Details: /movie/{id}
  const movieDetailsMatch = endpoint.match(/^\/movie\/(\d+)$/)
  if (movieDetailsMatch) {
    const id = Number(movieDetailsMatch[1])
    const found = ALL_MOVIES.find((m) => m.id === id)
    if (found) return found as unknown as T
    return { ...ALL_MOVIES[0], id } as unknown as T
  }

  // Single TV Show Details: /tv/{id}
  const tvDetailsMatch = endpoint.match(/^\/tv\/(\d+)$/)
  if (tvDetailsMatch) {
    const id = Number(tvDetailsMatch[1])
    const found = MOCK_TV_SHOWS.find((s) => s.id === id)
    if (found) return found as unknown as T
    return { ...MOCK_TV_SHOWS[0], id } as unknown as T
  }

  // Search endpoints
  if (endpoint.startsWith('/search/')) {
    const query = (params.query || '').toLowerCase()
    if (endpoint.includes('movie')) {
      const results = query
        ? ALL_MOVIES.filter((m) => m.title.toLowerCase().includes(query))
        : ALL_MOVIES
      return toPaginatedResponse(results) as unknown as T
    }
    if (endpoint.includes('tv')) {
      const results = query
        ? MOCK_TV_SHOWS.filter((s) => s.name.toLowerCase().includes(query))
        : MOCK_TV_SHOWS
      return toPaginatedResponse(results) as unknown as T
    }
    // multi search
    const results = [
      ...ALL_MOVIES.filter((m) => !query || m.title.toLowerCase().includes(query)).map((m) => ({ ...m, media_type: 'movie' })),
      ...MOCK_TV_SHOWS.filter((s) => !query || s.name.toLowerCase().includes(query)).map((s) => ({ ...s, media_type: 'tv' })),
    ]
    return toPaginatedResponse(results) as unknown as T
  }

  // Discover TV (Anime / TV filters)
  if (endpoint === '/discover/tv' || endpoint.startsWith('/trending/tv') || endpoint.startsWith('/tv/')) {
    if (params.with_genres?.includes('16') || params.with_original_language === 'ja') {
      const anime = MOCK_TV_SHOWS.filter((s) => s.genre_ids.includes(16) || s.original_language === 'ja')
      return toPaginatedResponse(anime.length ? anime : MOCK_TV_SHOWS) as unknown as T
    }
    return toPaginatedResponse(MOCK_TV_SHOWS) as unknown as T
  }

  // Discover Movie / Trending / Popular Movie lists
  if (endpoint === '/discover/movie' || endpoint.startsWith('/trending/movie') || endpoint.startsWith('/movie/')) {
    if (params.with_genres?.includes('16') || params.with_original_language === 'ja') {
      const animeMovies = MOCK_MOVIES.filter((m) => m.genre_ids.includes(16) || m.original_language === 'ja')
      return toPaginatedResponse(animeMovies.length ? animeMovies : MOCK_MOVIES) as unknown as T
    }
    if (params.with_genres) {
      const genreId = Number(params.with_genres.split(',')[0])
      const filtered = MOCK_MOVIES.filter((m) => m.genre_ids.includes(genreId))
      return toPaginatedResponse(filtered.length ? filtered : MOCK_MOVIES) as unknown as T
    }
    return toPaginatedResponse(MOCK_MOVIES) as unknown as T
  }

  // Default fallback
  return toPaginatedResponse(MOCK_MOVIES) as unknown as T
}

// In-memory TTL cache and request deduplication to eliminate redundant network fetches
const apiCache = new Map<string, { data: unknown; expiresAt: number }>()
const inFlightRequests = new Map<string, Promise<unknown>>()
const CACHE_TTL_MS = 5 * 60 * 1000 // 5 minutes
const MAX_CACHE_ENTRIES = 150

/**
 * Authenticated fetch wrapper for the TMDB API with memory caching & request deduplication.
 * Uses the v4 Bearer token and/or API key when configured.
 * Seamlessly fails over to rich mock data if credentials are missing or invalid.
 */
export async function tmdbFetch<T>(
  endpoint: string,
  params: Record<string, string> = {},
  options?: TMDBFetchOptions,
): Promise<T> {
  const token = getReadAccessToken()
  const apiKey = getApiKey()
  const isUsingProxy = !TMDB_BASE_URL.includes('api.themoviedb.org/3')

  // If no credentials supplied and not using a proxy, skip network call and resolve mock data immediately
  if (!token && !apiKey && !isUsingProxy) {
    return resolveMockResponse<T>(endpoint, params)
  }

  const url = new URL(`${TMDB_BASE_URL}${endpoint}`)
  Object.entries(params).forEach(([key, value]) => {
    url.searchParams.set(key, value)
  })

  if (apiKey && !url.searchParams.has('api_key')) {
    url.searchParams.set('api_key', apiKey)
  }

  const cacheKey = url.toString()
  const now = Date.now()

  // 1. Check in-memory cache
  const cached = apiCache.get(cacheKey)
  if (cached && cached.expiresAt > now) {
    return cached.data as T
  }

  // 2. Check in-flight requests (deduplication)
  const inFlight = inFlightRequests.get(cacheKey)
  if (inFlight) {
    return inFlight as Promise<T>
  }

  // No Content-Type on GET: it would force a CORS preflight (extra round trip) on every request.
  const headers: Record<string, string> = {}
  if (token) {
    headers['Authorization'] = `Bearer ${token}`
  }

  const fetchPromise = (async () => {
    try {
      const response = await fetch(cacheKey, {
        headers,
        signal: options?.signal,
        cache: options?.cache,
      })

      if (!response.ok) {
        if (response.status === 401 || response.status === 404) {
          return resolveMockResponse<T>(endpoint, params)
        }
        throw new Error(`TMDB API error: ${response.status} ${response.statusText}`)
      }

      const data = (await response.json()) as T

      // Save to cache with LRU eviction if full
      if (apiCache.size >= MAX_CACHE_ENTRIES) {
        const oldestKey = apiCache.keys().next().value
        if (oldestKey) apiCache.delete(oldestKey)
      }
      apiCache.set(cacheKey, { data, expiresAt: Date.now() + CACHE_TTL_MS })

      return data
    } catch (err) {
      if (options?.signal?.aborted) throw err
      return resolveMockResponse<T>(endpoint, params)
    } finally {
      inFlightRequests.delete(cacheKey)
    }
  })()

  inFlightRequests.set(cacheKey, fetchPromise)
  return fetchPromise
}

/** Build a full TMDB image URL. */
export function tmdbImage(
  path: string | null | undefined,
  size: string = 'w500',
): string {
  if (!path) return ''
  if (path.startsWith('http')) return path
  return `${TMDB_IMAGE_BASE}/${size}${path}`
}

/** Build a backdrop URL (larger default). */
export function tmdbBackdrop(
  path: string | null | undefined,
  size: string = 'original',
): string {
  return tmdbImage(path, size)
}

export const DEFAULT_POSTER_FALLBACK =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='342' height='513' viewBox='0 0 342 513'%3E%3Crect width='100%25' height='100%25' fill='%231a1a1a'/%3E%3Cpath d='M146 220l50 36-50 36z' fill='%23e50914' opacity='0.7'/%3E%3Ctext x='50%25' y='60%25' font-family='sans-serif' font-size='14' fill='%23666666' text-anchor='middle'%3ECineverse%3C/text%3E%3C/svg%3E"

/** Resilient onError handler for images to prevent broken posters or ORB block cascade */
export function handleImageError(
  e: { currentTarget: HTMLImageElement },
  fallback = DEFAULT_POSTER_FALLBACK,
): void {
  const target = e.currentTarget
  if (target.src !== fallback) {
    target.onerror = null
    target.src = fallback
  }
}

export { TMDB_BASE_URL, TMDB_IMAGE_BASE }