// ──────────────────────────────────────────────────────────────
// Movie Service — TMDB movie endpoints
// ──────────────────────────────────────────────────────────────

import { tmdbFetch } from '@/services/api/client'
import type { PaginatedResponse } from '@/types/api'
import type { Movie, MovieDetails } from '@/types/movie'

export async function getTrendingMovies(
  timeWindow: 'day' | 'week' = 'week',
): Promise<PaginatedResponse<Movie>> {
  return tmdbFetch<PaginatedResponse<Movie>>(`/trending/movie/${timeWindow}`)
}

export async function getPopularMovies(
  page: number = 1,
): Promise<PaginatedResponse<Movie>> {
  return tmdbFetch<PaginatedResponse<Movie>>('/movie/popular', {
    page: String(page),
  })
}

export async function getTopRatedMovies(
  page: number = 1,
): Promise<PaginatedResponse<Movie>> {
  return tmdbFetch<PaginatedResponse<Movie>>('/movie/top_rated', {
    page: String(page),
  })
}

export async function getNowPlayingMovies(
  page: number = 1,
): Promise<PaginatedResponse<Movie>> {
  return tmdbFetch<PaginatedResponse<Movie>>('/movie/now_playing', {
    page: String(page),
  })
}

export async function getUpcomingMovies(
  page: number = 1,
): Promise<PaginatedResponse<Movie>> {
  return tmdbFetch<PaginatedResponse<Movie>>('/movie/upcoming', {
    page: String(page),
  })
}

export async function getMoviesByGenre(
  genreId: number,
  page: number = 1,
): Promise<PaginatedResponse<Movie>> {
  return tmdbFetch<PaginatedResponse<Movie>>('/discover/movie', {
    with_genres: String(genreId),
    sort_by: 'popularity.desc',
    page: String(page),
  })
}

export async function getMovieDetails(
  movieId: number,
): Promise<MovieDetails> {
  return tmdbFetch<MovieDetails>(`/movie/${movieId}`, {
    append_to_response: 'videos,credits,similar,recommendations,images',
    include_image_language: 'en,null,ja',
  })
}

export async function getHolidayMovies(): Promise<PaginatedResponse<Movie>> {
  return tmdbFetch<PaginatedResponse<Movie>>('/search/movie', {
    query: 'Christmas',
    include_adult: 'false',
  })
}

