import { useState, useEffect, useRef, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { ChevronDown, Star, RefreshCw } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { ChristmasTreeIcon, ChristmasGiftIcon } from '@/components/common/ChristmasIcons'
import { tmdbImage, tmdbFetch, handleImageError } from '@/services/api/client'
import ExpandedPreviewCard, { type MediaItem } from '@/components/carousel/ExpandedPreviewCard'
import type { PaginatedResponse } from '@/types/api'
import type { Movie } from '@/types/movie'
import type { TVShow } from '@/types/tv'

export interface FilterOption {
  id: string
  label: string
}

export interface GenreOption {
  id: number
  name: string
}

interface MediaFilterCatalogProps {
  mediaType: 'movie' | 'tv'
  genres: GenreOption[]
  defaultType?: string
  typeOptions?: FilterOption[]
  pageTitle?: string
  isAnime?: boolean
}

const DEFAULT_TYPE_OPTIONS: FilterOption[] = [
  { id: 'discover', label: 'Discover' },
  { id: 'popular', label: 'Popular' },
  { id: 'top_rated', label: 'Top Rated' },
  { id: 'trending', label: 'Trending' },
]

function CatalogCard({
  item,
  mediaType,
  onHover,
  onLeave,
}: {
  item: Movie | TVShow
  mediaType: 'movie' | 'tv'
  onHover: (item: Movie | TVShow, rect: DOMRect) => void
  onLeave: () => void
}) {
  const [isHovered, setIsHovered] = useState(false)
  const cardRef = useRef<HTMLAnchorElement>(null)

  const itemTitle = 'title' in item ? item.title : item.name
  const releaseDate = 'release_date' in item ? item.release_date : item.first_air_date
  const year = releaseDate ? new Date(releaseDate).getFullYear() : null
  const detailPath = mediaType === 'movie' ? `/movies/${item.id}` : `/tv/${item.id}`
  const rating = item.vote_average ? item.vote_average.toFixed(1) : '0.0'

  const handleMouseEnter = () => {
    setIsHovered(true)
    if (cardRef.current) {
      onHover(item, cardRef.current.getBoundingClientRect())
    }
  }

  const handleMouseLeave = () => {
    setIsHovered(false)
    onLeave()
  }

  return (
    <Link
      ref={cardRef}
      to={detailPath}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      className="group select-none flex flex-col justify-between relative cursor-pointer"
    >
      {/* Poster Image Container */}
      <div className="aspect-[2/3] overflow-hidden rounded-md bg-[#202020] relative shadow-md">
        {item.poster_path ? (
          <img
            src={tmdbImage(item.poster_path, 'w500')}
            alt={itemTitle}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={handleImageError}
            className="w-full h-full object-cover select-none transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center p-3 text-center text-white/30 text-xs">
            {itemTitle}
          </div>
        )}

        {/* Animated SVG Pure Line-Drawn Play Button Overlay */}
        <AnimatePresence>
          {isHovered && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, transition: { duration: 0.15 } }}
              transition={{ duration: 0.2 }}
              className="absolute inset-0 flex items-center justify-center pointer-events-none z-10"
            >
              <div className="relative flex items-center justify-center drop-shadow-[0_4px_20px_rgba(0,0,0,0.95)]">
                <svg viewBox="0 0 40 40" className="w-12 h-12 sm:w-14 sm:h-14 overflow-visible">
                  <path
                    d="M 13.5 9.5 C 13.5 8.6 14.5 8.0 15.3 8.5 L 31.8 18.9 C 32.6 19.4 32.6 20.6 31.8 21.1 L 15.3 31.5 C 14.5 32.0 13.5 31.4 13.5 30.5 Z"
                    pathLength="100"
                    stroke="#ffffff"
                    strokeWidth="2.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="animate-play-triangle-draw-fill"
                  />
                </svg>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Subtle animated outline border on hover (#E5E7EB, 3px solid, matching site standard) */}
        <div
          className="pointer-events-none absolute inset-0 rounded-lg border-[3px] border-[#E5E7EB] opacity-0 group-hover:opacity-100 transition-opacity duration-300 ease-out z-20"
          aria-hidden="true"
        />
      </div>

      {/* Card Metadata */}
      <div className="mt-1.5 sm:mt-2 px-0.5">
        <p className="text-[11px] sm:text-xs md:text-sm font-semibold text-white/90 group-hover:text-white transition-colors truncate">
          {itemTitle}
        </p>
        <div className="flex items-center justify-between mt-0.5 sm:mt-1 text-[10px] sm:text-[11px] text-[#808080]">
          <span>{year || '2026'}</span>
          <span className="flex items-center gap-0.5 sm:gap-1 text-amber-400 font-semibold text-[10px] sm:text-[11px]">
            <Star className="w-2.5 h-2.5 sm:w-3 sm:h-3 fill-amber-400 text-amber-400 shrink-0" />
            <span>{rating}</span>
          </span>
        </div>
      </div>
    </Link>
  )
}

export default function MediaFilterCatalog({
  mediaType,
  genres,
  defaultType = 'discover',
  typeOptions = DEFAULT_TYPE_OPTIONS,
  pageTitle,
  isAnime = false,
}: MediaFilterCatalogProps) {
  const [selectedType, setSelectedType] = useState<string>(defaultType)
  const [selectedGenre, setSelectedGenre] = useState<number | null>(null)
  const [typeDropdownOpen, setTypeDropdownOpen] = useState(false)
  const [genreDropdownOpen, setGenreDropdownOpen] = useState(false)

  const [items, setItems] = useState<(Movie | TVShow)[]>([])
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [isLoading, setIsLoading] = useState(true)
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Expanded Preview State & Timers
  const [activePreview, setActivePreview] = useState<{
    item: MediaItem
    rect: DOMRect
  } | null>(null)
  const currentPreviewRef = useRef<{ item: MediaItem; rect: DOMRect } | null>(null)
  const openTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [isTouchDevice, setIsTouchDevice] = useState(false)

  const typeDropdownRef = useRef<HTMLDivElement>(null)
  const genreDropdownRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setIsTouchDevice('ontouchstart' in window || navigator.maxTouchPoints > 0)
    }
  }, [])

  const closePreview = useCallback(() => {
    if (openTimerRef.current) {
      clearTimeout(openTimerRef.current)
      openTimerRef.current = null
    }
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current)
      closeTimerRef.current = null
    }
    currentPreviewRef.current = null
    setActivePreview(null)
  }, [])

  // Auto-close preview on scroll or window resize
  useEffect(() => {
    const handleScroll = () => {
      if (currentPreviewRef.current && !isTouchDevice) {
        closePreview()
      }
    }
    window.addEventListener('scroll', handleScroll, { passive: true })
    window.addEventListener('resize', handleScroll)
    return () => {
      window.removeEventListener('scroll', handleScroll)
      window.removeEventListener('resize', handleScroll)
      if (openTimerRef.current) clearTimeout(openTimerRef.current)
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current)
    }
  }, [isTouchDevice, closePreview])

  const handleCardHover = (item: MediaItem, rect: DOMRect) => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current)
      closeTimerRef.current = null
    }
    if (currentPreviewRef.current?.item.id === item.id) return

    if (openTimerRef.current) {
      clearTimeout(openTimerRef.current)
      openTimerRef.current = null
    }

    if (currentPreviewRef.current) {
      const next = { item, rect }
      currentPreviewRef.current = next
      setActivePreview(next)
      return
    }

    openTimerRef.current = setTimeout(() => {
      const next = { item, rect }
      currentPreviewRef.current = next
      setActivePreview(next)
      openTimerRef.current = null
    }, 300)
  }

  const handleCardLeave = () => {
    if (openTimerRef.current) {
      clearTimeout(openTimerRef.current)
      openTimerRef.current = null
    }
    if (currentPreviewRef.current) {
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current)
      closeTimerRef.current = setTimeout(() => {
        currentPreviewRef.current = null
        setActivePreview(null)
        closeTimerRef.current = null
      }, 200)
    }
  }

  const handlePreviewEnter = () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current)
      closeTimerRef.current = null
    }
  }

  const handlePreviewLeave = () => {
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current)
    closeTimerRef.current = setTimeout(() => {
      currentPreviewRef.current = null
      setActivePreview(null)
      closeTimerRef.current = null
    }, 200)
  }

  // Close dropdowns on outside click
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (typeDropdownRef.current && !typeDropdownRef.current.contains(e.target as Node)) {
        setTypeDropdownOpen(false)
      }
      if (genreDropdownRef.current && !genreDropdownRef.current.contains(e.target as Node)) {
        setGenreDropdownOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const fetchCatalogItems = useCallback(
    async (pageNum: number): Promise<PaginatedResponse<Movie | TVShow>> => {
      let endpoint = `/${mediaType}/popular`
      const params: Record<string, string> = {
        page: String(pageNum),
      }

      if (isAnime) {
        endpoint = `/discover/${mediaType}`
        params.with_original_language = 'ja'
        params.with_genres = selectedGenre !== null ? `16,${selectedGenre}` : '16'
        if (selectedType === 'top_rated') {
          params['vote_count.gte'] = '80'
          params.sort_by = 'vote_average.desc'
        } else {
          params.sort_by = 'popularity.desc'
        }
      } else if (selectedGenre !== null) {
        endpoint = `/discover/${mediaType}`
        params.with_genres = String(selectedGenre)
        params.sort_by = 'popularity.desc'
      } else if (selectedType === 'discover') {
        endpoint = `/discover/${mediaType}`
        params.sort_by = 'popularity.desc'
      } else if (selectedType === 'top_rated') {
        endpoint = `/${mediaType}/top_rated`
      } else if (selectedType === 'trending') {
        endpoint = `/trending/${mediaType}/week`
      } else if (selectedType === 'now_playing' && mediaType === 'movie') {
        endpoint = '/movie/now_playing'
      } else if (selectedType === 'upcoming' && mediaType === 'movie') {
        endpoint = '/movie/upcoming'
      } else if (selectedType === 'airing_today' && mediaType === 'tv') {
        endpoint = '/tv/airing_today'
      }

      return tmdbFetch<PaginatedResponse<Movie | TVShow>>(endpoint, params)
    },
    [mediaType, selectedType, selectedGenre, isAnime],
  )

  // Fetch media items whenever type or genre changes
  useEffect(() => {
    let cancelled = false

    async function loadInitial() {
      try {
        setIsLoading(true)
        setError(null)
        setPage(1)
        closePreview()

        const res = await fetchCatalogItems(1)
        if (!cancelled) {
          setItems(res.results)
          setTotalPages(res.total_pages)
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load catalog')
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false)
        }
      }
    }

    loadInitial()
    return () => {
      cancelled = true
    }
  }, [fetchCatalogItems, closePreview])

  const handleLoadMore = async () => {
    if (page >= totalPages || isLoadingMore) return
    try {
      setIsLoadingMore(true)
      const nextPage = page + 1
      const res = await fetchCatalogItems(nextPage)
      setItems((prev) => {
        const existingIds = new Set(prev.map((item) => item.id))
        const uniqueIncoming = res.results.filter((item) => !existingIds.has(item.id))
        return [...prev, ...uniqueIncoming]
      })
      setPage(nextPage)
      if (res.total_pages) {
        setTotalPages(res.total_pages)
      }
    } catch (err) {
      console.error('Failed to load more:', err)
    } finally {
      setIsLoadingMore(false)
    }
  }

  const handleResetFilters = () => {
    setSelectedType(defaultType)
    setSelectedGenre(null)
    setTypeDropdownOpen(false)
    setGenreDropdownOpen(false)
  }

  const currentTypeLabel =
    typeOptions.find((t) => t.id === selectedType)?.label || 'Discover'
  const currentGenreLabel =
    selectedGenre !== null
      ? genres.find((g) => g.id === selectedGenre)?.name || 'Select genres'
      : 'Select genres'

  return (
    <div className="w-full">
      {/* ─── Page Title (Optional) ─── */}
      {pageTitle && (
        <div className="flex items-center justify-center gap-2.5 mb-5 sm:mb-7">
          <ChristmasTreeIcon className="w-5 h-5 sm:w-6 sm:h-6 shrink-0" />
          <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-white tracking-tight">
            {pageTitle}
          </h1>
          <ChristmasGiftIcon className="w-5 h-5 sm:w-6 sm:h-6 shrink-0" />
        </div>
      )}

      {/* ─── Top Filter Controls (Matching Reference Image) ─── */}
      <div className="flex flex-col items-center justify-center mb-6 sm:mb-10 select-none px-4 sm:px-8 md:px-12">
        <div className="flex flex-row items-stretch gap-2.5 sm:gap-4 w-full max-w-xl">
          {/* Type Dropdown */}
          <div ref={typeDropdownRef} className="relative flex-1 min-w-0">
            <span className="block text-[11px] sm:text-xs text-neutral-400 font-medium mb-1 sm:mb-1.5 pl-0.5">
              Type
            </span>
            <button
              onClick={() => {
                setTypeDropdownOpen(!typeDropdownOpen)
                setGenreDropdownOpen(false)
              }}
              className="w-full h-10 sm:h-11 px-3 sm:px-4 rounded-lg bg-[#202020] hover:bg-[#252525] border border-white/10 hover:border-white/20 text-white text-xs sm:text-sm flex items-center justify-between transition-colors cursor-pointer focus:outline-none"
            >
              <span className="truncate">{currentTypeLabel}</span>
              <ChevronDown
                className={`w-4 h-4 text-neutral-400 shrink-0 ml-1.5 sm:ml-2 transition-transform duration-200 ${typeDropdownOpen ? 'rotate-180' : ''
                  }`}
              />
            </button>

            {typeDropdownOpen && (
              <div className="absolute left-0 right-0 top-full mt-1.5 sm:mt-2 rounded-lg bg-[#1a1a1a] border border-white/10 shadow-2xl py-1.5 z-50 max-h-60 overflow-y-auto">
                {typeOptions.map((option) => (
                  <button
                    key={option.id}
                    onClick={() => {
                      setSelectedType(option.id)
                      setTypeDropdownOpen(false)
                    }}
                    className={`w-full text-left px-3.5 sm:px-4 py-2 sm:py-2.5 text-xs sm:text-sm transition-colors cursor-pointer ${selectedType === option.id
                      ? 'bg-red-600/20 text-white font-semibold'
                      : 'text-neutral-300 hover:text-white hover:bg-white/5'
                      }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Genres Dropdown */}
          <div ref={genreDropdownRef} className="relative flex-1 min-w-0">
            <span className="block text-[11px] sm:text-xs text-neutral-400 font-medium mb-1 sm:mb-1.5 pl-0.5">
              Genres
            </span>
            <button
              onClick={() => {
                setGenreDropdownOpen(!genreDropdownOpen)
                setTypeDropdownOpen(false)
              }}
              className="w-full h-10 sm:h-11 px-3 sm:px-4 rounded-lg bg-[#202020] hover:bg-[#252525] border border-white/10 hover:border-white/20 text-white text-xs sm:text-sm flex items-center justify-between transition-colors cursor-pointer focus:outline-none"
            >
              <span
                className={`truncate ${selectedGenre !== null ? 'text-white font-medium' : 'text-neutral-300'
                  }`}
              >
                {currentGenreLabel}
              </span>
              <ChevronDown
                className={`w-4 h-4 text-neutral-400 shrink-0 ml-1.5 sm:ml-2 transition-transform duration-200 ${genreDropdownOpen ? 'rotate-180' : ''
                  }`}
              />
            </button>

            {genreDropdownOpen && (
              <div className="absolute left-0 right-0 top-full mt-1.5 sm:mt-2 rounded-lg bg-[#1a1a1a] border border-white/10 shadow-2xl py-1.5 z-50 max-h-56 sm:max-h-64 overflow-y-auto">
                <button
                  onClick={() => {
                    setSelectedGenre(null)
                    setGenreDropdownOpen(false)
                  }}
                  className={`w-full text-left px-3.5 sm:px-4 py-2 sm:py-2.5 text-xs sm:text-sm transition-colors cursor-pointer ${selectedGenre === null
                    ? 'bg-red-600/20 text-white font-semibold'
                    : 'text-neutral-300 hover:text-white hover:bg-white/5'
                    }`}
                >
                  All Genres
                </button>
                {genres.map((genre) => (
                  <button
                    key={genre.id}
                    onClick={() => {
                      setSelectedGenre(genre.id)
                      setGenreDropdownOpen(false)
                    }}
                    className={`w-full text-left px-3.5 sm:px-4 py-2 sm:py-2.5 text-xs sm:text-sm transition-colors cursor-pointer ${selectedGenre === genre.id
                      ? 'bg-red-600/20 text-white font-semibold'
                      : 'text-neutral-300 hover:text-white hover:bg-white/5'
                      }`}
                  >
                    {genre.name}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Reset Filters Button */}
        <div className="mt-3 sm:mt-3.5">
          <button
            onClick={handleResetFilters}
            className="px-4 py-1.5 rounded-md bg-[#2b2b2b] hover:bg-[#363636] active:bg-[#222222] text-xs font-medium text-white/80 hover:text-white border border-white/5 transition-all cursor-pointer shadow-sm"
          >
            Reset Filters
          </button>
        </div>
      </div>

      {/* ─── Media Grid (Matching Reference Image) ─── */}
      {isLoading ? (
        <div className="grid grid-cols-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-7 gap-2 sm:gap-3.5 md:gap-4 lg:gap-5 px-2.5 sm:px-8 md:px-12 lg:px-16 xl:px-24">
          {Array.from({ length: 18 }).map((_, i) => (
            <div key={i} className="animate-pulse">
              <div className="aspect-[2/3] bg-white/5 rounded-md mb-2" />
              <div className="h-3.5 sm:h-4 w-3/4 bg-white/5 rounded mb-1" />
              <div className="h-2.5 sm:h-3 w-1/2 bg-white/5 rounded" />
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="text-center py-16 px-4">
          <p className="text-red-400 mb-4">{error}</p>
          <button
            onClick={() => handleResetFilters()}
            className="px-5 py-2 rounded-md bg-[#2b2b2b] text-white text-sm hover:bg-[#363636]"
          >
            Retry
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="text-center py-20 text-neutral-400">
          <p className="text-base font-medium">No results found for the selected filters.</p>
          <button
            onClick={handleResetFilters}
            className="mt-4 px-4 py-1.5 rounded bg-[#2b2b2b] text-white text-xs hover:bg-[#383838]"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-7 gap-2 sm:gap-3.5 md:gap-4 lg:gap-5 px-2.5 sm:px-8 md:px-12 lg:px-16 xl:px-24">
            {items.map((item) => (
              <CatalogCard
                key={item.id}
                item={item}
                mediaType={mediaType}
                onHover={handleCardHover}
                onLeave={handleCardLeave}
              />
            ))}
          </div>

          {/* Load More Button */}
          {page < totalPages && (
            <div className="flex justify-center mt-12">
              <button
                onClick={handleLoadMore}
                disabled={isLoadingMore}
                className="inline-flex items-center gap-2 px-8 py-3 rounded-md bg-[#222222] hover:bg-[#2c2c2c] active:bg-[#1a1a1a] text-white text-sm font-semibold transition-colors cursor-pointer border border-white/10 shadow-lg disabled:opacity-50"
              >
                {isLoadingMore ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Loading...</span>
                  </>
                ) : (
                  <span>Load More</span>
                )}
              </button>
            </div>
          )}
        </>
      )}

      {/* Expanded Preview Card Portal with Viewport Edge Detection */}
      {activePreview && (
        <ExpandedPreviewCard
          item={activePreview.item}
          mediaType={mediaType}
          targetRect={activePreview.rect}
          isTouch={isTouchDevice}
          onMouseEnter={handlePreviewEnter}
          onMouseLeave={handlePreviewLeave}
          onClose={closePreview}
        />
      )}
    </div>
  )
}
