import { useState, useEffect, useMemo, useCallback, useRef } from 'react'
import { useParams, useSearchParams, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Check, Film, ArrowLeft } from 'lucide-react'
import { getMovieDetails } from '@/services/movies/movieService'
import { getTVShowDetails, getTVSeasonDetails } from '@/services/tv/tvService'
import {
  recordWatch,
  getLastWatchedEpisode,
  updateWatchProgress,
  getResumePosition,
} from '@/services/database/historyService'
import {
  isInWatchlist,
  toggleWatchlist,
  subscribeWatchlist,
} from '@/services/database/watchlistService'
import {
  checkVidlyAvailability,
  getActiveWatchProviders,
  getPreferredWatchProvider,
  getProviderById,
  isVidlyOrigin,
  setPreferredProviderId,
  type ActiveWatchProviderId,
  type ProviderAvailability,
} from '@/services/providers/providerRegistry'
import EmbedVideoPlayer from '@/components/player/EmbedVideoPlayer'
import ServerSwitcher from '@/components/player/ServerSwitcher'
import YouTubeEpisodeList from '@/components/player/YouTubeEpisodeList'
import YouTubeUpNextList from '@/components/player/YouTubeUpNextList'
import YouTubeVideoDetails from '@/components/player/YouTubeVideoDetails'
import CommentsSection from '@/components/player/CommentsSection'
import FriendShareModal from '@/components/player/FriendShareModal'
import AddToPlaylistModal from '@/components/player/AddToPlaylistModal'
import RatingModal from '@/components/player/RatingModal'
import { getUserRating } from '@/services/database/ratingsService'
import { useSEO } from '@/hooks/useSEO'
import type { MovieDetails } from '@/types/movie'
import type { TVShowDetails, SeasonDetails } from '@/types/tv'

