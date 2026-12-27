import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import {
  Star,
  Calendar,
  Clock,
  Bookmark,
  BookmarkCheck,
  Share2,
  ChevronDown,
  Info,
  ListPlus,
  Languages,
} from 'lucide-react'
import { getMediaLogo } from '@/services/api/logoService'
import { tmdbImage } from '@/services/api/client'
import { getLanguageLabel } from '@/constants'
import { isAnimeMetadata } from '@/services/anime/animeIdMapper'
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
  const audioLanguages = (() => {
    const names: string[] = []
    if (activeItem.spoken_languages && activeItem.spoken_languages.length > 0) {
      for (const lang of activeItem.spoken_languages) {
        const label = lang.english_name || getLanguageLabel(lang.iso_639_1)
        if (label && label !== 'No Language' && !names.includes(label)) {
          names.push(label)
        }
      }
    }
    if (names.length === 0 && activeItem.original_language) {
      const label = getLanguageLabel(activeItem.original_language)
      if (label) names.push(label)
    }
    return names
  })()

  const detailsUrl = isMovie
    ? `/movies/${activeItem.id}`
    : isAnimeMetadata(activeItem)
      ? `/anime/${activeItem.id}`
      : `/tv/${activeItem.id}`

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

      {/* ─── 2. Flat Metadata Row & Borderless Action Row ─── */}
      <div className="space-y-3 border-b border-white/[0.08] pb-3.5">
        {/* Clean inline metadata (no pill boxes) */}
        <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-xs sm:text-[13px] text-white/75">
          {/* Star Rating */}
          <span className="inline-flex items-center gap-1.5 text-white font-semibold shrink-0">
            <Star className="w-3.5 h-3.5 fill-white/90 text-white/90 shrink-0" />
            <span>{voteScore}</span>
            <span className="text-white/45 text-[11px] font-normal">/10</span>
          </span>

          {/* Year */}
          {releaseYear && (
            <span className="inline-flex items-center gap-1.5 shrink-0">
              <Calendar className="w-3.5 h-3.5 text-white/40 shrink-0" />
              <span>{releaseYear}</span>
            </span>
          )}

          {/* Runtime */}
          {runtimeStr && (
            <span className="inline-flex items-center gap-1.5 shrink-0">
              <Clock className="w-3.5 h-3.5 text-white/40 shrink-0" />
              <span>{runtimeStr}</span>
            </span>
          )}

          {/* Audio / Spoken Languages from TMDB */}
          {audioLanguages.length > 0 && (
            <span
              className="inline-flex items-center gap-1.5 shrink-0"
              title={`Audio languages: ${audioLanguages.join(', ')}`}
            >
              <Languages className="w-3.5 h-3.5 text-white/40 shrink-0" />
              <span>
                {audioLanguages.slice(0, 3).join(', ')}
                {audioLanguages.length > 3 ? ` +${audioLanguages.length - 3}` : ''}
              </span>
            </span>
          )}

          {/* Genres as clean inline text */}
          {genres.length > 0 && (
            <span className="text-white/45 text-xs hidden sm:inline truncate max-w-[260px]">
              {genres.slice(0, 3).join(' · ')}
            </span>
          )}
        </div>

        {/* Action Row: flat borderless Lucide icons + simple text (no pill boxes) */}
        <div className="flex items-center gap-5 sm:gap-6 overflow-x-auto no-scrollbar py-0.5">
          {/* Watchlist */}
          <button
            type="button"
            onClick={onToggleWatchlist}
            className={`group inline-flex items-center gap-1.5 text-xs font-medium transition-colors cursor-pointer active:scale-95 shrink-0 whitespace-nowrap ${
              inWatchlist ? 'text-white' : 'text-white/65 hover:text-white'
            }`}
          >
            {inWatchlist ? (
              <BookmarkCheck className="w-4 h-4 fill-white text-white shrink-0" />
            ) : (
              <Bookmark className="w-4 h-4 text-white/50 group-hover:text-white shrink-0 transition-colors" />
            )}
            <span>{inWatchlist ? 'Saved' : 'Watchlist'}</span>
          </button>

          {/* Playlist */}
          {onAddToPlaylist && (
            <button
              type="button"
              onClick={onAddToPlaylist}
              className="group inline-flex items-center gap-1.5 text-xs font-medium text-white/65 hover:text-white transition-colors cursor-pointer active:scale-95 shrink-0 whitespace-nowrap"
              title="Save to Playlist"
            >
              <ListPlus className="w-4 h-4 text-white/50 group-hover:text-white shrink-0 transition-colors" />
              <span>Playlist</span>
            </button>
          )}

          {/* Rate */}
          {onRate && (
            <button
              type="button"
              onClick={onRate}
              className={`group inline-flex items-center gap-1.5 text-xs font-medium transition-colors cursor-pointer active:scale-95 shrink-0 whitespace-nowrap ${
                userRating ? 'text-white' : 'text-white/65 hover:text-white'
              }`}
              title="Rate this title"
            >
              <Star
                className={`w-4 h-4 shrink-0 transition-colors ${
                  userRating
                    ? 'fill-white text-white'
                    : 'text-white/50 group-hover:text-white'
                }`}
              />
              <span>{userRating ? `${userRating}/10` : 'Rate'}</span>
            </button>
          )}

          {/* Share */}
          <button
            type="button"
            onClick={onShare}
            className="group inline-flex items-center gap-1.5 text-xs font-medium text-white/65 hover:text-white transition-colors cursor-pointer active:scale-95 shrink-0 whitespace-nowrap"
            title="Share with Friends"
          >
            <Share2 className="w-4 h-4 text-white/50 group-hover:text-white shrink-0 transition-colors" />
            <span>Share</span>
          </button>

          {/* Details */}
          <Link
            to={detailsUrl}
            className="group inline-flex items-center gap-1.5 text-xs font-medium text-white/65 hover:text-white transition-colors cursor-pointer active:scale-95 shrink-0 whitespace-nowrap"
          >
            <Info className="w-4 h-4 text-white/50 group-hover:text-white shrink-0 transition-colors" />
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
