// ──────────────────────────────────────────────────────────────
// API & Shared Types
// ──────────────────────────────────────────────────────────────

/** Standard paginated list response from TMDB. */
export interface PaginatedResponse<T> {
  page: number
  results: T[]
  total_pages: number
  total_results: number
}

/** Possible media types returned by multi-search. */
export type MediaType = 'movie' | 'tv' | 'person'

/** Generic API error shape. */
export interface ApiError {
  status_code: number
  status_message: string
  success: boolean
}

/** Image configuration from TMDB /configuration endpoint. */
export interface ImageConfig {
  base_url: string
  secure_base_url: string
  poster_sizes: string[]
  backdrop_sizes: string[]
  profile_sizes: string[]
}

/** Individual image item (logo, backdrop, poster) from TMDB /images endpoint. */
export interface TMDBImageItem {
  aspect_ratio: number
  height: number
  iso_639_1: string | null
  file_path: string
  vote_average: number
  vote_count: number
  width: number
}

/** Response from TMDB /movie/{id}/images or /tv/{id}/images. */
export interface TMDBImagesResponse {
  id: number
  backdrops: TMDBImageItem[]
  logos: TMDBImageItem[]
  posters: TMDBImageItem[]
}
