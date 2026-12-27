import { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ChevronDown, Star, RefreshCw } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { ChristmasTreeIcon, ChristmasGiftIcon } from '@/components/common/ChristmasIcons'
import { tmdbImage, tmdbFetch, handleImageError } from '@/services/api/client'
import {
  INDUSTRY_OPTIONS,
  LANGUAGE_OPTIONS,
  getAvailableYears,
  type IndustryFilterId,
} from '@/constants'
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
  isAnime = false,
  onHover,
  onLeave,
}: {
  item: Movie | TVShow
  mediaType: 'movie' | 'tv'
  isAnime?: boolean
  onHover: (item: Movie | TVShow, rect: DOMRect) => void
  onLeave: () => void
}) {
  const [isHovered, setIsHovered] = useState(false)
  const cardRef = useRef<HTMLAnchorElement>(null)

  const itemTitle = 'title' in item ? item.title : item.name
  const releaseDate = 'release_date' in item ? item.release_date : item.first_air_date
  const year = releaseDate ? new Date(releaseDate).getFullYear() : null
  const detailPath = mediaType === 'movie' ? `/movies/${item.id}` : isAnime ? `/anime/${item.id}` : `/tv/${item.id}`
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
  const [searchParams, setSearchParams] = useSearchParams()
  const [openDropdown, setOpenDropdown] = useState<
    'type' | 'industry' | 'language' | 'genre' | 'year' | null
  >(null)

  const yearOptions = useMemo(() => getAvailableYears(1970), [])

  const rawType = searchParams.get('type')
  const selectedType =
    rawType && typeOptions.some((t) => t.id === rawType) ? rawType : defaultType

  const rawIndustry = searchParams.get('industry')
  const selectedIndustry: IndustryFilterId =
    rawIndustry && INDUSTRY_OPTIONS.some((i) => i.id === rawIndustry)
      ? (rawIndustry as IndustryFilterId)
      : 'all'

  const rawLang = searchParams.get('lang')
  const selectedLanguage =
    rawLang && LANGUAGE_OPTIONS.some((l) => l.code === rawLang) ? rawLang : null

  const rawGenre = searchParams.get('genre')
  const parsedGenre = rawGenre ? parseInt(rawGenre, 10) : NaN
  const selectedGenre = !isNaN(parsedGenre) ? parsedGenre : null

  const rawYear = searchParams.get('year')
  const parsedYear = rawYear ? parseInt(rawYear, 10) : NaN
  const selectedYear = !isNaN(parsedYear) && yearOptions.includes(parsedYear) ? parsedYear : null

  const updateFilterParams = useCallback(
    (patch: Record<string, string | null>) => {
      const next = new URLSearchParams(searchParams)
      for (const [key, value] of Object.entries(patch)) {
        if (value === null || value === '' || value === 'all') {
          next.delete(key)
        } else {
          next.set(key, value)
        }
      }
      setSearchParams(next, { replace: true })
    },
    [searchParams, setSearchParams],
  )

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

  const filtersRef = useRef<HTMLDivElement>(null)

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
      if (filtersRef.current && !filtersRef.current.contains(e.target as Node)) {
        setOpenDropdown(null)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const fetchCatalogItems = useCallback(
    async (pageNum: number): Promise<PaginatedResponse<Movie | TVShow>> => {
      const params: Record<string, string> = {
        page: String(pageNum),
      }
      const hasExtraFilters =
        selectedGenre !== null ||
        selectedIndustry !== 'all' ||
        selectedLanguage !== null ||
        selectedYear !== null

      let endpoint = `/discover/${mediaType}`

      if (isAnime) {
        params.with_original_language = 'ja'
        params.with_genres = selectedGenre !== null ? `16,${selectedGenre}` : '16'
        if (selectedYear !== null) {
          params.first_air_date_year = String(selectedYear)
        }
        if (selectedType === 'top_rated') {
          params['vote_count.gte'] = '80'
          params.sort_by = 'vote_average.desc'
        } else {
          params.sort_by = 'popularity.desc'
        }
        return tmdbFetch<PaginatedResponse<Movie | TVShow>>(endpoint, params)
      }

      if (!hasExtraFilters) {
        if (selectedType === 'popular') endpoint = `/${mediaType}/popular`
        else if (selectedType === 'top_rated') endpoint = `/${mediaType}/top_rated`
        else if (selectedType === 'trending') endpoint = `/trending/${mediaType}/week`
        else if (selectedType === 'now_playing' && mediaType === 'movie') endpoint = '/movie/now_playing'
        else if (selectedType === 'upcoming' && mediaType === 'movie') endpoint = '/movie/upcoming'
        else if (selectedType === 'airing_today' && mediaType === 'tv') endpoint = '/tv/airing_today'
        else {
          endpoint = `/discover/${mediaType}`
          params.sort_by = 'popularity.desc'
        }
        return tmdbFetch<PaginatedResponse<Movie | TVShow>>(endpoint, params)
      }

      // Combined Discover query when any industry, language, genre, or year filter is active
      if (selectedGenre !== null) {
        params.with_genres = String(selectedGenre)
      }

      if (selectedIndustry !== 'all') {
        const industryPreset = INDUSTRY_OPTIONS.find((opt) => opt.id === selectedIndustry)
        if (industryPreset && 'country' in industryPreset) {
          params.with_origin_country = industryPreset.country
          if (selectedLanguage === null) {
            params.with_original_language = industryPreset.language
          }
        }
      }

      if (selectedLanguage !== null) {
        params.with_original_language = selectedLanguage
      }

      if (selectedYear !== null) {
        if (mediaType === 'movie') {
          params.primary_release_year = String(selectedYear)
        } else {
          params.first_air_date_year = String(selectedYear)
        }
      }

      if (selectedType === 'top_rated') {
        params.sort_by = 'vote_average.desc'
        params['vote_count.gte'] = mediaType === 'movie' ? '100' : '50'
      } else {
        params.sort_by = 'popularity.desc'
      }

      const today = new Date()
      const isoToday = today.toISOString().slice(0, 10)
      if (selectedYear === null && selectedType === 'upcoming' && mediaType === 'movie') {
        params['primary_release_date.gte'] = isoToday
      } else if (selectedYear === null && selectedType === 'now_playing' && mediaType === 'movie') {
        const monthAgo = new Date(today)
        monthAgo.setDate(monthAgo.getDate() - 45)
        params['primary_release_date.gte'] = monthAgo.toISOString().slice(0, 10)
        params['primary_release_date.lte'] = isoToday
      } else if (selectedYear === null && selectedType === 'airing_today' && mediaType === 'tv') {
        params['air_date.gte'] = isoToday
        params['air_date.lte'] = isoToday
      }

      return tmdbFetch<PaginatedResponse<Movie | TVShow>>(endpoint, params)
    },
    [mediaType, selectedType, selectedIndustry, selectedLanguage, selectedGenre, selectedYear, isAnime],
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
    setSearchParams({}, { replace: true })
    setOpenDropdown(null)
  }

  const handleSelectIndustry = (industryId: IndustryFilterId) => {
    const preset = INDUSTRY_OPTIONS.find((opt) => opt.id === industryId)
    const patch: Record<string, string | null> = {
      industry: industryId === 'all' ? null : industryId,
    }
    if (preset && 'language' in preset && selectedLanguage && selectedLanguage !== preset.language) {
      patch.lang = null
    }
    updateFilterParams(patch)
    setOpenDropdown(null)
  }

  const handleSelectLanguage = (langCode: string | null) => {
    const patch: Record<string, string | null> = { lang: langCode }
    if (langCode && selectedIndustry !== 'all') {
      const preset = INDUSTRY_OPTIONS.find((opt) => opt.id === selectedIndustry)
      if (preset && 'language' in preset && preset.language !== langCode) {
        patch.industry = null
      }
    }
    updateFilterParams(patch)
    setOpenDropdown(null)
  }

  const currentTypeLabel =
    typeOptions.find((t) => t.id === selectedType)?.label || 'Discover'
  const currentIndustryLabel =
    INDUSTRY_OPTIONS.find((i) => i.id === selectedIndustry)?.label || 'All Industries'
  const currentLanguageLabel =
    selectedLanguage !== null
      ? LANGUAGE_OPTIONS.find((l) => l.code === selectedLanguage)?.label || 'All Languages'
      : 'All Languages'
  const currentGenreLabel =
    selectedGenre !== null
      ? genres.find((g) => g.id === selectedGenre)?.name || 'All Genres'
      : 'All Genres'
  const currentYearLabel = selectedYear !== null ? String(selectedYear) : 'All Years'

  const toggleDropdown = (name: 'type' | 'industry' | 'language' | 'genre' | 'year') => {
    setOpenDropdown((prev) => (prev === name ? null : name))
  }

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

      {/* ─── Top Filter Controls ─── */}
      <div
        ref={filtersRef}
        className="flex flex-col items-center justify-center mb-6 sm:mb-10 select-none px-4 sm:px-8 md:px-12"
      >
        <div
          className={`grid gap-2.5 sm:gap-3 w-full ${
            isAnime
              ? 'grid-cols-2 sm:grid-cols-3 max-w-2xl'
              : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 max-w-5xl'
          }`}
        >
          {/* Type Dropdown */}
          <div className="relative min-w-0">
            <span className="block text-[11px] sm:text-xs text-neutral-400 font-medium mb-1 sm:mb-1.5 pl-0.5">
              Type
            </span>
            <button
              type="button"
              onClick={() => toggleDropdown('type')}
              className="w-full h-10 sm:h-11 px-3 sm:px-3.5 rounded-lg bg-[#202020] hover:bg-[#252525] border border-white/10 hover:border-white/20 text-white text-xs sm:text-sm flex items-center justify-between transition-colors cursor-pointer focus:outline-none"
            >
              <span className="truncate">{currentTypeLabel}</span>
              <ChevronDown
                className={`w-4 h-4 text-neutral-400 shrink-0 ml-1.5 transition-transform duration-200 ${
                  openDropdown === 'type' ? 'rotate-180' : ''
                }`}
              />
            </button>

            {openDropdown === 'type' && (
              <div className="absolute left-0 right-0 top-full mt-1.5 rounded-lg bg-[#1a1a1a] border border-white/10 shadow-2xl py-1.5 z-50 max-h-60 overflow-y-auto">
                {typeOptions.map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => {
                      updateFilterParams({
                        type: option.id === defaultType ? null : option.id,
                      })
                      setOpenDropdown(null)
                    }}
                    className={`w-full text-left px-3.5 py-2 text-xs sm:text-sm transition-colors cursor-pointer ${
                      selectedType === option.id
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

          {/* Industry Dropdown (Hollywood / Bollywood / etc.) */}
          {!isAnime && (
            <div className="relative min-w-0">
              <span className="block text-[11px] sm:text-xs text-neutral-400 font-medium mb-1 sm:mb-1.5 pl-0.5">
                Industry
              </span>
              <button
                type="button"
                onClick={() => toggleDropdown('industry')}
                className="w-full h-10 sm:h-11 px-3 sm:px-3.5 rounded-lg bg-[#202020] hover:bg-[#252525] border border-white/10 hover:border-white/20 text-white text-xs sm:text-sm flex items-center justify-between transition-colors cursor-pointer focus:outline-none"
              >
                <span
                  className={`truncate ${
                    selectedIndustry !== 'all' ? 'text-white font-medium' : 'text-neutral-300'
                  }`}
                >
                  {currentIndustryLabel}
                </span>
                <ChevronDown
                  className={`w-4 h-4 text-neutral-400 shrink-0 ml-1.5 transition-transform duration-200 ${
                    openDropdown === 'industry' ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {openDropdown === 'industry' && (
                <div className="absolute left-0 right-0 top-full mt-1.5 rounded-lg bg-[#1a1a1a] border border-white/10 shadow-2xl py-1.5 z-50 max-h-60 overflow-y-auto">
                  {INDUSTRY_OPTIONS.map((option) => (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => handleSelectIndustry(option.id)}
                      className={`w-full text-left px-3.5 py-2 text-xs sm:text-sm transition-colors cursor-pointer ${
                        selectedIndustry === option.id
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
          )}

          {/* Language / Audio Dropdown */}
          {!isAnime && (
            <div className="relative min-w-0">
              <span className="block text-[11px] sm:text-xs text-neutral-400 font-medium mb-1 sm:mb-1.5 pl-0.5">
                Language
              </span>
              <button
                type="button"
                onClick={() => toggleDropdown('language')}
                className="w-full h-10 sm:h-11 px-3 sm:px-3.5 rounded-lg bg-[#202020] hover:bg-[#252525] border border-white/10 hover:border-white/20 text-white text-xs sm:text-sm flex items-center justify-between transition-colors cursor-pointer focus:outline-none"
              >
                <span
                  className={`truncate ${
                    selectedLanguage !== null ? 'text-white font-medium' : 'text-neutral-300'
                  }`}
                >
                  {currentLanguageLabel}
                </span>
                <ChevronDown
                  className={`w-4 h-4 text-neutral-400 shrink-0 ml-1.5 transition-transform duration-200 ${
                    openDropdown === 'language' ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {openDropdown === 'language' && (
                <div className="absolute left-0 right-0 top-full mt-1.5 rounded-lg bg-[#1a1a1a] border border-white/10 shadow-2xl py-1.5 z-50 max-h-64 overflow-y-auto">
                  <button
                    type="button"
                    onClick={() => handleSelectLanguage(null)}
                    className={`w-full text-left px-3.5 py-2 text-xs sm:text-sm transition-colors cursor-pointer ${
                      selectedLanguage === null
                        ? 'bg-red-600/20 text-white font-semibold'
                        : 'text-neutral-300 hover:text-white hover:bg-white/5'
                    }`}
                  >
                    All Languages
                  </button>
                  {LANGUAGE_OPTIONS.map((lang) => (
                    <button
                      key={lang.code}
                      type="button"
                      onClick={() => handleSelectLanguage(lang.code)}
                      className={`w-full text-left px-3.5 py-2 text-xs sm:text-sm transition-colors cursor-pointer ${
                        selectedLanguage === lang.code
                          ? 'bg-red-600/20 text-white font-semibold'
                          : 'text-neutral-300 hover:text-white hover:bg-white/5'
                      }`}
                    >
                      {lang.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Genres Dropdown */}
          <div className="relative min-w-0">
            <span className="block text-[11px] sm:text-xs text-neutral-400 font-medium mb-1 sm:mb-1.5 pl-0.5">
              Genres
            </span>
            <button
              type="button"
              onClick={() => toggleDropdown('genre')}
              className="w-full h-10 sm:h-11 px-3 sm:px-3.5 rounded-lg bg-[#202020] hover:bg-[#252525] border border-white/10 hover:border-white/20 text-white text-xs sm:text-sm flex items-center justify-between transition-colors cursor-pointer focus:outline-none"
            >
              <span
                className={`truncate ${
                  selectedGenre !== null ? 'text-white font-medium' : 'text-neutral-300'
                }`}
              >
                {currentGenreLabel}
              </span>
              <ChevronDown
                className={`w-4 h-4 text-neutral-400 shrink-0 ml-1.5 transition-transform duration-200 ${
                  openDropdown === 'genre' ? 'rotate-180' : ''
                }`}
              />
            </button>

            {openDropdown === 'genre' && (
              <div className="absolute left-0 right-0 top-full mt-1.5 rounded-lg bg-[#1a1a1a] border border-white/10 shadow-2xl py-1.5 z-50 max-h-64 overflow-y-auto">
                <button
                  type="button"
                  onClick={() => {
                    updateFilterParams({ genre: null })
                    setOpenDropdown(null)
                  }}
                  className={`w-full text-left px-3.5 py-2 text-xs sm:text-sm transition-colors cursor-pointer ${
                    selectedGenre === null
                      ? 'bg-red-600/20 text-white font-semibold'
                      : 'text-neutral-300 hover:text-white hover:bg-white/5'
                  }`}
                >
                  All Genres
                </button>
                {genres.map((genre) => (
                  <button
                    key={genre.id}
                    type="button"
                    onClick={() => {
                      updateFilterParams({ genre: String(genre.id) })
                      setOpenDropdown(null)
                    }}
                    className={`w-full text-left px-3.5 py-2 text-xs sm:text-sm transition-colors cursor-pointer ${
                      selectedGenre === genre.id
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

          {/* By Year Dropdown */}
          <div className="relative min-w-0 col-span-2 sm:col-span-1">
            <span className="block text-[11px] sm:text-xs text-neutral-400 font-medium mb-1 sm:mb-1.5 pl-0.5">
              By Year
            </span>
            <button
              type="button"
              onClick={() => toggleDropdown('year')}
              className="w-full h-10 sm:h-11 px-3 sm:px-3.5 rounded-lg bg-[#202020] hover:bg-[#252525] border border-white/10 hover:border-white/20 text-white text-xs sm:text-sm flex items-center justify-between transition-colors cursor-pointer focus:outline-none"
            >
              <span
                className={`truncate ${
                  selectedYear !== null ? 'text-white font-medium' : 'text-neutral-300'
                }`}
              >
                {currentYearLabel}
              </span>
              <ChevronDown
                className={`w-4 h-4 text-neutral-400 shrink-0 ml-1.5 transition-transform duration-200 ${
                  openDropdown === 'year' ? 'rotate-180' : ''
                }`}
              />
            </button>

            {openDropdown === 'year' && (
              <div className="absolute left-0 right-0 top-full mt-1.5 rounded-lg bg-[#1a1a1a] border border-white/10 shadow-2xl py-1.5 z-50 max-h-64 overflow-y-auto">
                <button
                  type="button"
                  onClick={() => {
                    updateFilterParams({ year: null })
                    setOpenDropdown(null)
                  }}
                  className={`w-full text-left px-3.5 py-2 text-xs sm:text-sm transition-colors cursor-pointer ${
                    selectedYear === null
                      ? 'bg-red-600/20 text-white font-semibold'
                      : 'text-neutral-300 hover:text-white hover:bg-white/5'
                  }`}
                >
                  All Years
                </button>
                {yearOptions.map((year) => (
                  <button
                    key={year}
                    type="button"
                    onClick={() => {
                      updateFilterParams({ year: String(year) })
                      setOpenDropdown(null)
                    }}
                    className={`w-full text-left px-3.5 py-2 text-xs sm:text-sm transition-colors cursor-pointer ${
                      selectedYear === year
                        ? 'bg-red-600/20 text-white font-semibold'
                        : 'text-neutral-300 hover:text-white hover:bg-white/5'
                    }`}
                  >
                    {year}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Reset Filters Button */}
        <div className="mt-3.5">
          <button
            type="button"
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
                isAnime={isAnime}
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
          isAnime={isAnime}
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
