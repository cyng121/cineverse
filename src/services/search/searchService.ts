// ──────────────────────────────────────────────────────────────
// Search Service — Multi, Movie & TV Search endpoints
// ──────────────────────────────────────────────────────────────

import { tmdbFetch } from '@/services/api/client'
import { searchCache } from '@/services/search/searchCache'
import type { PaginatedResponse } from '@/types/api'
import type { Movie } from '@/types/movie'
import type { TVShow } from '@/types/tv'
import type { RawMultiSearchResult, SearchMediaItem } from '@/types/search'

export interface SearchRequestOptions {
  signal?: AbortSignal
  year?: number
}

export const POPULAR_SEARCH_KEYWORDS = [
  'Stranger Things',
  'Dune',
  'Oppenheimer',
  'Attack on Titan',
  'Deadpool',
  'Demon Slayer',
  'The Dark Knight',
  'Breaking Bad',
  'Interstellar',
  'Arcane',
  'The Boys',
  'Spirited Away',
] as const

/** Convert raw TMDB multi search item to uniform SearchMediaItem */
function normalizeMultiItem(item: RawMultiSearchResult): SearchMediaItem | null {
  if (item.media_type === 'movie') {
    return {
      id: item.id,
      title: item.title || item.original_title || 'Untitled Movie',
      original_title: item.original_title,
      overview: item.overview || '',
      poster_path: item.poster_path ?? null,
      backdrop_path: item.backdrop_path ?? null,
      release_date: item.release_date || '',
      vote_average: item.vote_average ?? 0,
      vote_count: item.vote_count ?? 0,
      genre_ids: item.genre_ids || [],
      original_language: item.original_language || 'en',
      popularity: item.popularity ?? 0,
      media_type: 'movie',
      adult: item.adult ?? false,
    }
  }

  if (item.media_type === 'tv') {
    return {
      id: item.id,
      title: item.name || item.original_name || 'Untitled Show',
      original_title: item.original_name,
      overview: item.overview || '',
      poster_path: item.poster_path ?? null,
      backdrop_path: item.backdrop_path ?? null,
      release_date: item.first_air_date || '',
      vote_average: item.vote_average ?? 0,
      vote_count: item.vote_count ?? 0,
      genre_ids: item.genre_ids || [],
      original_language: item.original_language || 'en',
      popularity: item.popularity ?? 0,
      media_type: 'tv',
      adult: item.adult ?? false,
    }
  }

  return null
}

/**
 * Multi-search endpoint across movies and TV shows.
 * Filters out person entities and normalizes items.
 * Includes in-memory caching and request deduplication.
 */
export async function searchMulti(
  query: string,
  page: number = 1,
  options?: SearchRequestOptions,
): Promise<PaginatedResponse<SearchMediaItem>> {
  const trimmed = query.trim()
  if (!trimmed) {
    return { page: 1, results: [], total_pages: 0, total_results: 0 }
  }

  return searchCache.deduplicate('multi', trimmed, page, options?.year, async () => {
    const params: Record<string, string> = {
      query: trimmed,
      page: String(page),
      include_adult: 'false',
    }
    if (options?.year) {
      params['year'] = String(options.year)
    }

    const raw = await tmdbFetch<PaginatedResponse<RawMultiSearchResult>>(
      '/search/multi',
      params,
      { signal: options?.signal }
    )

    const results: SearchMediaItem[] = []

    for (const item of raw.results) {
      const normalized = normalizeMultiItem(item)
      if (normalized) {
        results.push(normalized)
      } else if (item.media_type === 'person' && Array.isArray(item.known_for)) {
        // If a person matched, include their top known works
        for (const work of item.known_for) {
          const normalizedWork = normalizeMultiItem(work)
          if (
            normalizedWork &&
            !results.some(
              (r) => r.id === normalizedWork.id && r.media_type === normalizedWork.media_type
            )
          ) {
            results.push(normalizedWork)
          }
        }
      }
    }

    return {
      page: raw.page,
      results,
      total_pages: raw.total_pages,
      total_results: raw.total_results,
    }
  })
}

/**
 * Movie specific search with caching and deduplication.
 */
export async function searchMovies(
  query: string,
  page: number = 1,
  options?: SearchRequestOptions,
): Promise<PaginatedResponse<SearchMediaItem>> {
  const trimmed = query.trim()
  if (!trimmed) {
    return { page: 1, results: [], total_pages: 0, total_results: 0 }
  }

  return searchCache.deduplicate('movie', trimmed, page, options?.year, async () => {
    const params: Record<string, string> = {
      query: trimmed,
      page: String(page),
      include_adult: 'false',
    }
    if (options?.year) {
      params['primary_release_year'] = String(options.year)
    }

    const raw = await tmdbFetch<PaginatedResponse<Movie>>('/search/movie', params, {
      signal: options?.signal,
    })

    return {
      page: raw.page,
      results: raw.results.map((m) => ({
        id: m.id,
        title: m.title,
        original_title: m.title,
        overview: m.overview || '',
        poster_path: m.poster_path ?? null,
        backdrop_path: m.backdrop_path ?? null,
        release_date: m.release_date || '',
        vote_average: m.vote_average ?? 0,
        vote_count: m.vote_count ?? 0,
        genre_ids: m.genre_ids || [],
        original_language: m.original_language || 'en',
        popularity: m.popularity ?? 0,
        media_type: 'movie',
        adult: m.adult ?? false,
      })),
      total_pages: raw.total_pages,
      total_results: raw.total_results,
    }
  })
}

/**
 * TV show specific search with caching and deduplication.
 */
export async function searchTVShows(
  query: string,
  page: number = 1,
  options?: SearchRequestOptions,
): Promise<PaginatedResponse<SearchMediaItem>> {
  const trimmed = query.trim()
  if (!trimmed) {
    return { page: 1, results: [], total_pages: 0, total_results: 0 }
  }

  return searchCache.deduplicate('tv', trimmed, page, options?.year, async () => {
    const params: Record<string, string> = {
      query: trimmed,
      page: String(page),
      include_adult: 'false',
    }
    if (options?.year) {
      params['first_air_date_year'] = String(options.year)
    }

    const raw = await tmdbFetch<PaginatedResponse<TVShow>>('/search/tv', params, {
      signal: options?.signal,
    })

    return {
      page: raw.page,
      results: raw.results.map((tv) => ({
        id: tv.id,
        title: tv.name,
        original_title: tv.name,
        overview: tv.overview || '',
        poster_path: tv.poster_path ?? null,
        backdrop_path: tv.backdrop_path ?? null,
        release_date: tv.first_air_date || '',
        vote_average: tv.vote_average ?? 0,
        vote_count: tv.vote_count ?? 0,
        genre_ids: tv.genre_ids || [],
        original_language: tv.original_language || 'en',
        popularity: tv.popularity ?? 0,
        media_type: 'tv',
      })),
      total_pages: raw.total_pages,
      total_results: raw.total_results,
    }
  })
}
