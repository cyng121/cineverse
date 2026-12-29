import { useState, useEffect, useRef, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Link, useNavigate } from 'react-router-dom'
import {
  ChevronLeft,
  Share2,
  Bookmark,
  Play,
  Clapperboard,
  Check,
  ChevronRight,
  Languages,
  CalendarClock,
} from 'lucide-react'
import { tmdbBackdrop, tmdbImage } from '@/services/api/client'
import { getLanguageLabel } from '@/constants'
import {
  getMediaLogo,
  selectBestBackdropPath,
  selectBestLogoPath,
} from '@/services/api/logoService'
import {
  isAnimeMetadata,
  resolveAnimeIds,
  fetchAniListAiringInfo,
  formatCountdown,
  type AniListAiringInfo,
} from '@/services/anime/animeIdMapper'
import {
  isInWatchlist,
  toggleWatchlist,
  subscribeWatchlist,
} from '@/services/database/watchlistService'
import { getCurrentUser } from '@/services/auth/authService'
import TrailerModal from '@/components/media/TrailerModal'
import SeasonEpisodeSelector from '@/components/media/SeasonEpisodeSelector'
import CastRow from '@/components/media/CastRow'
import MediaCard from '@/components/common/MediaCard'
import ExpandedPreviewCard, { type MediaItem } from '@/components/carousel/ExpandedPreviewCard'
import { ChristmasTreeIcon, ChristmasGiftIcon } from '@/components/common/ChristmasIcons'
import type { MovieDetails, Movie } from '@/types/movie'
import type { TVShowDetails, TVShow } from '@/types/tv'

interface MediaDetailViewProps {
  mediaType: 'movie' | 'tv'
  data: MovieDetails | TVShowDetails
  isAnime?: boolean
}

