import { memo, useState, useRef, useEffect, useCallback } from 'react'
import { Film, RefreshCw, Sparkles } from 'lucide-react'
import SearchResultCard from '@/components/search/SearchResultCard'
import ExpandedPreviewCard, { type MediaItem } from '@/components/carousel/ExpandedPreviewCard'
import type { SearchMediaItem } from '@/types/search'

interface SearchResultsGridProps {
  items: SearchMediaItem[]
  isLoading: boolean
  isLoadingMore?: boolean
  hasMore: boolean
  onLoadMore: () => void
  query: string
  onResetQuery?: () => void
}

function SearchResultsGrid({
  items,
  isLoading,
  isLoadingMore = false,
  hasMore,
  onLoadMore,
  query,
  onResetQuery,
}: SearchResultsGridProps) {
  const [activePreview, setActivePreview] = useState<{
    item: MediaItem
    mediaType: 'movie' | 'tv'
    rect: DOMRect
  } | null>(null)

  const currentPreviewRef = useRef<{
    item: MediaItem
    mediaType: 'movie' | 'tv'
    rect: DOMRect
  } | null>(null)

  const openTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [isTouchDevice] = useState(() => {
    if (typeof window !== 'undefined') {
      return 'ontouchstart' in window || navigator.maxTouchPoints > 0
    }
    return false
  })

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

  const handleCardHover = (item: MediaItem, mediaType: 'movie' | 'tv', rect: DOMRect) => {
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
      const next = { item, mediaType, rect }
      currentPreviewRef.current = next
      setActivePreview(next)
      return
    }

    openTimerRef.current = setTimeout(() => {
      const next = { item, mediaType, rect }
      currentPreviewRef.current = next
      setActivePreview(next)
      openTimerRef.current = null
    }, 320)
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

  // ─── Loading Skeletons ──────────────────────────────────────
  if (isLoading) {
    return (
      <div className="grid grid-cols-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-2 sm:gap-4 md:gap-6 pt-4">
        {Array.from({ length: 12 }).map((_, i) => (
          <div key={i} className="flex flex-col gap-1.5 sm:gap-2">
            <div className="aspect-[2/3] w-full rounded-md sm:rounded-lg bg-white/5 animate-pulse" />
            <div className="h-3.5 sm:h-4 w-3/4 rounded bg-white/10 animate-pulse mt-1" />
            <div className="h-2.5 sm:h-3 w-1/3 rounded bg-white/5 animate-pulse" />
          </div>
        ))}
      </div>
    )
  }

  // ─── Empty State ───────────────────────────────────────────
  if (items.length === 0) {
    return (
      <div className="py-20 flex flex-col items-center justify-center text-center max-w-md mx-auto px-4">
        <div className="w-16 h-16 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-[#E50914] mb-5 shadow-lg">
          <Film className="w-8 h-8" />
        </div>
        <h2 className="text-xl sm:text-2xl font-bold text-white mb-2">
          No matches found for &ldquo;{query}&rdquo;
        </h2>
        <p className="text-xs sm:text-sm text-white/50 mb-6 leading-relaxed">
          Check your spelling, try more generic keywords, or explore trending movies and anime.
        </p>
        {onResetQuery && (
          <button
            onClick={onResetQuery}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#E50914] hover:bg-[#DC2626] text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer shadow-lg shadow-red-950/50"
          >
            <Sparkles className="w-4 h-4" />
            <span>Clear Search & Browse All</span>
          </button>
        )}
      </div>
    )
  }

  // ─── Results Grid ──────────────────────────────────────────
  return (
    <div className="relative pt-2">
      <div className="grid grid-cols-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-2 sm:gap-4 md:gap-6">
        {items.map((item) => (
          <SearchResultCard
            key={`${item.media_type}-${item.id}`}
            item={item}
            onHover={handleCardHover}
            onLeave={handleCardLeave}
          />
        ))}
      </div>

      {/* Expanded Netflix-style Preview Portal */}
      {activePreview && (
        <ExpandedPreviewCard
          item={activePreview.item}
          mediaType={activePreview.mediaType}
          targetRect={activePreview.rect}
          isTouch={isTouchDevice}
          onMouseEnter={handlePreviewEnter}
          onMouseLeave={handlePreviewLeave}
          onClose={closePreview}
        />
      )}

      {/* Load More Button */}
      {hasMore && (
        <div className="mt-12 flex justify-center pb-8">
          <button
            onClick={onLoadMore}
            disabled={isLoadingMore}
            className="flex items-center gap-2 px-6 py-3 rounded-xl bg-white/10 hover:bg-white/15 text-white text-sm font-semibold border border-white/10 transition-all cursor-pointer disabled:opacity-50"
          >
            {isLoadingMore ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin text-[#E50914]" />
                <span>Loading more...</span>
              </>
            ) : (
              <span>Load More Results</span>
            )}
          </button>
        </div>
      )}
    </div>
  )
}

export default memo(SearchResultsGrid)