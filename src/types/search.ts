// ──────────────────────────────────────────────────────────────
// Search Types
// ──────────────────────────────────────────────────────────────

export type SearchFilterType = 'all' | 'movie' | 'tv' | 'anime'

export type SearchSortOption = 'relevance' | 'rating' | 'newest'

export interface SearchMediaItem {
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
  original_language: string
  popularity: number
  media_type: 'movie' | 'tv'
  adult?: boolean
}

export interface RawMultiSearchResult {
  id: number
  media_type: 'movie' | 'tv' | 'person'
  title?: string
  name?: string
  original_title?: string
  original_name?: string
  overview?: string
  poster_path?: string | null
  backdrop_path?: string | null
  release_date?: string
  first_air_date?: string
  vote_average?: number
  vote_count?: number
  genre_ids?: number[]
  original_language?: string
  popularity?: number
  adult?: boolean
  profile_path?: string | null
  known_for?: RawMultiSearchResult[]
}
