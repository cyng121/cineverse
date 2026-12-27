import { useRef, useState, useEffect, useCallback } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import MediaCard from '@/components/common/MediaCard'
import ExpandedPreviewCard, { type MediaItem } from '@/components/carousel/ExpandedPreviewCard'
import { ChristmasTreeIcon } from '@/components/common/ChristmasIcons'
import type { Movie } from '@/types/movie'

interface ContentRowProps {
  title: string
  items: MediaItem[]
  mediaType: 'movie' | 'tv'
  isAnime?: boolean
}

function isMovie(item: MediaItem): item is Movie {
  return 'title' in item
}

export default function ContentRow({
  title,
  items,
  mediaType,
  isAnime = false,
}: ContentRowProps) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const [canScrollLeft, setCanScrollLeft] = useState(false)
  const [canScrollRight, setCanScrollRight] = useState(true)
  const [isTouchDevice, setIsTouchDevice] = useState(false)
  const [activePreview, setActivePreview] = useState<{
    item: MediaItem
    rect: DOMRect
  } | null>(null)

  const currentPreviewRef = useRef<{ item: MediaItem; rect: DOMRect } | null>(null)
  const openTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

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

  // Auto-close preview if window scrolls or resizes without unnecessary listener churn
  useEffect(() => {
    const handleWindowChange = () => {
      if (currentPreviewRef.current && !isTouchDevice) {
        closePreview()
      }
    }
    window.addEventListener('scroll', handleWindowChange, { passive: true })
    window.addEventListener('resize', handleWindowChange)
    return () => {
      window.removeEventListener('scroll', handleWindowChange)
      window.removeEventListener('resize', handleWindowChange)
      if (openTimerRef.current) clearTimeout(openTimerRef.current)
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current)
    }
  }, [isTouchDevice, closePreview])

  const updateScrollState = () => {
    if (currentPreviewRef.current) {
      closePreview()
    }
    const el = scrollRef.current
    if (!el) return
    setCanScrollLeft(el.scrollLeft > 15)
    setCanScrollRight(el.scrollLeft < el.scrollWidth - el.clientWidth - 15)
  }

  const scroll = (direction: 'left' | 'right') => {
    closePreview()
    const el = scrollRef.current
    if (!el) return
    const scrollAmount = el.clientWidth * 0.8
    el.scrollBy({
      left: direction === 'left' ? -scrollAmount : scrollAmount,
      behavior: 'smooth',
    })
  }

  // Optimized 300ms Hover Delay & Immediate Transition Handlers
  const handleCardHover = (item: MediaItem, rect: DOMRect) => {
    // 1. Cancel any pending close timer immediately
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current)
      closeTimerRef.current = null
    }

    // 2. Prevent redundant work if cursor moves within the same active movie card
    if (currentPreviewRef.current?.item.id === item.id) {
      return
    }

    // 3. Cancel any pending open timer from a previously hovered card
    if (openTimerRef.current) {
      clearTimeout(openTimerRef.current)
      openTimerRef.current = null
    }

    // 4. When a preview card is ALREADY open, immediately update to the newly hovered movie's data
    // (no 300ms lag, no stale previous movie backdrop/logo)
    if (currentPreviewRef.current) {
      const nextPreview = { item, rect }
      currentPreviewRef.current = nextPreview
      setActivePreview(nextPreview)
      return
    }

    // 5. Fresh hover from outside: enforce initial 300ms hover delay
    openTimerRef.current = setTimeout(() => {
      const nextPreview = { item, rect }
      currentPreviewRef.current = nextPreview
      setActivePreview(nextPreview)
      openTimerRef.current = null
    }, 300)
  }

  const handleCardLeave = () => {
    // Cancel open timer if cursor leaves before 300ms threshold
    if (openTimerRef.current) {
      clearTimeout(openTimerRef.current)
      openTimerRef.current = null
    }

    // If preview is open, provide smooth 200ms grace period for transition into preview card or adjacent card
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
    // User moved cursor into the expanded preview card: keep open and cancel close timer
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current)
      closeTimerRef.current = null
    }
  }

  const handlePreviewLeave = () => {
    // User moved cursor outside the expanded preview card: start close timer
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current)
    closeTimerRef.current = setTimeout(() => {
      currentPreviewRef.current = null
      setActivePreview(null)
      closeTimerRef.current = null
    }, 200)
  }

  const handleCardTap = (item: MediaItem) => {
    closePreview()
    const nextPreview = { item, rect: new DOMRect() }
    currentPreviewRef.current = nextPreview
    setActivePreview(nextPreview)
  }

  const explorePath = isAnime ? '/anime' : mediaType === 'movie' ? '/movies' : '/tv'

  return (
    <section className="relative w-full group/row">
      {/* Section Title and 'See All >' */}
      <div className="px-3 sm:px-8 md:px-12 lg:px-16 xl:px-24 mb-2 sm:mb-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
          <h2 className="text-base sm:text-lg md:text-xl font-bold text-white tracking-tight truncate">
            {title}
          </h2>
          <ChristmasTreeIcon className="w-5 h-5 sm:w-6 sm:h-6 shrink-0" />
        </div>
        <Link
          to={explorePath}
          className="text-xs sm:text-sm text-white/60 hover:text-white font-medium flex items-center gap-0.5 transition-colors cursor-pointer select-none shrink-0"
        >
          <span>See All</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* Carousel Container */}
      <div className="relative">
        {/* Netflix Full-Height Left Slider Handle */}
        {canScrollLeft && (
          <button
            onClick={() => scroll('left')}
            className="absolute left-0 top-0 bottom-8 w-8 sm:w-12 bg-black/60 hover:bg-black/85 flex items-center justify-center text-white cursor-pointer z-30 opacity-0 group-hover/row:opacity-100 transition duration-200 rounded-r select-none"
            aria-label="Scroll left"
          >
            <ChevronLeft className="w-6 h-6 sm:w-8 sm:h-8" />
          </button>
        )}

        {/* Netflix Full-Height Right Slider Handle */}
        {canScrollRight && (
          <button
            onClick={() => scroll('right')}
            className="absolute right-0 top-0 bottom-8 w-8 sm:w-12 bg-black/60 hover:bg-black/85 flex items-center justify-center text-white cursor-pointer z-30 opacity-0 group-hover/row:opacity-100 transition duration-200 rounded-l select-none"
            aria-label="Scroll right"
          >
            <ChevronRight className="w-6 h-6 sm:w-8 sm:h-8" />
          </button>
        )}

        {/* Horizontal Card Track */}
        <div
          ref={scrollRef}
          onScroll={updateScrollState}
          className="flex gap-2 sm:gap-2.5 md:gap-3 overflow-x-auto scrollbar-hide px-3 sm:px-8 md:px-12 lg:px-16 xl:px-24 py-2"
        >
          {items.map((item) => (
            <MediaCard
              key={item.id}
              id={item.id}
              title={isMovie(item) ? item.title : item.name}
              posterPath={item.poster_path}
              voteAverage={item.vote_average}
              releaseDate={isMovie(item) ? item.release_date : item.first_air_date}
              mediaType={mediaType}
              isAnime={isAnime}
              item={item}
              onCardHover={handleCardHover}
              onCardLeave={handleCardLeave}
              onCardTap={handleCardTap}
            />
          ))}
        </div>
      </div>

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
    </section>
  )
}

