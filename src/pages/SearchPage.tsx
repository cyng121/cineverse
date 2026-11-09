import { useState, useEffect, useMemo, useCallback, useRef } from 'react'
import { useSearchParams } from 'react-router-dom'
import { AlertCircle, RefreshCw, Hash, Calendar, X } from 'lucide-react'
import SearchBar from '@/components/search/SearchBar'
import SearchFilterBar from '@/components/search/SearchFilterBar'
import SearchResultsGrid from '@/components/search/SearchResultsGrid'
import { ChristmasTreeIcon, ChristmasGiftIcon } from '@/components/common/ChristmasIcons'
import { searchMulti, searchMovies, searchTVShows } from '@/services/search/searchService'
import { parseSearchQuery } from '@/services/search/searchParser'
import { getTrendingMovies, getMoviesByGenre } from '@/services/movies/movieService'
import { getTrendingTVShows } from '@/services/tv/tvService'
import { getTrendingAnime } from '@/services/anime/animeService'
import { useSEO } from '@/hooks/useSEO'
import type { Movie } from '@/types/movie'
import type { TVShow } from '@/types/tv'
import type { SearchFilterType, SearchMediaItem, SearchSortOption } from '@/types/search'

export default function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const initialQuery = searchParams.get('q') || ''

  const [query, setQuery] = useState(initialQuery)
  const [debouncedQuery, setDebouncedQuery] = useState(initialQuery)
  const [mediaType, setMediaType] = useState<SearchFilterType>('all')
  const [selectedGenre, setSelectedGenre] = useState<number | null>(null)
  const [sortOption, setSortOption] = useState<SearchSortOption>('relevance')

  const searchJsonLd = useMemo(
    () => ({
      '@context': 'https://schema.org',
      '@type': 'SearchResultsPage',
      name: 'Search Cineverse Catalog',
      url: typeof window !== 'undefined' ? window.location.origin + '/search' : 'https://cineverse.hiotaku.in/search',
    }),
    [],
  )

  useSEO({
    title: debouncedQuery.trim()
      ? `Search results for "${debouncedQuery.trim()}" | Cineverse`
      : 'Search Movies, TV Shows & Anime | Cineverse',
    description: debouncedQuery.trim()
      ? `Find and stream movies, TV shows, and anime matching "${debouncedQuery.trim()}" in HD on Cineverse.`
      : 'Search thousands of movies, television shows, and anime titles on Cineverse with genre and release filters.',
    keywords: 'search movies, find tv shows, anime search, movie streaming engine, cineverse search',
    jsonLd: searchJsonLd,
  })

  const [rawResults, setRawResults] = useState<SearchMediaItem[]>([])
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [totalResults, setTotalResults] = useState(0)

  const [isLoading, setIsLoading] = useState(false)
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Popular / Trending items for initial discover state
  const [trendingItems, setTrendingItems] = useState<SearchMediaItem[]>([])
  const [isTrendingLoading, setIsTrendingLoading] = useState(false)

  // Abort controller ref to cancel obsolete in-flight requests on rapid typing
  const abortControllerRef = useRef<AbortController | null>(null)
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const urlQ = searchParams.get('q') || ''
  const prevUrlRef = useRef(urlQ)

  // Sync state if URL changes externally
  useEffect(() => {
    if (urlQ !== prevUrlRef.current) {
      prevUrlRef.current = urlQ
      setQuery(urlQ)
      setDebouncedQuery(urlQ)
    }
  }, [urlQ])

  // Parse natural language and tags (#anime, #action, #2024, etc.)
  const parsed = useMemo(() => parseSearchQuery(debouncedQuery), [debouncedQuery])

  // Effective media type: query tag takes precedence, otherwise manual UI tab
  const effectiveMediaType: SearchFilterType = parsed.mediaType || mediaType
  // Effective genre: query tag takes precedence, otherwise manual genre filter
  const effectiveGenre: number | null = parsed.genreId || selectedGenre

  // Update dynamic document title
  useEffect(() => {
    if (debouncedQuery.trim()) {
      document.title = `Search: ${debouncedQuery.trim()} — Cineverse`
    } else {
      document.title = 'Search Movies & TV Shows — Cineverse'
    }
  }, [debouncedQuery])

  // Fast 200ms Debounce query changes (was 320ms)
  useEffect(() => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current)
    }

    debounceTimerRef.current = setTimeout(() => {
      setDebouncedQuery(query)
      if (query.trim()) {
        setSearchParams({ q: query.trim() }, { replace: true })
      } else {
        setSearchParams({}, { replace: true })
      }
    }, 200)

    return () => {
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current)
    }
  }, [query, setSearchParams])

  // Immediate submit on Enter or tag click (bypasses debounce timer)
  const handleImmediateSubmit = useCallback(
    (explicitQuery?: string) => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current)
      }
      const targetQuery = explicitQuery !== undefined ? explicitQuery : query
      setDebouncedQuery(targetQuery)
      if (targetQuery.trim()) {
        setSearchParams({ q: targetQuery.trim() }, { replace: true })
      } else {
        setSearchParams({}, { replace: true })
      }
    },
    [query, setSearchParams]
  )

  // Fetch initial trending items when no search query
  useEffect(() => {
    let cancelled = false

    async function loadTrending() {
      try {
        setIsTrendingLoading(true)
        const [moviesRes, tvRes, animeRes, cartoonsRes] = await Promise.all([
          getTrendingMovies('week').catch(() => ({ results: [] })),
          getTrendingTVShows('week').catch(() => ({ results: [] })),
          getTrendingAnime(1).catch(() => ({ results: [] })),
          getMoviesByGenre(16, 1).catch(() => ({ results: [] })),
        ])

        if (!cancelled) {
          const formatMovie = (m: Movie): SearchMediaItem => ({
            id: m.id,
            title: m.title || 'Untitled Movie',
            original_title: m.title || 'Untitled Movie',
            overview: m.overview || '',
            poster_path: m.poster_path,
            backdrop_path: m.backdrop_path,
            release_date: m.release_date,
            vote_average: m.vote_average,
            vote_count: m.vote_count,
            genre_ids: m.genre_ids,
            original_language: m.original_language,
            popularity: m.popularity,
            media_type: 'movie',
          })

          const formatTV = (tv: TVShow): SearchMediaItem => ({
            id: tv.id,
            title: tv.name || 'Untitled Show',
            original_title: tv.name || 'Untitled Show',
            overview: tv.overview || '',
            poster_path: tv.poster_path,
            backdrop_path: tv.backdrop_path,
            release_date: tv.first_air_date,
            vote_average: tv.vote_average,
            vote_count: tv.vote_count,
            genre_ids: tv.genre_ids,
            original_language: tv.original_language,
            popularity: tv.popularity,
            media_type: 'tv',
          })

          const movies = (moviesRes.results || []).map(formatMovie)
          const tvShows = (tvRes.results || []).map(formatTV)
          const animes = (animeRes.results || []).map(formatTV)
          const cartoons = (cartoonsRes.results || []).map(formatMovie)

          const combined: SearchMediaItem[] = []
          const seenIds = new Set<string>()

          const addItem = (item?: SearchMediaItem) => {
            if (!item || !item.poster_path) return
            const key = `${item.media_type}-${item.id}`
            if (!seenIds.has(key)) {
              seenIds.add(key)
              combined.push(item)
            }
          }

          const maxItems = Math.max(
            movies.length,
            tvShows.length,
            animes.length,
            cartoons.length,
          )

          // Interleave: Movie -> Anime -> TV Show -> Cartoon
          for (let i = 0; i < maxItems; i++) {
            addItem(movies[i])
            addItem(animes[i])
            addItem(tvShows[i])
            addItem(cartoons[i])
          }

          setTrendingItems(combined.slice(0, 24))
        }
      } catch (e) {
        console.error('Failed to load mixed discover items:', e)
      } finally {
        if (!cancelled) {
          setIsTrendingLoading(false)
        }
      }
    }

    if (!debouncedQuery.trim() && trendingItems.length === 0) {
      loadTrending()
    }

    return () => {
      cancelled = true
    }
  }, [debouncedQuery, trendingItems.length])

  // Fetch search results when debounced query or mediaType changes
  const executeSearch = useCallback(
    async (pageNum: number, isLoadMore: boolean = false) => {
      // If no search text and no tag, clear results
      const effectiveSearchTerm = parsed.cleanQuery || debouncedQuery.trim()
      if (!effectiveSearchTerm && !parsed.genreId && !parsed.mediaType) {
        setRawResults([])
        setTotalPages(1)
        setTotalResults(0)
        return
      }

      // Cancel any previous pending in-flight request to eliminate race conditions
      if (abortControllerRef.current) {
        abortControllerRef.current.abort()
      }
      const controller = new AbortController()
      abortControllerRef.current = controller

      try {
        if (isLoadMore) {
          setIsLoadingMore(true)
        } else {
          setIsLoading(true)
          setError(null)
        }

        const queryTerm = effectiveSearchTerm || 'a' // If only tags/year were passed, fallback gracefully
        const requestOptions = {
          signal: controller.signal,
          year: parsed.year,
        }

        let res
        if (effectiveMediaType === 'movie') {
          res = await searchMovies(queryTerm, pageNum, requestOptions)
        } else if (effectiveMediaType === 'tv') {
          res = await searchTVShows(queryTerm, pageNum, requestOptions)
        } else if (effectiveMediaType === 'anime') {
          res = await searchMulti(queryTerm, pageNum, requestOptions)
        } else {
          res = await searchMulti(queryTerm, pageNum, requestOptions)
        }

        if (isLoadMore) {
          setRawResults((prev) => {
            const existingKeys = new Set(prev.map((item) => `${item.media_type}-${item.id}`))
            const newItems = res.results.filter(
              (item) => !existingKeys.has(`${item.media_type}-${item.id}`)
            )
            return [...prev, ...newItems]
          })
        } else {
          setRawResults(res.results)
        }

        setPage(res.page)
        setTotalPages(res.total_pages)
        setTotalResults(res.total_results)
      } catch (err) {
        // Silently ignore aborted requests caused by user typing new characters
        if (err instanceof Error && (err.name === 'AbortError' || err.message.includes('aborted'))) {
          return
        }
        setError(err instanceof Error ? err.message : 'An error occurred while searching')
      } finally {
        setIsLoading(false)
        setIsLoadingMore(false)
      }
    },
    [debouncedQuery, parsed, effectiveMediaType]
  )

  useEffect(() => {
    executeSearch(1, false)
  }, [executeSearch])

  // Filter and sort items client-side
  const filteredAndSortedResults = useMemo(() => {
    let items = [...rawResults]

    // Anime specific filtering if anime tab is selected
    if (effectiveMediaType === 'anime') {
      items = items.filter(
        (i) =>
          i.genre_ids.includes(16) ||
          i.original_language === 'ja' ||
          i.original_language === 'japanese'
      )
    }

    // Genre filter
    if (effectiveGenre !== null && effectiveGenre !== undefined) {
      items = items.filter((i) => i.genre_ids.includes(effectiveGenre))
    }

    // Sorting
    if (sortOption === 'rating') {
      items.sort((a, b) => b.vote_average - a.vote_average)
    } else if (sortOption === 'newest') {
      items.sort((a, b) => {
        const dateA = a.release_date ? new Date(a.release_date).getTime() : 0
        const dateB = b.release_date ? new Date(b.release_date).getTime() : 0
        return dateB - dateA
      })
    }

    return items
  }, [rawResults, effectiveMediaType, effectiveGenre, sortOption])

  const handleClear = useCallback(() => {
    setQuery('')
    setDebouncedQuery('')
    setSearchParams({}, { replace: true })
    setSelectedGenre(null)
  }, [setSearchParams])

  const handleLoadMore = useCallback(() => {
    if (page < totalPages && !isLoadingMore && !isLoading) {
      executeSearch(page + 1, true)
    }
  }, [page, totalPages, isLoadingMore, isLoading, executeSearch])

  return (
    <main className="min-h-screen bg-[#141414] pt-24 sm:pt-28 pb-24 px-6 sm:px-10 md:px-16 lg:px-20 xl:px-24">
      {/* ─── Minimal Search Header ─────────────────────────────── */}
      <section className="max-w-lg mx-auto text-center mb-8">
        <h1 className="text-xl sm:text-2xl font-medium tracking-tight text-white/90 mb-4 inline-flex items-center justify-center gap-2">
          <ChristmasTreeIcon className="w-5 h-5" />
          <span>Search</span>
          <ChristmasGiftIcon className="w-5 h-5" />
        </h1>

        {/* Search Bar Input */}
        <SearchBar
          query={query}
          onChange={setQuery}
          onClear={handleClear}
          onSubmit={handleImmediateSubmit}
          isLoading={isLoading}
          autoFocus={true}
        />

        {/* ─── Detected Tag Pills Bar ────────────────────────────── */}
        {(parsed.detectedTags.length > 0 || parsed.year) && (
          <div className="flex items-center justify-center flex-wrap gap-1.5 mt-3 animate-fade-in">
            {parsed.detectedTags.map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/10 text-white text-[11px] font-medium border border-white/15"
              >
                <Hash className="w-3 h-3 text-[#E50914]" />
                <span>{tag}</span>
              </span>
            ))}
            {parsed.year && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/10 text-white text-[11px] font-medium border border-white/15">
                <Calendar className="w-3 h-3 text-sky-400" />
                <span>Year: {parsed.year}</span>
              </span>
            )}
            <button
              onClick={() => {
                setQuery(parsed.cleanQuery)
                handleImmediateSubmit(parsed.cleanQuery)
              }}
              className="inline-flex items-center gap-1 text-[11px] text-white/50 hover:text-white transition-colors cursor-pointer ml-1.5 px-2 py-0.5 rounded-full hover:bg-white/10"
            >
              <X className="w-3 h-3" />
              <span>Clear tags</span>
            </button>
          </div>
        )}
      </section>

      {/* ─── Error State ────────────────────────────────────────── */}
      {error && (
        <div className="max-w-2xl mx-auto mb-8 p-4 rounded-xl bg-red-950/40 border border-red-500/30 flex items-center justify-between text-red-200 text-sm">
          <div className="flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-red-400 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            onClick={() => executeSearch(page, false)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-semibold cursor-pointer"
          >
            <RefreshCw className="w-3 h-3" />
            <span>Retry</span>
          </button>
        </div>
      )}

      {/* ─── Active Search View ─────────────────────────────────── */}
      {debouncedQuery.trim() ? (
        <section aria-label="Search Results">
          {/* Filter Bar */}
          <SearchFilterBar
            mediaType={effectiveMediaType}
            onMediaTypeChange={setMediaType}
            selectedGenre={effectiveGenre}
            onGenreChange={setSelectedGenre}
            sortOption={sortOption}
            onSortChange={setSortOption}
            totalCount={
              effectiveGenre !== null || effectiveMediaType === 'anime'
                ? filteredAndSortedResults.length
                : totalResults || filteredAndSortedResults.length
            }
            hasActiveQuery={Boolean(debouncedQuery.trim())}
          />

          {/* Results Grid */}
          <div className={isLoading && filteredAndSortedResults.length > 0 ? 'opacity-60 transition-opacity' : 'transition-opacity'}>
            <SearchResultsGrid
              items={filteredAndSortedResults}
              isLoading={isLoading && filteredAndSortedResults.length === 0}
              isLoadingMore={isLoadingMore}
              hasMore={page < totalPages}
              onLoadMore={handleLoadMore}
              query={debouncedQuery}
              onResetQuery={handleClear}
            />
          </div>
        </section>
      ) : (
        /* ─── Initial Discover State (When query is empty) ──────── */
        <section className="max-w-7xl mx-auto" aria-label="Discover">
          {/* Popular Right Now Preview Grid */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xs font-semibold text-white/40 uppercase tracking-wider flex items-center gap-2">
                <ChristmasTreeIcon className="w-4 h-4" />
                <span>Popular Right Now</span>
              </h2>
            </div>

            <SearchResultsGrid
              items={trendingItems}
              isLoading={isTrendingLoading}
              hasMore={false}
              onLoadMore={() => {}}
              query=""
            />
          </div>
        </section>
      )}
    </main>
  )
}