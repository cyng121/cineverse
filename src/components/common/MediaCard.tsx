import { motion, AnimatePresence } from 'framer-motion'
import { Link, useNavigate } from 'react-router-dom'
import { useRef, useState, useEffect } from 'react'
import { Star, Heart } from 'lucide-react'
import { tmdbImage, handleImageError } from '@/services/api/client'
import { getCurrentUser } from '@/services/auth/authService'
import type { MediaItem } from '@/components/carousel/ExpandedPreviewCard'
import {
  isFavorite,
  toggleFavorite,
  subscribeFavorites,
} from '@/services/database/favoritesService'

interface MediaCardProps {
  id: number
  title: string
  posterPath: string | null
  voteAverage: number
  releaseDate?: string
  mediaType: 'movie' | 'tv'
  isAnime?: boolean
  item?: MediaItem
  onCardHover?: (item: MediaItem, rect: DOMRect) => void
  onCardLeave?: () => void
  onCardTap?: (item: MediaItem) => void
}

export default function MediaCard({
  id,
  title,
  posterPath,
  voteAverage,
  releaseDate,
  mediaType,
  isAnime = false,
  item,
  onCardHover,
  onCardLeave,
  onCardTap,
}: MediaCardProps) {
  const navigate = useNavigate()
  const [isHovered, setIsHovered] = useState(false)
  const [isFav, setIsFav] = useState(() => isFavorite(id, mediaType))
  const cardRef = useRef<HTMLAnchorElement>(null)
  const year = releaseDate ? new Date(releaseDate).getFullYear() : null
  const detailPath = mediaType === 'movie' ? `/movies/${id}` : isAnime ? `/anime/${id}` : `/tv/${id}`

  // Keep favorite state synchronized with database/storage
  useEffect(() => {
    const unsub = subscribeFavorites(() => {
      setIsFav(isFavorite(id, mediaType))
    })
    return unsub
  }, [id, mediaType])

  const handleFavoriteToggle = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    const user = getCurrentUser()
    if (!user) {
      navigate('/auth')
      return
    }
    const newState = toggleFavorite({
      id,
      title,
      poster_path: posterPath,
      backdrop_path: item?.backdrop_path || null,
      vote_average: voteAverage,
      release_date: releaseDate,
      media_type: mediaType,
      overview: item?.overview,
    })
    setIsFav(newState)
  }

  const handleMouseEnter = () => {
    setIsHovered(true)
    if (item && onCardHover && cardRef.current) {
      onCardHover(item, cardRef.current.getBoundingClientRect())
    }
  }

  const handleMouseLeave = () => {
    setIsHovered(false)
    onCardLeave?.()
  }

  const handleClick = (e: React.MouseEvent) => {
    if (typeof window !== 'undefined' && ('ontouchstart' in window || navigator.maxTouchPoints > 0)) {
      if (item && onCardTap) {
        e.preventDefault()
        onCardTap(item)
      }
    }
  }

  return (
    <Link
      ref={cardRef}
      to={detailPath}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onClick={handleClick}
      className="block w-[120px] sm:w-[160px] md:w-[190px] lg:w-[215px] group select-none shrink-0"
    >
      <div
        className="relative rounded-md overflow-hidden bg-[#202020]"
      >
        {/* Poster Image Container (Static Frame) */}
        <div className="aspect-[2/3] overflow-hidden bg-[#181818] relative rounded-md">
          {posterPath ? (
            <img
              src={tmdbImage(posterPath, 'w342')}
              alt={title}
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              onError={handleImageError}
              className="w-full h-full object-cover select-none transition-transform duration-500 ease-out group-hover:scale-108"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center p-3 text-center bg-[#252525] text-white/40 text-xs font-medium">
              <span>{title}</span>
            </div>
          )}

          {/* Animated SVG Pure Line-Drawn Play Button Overlay - ONLY REVEALED ON HOVER */}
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
                    {/* Line-drawn play triangle at medium speed, filling with solid white once drawn */}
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

          {/* Favorite Heart Button reflecting current user state */}
          <button
            type="button"
            onClick={handleFavoriteToggle}
            className={`absolute top-2 right-2 z-30 p-1.5 sm:p-2 rounded-full backdrop-blur-md transition-all cursor-pointer shadow-md ${
              isFav
                ? 'bg-black/70 text-red-500 border border-red-500/50 scale-100 opacity-100'
                : 'bg-black/45 text-white/80 hover:text-white hover:bg-black/75 border border-white/20 opacity-0 group-hover:opacity-100'
            } active:scale-90`}
            aria-label={isFav ? 'Remove from favorites' : 'Add to favorites'}
            title={isFav ? 'Favorited' : 'Add to favorites'}
          >
            <Heart
              className={`w-3.5 h-3.5 sm:w-4 sm:h-4 transition-transform duration-200 ${
                isFav ? 'fill-red-500 text-red-500 scale-110' : ''
              }`}
            />
          </button>

          {/* Subtle animated outline border on hover (#E5E7EB, 3px solid, no glow, no shadow) */}
          <div
            className="pointer-events-none absolute inset-0 rounded-md border-[3px] border-[#E5E7EB] opacity-0 group-hover:opacity-100 transition-opacity duration-300 ease-out z-20"
            aria-hidden="true"
          />
        </div>
      </div>

      {/* Info below card */}
      <div className="mt-2 px-0.5">
        <p className="text-xs sm:text-sm font-semibold text-white/90 group-hover:text-white transition-colors truncate">
          {title}
        </p>
        <div className="flex items-center justify-between mt-1 text-[11px] text-[#808080]">
          <span>{year || '2026'}</span>
          {voteAverage > 0 && (
            <span className="flex items-center gap-1 text-amber-400 font-semibold text-[11px]">
              <Star className="w-3 h-3 fill-amber-400 text-amber-400 shrink-0" />
              <span>{voteAverage.toFixed(1)}</span>
            </span>
          )}
        </div>
      </div>
    </Link>
  )
}
