// ──────────────────────────────────────────────────────────────
// Movie Types
// ──────────────────────────────────────────────────────────────

export interface Movie {
  id: number
  title: string
  original_title?: string
  overview: string
  poster_path: string | null
  backdrop_path: string | null
  release_date: string
  vote_average: number
  vote_count: number
  genre_ids: number[]
  adult: boolean
  original_language: string
  popularity: number
}

import type { PaginatedResponse, TMDBImagesResponse } from '@/types/api'

export interface MovieDetails extends Movie {
  budget: number
  revenue: number
  runtime: number | null
  status: string
  tagline: string | null
  genres: Genre[]
  spoken_languages?: SpokenLanguage[]
  production_companies: ProductionCompany[]
  videos?: VideoCollection
  credits?: Credits
  similar?: PaginatedResponse<Movie>
  recommendations?: PaginatedResponse<Movie>
  images?: TMDBImagesResponse
}

export interface SpokenLanguage {
  english_name: string
  iso_639_1: string
  name: string
}

export interface Genre {
  id: number
  name: string
}

export interface ProductionCompany {
  id: number
  name: string
  logo_path: string | null
  origin_country: string
}

export interface VideoCollection {
  results: Video[]
}

export interface Video {
  id: string
  key: string
  name: string
  site: string
  type: string
  official: boolean
}

export interface Credits {
  cast: CastMember[]
  crew: CrewMember[]
}

export interface CastMember {
  id: number
  name: string
  character: string
  profile_path: string | null
  order: number
}

export interface CrewMember {
  id: number
  name: string
  job: string
  department: string
  profile_path: string | null
}
