// ──────────────────────────────────────────────────────────────
// TV Show Types
// ──────────────────────────────────────────────────────────────

export interface TVShow {
  id: number
  name: string
  original_name?: string
  overview: string
  poster_path: string | null
  backdrop_path: string | null
  first_air_date: string
  vote_average: number
  vote_count: number
  genre_ids: number[]
  original_language: string
  popularity: number
}

import type { PaginatedResponse, TMDBImagesResponse } from '@/types/api'
import type { VideoCollection, Credits, SpokenLanguage } from '@/types/movie'

export interface TVShowDetails extends TVShow {
  number_of_seasons: number
  number_of_episodes: number
  status: string
  tagline: string | null
  genres: TVGenre[]
  spoken_languages?: SpokenLanguage[]
  languages?: string[]
  seasons: Season[]
  created_by: Creator[]
  episode_run_time?: number[]
  videos?: VideoCollection
  credits?: Credits
  similar?: PaginatedResponse<TVShow>
  recommendations?: PaginatedResponse<TVShow>
  last_air_date?: string
  next_episode_to_air?: Episode | null
  last_episode_to_air?: Episode | null
  networks?: { id: number; name: string; logo_path: string | null }[]
  images?: TMDBImagesResponse
}

export interface TVGenre {
  id: number
  name: string
}

export interface Season {
  id: number
  name: string
  season_number: number
  episode_count: number
  poster_path: string | null
  air_date: string | null
  overview: string
}

export interface Episode {
  id: number
  name: string
  overview: string
  episode_number: number
  season_number: number
  air_date: string | null
  still_path: string | null
  vote_average: number
  runtime?: number | null
}

export interface SeasonDetails extends Season {
  episodes: Episode[]
}

export interface Creator {
  id: number
  name: string
  profile_path: string | null
}