export default function WatchPage() {
  const { type, id } = useParams<{ type: 'movie' | 'tv'; id: string }>()
  const [searchParams, setSearchParams] = useSearchParams()
  const navigate = useNavigate()

  useSEO({
    title: 'Watch Stream Player | AnixTV',
    noindex: true,
  })

  const mediaType = type === 'tv' ? 'tv' : 'movie'
  const mediaId = id ? parseInt(id, 10) : NaN

  // Query params for TV (supports both s/season and e/episode)
  const rawS = searchParams.get('s') || searchParams.get('season')
  const rawE = searchParams.get('e') || searchParams.get('episode')
  const querySeason = rawS ? parseInt(rawS, 10) : null
  const queryEpisode = rawE ? parseInt(rawE, 10) : null

  // ─── Data State ───
  const [movie, setMovie] = useState<MovieDetails | null>(null)
  const [tvShow, setTVShow] = useState<TVShowDetails | null>(null)
  const [seasonDetails, setSeasonDetails] = useState<SeasonDetails | null>(null)
  const [currentSeason, setCurrentSeason] = useState<number>(querySeason || 1)
  const [currentEpisode, setCurrentEpisode] = useState<number>(queryEpisode || 1)

  const [isLoadingMedia, setIsLoadingMedia] = useState(true)
  const [isLoadingSeason, setIsLoadingSeason] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // ─── Multi-Server Provider State (VidRift + Vidly) ───
  const watchProviders = useMemo(() => getActiveWatchProviders(), [])
  const [activeProvider, setActiveProvider] = useState<ActiveWatchProviderId>(() =>
    getPreferredWatchProvider(),
  )
  const [reloadKey, setReloadKey] = useState(0)
  const [availabilityEntry, setAvailabilityEntry] = useState<{
    key: string
    status: Exclude<ProviderAvailability, 'checking'>
  } | null>(null)
  const hasRealProgressRef = useRef(false)
  const lastPostMsgSyncRef = useRef(0)
  const [autoFailoverEntry, setAutoFailoverEntry] = useState<{
    key: string
    failedIds: string[]
  } | null>(null)

  const currentMediaKey =
    mediaType === 'movie'
      ? `movie:${mediaId}`
      : `tv:${mediaId}:${currentSeason}:${currentEpisode}`

  const vidlyAvailability: ProviderAvailability =
    availabilityEntry?.key === currentMediaKey
      ? availabilityEntry.status
      : 'checking'

  // Snapshot resume position only when title, episode, or active server changes
  const resumeStartTime = useMemo(() => {
    if (isNaN(mediaId)) return 0
    const resumeInfo = getResumePosition(
      mediaId,
      mediaType,
      mediaType === 'tv' ? currentSeason : undefined,
      mediaType === 'tv' ? currentEpisode : undefined,
    )
    if (
      resumeInfo &&
      resumeInfo.progress > 5 &&
      resumeInfo.duration > 0 &&
      resumeInfo.progress / resumeInfo.duration < 0.95
    ) {
      return Math.floor(resumeInfo.progress)
    }
    return 0
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mediaId, mediaType, currentSeason, currentEpisode, activeProvider])

  // Toast feedback
  const [toastMessage, setToastMessage] = useState<string | null>(null)
  const showToast = useCallback((msg: string) => {
    setToastMessage(msg)
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev))
    }, 3200)
  }, [])

  // ─── Watchlist State & Subscription ───
  const [inList, setInList] = useState(() =>
    !isNaN(mediaId) ? isInWatchlist(mediaId, mediaType) : false,
  )
  useEffect(() => {
    if (isNaN(mediaId)) return
    const unsubscribe = subscribeWatchlist(() => {
      setInList(isInWatchlist(mediaId, mediaType))
    })
    return unsubscribe
  }, [mediaId, mediaType])

  // ─── Share, Playlist & Rating Modals State ───
  const [shareModalOpen, setShareModalOpen] = useState(false)
  const [playlistModalOpen, setPlaylistModalOpen] = useState(false)
  const [ratingModalOpen, setRatingModalOpen] = useState(false)
  const [userRating, setUserRating] = useState<number | null>(null)

  useEffect(() => {
    if (!isNaN(mediaId)) {
      getUserRating(mediaId, mediaType).then(setUserRating)
    }
  }, [mediaId, mediaType])

  // ─── Fetch Media Details (Movie or TV Show) ───
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })

    if (isNaN(mediaId)) {
      setError('Invalid media ID')
      setIsLoadingMedia(false)
      return
    }

    let cancelled = false
    setIsLoadingMedia(true)
    setError(null)

    if (mediaType === 'movie') {
      getMovieDetails(mediaId)
        .then((data) => {
          if (!cancelled) {
            setMovie(data)
            document.title = `${data.title} — AnixTV`

            recordWatch({
              id: data.id,
              mediaType: 'movie',
              title: data.title,
              poster_path: data.poster_path,
              backdrop_path: data.backdrop_path,
              vote_average: data.vote_average,
              duration: data.runtime ? data.runtime * 60 : 7200,
            })
          }
        })
        .catch((err) => {
          if (!cancelled) {
            setError(err instanceof Error ? err.message : 'Failed to load movie')
          }
        })
        .finally(() => {
          if (!cancelled) setIsLoadingMedia(false)
        })
    } else {
      getTVShowDetails(mediaId)
        .then((data) => {
          if (!cancelled) {
            setTVShow(data)

            let startS = querySeason
            let startE = queryEpisode

            if (!startS || !startE) {
              const lastWatched = getLastWatchedEpisode(mediaId)
              if (lastWatched) {
                startS = lastWatched.season
                startE = lastWatched.episode
              } else {
                const firstValidSeason =
                  data.seasons.find((s) => s.season_number > 0) || data.seasons[0]
                startS = firstValidSeason ? firstValidSeason.season_number : 1
                startE = 1
              }
              setSearchParams(
                { s: String(startS), e: String(startE) },
                { replace: true },
              )
            }

            setCurrentSeason(startS)
            setCurrentEpisode(startE)
            document.title = `${data.name} S${startS}:E${startE} — AnixTV`
          }
        })
        .catch((err) => {
          if (!cancelled) {
            setError(err instanceof Error ? err.message : 'Failed to load TV show')
          }
        })
        .finally(() => {
          if (!cancelled) setIsLoadingMedia(false)
        })
    }

    return () => {
      cancelled = true
    }
  }, [mediaId, mediaType, querySeason, queryEpisode, setSearchParams])

  // ─── Fetch Season Details for TV Show ───
  useEffect(() => {
    if (mediaType !== 'tv' || isNaN(mediaId) || !currentSeason) return

    let cancelled = false
    setIsLoadingSeason(true)

    getTVSeasonDetails(mediaId, currentSeason)
      .then((data) => {
        if (!cancelled) {
          setSeasonDetails(data)

          if (tvShow) {
            const currentEp = data.episodes?.find(
              (e) => e.episode_number === currentEpisode,
            )
            recordWatch({
              id: tvShow.id,
              mediaType: 'tv',
              title: tvShow.name,
              poster_path: tvShow.poster_path,
              backdrop_path: tvShow.backdrop_path,
              vote_average: tvShow.vote_average,
              season: currentSeason,
              episode: currentEpisode,
              episodeTitle: currentEp?.name,
              duration: 2700,
            })
          }
        }
      })
      .catch((err) => {
        console.error('Failed to load season:', err)
      })
      .finally(() => {
        if (!cancelled) setIsLoadingSeason(false)
      })

    return () => {
      cancelled = true
    }
  }, [mediaId, mediaType, currentSeason, currentEpisode, tvShow])

  // Sync state if URL query params change
  useEffect(() => {
    if (mediaType === 'tv') {
      if (querySeason) {
        setCurrentSeason((prev) => (prev !== querySeason ? querySeason : prev))
      }
      if (queryEpisode) {
        setCurrentEpisode((prev) => (prev !== queryEpisode ? queryEpisode : prev))
      }
      if (tvShow && querySeason && queryEpisode) {
        document.title = `${tvShow.name} S${querySeason}:E${queryEpisode} — AnixTV`
      }
    }
  }, [querySeason, queryEpisode, mediaType, tvShow])

  // ─── Check Vidly Availability & Reset Real Progress Tracking ───
  useEffect(() => {
    if (isNaN(mediaId)) return

    hasRealProgressRef.current = false
    lastPostMsgSyncRef.current = 0

    const controller = new AbortController()

    checkVidlyAvailability(
      {
        id: mediaId,
        mediaType,
        season: mediaType === 'tv' ? currentSeason : undefined,
        episode: mediaType === 'tv' ? currentEpisode : undefined,
      },
      controller.signal,
    ).then((status) => {
      if (controller.signal.aborted) return
      setAvailabilityEntry({ key: currentMediaKey, status })
      if (status === 'unavailable') {
        setActiveProvider((prev) => {
          if (prev === 'vidly') {
            showToast('Unavailable on Vidly — switched to VidRift')
            return 'vidrift'
          }
          return prev
        })
      }
    })

    return () => controller.abort()
  }, [mediaId, mediaType, currentSeason, currentEpisode, currentMediaKey, showToast])

  // ─── Vidly postMessage Playback Sync (exact progress & history) ───
  useEffect(() => {
    if (activeProvider !== 'vidly' || isNaN(mediaId)) return

    const syncProgress = (progress: number, duration: number, force = false) => {
      if (!Number.isFinite(progress) || progress < 0) return
      if (!Number.isFinite(duration) || duration <= 0) return

      hasRealProgressRef.current = true
      const now = Date.now()
      if (!force && now - lastPostMsgSyncRef.current < 10000) return
      lastPostMsgSyncRef.current = now

      updateWatchProgress(mediaId, mediaType, {
        season: mediaType === 'tv' ? currentSeason : undefined,
        episode: mediaType === 'tv' ? currentEpisode : undefined,
        progress: Math.floor(progress),
        duration: Math.floor(duration),
        title: movie?.title || tvShow?.name,
        poster_path: movie?.poster_path || tvShow?.poster_path,
        backdrop_path: movie?.backdrop_path || tvShow?.backdrop_path,
        vote_average: movie?.vote_average || tvShow?.vote_average,
      })
    }

    const handleMessage = (event: MessageEvent) => {
      if (!isVidlyOrigin(event.origin)) return
      const payload = event.data as {
        type?: string
        data?: {
          event?: string
          currentTime?: number
          duration?: number
          tmdbId?: string | null
          mediaType?: string
          season?: number | null
          episode?: number | null
          media_id?: number | string
          watched?: number
        }
      } | null
      if (!payload || typeof payload !== 'object') return

      if (payload.type === 'VIDLY_PLAYER_EVENT' && payload.data) {
        const {
          event: playerEvent,
          currentTime,
          duration,
          tmdbId,
          season,
          episode,
        } = payload.data

        if (tmdbId && String(tmdbId) !== String(mediaId)) return
        if (mediaType === 'tv') {
          if (season !== null && season !== undefined && Number(season) !== currentSeason) {
            return
          }
          if (episode !== null && episode !== undefined && Number(episode) !== currentEpisode) {
            return
          }
        }

        if (typeof currentTime === 'number' && typeof duration === 'number') {
          const isImportant = playerEvent === 'pause' || playerEvent === 'ended'
          const finalProgress = playerEvent === 'ended' ? duration : currentTime
          syncProgress(finalProgress, duration, isImportant)
        }
      } else if (payload.type === 'SYNC_HISTORY' && payload.data) {
        const { media_id, watched, duration } = payload.data
        if (media_id !== undefined && String(media_id) !== String(mediaId)) return
        if (typeof watched === 'number' && typeof duration === 'number') {
          syncProgress(watched, duration, true)
        }
      }
    }

    window.addEventListener('message', handleMessage)
    return () => window.removeEventListener('message', handleMessage)
  }, [activeProvider, mediaId, mediaType, currentSeason, currentEpisode, movie, tvShow])

  // ─── Fallback Playback Progress Timer (used when player sends no events) ───
  useEffect(() => {
    if (isNaN(mediaId)) return

    const resumeInfo = getResumePosition(
      mediaId,
      mediaType,
      mediaType === 'tv' ? currentSeason : undefined,
      mediaType === 'tv' ? currentEpisode : undefined,
    )

    let elapsed = resumeInfo?.progress || 0
    const totalDuration =
      resumeInfo?.duration ||
      (mediaType === 'movie' ? (movie?.runtime ? movie.runtime * 60 : 7200) : 2700)

    const interval = setInterval(() => {
      if (hasRealProgressRef.current) return
      elapsed += 15
      updateWatchProgress(mediaId, mediaType, {
        season: mediaType === 'tv' ? currentSeason : undefined,
        episode: mediaType === 'tv' ? currentEpisode : undefined,
        progress: elapsed,
        duration: totalDuration,
        title: movie?.title || tvShow?.name,
        poster_path: movie?.poster_path || tvShow?.poster_path,
        backdrop_path: movie?.backdrop_path || tvShow?.backdrop_path,
        vote_average: movie?.vote_average || tvShow?.vote_average,
      })
    }, 15000)

    const flushProgress = () => {
      if (hasRealProgressRef.current) return
      updateWatchProgress(mediaId, mediaType, {
        season: mediaType === 'tv' ? currentSeason : undefined,
        episode: mediaType === 'tv' ? currentEpisode : undefined,
        progress: elapsed,
        duration: totalDuration,
        title: movie?.title || tvShow?.name,
        poster_path: movie?.poster_path || tvShow?.poster_path,
        backdrop_path: movie?.backdrop_path || tvShow?.backdrop_path,
        vote_average: movie?.vote_average || tvShow?.vote_average,
      })
    }

    window.addEventListener('beforeunload', flushProgress)

    return () => {
      clearInterval(interval)
      window.removeEventListener('beforeunload', flushProgress)
      flushProgress()
    }
  }, [mediaId, mediaType, currentSeason, currentEpisode, movie, tvShow])

  // ─── Active Embed URL (VidRift or Vidly) ───
  const embedUrl = useMemo(() => {
    if (isNaN(mediaId)) return ''
    const provider = getProviderById(activeProvider) || watchProviders[0]
    if (!provider) return ''
    return provider.buildUrl({
      id: mediaId,
      mediaType,
      season: currentSeason,
      episode: currentEpisode,
      startTime: resumeStartTime,
    })
  }, [activeProvider, watchProviders, mediaId, mediaType, currentSeason, currentEpisode, resumeStartTime])

  const handleSelectProvider = useCallback(
    (providerId: ActiveWatchProviderId) => {
      if (providerId === activeProvider) return
      if (providerId === 'vidly' && vidlyAvailability === 'unavailable') return

      hasRealProgressRef.current = false
      lastPostMsgSyncRef.current = 0
      setActiveProvider(providerId)
      setPreferredProviderId(providerId)
      const selected = getProviderById(providerId)
      if (selected) {
        showToast(`Switched to ${selected.name}`)
      }
    },
    [activeProvider, vidlyAvailability, showToast],
  )

  const handleReloadPlayer = useCallback(() => {
    setReloadKey((k) => k + 1)
  }, [])

  const handleAutoFailover = useCallback(() => {
    const prevFailed =
      autoFailoverEntry?.key === currentMediaKey ? autoFailoverEntry.failedIds : []
    if (prevFailed.includes(activeProvider)) return

    const nextProvider: ActiveWatchProviderId | null =
      activeProvider === 'vidrift'
        ? vidlyAvailability !== 'unavailable' && !prevFailed.includes('vidly')
          ? 'vidly'
          : null
        : !prevFailed.includes('vidrift')
          ? 'vidrift'
          : null

    if (!nextProvider) return

    setAutoFailoverEntry({
      key: currentMediaKey,
      failedIds: [...prevFailed, activeProvider],
    })
    hasRealProgressRef.current = false
    lastPostMsgSyncRef.current = 0
    setActiveProvider(nextProvider)

    const currentName = getProviderById(activeProvider)?.name || activeProvider
    const nextName = getProviderById(nextProvider)?.name || nextProvider
    showToast(`${currentName} took too long — switched to ${nextName}`)
  }, [autoFailoverEntry, currentMediaKey, activeProvider, vidlyAvailability, showToast])

  // ─── TV Episode Navigation ───
  const handleSelectEpisode = (season: number, episode: number) => {
    setCurrentSeason(season)
    setCurrentEpisode(episode)
    setSearchParams({ s: String(season), e: String(episode) })
    if (tvShow) {
      document.title = `${tvShow.name} S${season}:E${episode} — AnixTV`
    }
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleSelectSeason = (season: number) => {
    setCurrentSeason(season)
    setCurrentEpisode(1)
    setSearchParams({ s: String(season), e: '1' })
  }

  const episodes = seasonDetails?.episodes || []

  // Recommendations / Similar
  const recommendationsList = useMemo(() => {
    const recs =
      movie?.recommendations?.results || tvShow?.recommendations?.results || []
    const sims =
      movie?.similar?.results || tvShow?.similar?.results || []
    const combined = [...recs]
    const seen = new Set(recs.map((r) => r.id))
    for (const item of sims) {
      if (!seen.has(item.id)) {
        seen.add(item.id)
        combined.push(item)
      }
    }
    return combined
  }, [movie, tvShow])

  // ─── Watchlist & Share ───
  const handleWatchlistClick = () => {
    const currentData = movie || tvShow
    if (!currentData) return

    const title = 'title' in currentData ? currentData.title : currentData.name
    const releaseDate =
      'release_date' in currentData
        ? currentData.release_date
        : currentData.first_air_date

    const isAdded = toggleWatchlist({
      id: currentData.id,
      title,
      poster_path: currentData.poster_path,
      backdrop_path: currentData.backdrop_path,
      vote_average: currentData.vote_average,
      release_date: releaseDate,
      media_type: mediaType,
      overview: currentData.overview,
    })
    showToast(isAdded ? 'Added to My List' : 'Removed from My List')
  }

  const handleShareClick = () => {
    setShareModalOpen(true)
  }

  const handleAddToPlaylistClick = () => {
    setPlaylistModalOpen(true)
  }

  const handleRateClick = () => {
    setRatingModalOpen(true)
  }

  const handleBack = () => {
    if (window.history.length > 2) {
      navigate(-1)
    } else {
      navigate(mediaType === 'movie' ? `/movies/${mediaId}` : `/tv/${mediaId}`)
    }
  }

  const activeItem = movie || tvShow
  const title = movie?.title || tvShow?.name || 'Watch'

  // ─── Full-screen Loading State ───
  if (isLoadingMedia) {
    return (
      <div className="fixed inset-0 bg-[#141414] flex flex-col items-center justify-center gap-4 z-50">
        <div className="relative w-14 h-14">
          <div className="absolute inset-0 rounded-full border-4 border-white/10" />
          <div className="absolute inset-0 rounded-full border-4 border-transparent border-t-[#E50914] animate-spin" />
        </div>
        <p className="text-sm font-bold text-white tracking-wider">
          LOADING ANIXTV...
        </p>
      </div>
    )
  }

  // ─── Full-screen Error State ───
  if (error || !activeItem) {
    return (
      <div className="fixed inset-0 bg-[#141414] flex flex-col items-center justify-center p-6 text-center z-50">
        <div className="w-16 h-16 rounded-full bg-[#E50914]/15 border border-[#E50914]/30 flex items-center justify-center text-[#E50914] mb-4">
          <Film className="w-8 h-8" />
        </div>
        <h2 className="text-2xl font-bold text-white mb-2">Title Unavailable</h2>
        <p className="text-sm text-[#808080] max-w-md mb-6">
          {error || "We couldn't retrieve the stream for this title."}
        </p>
        <div className="flex gap-4">
          <button
            onClick={() => window.location.reload()}
            className="px-6 py-2.5 rounded-full bg-[#E50914] hover:bg-[#dc2626] text-white text-sm font-bold transition-all cursor-pointer shadow-lg active:scale-95"
          >
            Retry
          </button>
          <button
            onClick={handleBack}
            className="px-6 py-2.5 rounded-full bg-white/15 hover:bg-white/25 text-white text-sm font-semibold transition-all flex items-center gap-2 cursor-pointer active:scale-95"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Go Back</span>
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#141414] text-white selection:bg-[#E50914] selection:text-white">
      {/* ─── Toast Notification ─── */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            className="fixed top-8 left-1/2 -translate-x-1/2 z-50 px-5 py-3 rounded-full bg-[#181818]/95 text-white font-medium text-xs sm:text-sm shadow-2xl flex items-center gap-2.5 border border-[#E50914]/50 backdrop-blur-md"
          >
            <Check className="w-4 h-4 text-[#E50914] shrink-0" />
            <span>{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ─── YOUTUBE-STYLE 2-COLUMN LAYOUT CONTAINER ─── */}
      <div className="max-w-[1720px] mx-auto pt-18 sm:pt-22 pb-16 px-4 sm:px-6 lg:px-8">
        {/* Top Return Back Button (Pure Arrow Symbol, No Box) */}
        <div className="flex items-center pb-3">
          <button
            onClick={handleBack}
            className="text-white/70 hover:text-white transition-colors cursor-pointer group p-1 -ml-1"
            aria-label="Back"
            title="Back"
          >
            <ArrowLeft className="w-5 h-5 sm:w-6 sm:h-6 transition-transform group-hover:-translate-x-1" />
          </button>
        </div>

        {/* ─── 2-Column Responsive Grid (YouTube Layout) ─── */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start mt-1">
          {/* ═════════════════════════════════════════════════════════ */}
          {/* LEFT / MAIN COLUMN (8 cols): Embed Player + Switcher + Details */}
          {/* ═════════════════════════════════════════════════════════ */}
          <div className="lg:col-span-8 xl:col-span-8 space-y-4 sm:space-y-5">
            {/* Pure Embed Player (VidRift + Vidly with 20s load timeout failover) */}
            <EmbedVideoPlayer
              embedUrl={embedUrl}
              title={title}
              reloadKey={reloadKey}
              loadTimeoutMs={20000}
              onAutoFailover={handleAutoFailover}
            />

            {/* Clean Server Switcher directly below player (zero video overlays) */}
            <ServerSwitcher
              providers={watchProviders}
              activeProviderId={activeProvider}
              vidlyAvailability={vidlyAvailability}
              onSelectProvider={handleSelectProvider}
              onReload={handleReloadPlayer}
            />

            {/* YouTube Video Details Bar & Expandable Description Card */}
            <YouTubeVideoDetails
              mediaType={mediaType}
              movie={movie}
              tvShow={tvShow}
              inWatchlist={inList}
              onToggleWatchlist={handleWatchlistClick}
              onShare={handleShareClick}
              onAddToPlaylist={handleAddToPlaylistClick}
              onRate={handleRateClick}
              userRating={userRating}
              currentSeasonNumber={currentSeason}
              currentEpisodeNumber={currentEpisode}
            />

            {/* User Comments, Reviews, and Ratings Section directly below Video */}
            <CommentsSection
              mediaId={mediaId}
              mediaType={mediaType}
              title={title}
            />
          </div>

          {/* ═════════════════════════════════════════════════════════ */}
          {/* RIGHT / SIDEBAR COLUMN (4 cols): Episodes + Up Next */}
          {/* ═════════════════════════════════════════════════════════ */}
          <div className="lg:col-span-4 xl:col-span-4 space-y-4 lg:sticky lg:top-20">
            {/* 1. TV Episodes Playlist Panel (Inner scrollable list with thumbnails) */}
            {mediaType === 'tv' && tvShow && (
              <YouTubeEpisodeList
                currentSeasonNumber={currentSeason}
                currentEpisodeNumber={currentEpisode}
                seasons={tvShow.seasons}
                episodes={episodes}
                onSelectEpisode={handleSelectEpisode}
                onSelectSeason={handleSelectSeason}
                isLoadingSeason={isLoadingSeason}
                backdropFallback={tvShow.backdrop_path}
              />
            )}

            {/* 2. Up Next / Recommendations (YouTube sidebar recommendations) */}
            {recommendationsList.length > 0 && (
              <YouTubeUpNextList
                mediaType={mediaType}
                items={recommendationsList}
              />
            )}
          </div>
        </div>
      </div>

      {/* ─── Friend Share Modal ─── */}
      <FriendShareModal
        isOpen={shareModalOpen}
        onClose={() => setShareModalOpen(false)}
        mediaId={mediaId}
        mediaType={mediaType}
        title={title}
        currentSeason={currentSeason}
        currentEpisode={currentEpisode}
      />

      {/* ─── Add to Custom Playlist Modal ─── */}
      {activeItem && (
        <AddToPlaylistModal
          isOpen={playlistModalOpen}
          onClose={() => setPlaylistModalOpen(false)}
          media={{
            id: activeItem.id,
            media_type: mediaType,
            title,
            poster_path: activeItem.poster_path,
            backdrop_path: activeItem.backdrop_path,
            vote_average: activeItem.vote_average || 0,
          }}
        />
      )}

      {/* ─── 1-10 Star Rating Modal ─── */}
      <RatingModal
        isOpen={ratingModalOpen}
        onClose={() => setRatingModalOpen(false)}
        mediaId={mediaId}
        mediaType={mediaType}
        title={title}
        currentRating={userRating}
        onRatingSaved={(newR) => {
          setUserRating(newR)
          showToast(`Rated ${newR}/10!`)
        }}
      />
    </div>
  )
}
