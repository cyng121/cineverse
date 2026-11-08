// ──────────────────────────────────────────────────────────────
// TV Service — TMDB TV endpoints
// ──────────────────────────────────────────────────────────────

import { tmdbFetch } from '@/services/api/client'
import type { PaginatedResponse } from '@/types/api'
import type { TVShow, TVShowDetails } from '@/types/tv'

export async function getTrendingTVShows(
  timeWindow: 'day' | 'week' = 'week',
): Promise<PaginatedResponse<TVShow>> {
  return tmdbFetch<PaginatedResponse<TVShow>>(`/trending/tv/${timeWindow}`)
}

export async function getPopularTVShows(
  page: number = 1,
): Promise<PaginatedResponse<TVShow>> {
  return tmdbFetch<PaginatedResponse<TVShow>>('/tv/popular', {
    page: String(page),
  })
}

export async function getTopRatedTVShows(
  page: number = 1,
): Promise<PaginatedResponse<TVShow>> {
  return tmdbFetch<PaginatedResponse<TVShow>>('/tv/top_rated', {
    page: String(page),
  })
}

export async function getAiringTodayTVShows(
  page: number = 1,
): Promise<PaginatedResponse<TVShow>> {
  return tmdbFetch<PaginatedResponse<TVShow>>('/tv/airing_today', {
    page: String(page),
  })
}

export async function getOnTheAirTVShows(
  page: number = 1,
): Promise<PaginatedResponse<TVShow>> {
  return tmdbFetch<PaginatedResponse<TVShow>>('/tv/on_the_air', {
    page: String(page),
  })
}

export async function getTVShowsByGenre(
  genreId: number,
  page: number = 1,
): Promise<PaginatedResponse<TVShow>> {
  return tmdbFetch<PaginatedResponse<TVShow>>('/discover/tv', {
    with_genres: String(genreId),
    sort_by: 'popularity.desc',
    page: String(page),
  })
}

import type { SeasonDetails } from '@/types/tv'

export async function getTVShowDetails(
  tvId: number,
): Promise<TVShowDetails> {
  return tmdbFetch<TVShowDetails>(`/tv/${tvId}`, {
    append_to_response: 'videos,credits,similar,recommendations,images',
    include_image_language: 'en,null,ja',
  })
}

export async function getTVSeasonDetails(
  tvId: number,
  seasonNumber: number,
): Promise<SeasonDetails> {
  return tmdbFetch<SeasonDetails>(`/tv/${tvId}/season/${seasonNumber}`)
}