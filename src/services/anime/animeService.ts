// ──────────────────────────────────────────────────────────────
// Anime Service — TMDB Japanese Animation endpoints
// Strictly filters for Japanese Animation (genre 16 + original_language ja)
// ──────────────────────────────────────────────────────────────

import { tmdbFetch } from '@/services/api/client'
import type { PaginatedResponse } from '@/types/api'
import type { TVShow } from '@/types/tv'
import type { Movie } from '@/types/movie'

function formatISODate(date: Date): string {
  return date.toISOString().slice(0, 10)
}

function addDays(base: Date, days: number): Date {
  const next = new Date(base)
  next.setDate(next.getDate() + days)
  return next
}

export async function getTrendingAnime(
  page: number = 1,
): Promise<PaginatedResponse<TVShow>> {
  return tmdbFetch<PaginatedResponse<TVShow>>('/discover/tv', {
    with_genres: '16',
    with_original_language: 'ja',
    sort_by: 'popularity.desc',
    page: String(page),
  })
}

export async function getTopRatedAnime(
  page: number = 1,
): Promise<PaginatedResponse<TVShow>> {
  return tmdbFetch<PaginatedResponse<TVShow>>('/discover/tv', {
    with_genres: '16',
    with_original_language: 'ja',
    'vote_count.gte': '100',
    sort_by: 'vote_average.desc',
    page: String(page),
  })
}

export async function getAnimeMovies(
  page: number = 1,
): Promise<PaginatedResponse<Movie>> {
  return tmdbFetch<PaginatedResponse<Movie>>('/discover/movie', {
    with_genres: '16',
    with_original_language: 'ja',
    sort_by: 'popularity.desc',
    page: String(page),
  })
}

/** Anime series with episodes scheduled to air over the next 7 days. */
export async function getAiringThisWeekAnime(
  page: number = 1,
): Promise<PaginatedResponse<TVShow>> {
  const today = new Date()
  return tmdbFetch<PaginatedResponse<TVShow>>('/discover/tv', {
    with_genres: '16',
    with_original_language: 'ja',
    'air_date.gte': formatISODate(today),
    'air_date.lte': formatISODate(addDays(today, 7)),
    sort_by: 'popularity.desc',
    page: String(page),
  })
}

/** Newly debuted anime series released in the last 90 days. */
export async function getNewReleasingAnime(
  page: number = 1,
): Promise<PaginatedResponse<TVShow>> {
  const today = new Date()
  return tmdbFetch<PaginatedResponse<TVShow>>('/discover/tv', {
    with_genres: '16',
    with_original_language: 'ja',
    'first_air_date.gte': formatISODate(addDays(today, -90)),
    'first_air_date.lte': formatISODate(today),
    sort_by: 'first_air_date.desc',
    page: String(page),
  })
}

/** Upcoming anime series scheduled to premiere from tomorrow onward. */
export async function getUpcomingAnime(
  page: number = 1,
): Promise<PaginatedResponse<TVShow>> {
  const today = new Date()
  return tmdbFetch<PaginatedResponse<TVShow>>('/discover/tv', {
    with_genres: '16',
    with_original_language: 'ja',
    'first_air_date.gte': formatISODate(addDays(today, 1)),
    sort_by: 'popularity.desc',
    page: String(page),
  })
}

/** Upcoming Japanese animated movies scheduled to release from today onward. */
export async function getUpcomingAnimeMovies(
  page: number = 1,
): Promise<PaginatedResponse<Movie>> {
  const today = new Date()
  return tmdbFetch<PaginatedResponse<Movie>>('/discover/movie', {
    with_genres: '16',
    with_original_language: 'ja',
    'primary_release_date.gte': formatISODate(today),
    sort_by: 'popularity.desc',
    page: String(page),
  })
}

export async function getActionAnime(
  page: number = 1,
): Promise<PaginatedResponse<TVShow>> {
  return tmdbFetch<PaginatedResponse<TVShow>>('/discover/tv', {
    with_genres: '16,10759',
    with_original_language: 'ja',
    sort_by: 'popularity.desc',
    page: String(page),
  })
}

export async function getFantasyAnime(
  page: number = 1,
): Promise<PaginatedResponse<TVShow>> {
  return tmdbFetch<PaginatedResponse<TVShow>>('/discover/tv', {
    with_genres: '16,10765',
    with_original_language: 'ja',
    sort_by: 'popularity.desc',
    page: String(page),
  })
}

export async function getAnimeByGenre(
  genreId: number,
  page: number = 1,
): Promise<PaginatedResponse<TVShow>> {
  const genres = genreId === 16 ? '16' : `16,${genreId}`
  return tmdbFetch<PaginatedResponse<TVShow>>('/discover/tv', {
    with_genres: genres,
    with_original_language: 'ja',
    sort_by: 'popularity.desc',
    page: String(page),
  })
}
