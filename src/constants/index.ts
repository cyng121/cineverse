// ──────────────────────────────────────────────────────────────
// Application Constants
// ──────────────────────────────────────────────────────────────

/** TMDB image sizes for common use-cases */
export const IMAGE_SIZES = {
  posterSmall: 'w185',
  poster: 'w342',
  posterLarge: 'w500',
  backdrop: 'w1280',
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
