import { useState, useEffect, useLayoutEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Link } from 'react-router-dom'
import { Plus, Check, Info, X, Heart } from 'lucide-react'
import { tmdbBackdrop, tmdbImage } from '@/services/api/client'
import { getMediaLogo, getCachedMediaLogo } from '@/services/api/logoService'
import { MOVIE_GENRES, TV_GENRES } from '@/constants'
import AnimatedPlayIcon from '@/components/common/AnimatedPlayIcon'
import {
  isInWatchlist,
  toggleWatchlist,
  subscribeWatchlist,
} from '@/services/database/watchlistService'
import {
  isFavorite,
  toggleFavorite,
  subscribeFavorites,
} from '@/services/database/favoritesService'
import type { Movie } from '@/types/movie'
import type { TVShow } from '@/types/tv'

export type MediaItem = Movie | TVShow

interface ExpandedPreviewCardProps {
  item: MediaItem
  mediaType: 'movie' | 'tv'
  isAnime?: boolean
  targetRect: DOMRect | null
  isTouch: boolean
  onMouseEnter: () => void
  onMouseLeave: () => void
  onClose: () => void
}

function isMovie(item: MediaItem): item is Movie {
  return 'title' in item
}

export default function ExpandedPreviewCard({
  item,
  mediaType,
  isAnime = false,
  targetRect,
  isTouch,
  onMouseEnter,
  onMouseLeave,
  onClose,
}: ExpandedPreviewCardProps) {
  // Synchronous cache lookup so cached logos display immediately on frame 0
  const [logoUrl, setLogoUrl] = useState<string | null>(() => getCachedMediaLogo(mediaType, item.id) ?? null)
  const [inWatchlist, setInWatchlist] = useState(() => isInWatchlist(item.id, mediaType))
  const [isFav, setIsFav] = useState(() => isFavorite(item.id, mediaType))

  // Sync watchlist & favorites status when external updates occur
  useEffect(() => {
    const unsubWatchlist = subscribeWatchlist(() => {
      setInWatchlist(isInWatchlist(item.id, mediaType))
    })
    const unsubFavorites = subscribeFavorites(() => {
      setIsFav(isFavorite(item.id, mediaType))
    })
    return () => {
      unsubWatchlist()
      unsubFavorites()
    }
  }, [item.id, mediaType])

  const [coords, setCoords] = useState<{
    top: number
    left: number
    width: number
    height: number
    placement: 'right' | 'left' | 'center'
  }>({
    top: 0,
    left: 0,
    width: 230,
    height: 322,
    placement: 'right',
  })
  const cardRef = useRef<HTMLDivElement>(null)

  const title = isMovie(item) ? item.title : item.name
  const date = isMovie(item) ? item.release_date : item.first_air_date
  const year = date ? new Date(date).getFullYear() : null
  const matchRate = Math.round((item.vote_average / 10) * 100)
  const detailPath = mediaType === 'movie' ? `/movies/${item.id}` : isAnime ? `/anime/${item.id}` : `/tv/${item.id}`
  const watchPath = `/watch/${mediaType}/${item.id}`

  const genreNames = (item.genre_ids || [])
    .map((id) => (mediaType === 'movie' ? MOVIE_GENRES[id] : TV_GENRES[id]))
    .filter(Boolean)
    .slice(0, 3)

  // Fetch TMDB Clear Logo Art with immediate stale-content prevention
  useEffect(() => {
    let active = true

    // Check synchronous cache first
    const cached = getCachedMediaLogo(mediaType, item.id)
    if (cached !== undefined) {
      setLogoUrl(cached)
    } else {
      // Immediately reset to null so previous movie's logo NEVER flashes
      setLogoUrl(null)
    }

    getMediaLogo(mediaType, item.id, 'en').then((url) => {
      if (active) {
        setLogoUrl(url)
      }
    })

    return () => {
      active = false
    }
  }, [item.id, mediaType])

  // Viewport Edge Detection & Positioning Logic
  useLayoutEffect(() => {
    if (!targetRect || isTouch) return

    // Playing card dimensions (2.5" x 3.5" -> 5:7 ratio, 230px x 322px)
    const cardWidth = Math.min(230, window.innerWidth - 24)
    const cardHeight = Math.round((cardWidth * 7) / 5) // Matches poster height (~322px)
    const gap = 10

    const spaceRight = window.innerWidth - targetRect.right
    const spaceLeft = targetRect.left

    let calculatedLeft = 0
    let placement: 'right' | 'left' | 'center' = 'right'

    // Horizontal placement decision
    if (spaceRight >= cardWidth + gap + 16) {
      // Preferred: Open to the right of the hovered poster
      calculatedLeft = targetRect.right + gap
      placement = 'right'
    } else if (spaceLeft >= cardWidth + gap + 16) {
      // Open to the left of the hovered poster if constrained on right
      calculatedLeft = targetRect.left - cardWidth - gap
      placement = 'left'
    } else {
      // Center aligned with the poster, clamped strictly within viewport bounds
      calculatedLeft = Math.max(12, Math.min(window.innerWidth - cardWidth - 12, targetRect.left + (targetRect.width - cardWidth) / 2))
      placement = 'center'
    }

    // Vertical placement: Align center with poster, clamped to not clip screen edges or sticky nav
    const targetCenterY = targetRect.top + targetRect.height / 2
    let calculatedTop = targetCenterY - cardHeight / 2

    // Viewport vertical safety clamping
    const minTop = 72 // Clearance for Cineverse top navbar
    const maxTop = window.innerHeight - cardHeight - 12

    calculatedTop = Math.max(minTop, Math.min(maxTop, calculatedTop))

    setCoords({
      top: calculatedTop,
      left: calculatedLeft,
      width: cardWidth,
      height: cardHeight,
      placement,
    })
  }, [targetRect, isTouch])

  const handleWatchlistToggle = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    toggleWatchlist({
      id: item.id,
      title,
      poster_path: item.poster_path,
      backdrop_path: item.backdrop_path,
      vote_average: item.vote_average,
      release_date: date,
      media_type: mediaType,
      overview: item.overview,
    })
  }

  const handleFavoriteToggle = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    const newState = toggleFavorite({
      id: item.id,
      title,
      poster_path: item.poster_path,
      backdrop_path: item.backdrop_path,
      vote_average: item.vote_average,
      release_date: date,
      media_type: mediaType,
      overview: item.overview,
    })
    setIsFav(newState)
  }

  const backdropSrc = item.backdrop_path
    ? tmdbBackdrop(item.backdrop_path)
    : item.poster_path
      ? tmdbImage(item.poster_path, 'w500')
      : null

  const modalContent = (
    <AnimatePresence>
      {/* Mobile Backdrop Modal Overlay */}
      {isTouch && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4 select-none"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-sm rounded-xl overflow-hidden bg-[#181818] border border-white/15 shadow-[0_20px_50px_rgba(0,0,0,0.9)]"
          >
            {/* Close Button for Mobile */}
            <button
              onClick={onClose}
              className="absolute top-3 right-3 z-30 w-8 h-8 rounded-full bg-black/60 text-white flex items-center justify-center border border-white/20 active:scale-95"
              aria-label="Close preview"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Cinematic Backdrop */}
            <div className="relative aspect-video w-full bg-[#141414] overflow-hidden">
              {backdropSrc && (
                <img
                  src={backdropSrc}
                  alt={title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-[#181818] via-[#181818]/60 to-transparent" />

              {/* Title / Clear Logo */}
              <div className="absolute bottom-3 left-4 right-14">
                {logoUrl ? (
                  <img
                    src={logoUrl}
                    alt={title}
                    className="max-h-12 max-w-[200px] object-contain drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]"
                  />
                ) : (
                  <h3 className="text-lg font-bold text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)] leading-tight">
                    {title}
                  </h3>
                )}
              </div>
            </div>

            {/* Content Details */}
            <div className="p-4 space-y-3">
              {/* Action Buttons */}
              <div className="flex items-center gap-3">
                <Link
                  to={watchPath}
                  className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-md bg-white text-black font-bold text-sm shadow-md"
                >
                  <AnimatedPlayIcon variant="black" size={18} />
                  <span>Play</span>
                </Link>

                <button
                  onClick={handleWatchlistToggle}
                  className={`w-10 h-10 rounded-full border transition-colors cursor-pointer flex items-center justify-center ${
                    inWatchlist
                      ? 'bg-[#27272a] hover:bg-[#323238] border-neutral-500/70 text-neutral-100'
                      : 'border-white/30 bg-white/10 text-white hover:bg-white/20'
                  }`}
                  aria-label="Watchlist"
                  title="Watchlist"
                >
                  {inWatchlist ? <Check className="w-4 h-4 text-emerald-400" /> : <Plus className="w-4 h-4" />}
                </button>

                <button
                  onClick={handleFavoriteToggle}
                  className={`w-10 h-10 rounded-full border border-white/30 bg-white/10 flex items-center justify-center transition-colors cursor-pointer ${
                    isFav ? 'text-red-500 fill-red-500 border-red-500/50' : 'text-white'
                  }`}
                  aria-label={isFav ? 'Remove from favorites' : 'Add to favorites'}
                  title={isFav ? 'Favorited' : 'Add to favorites'}
                >
                  <Heart className={`w-4 h-4 ${isFav ? 'fill-red-500 text-red-500' : ''}`} />
                </button>

                <Link
                  to={detailPath}
                  className="w-10 h-10 rounded-full border border-white/30 bg-white/10 text-white flex items-center justify-center"
                  aria-label="Details"
                >
                  <Info className="w-4 h-4" />
                </Link>
              </div>

              {/* Metadata */}
              <div className="flex items-center gap-2.5 text-xs text-white/80">
                <span className="text-[#46d369] font-bold">{matchRate}% Match</span>
                {year && <span>{year}</span>}
                <span className="px-1.5 py-0.5 rounded border border-white/30 text-[10px]">HD</span>
              </div>

              {/* Synopsis */}
              <p className="text-xs text-white/75 leading-relaxed line-clamp-3">
                {item.overview || 'No synopsis available.'}
              </p>

              {/* Genre Badges */}
              {genreNames.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {genreNames.map((genre) => (
                    <span
                      key={genre}
                      className="text-[10px] px-2 py-0.5 rounded-full bg-white/10 text-white/85 border border-white/10"
                    >
                      {genre}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}

      {/* Desktop Floating Preview Card (Positioned beside the hovered poster with viewport edge detection) */}
      {!isTouch && (
        <motion.div
          ref={cardRef}
          onMouseEnter={onMouseEnter}
          onMouseLeave={onMouseLeave}
          initial={{
            opacity: 0,
            scale: 0.94,
            x: coords.placement === 'right' ? -8 : coords.placement === 'left' ? 8 : 0,
          }}
          animate={{
            opacity: 1,
            scale: 1,
            x: 0,
          }}
          exit={{
            opacity: 0,
            scale: 0.94,
            transition: { duration: 0.15 },
          }}
          transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
          style={{
            position: 'fixed',
            top: coords.top,
            left: coords.left,
            width: coords.width,
            height: coords.height,
            aspectRatio: '5 / 7',
            zIndex: 60,
          }}
          className="select-none rounded-xl overflow-hidden bg-[#181818] border border-white/15 shadow-[0_24px_50px_rgba(0,0,0,0.95),0_0_0_1px_rgba(255,255,255,0.08)] group/preview flex flex-col aspect-[5/7]"
        >
          {/* Invisible hover persistence bridge/buffer extending toward trigger poster */}
          <div
            className={`absolute top-0 bottom-0 pointer-events-auto ${
              coords.placement === 'right'
                ? '-left-3 w-4'
                : coords.placement === 'left'
                  ? '-right-3 w-4'
                  : ''
            }`}
          />

          {/* Cinematic Backdrop Banner (Playing Card Ratio) */}
          <div className="relative h-[44%] w-full bg-[#141414] overflow-hidden shrink-0">
            {backdropSrc && (
              <img
                key={backdropSrc}
                src={backdropSrc}
                alt={title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover/preview:scale-105"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-[#181818] via-[#181818]/60 via-40% to-transparent pointer-events-none" />

            {/* Clear Logo / Title */}
            <div className="absolute bottom-2 left-3 right-3 pointer-events-none">
              {logoUrl ? (
                <img
                  key={logoUrl}
                  src={logoUrl}
                  alt={title}
                  className="max-h-7 max-w-[150px] object-contain object-left drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)]"
                />
              ) : (
                <h3 className="font-bold text-xs text-white leading-tight drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)] truncate">
                  {title}
                </h3>
              )}
            </div>
          </div>

          {/* Card Body & Rich Info - Playing Card Proportions */}
          <div className="p-3 flex-1 flex flex-col justify-between bg-[#181818] overflow-hidden min-h-0">
            {/* Quick Action Buttons */}
            <div className="flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                {/* Animated Play Button */}
                <Link
                  to={watchPath}
                  className="w-7 h-7 rounded-full bg-white text-black flex items-center justify-center hover:bg-neutral-200 active:scale-95 transition shadow-sm cursor-pointer group/play"
                  title="Play"
                >
                  <AnimatedPlayIcon key={item.id} variant="black" size={14} />
                </Link>

                {/* Add to Watchlist */}
                <button
                  onClick={handleWatchlistToggle}
                  className={`w-7 h-7 rounded-full border active:scale-95 transition cursor-pointer flex items-center justify-center ${
                    inWatchlist
                      ? 'bg-[#27272a] hover:bg-[#323238] border-neutral-500/70 text-neutral-100'
                      : 'border-white/40 bg-neutral-800/80 hover:bg-neutral-700/80 hover:border-white text-white'
                  }`}
                  title="Add to My List"
                  aria-label="Add to watchlist"
                >
                  {inWatchlist ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Plus className="w-3.5 h-3.5" />
                  )}
                </button>

                {/* Favorite Heart Button */}
                <button
                  onClick={handleFavoriteToggle}
                  className={`w-7 h-7 rounded-full border transition cursor-pointer flex items-center justify-center active:scale-95 ${
                    isFav
                      ? 'border-red-500/60 bg-red-950/60 text-red-500'
                      : 'border-white/40 bg-neutral-800/80 hover:bg-neutral-700/80 hover:border-white text-white'
                  }`}
                  title={isFav ? 'Favorited' : 'Add to Favorites'}
                  aria-label={isFav ? 'Remove from favorites' : 'Add to favorites'}
                >
                  <Heart className={`w-3.5 h-3.5 ${isFav ? 'fill-red-500 text-red-500' : ''}`} />
                </button>
              </div>

              {/* More Info Details Button */}
              <Link
                to={detailPath}
                className="w-7 h-7 rounded-full border border-white/40 bg-neutral-800/80 hover:bg-neutral-700/80 hover:border-white text-white flex items-center justify-center active:scale-95 transition cursor-pointer"
                title="Episode & Details"
                aria-label="More Info"
              >
                <Info className="w-3.5 h-3.5" />
              </Link>
            </div>

            {/* Metadata Bar */}
            <div className="flex items-center gap-1.5 text-[11px] shrink-0">
              <span className="text-[#46d369] font-bold text-xs">{matchRate}% Match</span>
              {year && <span className="text-white/75 font-medium">{year}</span>}
              <span className="border border-white/40 px-1 py-0.2 rounded text-[9px] font-semibold text-white/90">
                HD
              </span>
              <span className="border border-white/30 px-1 py-0.2 rounded text-[9px] text-white/70">
                {mediaType === 'movie' ? 'Movie' : 'Series'}
              </span>
            </div>

            {/* Synopsis Overview */}
            <p className="text-[11px] text-white/70 leading-relaxed line-clamp-3">
              {item.overview || 'No synopsis description available.'}
            </p>

            {/* Genre Badges */}
            {genreNames.length > 0 && (
              <div className="flex flex-wrap items-center gap-1 shrink-0">
                {genreNames.slice(0, 3).map((genre) => (
                  <span
                    key={genre}
                    className="inline-block px-1.5 py-0.5 rounded-full bg-white/10 hover:bg-white/15 text-white/85 text-[9px] font-medium border border-white/10 transition-colors"
                  >
                    {genre}
                  </span>
                ))}
              </div>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )

  return createPortal(modalContent, document.body)
}
