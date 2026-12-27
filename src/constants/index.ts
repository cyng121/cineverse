// ──────────────────────────────────────────────────────────────
// Application Constants
// ──────────────────────────────────────────────────────────────

/** TMDB image sizes for common use-cases */
export const IMAGE_SIZES = {
  posterSmall: 'w185',
  poster: 'w342',
  posterLarge: 'w500',
  backdrop: 'original',
  backdropOriginal: 'original',
  profile: 'w185',
  profileLarge: 'h632',
} as const

/** Genre ID → Name mapping for movies (TMDB) */
export const MOVIE_GENRES: Record<number, string> = {
  28: 'Action',
  12: 'Adventure',
  16: 'Animation',
  35: 'Comedy',
  80: 'Crime',
  99: 'Documentary',
  18: 'Drama',
  10751: 'Family',
  14: 'Fantasy',
  36: 'History',
  27: 'Horror',
  10402: 'Music',
  9648: 'Mystery',
  10749: 'Romance',
  878: 'Science Fiction',
  10770: 'TV Movie',
  53: 'Thriller',
  10752: 'War',
  37: 'Western',
}

/** Genre ID → Name mapping for TV (TMDB) */
export const TV_GENRES: Record<number, string> = {
  10759: 'Action & Adventure',
  16: 'Animation',
  35: 'Comedy',
  80: 'Crime',
  99: 'Documentary',
  18: 'Drama',
  10751: 'Family',
  10762: 'Kids',
  9648: 'Mystery',
  10763: 'News',
  10764: 'Reality',
  10765: 'Sci-Fi & Fantasy',
  10766: 'Soap',
  10767: 'Talk',
  10768: 'War & Politics',
  37: 'Western',
}

/** Streaming/embed provider configuration */
export const STREAM_PROVIDERS = [
  { id: 'vidly', name: 'Vidly', baseUrl: 'https://vidly.pro' },
  { id: 'zoryva', name: 'Zoryva', baseUrl: 'https://zoryva.me/embed' },
  { id: 'xpass', name: 'XPass', baseUrl: 'https://play.xpass.top' },
  { id: 'vidbolt', name: 'VidBolt', baseUrl: 'https://vidbolt.pro' },
  { id: 'vidyst', name: 'Vidy', baseUrl: 'https://www.vidy.st' },
] as const

/** Industry / region filter presets mapped to TMDB origin country & original language */
export const INDUSTRY_OPTIONS = [
  { id: 'all', label: 'All Industries' },
  { id: 'hollywood', label: 'Hollywood', country: 'US', language: 'en' },
  { id: 'bollywood', label: 'Bollywood', country: 'IN', language: 'hi' },
  { id: 'korean', label: 'Korean', country: 'KR', language: 'ko' },
  { id: 'japanese', label: 'Japanese', country: 'JP', language: 'ja' },
  { id: 'british', label: 'British', country: 'GB', language: 'en' },
] as const

export type IndustryFilterId = (typeof INDUSTRY_OPTIONS)[number]['id']

/** Language filter options using TMDB ISO 639-1 original language codes */
export const LANGUAGE_OPTIONS = [
  { code: 'hi', label: 'Hindi' },
  { code: 'en', label: 'English' },
  { code: 'ta', label: 'Tamil' },
  { code: 'te', label: 'Telugu' },
  { code: 'ml', label: 'Malayalam' },
  { code: 'kn', label: 'Kannada' },
  { code: 'pa', label: 'Punjabi' },
  { code: 'bn', label: 'Bengali' },
  { code: 'mr', label: 'Marathi' },
  { code: 'ko', label: 'Korean' },
  { code: 'ja', label: 'Japanese' },
  { code: 'es', label: 'Spanish' },
  { code: 'fr', label: 'French' },
  { code: 'de', label: 'German' },
  { code: 'zh', label: 'Chinese' },
] as const

const LANGUAGE_NAME_MAP: Record<string, string> = Object.fromEntries(
  LANGUAGE_OPTIONS.map((lang) => [lang.code, lang.label]),
)

/** Resolve an ISO 639-1 language code to a readable display name. */
export function getLanguageLabel(code?: string | null): string | null {
  if (!code) return null
  const normalized = code.toLowerCase()
  return LANGUAGE_NAME_MAP[normalized] || normalized.toUpperCase()
}

/** Generate descending list of release/air years (next year down to 1970). */
export function getAvailableYears(minYear = 1970): number[] {
  const maxYear = new Date().getFullYear() + 1
  const years: number[] = []
  for (let year = maxYear; year >= minYear; year--) {
    years.push(year)
  }
  return years
}