export default function MediaDetailView({ mediaType, data, isAnime = false }: MediaDetailViewProps) {
  const navigate = useNavigate()
  const isMovie = mediaType === 'movie'
  const movie = isMovie ? (data as MovieDetails) : null
  const tv = !isMovie ? (data as TVShowDetails) : null

  const title = movie?.title || tv?.name || ''
  const releaseDate = movie?.release_date || tv?.first_air_date
  const isAnimeTitle = isAnime || isAnimeMetadata(data)

  // Live anime airing schedule (AniList GraphQL, silent fallback to TMDB)
  const [nowMs] = useState(() => Date.now())
  const [airingEntry, setAiringEntry] = useState<{
    key: string
    info: AniListAiringInfo | null
  } | null>(null)
  const airingKey = `${mediaType}:${data.id}`
  const airingInfo = airingEntry?.key === airingKey ? airingEntry.info : null

  useEffect(() => {
    if (!isAnimeTitle || !data.id) return
    const controller = new AbortController()
    const year = releaseDate ? parseInt(releaseDate.slice(0, 4), 10) : undefined

    resolveAnimeIds(
      {
        tmdbId: data.id,
        mediaType,
        title,
        originalTitle: movie?.original_title || tv?.original_name,
        season: 1,
        year: year && !isNaN(year) ? year : undefined,
      },
      controller.signal,
    )
      .then((mapping) => {
        if (!mapping || controller.signal.aborted) return null
        return fetchAniListAiringInfo(mapping, controller.signal)
      })
      .then((info) => {
        if (!controller.signal.aborted && info) {
          setAiringEntry({ key: airingKey, info })
        }
      })
      .catch(() => {
        // silent fallback to TMDB date fields
      })

    return () => controller.abort()
  }, [isAnimeTitle, data.id, mediaType, title, movie, tv, releaseDate, airingKey])

  // TMDB Clear Logo Art (original-resolution transparent title PNG)
  const inlineLogoPath = selectBestLogoPath(data.images?.logos, 'en')
  const inlineLogoUrl = inlineLogoPath ? tmdbImage(inlineLogoPath, 'original') : null
  const [fetchedLogo, setFetchedLogo] = useState<{ key: string; url: string | null } | null>(null)
  const logoKey = `${mediaType}:${data.id}`
  const logoUrl = inlineLogoUrl ?? (fetchedLogo?.key === logoKey ? fetchedLogo.url : null)

  useEffect(() => {
    if (inlineLogoUrl) return
    let active = true
    getMediaLogo(mediaType, data.id, 'en').then((url) => {
      if (active) setFetchedLogo({ key: logoKey, url })
    })
    return () => {
      active = false
    }
  }, [inlineLogoUrl, mediaType, data.id, logoKey])

  // Expandable overview state (auto-resets per title without an effect)
  const [expandedOverviewKey, setExpandedOverviewKey] = useState<string | null>(null)
  const isOverviewExpanded = expandedOverviewKey === logoKey
  const overviewText = data.overview || 'No description available for this title.'
  const canExpandOverview = overviewText.length > 140

  // Watchlist state & reactive subscription
  const [inList, setInList] = useState(() => isInWatchlist(data.id, mediaType))
  useEffect(() => {
    const unsubscribe = subscribeWatchlist(() => {
      setInList(isInWatchlist(data.id, mediaType))
    })
    return unsubscribe
  }, [data.id, mediaType])

  // Toast feedback
  const [toastMessage, setToastMessage] = useState<string | null>(null)
  const showToast = (msg: string) => {
    setToastMessage(msg)
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev))
    }, 2800)
  }

  const handleWatchlistClick = () => {
    const user = getCurrentUser()
    if (!user) {
      showToast('Please sign in to save titles to your Watchlist!')
      setTimeout(() => navigate('/auth'), 700)
      return
    }
    const isAdded = toggleWatchlist({
      id: data.id,
      title,
      poster_path: data.poster_path,
      backdrop_path: data.backdrop_path,
      vote_average: data.vote_average,
      release_date: releaseDate,
      media_type: mediaType,
      overview: data.overview,
    })
    showToast(isAdded ? 'Added to Watchlist' : 'Removed from Watchlist')
  }

  const handleShareClick = async () => {
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(window.location.href)
        showToast('Link copied to clipboard!')
      }
    } catch {
      showToast('Link copied!')
    }
  }

  // Trailer modal state
  const [isTrailerOpen, setIsTrailerOpen] = useState(false)
  const [activeVideoKey, setActiveVideoKey] = useState<string | null>(null)

  const videos = data.videos?.results || []
  const mainTrailer =
    videos.find((v) => v.site === 'YouTube' && v.type === 'Trailer' && v.official) ||
    videos.find((v) => v.site === 'YouTube' && v.type === 'Trailer') ||
    videos.find((v) => v.site === 'YouTube')

  const openTrailer = (key?: string) => {
    setActiveVideoKey(key || mainTrailer?.key || null)
    setIsTrailerOpen(true)
  }

  // Photo viewer modal state
  const [selectedPhoto, setSelectedPhoto] = useState<string | null>(null)

  // You May Like tabs: 'recommendations' | 'similar'
  const [likeTab, setLikeTab] = useState<'recommendations' | 'similar'>('recommendations')
  const recommendationsList = data.recommendations?.results || []
  const similarList = data.similar?.results || []
  const currentLikeList: (Movie | TVShow)[] = (likeTab === 'recommendations' ? recommendationsList : similarList).filter(
    (item) => item.id !== data.id,
  )

  // Photos from TMDB backdrops
  const photosList = data.images?.backdrops || []
  const photosScrollRef = useRef<HTMLDivElement>(null)
  const [canScrollPhotosLeft, setCanScrollPhotosLeft] = useState(false)
  const [canScrollPhotosRight, setCanScrollPhotosRight] = useState(true)

  const handlePhotosScroll = () => {
    if (photosScrollRef.current) {
      const { scrollLeft, scrollWidth, clientWidth } = photosScrollRef.current
      setCanScrollPhotosLeft(scrollLeft > 15)
      setCanScrollPhotosRight(scrollLeft < scrollWidth - clientWidth - 15)
    }
  }

  const scrollPhotos = (direction: 'left' | 'right') => {
    if (photosScrollRef.current) {
      const offset = direction === 'left' ? -500 : 500
      photosScrollRef.current.scrollBy({ left: offset, behavior: 'smooth' })
    }
  }

  // Horizontal scroll ref & state for You May Like
  const likeScrollRef = useRef<HTMLDivElement>(null)
  const [canScrollLikeLeft, setCanScrollLikeLeft] = useState(false)
  const [canScrollLikeRight, setCanScrollLikeRight] = useState(true)

  const handleLikeScroll = () => {
    if (likeScrollRef.current) {
      const { scrollLeft, scrollWidth, clientWidth } = likeScrollRef.current
      setCanScrollLikeLeft(scrollLeft > 15)
      setCanScrollLikeRight(scrollLeft < scrollWidth - clientWidth - 15)
    }
  }

  const scrollLikeRow = (direction: 'left' | 'right') => {
    closePreview()
    if (likeScrollRef.current) {
      const offset = direction === 'left' ? -420 : 420
      likeScrollRef.current.scrollBy({ left: offset, behavior: 'smooth' })
    }
  }

  useEffect(() => {
    if (likeScrollRef.current) {
      likeScrollRef.current.scrollTo({ left: 0 })
      setCanScrollLikeLeft(false)
      setCanScrollLikeRight(true)
    }
  }, [likeTab])

  // ─── Expanded Preview Card State & Handlers ───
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

  useEffect(() => {
    const handleScrollOrResize = () => {
      if (currentPreviewRef.current && !isTouchDevice) {
        closePreview()
      }
    }
    window.addEventListener('scroll', handleScrollOrResize, { passive: true })
    window.addEventListener('resize', handleScrollOrResize)
    return () => {
      window.removeEventListener('scroll', handleScrollOrResize)
      window.removeEventListener('resize', handleScrollOrResize)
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
      currentPreviewRef.current = { item, rect }
      setActivePreview({ item, rect })
      return
    }
    openTimerRef.current = setTimeout(() => {
      currentPreviewRef.current = { item, rect }
      setActivePreview({ item, rect })
    }, 300)
  }

  const handleCardLeave = () => {
    if (openTimerRef.current) {
      clearTimeout(openTimerRef.current)
      openTimerRef.current = null
    }
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current)
    }
    closeTimerRef.current = setTimeout(() => {
      closePreview()
    }, 250)
  }

  const handlePreviewEnter = () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current)
      closeTimerRef.current = null
    }
  }

  const handlePreviewLeave = () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current)
    }
    closeTimerRef.current = setTimeout(() => {
      closePreview()
    }, 200)
  }

  const handleCardTap = (clickedItem: MediaItem) => {
    setActivePreview({ item: clickedItem, rect: new DOMRect(0, 0, 0, 0) })
  }

  const watchUrl = `/watch/${mediaType}/${data.id}`
  const bestBackdropPath = selectBestBackdropPath(data.images?.backdrops, data.backdrop_path)
  const backdropUrl = bestBackdropPath ? tmdbBackdrop(bestBackdropPath, 'original') : null

  return (
    <div className="min-h-screen bg-[#141414] text-white overflow-x-hidden selection:bg-[#0070F3] selection:text-white">
      {/* Toast Notification */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="fixed bottom-6 left-4 sm:left-6 z-50 px-3.5 py-2 rounded-lg bg-[#1c1c1c]/95 text-white/95 font-medium text-xs sm:text-[13px] shadow-xl flex items-center gap-2 border border-white/10 backdrop-blur-md pointer-events-none"
          >
            <Check className="w-3.5 h-3.5 text-white/80 shrink-0" />
            <span>{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Trailer Modal */}
      <TrailerModal
        isOpen={isTrailerOpen}
        onClose={() => setIsTrailerOpen(false)}
        videoKey={activeVideoKey}
        title={title}
      />

      {/* Photo Preview Lightbox Modal */}
      <AnimatePresence>
        {selectedPhoto && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedPhoto(null)}
            className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4 cursor-pointer"
          >
            <motion.img
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.9 }}
              src={selectedPhoto}
              alt="Photo preview"
              className="max-w-full max-h-[90vh] rounded-2xl object-contain shadow-2xl border border-white/20"
              onClick={(e) => e.stopPropagation()}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Expanded Preview Card Portal */}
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

      {/* ─── Hero Cinematic Billboard Banner (Full-bleed seamless backdrop) ─── */}
      <section className="relative w-full min-h-[460px] sm:min-h-[540px] h-[70vh] sm:h-[75vh] max-h-[820px] pt-16 md:pt-[70px] overflow-hidden select-none flex items-end justify-center pb-10 sm:pb-14 bg-[#141414]">
        {/* Full Cinematic Backdrop with smooth bottom fade keeping artwork crisp */}
        {backdropUrl && (
          <img
            src={backdropUrl}
            alt={title}
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none [mask-image:linear-gradient(to_bottom,black_75%,transparent_100%)] [-webkit-mask-image:linear-gradient(to_bottom,black_75%,transparent_100%)]"
            loading="eager"
            fetchPriority="high"
            decoding="async"
          />
        )}

        {/* Top Navbar Scrim for readable header */}
        <div className="absolute top-0 inset-x-0 h-28 bg-gradient-to-b from-[#141414]/70 via-[#141414]/20 to-transparent pointer-events-none" />

        {/* Smooth bottom fade into page background */}
        <div className="absolute inset-x-0 bottom-0 h-32 sm:h-40 bg-gradient-to-t from-[#141414] via-[#141414]/45 to-transparent pointer-events-none" />

        {/* Top-Left Back Arrow Button (Icon only) */}
        <div className="absolute top-20 sm:top-24 left-6 sm:left-10 lg:left-14 z-20">
          <button
            onClick={() => navigate(-1)}
            className="w-10 h-10 rounded-full bg-black/60 hover:bg-black/85 backdrop-blur-md border border-white/15 hover:border-white/35 text-white flex items-center justify-center transition-all active:scale-95 cursor-pointer shadow-xl group"
            aria-label="Go back"
            title="Go back"
          >
            <ChevronLeft className="w-5 h-5 text-white transition-transform group-hover:-translate-x-0.5" />
          </button>
        </div>

        {/* Hero Details Content: Clear Text Logo Art */}
        <div className="relative z-10 w-full max-w-3xl mx-auto px-6 sm:px-10 text-center flex flex-col items-center justify-center">
          {logoUrl ? (
            <div className="flex items-center justify-center max-w-[65%] sm:max-w-[45%] md:max-w-[290px]">
              <img
                src={logoUrl}
                alt={title}
                className="max-h-16 sm:max-h-20 md:max-h-24 w-auto object-contain drop-shadow-[0_6px_24px_rgba(0,0,0,0.95)] select-none"
                loading="eager"
              />
            </div>
          ) : (
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-white tracking-tight leading-tight drop-shadow-[0_4px_18px_rgba(0,0,0,0.9)]">
              {title}
            </h1>
          )}
        </div>
      </section>

      {/* ─── Structured Body Content (Seamlessly connected, zero partition lines) ─── */}
      <div className="max-w-6xl mx-auto px-6 sm:px-10 pb-20 space-y-12 sm:space-y-16 pt-2 relative z-10">
        {/* 1. Story Line Section with Sleek Action Buttons & Airing Timing on the Right */}
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6 sm:gap-8 pb-2">
          {/* Left Side: Story Line */}
          <div className="flex-1 min-w-0 space-y-2.5">
            <div className="flex items-center gap-2.5">
              <span className="w-1.5 h-5 bg-[#E50914] rounded-full shrink-0 shadow-[0_0_10px_rgba(229,9,20,0.6)]" />
              <h3 className="text-lg sm:text-xl font-bold text-white tracking-tight">Story Line</h3>
              <ChristmasTreeIcon className="w-5 h-5 sm:w-6 sm:h-6" />
            </div>
            <div className="max-w-2xl">
              <p
                className={`text-xs sm:text-sm text-white/70 leading-relaxed font-normal ${
                  !isOverviewExpanded && canExpandOverview ? 'line-clamp-2' : ''
                }`}
              >
                {overviewText}
              </p>
              {canExpandOverview && (
                <button
                  type="button"
                  onClick={() =>
                    setExpandedOverviewKey(isOverviewExpanded ? null : logoKey)
                  }
                  className="mt-1 text-xs font-medium text-white/75 hover:text-white transition-colors cursor-pointer"
                >
                  {isOverviewExpanded ? 'Show less' : 'See more'}
                </button>
              )}
            </div>
            {(() => {
              const langs: string[] = []
              if (data.spoken_languages && data.spoken_languages.length > 0) {
                for (const lang of data.spoken_languages) {
                  const label = lang.english_name || getLanguageLabel(lang.iso_639_1)
                  if (label && label !== 'No Language' && !langs.includes(label)) {
                    langs.push(label)
                  }
                }
              }
              if (langs.length === 0 && data.original_language) {
                const label = getLanguageLabel(data.original_language)
                if (label) langs.push(label)
              }
              const year = releaseDate ? new Date(releaseDate).getFullYear() : null
              if (!year && langs.length === 0) return null
              return (
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-1 text-xs text-white/60">
                  {year && !isNaN(year) && (
                    <span>
                      {isMovie ? 'Release' : 'First aired'}: <span className="text-white/90 font-medium">{year}</span>
                    </span>
                  )}
                  {langs.length > 0 && (
                    <span className="inline-flex items-center gap-1.5">
                      <Languages className="w-3.5 h-3.5 text-white/40 shrink-0" />
                      <span>
                        Audio: <span className="text-white/90 font-medium">{langs.join(', ')}</span>
                      </span>
                    </span>
                  )}
                </div>
              )
            })()}
          </div>

          {/* Right Side: Action Row + Anime Airing Timing */}
          <div className="flex flex-col items-start lg:items-end gap-2.5 shrink-0 self-start lg:self-center pt-1 lg:pt-0">
            <div className="flex flex-wrap items-center gap-3 sm:gap-4">
              {/* Play Button */}
              <Link
                to={watchUrl}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-md bg-white hover:bg-white/90 active:scale-95 text-black font-semibold text-sm tracking-tight transition-all cursor-pointer group select-none"
              >
                <Play className="w-4 h-4 fill-black text-black shrink-0" />
                <span>Play</span>
              </Link>

              {/* Watch Trailer Button (flat text + Lucide icon, no box) */}
              {mainTrailer && (
                <button
                  type="button"
                  onClick={() => openTrailer()}
                  className="inline-flex items-center gap-2 px-2 py-2 text-white/80 hover:text-white font-medium text-xs sm:text-sm transition-colors active:scale-95 cursor-pointer group"
                >
                  <Clapperboard className="w-4 h-4 text-white/65 group-hover:text-white transition-colors" />
                  <span>Trailer</span>
                </button>
              )}

              {/* Share Icon (borderless) */}
              <button
                type="button"
                onClick={handleShareClick}
                className="p-2 text-white/70 hover:text-white transition-colors active:scale-95 cursor-pointer"
                title="Share"
                aria-label="Share"
              >
                <Share2 className="w-[18px] h-[18px]" />
              </button>

              {/* Bookmark / Watchlist Icon (borderless) */}
              <button
                type="button"
                onClick={handleWatchlistClick}
                className="p-2 text-white/70 hover:text-white transition-colors active:scale-95 cursor-pointer"
                title={inList ? 'In Watchlist' : 'Add to Watchlist'}
                aria-label="Watchlist"
              >
                <Bookmark
                  className={`w-[18px] h-[18px] transition-colors ${inList ? 'fill-white text-white' : ''}`}
                />
              </button>
            </div>

            {/* Subtle anime airing schedule / next episode timing (AniList + TMDB fallback) */}
            {isAnimeTitle && (() => {
              const nextAni = airingInfo?.nextAiringEpisode
              const nextTmdb = tv?.next_episode_to_air

              let scheduleText: string | null = null
              if (nextAni && nextAni.timeUntilAiring > 0) {
                const airDate = new Date(nextAni.airingAt * 1000).toLocaleString(undefined, {
                  weekday: 'short',
                  month: 'short',
                  day: 'numeric',
                  hour: 'numeric',
                  minute: '2-digit',
                })
                scheduleText = `Episode ${nextAni.episode} airs in ${formatCountdown(nextAni.timeUntilAiring)} · ${airDate}`
              } else if (nextTmdb?.air_date) {
                const formatted = new Date(`${nextTmdb.air_date}T00:00:00`).toLocaleDateString(
                  undefined,
                  { month: 'short', day: 'numeric', year: 'numeric' },
                )
                scheduleText = `S${nextTmdb.season_number} E${nextTmdb.episode_number} airs ${formatted}`
              } else if (
                releaseDate &&
                new Date(`${releaseDate}T00:00:00`).getTime() > nowMs
              ) {
                const formatted = new Date(`${releaseDate}T00:00:00`).toLocaleDateString(
                  undefined,
                  { month: 'short', day: 'numeric', year: 'numeric' },
                )
                scheduleText = `Premieres ${formatted}`
              }

              if (!scheduleText) return null
              return (
                <div className="inline-flex items-center gap-1.5 text-xs text-white/70 lg:text-right">
                  <CalendarClock className="w-3.5 h-3.5 text-white/50 shrink-0" />
                  <span>{scheduleText}</span>
                </div>
              )
            })()}
          </div>
        </div>

        {/* 2. TV Episodes & Season Browser (when TV show) */}
        {!isMovie && tv?.seasons && tv.seasons.length > 0 && (
          <div className="space-y-5">
            <div className="flex items-center gap-2.5">
              <span className="w-1.5 h-6 bg-[#E50914] rounded-full shrink-0 shadow-[0_0_10px_rgba(229,9,20,0.6)]" />
              <h3 className="text-xl font-bold text-white tracking-tight">Episodes & Seasons</h3>
            </div>
            <SeasonEpisodeSelector
              tvId={tv.id}
              seasons={tv.seasons}
              backdropFallback={tv.backdrop_path}
            />
          </div>
        )}

        {/* 3. Official Trailers & Clips */}
        {videos.length > 0 && (
          <div className="space-y-5">
            <div className="flex items-center gap-2.5">
              <span className="w-1.5 h-6 bg-[#E50914] rounded-full shrink-0 shadow-[0_0_10px_rgba(229,9,20,0.6)]" />
              <h3 className="text-xl font-bold text-white tracking-tight">Trailers & Clips</h3>
              <ChristmasGiftIcon className="w-5 h-5 sm:w-6 sm:h-6" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {videos.slice(0, 8).map((vid) => (
                <div
                  key={vid.id}
                  onClick={() => openTrailer(vid.key)}
                  className="group rounded-xl overflow-hidden bg-[#181a24] border border-white/10 hover:border-white/30 transition-all cursor-pointer shadow-md"
                >
                  <div className="relative aspect-video w-full bg-black overflow-hidden">
                    <img
                      src={`https://img.youtube.com/vi/${vid.key}/hqdefault.jpg`}
                      alt={vid.name}
                      loading="lazy"
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-black/40 group-hover:bg-black/20 flex items-center justify-center transition-colors">
                      <div className="w-10 h-10 rounded-full bg-white/95 text-black flex items-center justify-center shadow-xl group-hover:scale-110 group-hover:bg-white transition-transform">
                        <Play className="w-4 h-4 fill-black ml-0.5" />
                      </div>
                    </div>
                    <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded bg-black/80 text-[10px] font-semibold text-white/90">
                      {vid.type}
                    </span>
                  </div>
                  <div className="p-3">
                    <h4 className="font-semibold text-xs sm:text-sm text-white group-hover:text-white/90 transition-colors truncate">
                      {vid.name}
                    </h4>
                    <p className="text-[11px] text-[#808080] mt-0.5">{vid.type}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 4. Photos Gallery with Left/Right Navigation & All Photos */}
        {photosList.length > 0 && (
          <div className="space-y-5">
            <div className="flex items-center gap-2.5">
              <span className="w-1.5 h-6 bg-[#E50914] rounded-full shrink-0 shadow-[0_0_10px_rgba(229,9,20,0.6)]" />
              <h3 className="text-xl font-bold text-white tracking-tight">Photos</h3>
              <ChristmasTreeIcon className="w-5 h-5 sm:w-6 sm:h-6" />
              <span className="text-xs text-white/40 ml-1 font-medium">({photosList.length})</span>
            </div>

            <div className="relative group/photos">
              {/* Scroll Left Button */}
              {canScrollPhotosLeft && (
                <button
                  onClick={() => scrollPhotos('left')}
                  className="absolute left-2 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-black/80 hover:bg-black/95 backdrop-blur-md border border-white/20 text-white flex items-center justify-center transition-all opacity-85 hover:opacity-100 active:scale-95 cursor-pointer shadow-2xl"
                  aria-label="Previous photos"
                >
                  <ChevronLeft className="w-6 h-6" />
                </button>
              )}

              {/* Photos Horizontal Row */}
              <div
                ref={photosScrollRef}
                onScroll={handlePhotosScroll}
                className="flex gap-4 overflow-x-auto pb-4 scrollbar-hide pt-1 scroll-smooth"
              >
                {photosList.map((photo, index) => {
                  const imgThumb = tmdbImage(photo.file_path, 'w780')
                  const imgFull = tmdbImage(photo.file_path, 'original')

                  return (
                    <div
                      key={`${photo.file_path}-${index}`}
                      onClick={() => setSelectedPhoto(imgFull)}
                      className="relative shrink-0 w-64 sm:w-80 md:w-96 aspect-video rounded-2xl overflow-hidden bg-[#181a24] border border-white/10 hover:border-white/30 transition-all duration-300 shadow-lg cursor-pointer group"
                    >
                      <img
                        src={imgThumb}
                        alt={`${title} Still ${index + 1}`}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-black/20 group-hover:bg-transparent transition-colors" />
                    </div>
                  )
                })}
              </div>

              {/* Scroll Right Button */}
              {canScrollPhotosRight && photosList.length > 2 && (
                <button
                  onClick={() => scrollPhotos('right')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-black/80 hover:bg-black/95 backdrop-blur-md border border-white/20 text-white flex items-center justify-center transition-all opacity-85 hover:opacity-100 active:scale-95 cursor-pointer shadow-2xl"
                  aria-label="Next photos"
                >
                  <ChevronRight className="w-6 h-6" />
                </button>
              )}
            </div>
          </div>
        )}

        {/* 5. Cast Section */}
        {data.credits?.cast && data.credits.cast.length > 0 && (
          <div className="space-y-5">
            <div className="flex items-center gap-2.5">
              <span className="w-1.5 h-6 bg-[#E50914] rounded-full shrink-0 shadow-[0_0_10px_rgba(229,9,20,0.6)]" />
              <h3 className="text-xl font-bold text-white tracking-tight">Cast</h3>
              <ChristmasGiftIcon className="w-5 h-5 sm:w-6 sm:h-6" />
            </div>
            <CastRow cast={data.credits.cast} />
          </div>
        )}

        {/* 6. You May Like with Expanded Hover Preview (Recommendations & Similar) */}
        {(recommendationsList.length > 0 || similarList.length > 0) && (
          <div className="pb-16 space-y-6">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              {/* Left Title with Red Accent Bar */}
              <div className="flex items-center gap-2.5">
                <span className="w-1.5 h-6 bg-[#E50914] rounded-full shrink-0 shadow-[0_0_10px_rgba(229,9,20,0.6)]" />
                <h3 className="text-xl font-bold text-white tracking-tight">You may like</h3>
                <ChristmasTreeIcon className="w-5 h-5 sm:w-6 sm:h-6" />
              </div>

              {/* Right Tabs: Recommendations | Similar */}
              <div className="flex items-center gap-6 text-xs sm:text-sm font-semibold">
                {recommendationsList.length > 0 && (
                  <button
                    onClick={() => {
                      closePreview()
                      setLikeTab('recommendations')
                    }}
                    className={`relative pb-1 transition-colors cursor-pointer ${likeTab === 'recommendations' ? 'text-white' : 'text-white/40 hover:text-white'
                      }`}
                  >
                    Recommendations
                    {likeTab === 'recommendations' && (
                      <span className="absolute -bottom-4 left-0 right-0 h-0.5 bg-[#E50914] shadow-[0_0_8px_rgba(229,9,20,0.8)]" />
                    )}
                  </button>
                )}

                {similarList.length > 0 && (
                  <button
                    onClick={() => {
                      closePreview()
                      setLikeTab('similar')
                    }}
                    className={`relative pb-1 transition-colors cursor-pointer ${likeTab === 'similar' ? 'text-white' : 'text-white/40 hover:text-white'
                      }`}
                  >
                    Similar
                    {likeTab === 'similar' && (
                      <span className="absolute -bottom-4 left-0 right-0 h-0.5 bg-[#E50914] shadow-[0_0_8px_rgba(229,9,20,0.8)]" />
                    )}
                  </button>
                )}
              </div>
            </div>

            {/* Horizontal Scrollable Carousel Row with Left & Right Navigation and Expanded Preview */}
            <div className="relative group/carousel">
              {/* Scroll Left Button */}
              {canScrollLikeLeft && (
                <button
                  onClick={() => scrollLikeRow('left')}
                  className="absolute left-2 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-black/80 hover:bg-black/95 backdrop-blur-md border border-white/20 text-white/90 hover:text-white flex items-center justify-center transition-all opacity-85 hover:opacity-100 active:scale-95 cursor-pointer shadow-2xl"
                  aria-label="Scroll left"
                >
                  <ChevronLeft className="w-6 h-6" />
                </button>
              )}

              <div
                ref={likeScrollRef}
                onScroll={handleLikeScroll}
                className="flex gap-4 sm:gap-5 overflow-x-auto pb-4 pt-1 scrollbar-hide scroll-smooth"
              >
                {currentLikeList.map((item) => (
                  <MediaCard
                    key={item.id}
                    id={item.id}
                    title={'title' in item ? (item as Movie).title : (item as TVShow).name}
                    posterPath={item.poster_path}
                    voteAverage={item.vote_average}
                    releaseDate={'release_date' in item ? (item as Movie).release_date : (item as TVShow).first_air_date}
                    mediaType={mediaType}
                    isAnime={isAnime}
                    item={item}
                    onCardHover={handleCardHover}
                    onCardLeave={handleCardLeave}
                    onCardTap={handleCardTap}
                  />
                ))}
              </div>

              {/* Scroll Right Button Overlay */}
              {canScrollLikeRight && currentLikeList.length > 4 && (
                <button
                  onClick={() => scrollLikeRow('right')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-black/80 hover:bg-black/95 backdrop-blur-md border border-white/20 text-white/90 hover:text-white flex items-center justify-center transition-all opacity-85 hover:opacity-100 active:scale-95 cursor-pointer shadow-2xl"
                  aria-label="Scroll right"
                >
                  <ChevronRight className="w-6 h-6" />
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
