// ──────────────────────────────────────────────────────────────
// Search Parser — Smart Natural Language & Tag Tokenizer
// Enables fast searching with tags (#anime, #movie, #tv, #horror, #scifi)
// and automatic year detection (e.g., 'batman 2022', 'solo leveling anime')
// ──────────────────────────────────────────────────────────────

import type { SearchFilterType } from '@/types/search'

export interface ParsedSearchQuery {
  rawQuery: string
  cleanQuery: string
  mediaType?: SearchFilterType
  genreId?: number
  year?: number
  detectedTags: string[]
}

const TAG_GENRE_MAP: Record<string, number> = {
  action: 28,
  adventure: 12,
  animation: 16,
  anime: 16, // Genre 16 + anime media type
  comedy: 35,
  crime: 80,
  documentary: 99,
  drama: 18,
  fantasy: 14,
  horror: 27,
  mystery: 9648,
  romance: 10749,
  scifi: 878,
  'sci-fi': 878,
  thriller: 53,
  western: 37,
  family: 10751,
  war: 10752,
}

const MEDIA_KEYWORDS: Record<string, SearchFilterType> = {
  anime: 'anime',
  movie: 'movie',
  movies: 'movie',
  film: 'movie',
  films: 'movie',
  tv: 'tv',
  show: 'tv',
  shows: 'tv',
  series: 'tv',
}

/**
 * Parses user input for hashtags (#anime, #action, #2024),
 * trailing/inline media keywords, and 4-digit release years.
 */
export function parseSearchQuery(input: string): ParsedSearchQuery {
  if (!input || !input.trim()) {
    return {
      rawQuery: input || '',
      cleanQuery: '',
      detectedTags: [],
    }
  }

  const rawQuery = input.trim()
  let workingQuery = rawQuery
  const detectedTags: string[] = []
  let detectedMediaType: SearchFilterType | undefined
  let detectedGenreId: number | undefined
  let detectedYear: number | undefined

  // 1. Extract hashtags (e.g., #anime, #action, #2024, #scifi)
  workingQuery = workingQuery.replace(/#([\w-]+)/gi, (_, tag: string) => {
    const lowerTag = tag.toLowerCase()
    detectedTags.push(lowerTag)

    // Check if tag is year (#2024)
    if (/^(19\d\d|20\d\d)$/.test(lowerTag)) {
      detectedYear = parseInt(lowerTag, 10)
      return ''
    }

    // Check if tag specifies media type
    if (MEDIA_KEYWORDS[lowerTag]) {
      detectedMediaType = MEDIA_KEYWORDS[lowerTag]
      return ''
    }

    // Check if tag maps to genre
    if (TAG_GENRE_MAP[lowerTag]) {
      detectedGenreId = TAG_GENRE_MAP[lowerTag]
      if (lowerTag === 'anime') {
        detectedMediaType = 'anime'
      }
      return ''
    }

    return ''
  })

  // 2. Detect 4-digit year if not already found (between 1920 and 2035)
  if (!detectedYear) {
    const yearMatch = workingQuery.match(/\b(19[2-9]\d|20[0-3]\d)\b/)
    if (yearMatch) {
      detectedYear = parseInt(yearMatch[0], 10)
      workingQuery = workingQuery.replace(yearMatch[0], ' ')
    }
  }

  // 3. Detect standalone media keywords (e.g. "arcane series", "batman movie", "solo leveling anime")
  if (!detectedMediaType) {
    const words = workingQuery.split(/\s+/)
    const remainingWords: string[] = []

    for (const word of words) {
      const lower = word.toLowerCase().trim()
      if (MEDIA_KEYWORDS[lower] && words.length > 1) {
        detectedMediaType = MEDIA_KEYWORDS[lower]
        detectedTags.push(lower)
      } else {
        remainingWords.push(word)
      }
    }

    workingQuery = remainingWords.join(' ')
  }

  // 4. Normalize clean search query for TMDB
  const cleanQuery = workingQuery.replace(/\s+/g, ' ').trim()

  return {
    rawQuery,
    cleanQuery,
    mediaType: detectedMediaType,
    genreId: detectedGenreId,
    year: detectedYear,
    detectedTags,
  }
}
