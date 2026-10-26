// ──────────────────────────────────────────────────────────────
// TMDB API Client
// ──────────────────────────────────────────────────────────────

const TMDB_BASE_URL = 'https://api.themoviedb.org/3'
const TMDB_IMAGE_BASE = 'https://image.tmdb.org/t/p'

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

/**
 * Authenticated fetch wrapper for the TMDB API.
 * Uses the v4 Bearer token and/or API key for all requests.
 */
export async function tmdbFetch<T>(
  endpoint: string,
  params: Record<string, string> = {},
  options?: TMDBFetchOptions,
): Promise<T> {
  const url = new URL(`${TMDB_BASE_URL}${endpoint}`)
  Object.entries(params).forEach(([key, value]) => {
    url.searchParams.set(key, value)
  })

  const token = getReadAccessToken()
  const apiKey = getApiKey()
  if (apiKey && !url.searchParams.has('api_key')) {
    url.searchParams.set('api_key', apiKey)
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json;charset=utf-8',
  }
  if (token) {
    headers['Authorization'] = `Bearer ${token}`
  }

  const response = await fetch(url.toString(), {
    headers,
    signal: options?.signal,
    cache: options?.cache,
  })

  if (!response.ok) {
    throw new Error(`TMDB API error: ${response.status} ${response.statusText}`)
  }

  return response.json() as Promise<T>
}

/** Build a full TMDB image URL. */
export function tmdbImage(
  path: string | null | undefined,
  size: string = 'w500',
): string {
  if (!path) return ''
  return `${TMDB_IMAGE_BASE}/${size}${path}`
}

/** Build a backdrop URL (larger default). */
export function tmdbBackdrop(
  path: string | null | undefined,
  size: string = 'original',
): string {
  return tmdbImage(path, size)
}

export { TMDB_BASE_URL, TMDB_IMAGE_BASE }
