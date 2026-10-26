// ──────────────────────────────────────────────────────────────
// Anime Service — TMDB Japanese Animation endpoints
// Strictly filters for Japanese Animation (genre 16 + original_language ja)
// ──────────────────────────────────────────────────────────────

import { tmdbFetch } from '@/services/api/client'
import type { PaginatedResponse } from '@/types/api'
import type { TVShow } from '@/types/tv'
import type { Movie } from '@/types/movie'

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
