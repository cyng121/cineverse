import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import {
  Star,
  Calendar,
  Clock,
  Plus,
  Check,
  Share2,
  ChevronDown,
  Info,
  ListPlus,
} from 'lucide-react'
import { getMediaLogo } from '@/services/api/logoService'
import { tmdbImage } from '@/services/api/client'
import { ChristmasGiftIcon } from '@/components/common/ChristmasIcons'
import type { MovieDetails } from '@/types/movie'
import type { TVShowDetails } from '@/types/tv'

interface YouTubeVideoDetailsProps {
  mediaType: 'movie' | 'tv'
  movie: MovieDetails | null
  tvShow: TVShowDetails | null
  inWatchlist: boolean
  onToggleWatchlist: () => void
  onShare: () => void
  onAddToPlaylist?: () => void
  onRate?: () => void
  userRating?: number | null
  currentSeasonNumber?: number
  currentEpisodeNumber?: number
}

/**
 * YouTube-style Video Details with official Clear Logo Art & Poster.
 * Features official transparent clear logo PNG with text fallback,
 * particular poster thumbnail, and clean description without card boxes.
 */
export default function YouTubeVideoDetails({
  mediaType,
  movie,
  tvShow,
  inWatchlist,
  onToggleWatchlist,
  onShare,
  onAddToPlaylist,
  onRate,
  userRating,
  currentSeasonNumber,
  currentEpisodeNumber,
}: YouTubeVideoDetailsProps) {
  const [isExpanded, setIsExpanded] = useState(false)
  const [logoUrl, setLogoUrl] = useState<string | null>(null)

  const activeItem = movie || tvShow
  const activeItemId = activeItem?.id

  useEffect(() => {
    if (!activeItemId) return
    let active = true
    getMediaLogo(mediaType, activeItemId, 'en').then((url) => {
      if (active) setLogoUrl(url)
    })
    return () => {
      active = false
    }
  }, [mediaType, activeItemId])

  if (!activeItem) return null

  const isMovie = mediaType === 'movie'
  const title = movie?.title || tvShow?.name || 'Watch'
  const releaseDate = movie?.release_date || tvShow?.first_air_date
  const releaseYear = releaseDate ? new Date(releaseDate).getFullYear() : null

  // Poster URL
  const posterUrl = activeItem.poster_path
    ? tmdbImage(activeItem.poster_path, 'w185')
    : null

  // Format runtime
  const formatRuntime = (mins?: number | null) => {
    if (!mins) return null
    const h = Math.floor(mins / 60)
    const m = mins % 60
    return h > 0 ? `${h}h ${m}m` : `${m}m`
  }

  const runtimeStr = movie?.runtime
    ? formatRuntime(movie.runtime)
    : tvShow?.number_of_seasons
      ? `${tvShow.number_of_seasons} Season${tvShow.number_of_seasons > 1 ? 's' : ''}`
      : null

  const voteScore = activeItem.vote_average ? activeItem.vote_average.toFixed(1) : '8.0'
  const genres = activeItem.genres?.map((g) => g.name) || []

  const detailsUrl = isMovie ? `/movies/${activeItem.id}` : `/tv/${activeItem.id}`

  return (
    <div className="w-full space-y-4 font-sans text-white select-none">
      {/* ─── 1. Particular Poster & Clear Logo / Title ─── */}
      <div className="flex items-start sm:items-center gap-4 sm:gap-6">
        {/* Particular Poster Thumbnail with consistent 2:3 ratio */}
        {posterUrl && (
          <div className="shrink-0 w-20 sm:w-24 md:w-28 aspect-[2/3] rounded-xl overflow-hidden shadow-2xl border border-white/15 bg-white/5">
            <img
              src={posterUrl}
              alt={title}
              className="w-full h-full object-cover select-none"
            />
          </div>
        )}

        {/* Title Area: Official Clear Logo PNG (or Text) + Season & Episode */}
        <div className="space-y-2 min-w-0 flex-1">
          {logoUrl ? (
            <img
              src={logoUrl}
              alt={title}
              className="h-14 sm:h-20 md:h-24 max-w-[280px] sm:max-w-md md:max-w-lg w-auto object-contain object-left drop-shadow-xl select-none"
            />
          ) : (
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-black text-white tracking-tight leading-tight">
              {title}
            </h1>
          )}

          {/* If TV show, display Season & Episode badge below title */}
          {!isMovie && currentSeasonNumber && currentEpisodeNumber && (
            <div className="flex items-center gap-2 text-xs sm:text-sm pt-0.5">
              <span className="font-extrabold text-[#E50914] text-sm sm:text-base">
                S{currentSeasonNumber}:E{currentEpisodeNumber}
              </span>
              <span className="text-white/30">•</span>
              <span className="font-medium text-white/80 text-xs sm:text-sm">
                Season {currentSeasonNumber}, Episode {currentEpisodeNumber}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* ─── 2. Metadata Row & Action Buttons ─── */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 pb-1">
        {/* Left Side: Rating, Year, Runtime, clean Genre text */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-xs sm:text-sm">
          {/* Light White Star Rating */}
          <div className="flex items-center gap-1.5 font-bold text-white bg-white/[0.06] border border-white/10 px-2.5 sm:px-3 py-1.5 rounded-full shrink-0">
            <Star className="w-3.5 sm:w-4 h-3.5 sm:h-4 fill-white/90 text-white/90" />
            <span className="font-extrabold text-white">{voteScore}</span>
            <span className="text-white/50 text-[11px] font-normal">/10</span>
          </div>

          {/* Year */}
          {releaseYear && (
            <div className="flex items-center gap-1 text-white/80 font-medium shrink-0">
              <Calendar className="w-3.5 h-3.5 text-white/40" />
              <span>{releaseYear}</span>
            </div>
          )}

          {/* Runtime */}
          {runtimeStr && (
            <div className="flex items-center gap-1 text-white/80 font-medium shrink-0">
              <Clock className="w-3.5 h-3.5 text-white/40" />
              <span>{runtimeStr}</span>
            </div>
          )}

          {/* Genres as clean inline text */}
          {genres.length > 0 && (
            <span className="text-white/50 text-xs hidden sm:inline truncate max-w-[200px]">
              • {genres.slice(0, 3).join(', ')}
            </span>
          )}
        </div>

        {/* Right Side: Action Buttons (Fully mobile touch scrollable, never hidden or wrapping awkwardly) */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1 w-full lg:w-auto -mx-1 px-1 shrink-0">
          {/* Christmas Gift Icon */}
          <div className="shrink-0">
            <ChristmasGiftIcon className="w-5 h-5 sm:w-6 sm:h-6" />
          </div>

          {/* Watchlist Button with GREY Theme when Added */}
          <button
            onClick={onToggleWatchlist}
            className={`flex items-center gap-1.5 px-3.5 sm:px-4 py-2 rounded-full text-xs font-semibold transition-all cursor-pointer active:scale-95 shrink-0 whitespace-nowrap shadow-sm ${
              inWatchlist
                ? 'bg-[#27272a] hover:bg-[#323238] text-neutral-100 border border-neutral-500/70'
                : 'bg-white/10 hover:bg-white/20 text-white border border-white/10'
            }`}
          >
            {inWatchlist ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>Added to Watchlist</span>
              </>
            ) : (
              <>
                <Plus className="w-3.5 h-3.5 shrink-0" />
                <span>Watchlist</span>
              </>
            )}
          </button>

          {/* Add to Custom Playlist Button */}
          {onAddToPlaylist && (
            <button
              onClick={onAddToPlaylist}
              className="flex items-center gap-1.5 px-3 py-2 rounded-full bg-white/10 hover:bg-white/20 text-white text-xs font-semibold border border-white/10 transition-colors cursor-pointer active:scale-95 shrink-0 whitespace-nowrap"
              title="Save to Playlist"
            >
              <ListPlus className="w-3.5 h-3.5 text-neutral-300 shrink-0" />
              <span>Playlist</span>
            </button>
          )}

          {/* Rate Button */}
          {onRate && (
            <button
              onClick={onRate}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-full border text-xs font-semibold transition-colors cursor-pointer active:scale-95 shrink-0 whitespace-nowrap ${
                userRating
                  ? 'bg-yellow-500/20 border-yellow-500/40 text-yellow-300'
                  : 'bg-white/10 hover:bg-white/20 border-white/10 text-white'
              }`}
              title="Rate this title"
            >
              <Star className={`w-3.5 h-3.5 shrink-0 ${userRating ? 'fill-yellow-400 text-yellow-400' : ''}`} />
              <span>{userRating ? `${userRating}/10` : 'Rate'}</span>
            </button>
          )}

          {/* Share with Friends Button */}
          <button
            onClick={onShare}
            className="flex items-center gap-1.5 px-3 py-2 rounded-full bg-white/10 hover:bg-white/20 text-white text-xs font-semibold border border-white/10 transition-colors cursor-pointer active:scale-95 shrink-0 whitespace-nowrap"
            title="Share with Friends"
          >
            <Share2 className="w-3.5 h-3.5 shrink-0" />
            <span>Share</span>
          </button>

          {/* Details Link */}
          <Link
            to={detailsUrl}
            className="flex items-center gap-1.5 px-3 py-2 rounded-full bg-white/10 hover:bg-white/20 text-white text-xs font-semibold border border-white/10 transition-colors cursor-pointer active:scale-95 shrink-0 whitespace-nowrap"
          >
            <Info className="w-3.5 h-3.5 shrink-0" />
            <span>Details</span>
          </Link>
        </div>
      </div>

      {/* ─── 3. Clean Description (NO BOX) ─── */}
      <div className="pt-1 text-left space-y-1.5">
        {/* Synopsis / Overview */}
        <p
          className={`text-xs sm:text-sm text-white/80 leading-relaxed font-normal ${
            !isExpanded ? 'line-clamp-3' : ''
          }`}
        >
          {activeItem.overview || 'No description available for this title.'}
        </p>

        {/* Expand / Collapse Button if text is long */}
        {activeItem.overview && activeItem.overview.length > 180 && (
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="inline-flex items-center gap-1 text-xs font-bold text-white/50 hover:text-white transition-colors cursor-pointer pt-0.5"
          >
            <span>{isExpanded ? 'Show less' : '...more'}</span>
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform ${
                isExpanded ? 'rotate-180' : ''
              }`}
            />
          </button>
        )}
      </div>
    </div>
  )
}
