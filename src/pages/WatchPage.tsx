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
  ANIPM_ORIGIN,
  STRM_ORIGIN,
  ZOKOANIME_ORIGIN,
  buildAniPmUrl,
  buildAniSnatchUrl,
  buildStrmUrl,
  buildZokoAnimeUrl,
  checkVidlyAvailability,
  getActiveWatchProviders,
  getPreferredAniPmAmbient,
  getPreferredAniPmTrack,
  getPreferredAniSnatchSkipIntro,
  getPreferredAniSnatchSkipOutro,
  getPreferredAniSnatchTrack,
  getPreferredStrmTrack,
  getPreferredWatchProvider,
  getPreferredZokoAutoNext,
  getPreferredZokoAutoSkip,
  getPreferredZokoTrack,
  getProviderById,
  isAniPmOrigin,
  isVidlyOrigin,
  isZokoAnimeOrigin,
  setPreferredAniPmAmbient,
  setPreferredAniPmTrack,
  setPreferredAniSnatchSkipIntro,
  setPreferredAniSnatchSkipOutro,
  setPreferredAniSnatchTrack,
  setPreferredProviderId,
  setPreferredStrmTrack,
  setPreferredZokoAutoNext,
  setPreferredZokoAutoSkip,
  setPreferredZokoTrack,
  type ActiveWatchProviderId,
  type AniPmTrack,
  type AniSnatchTrack,
  type ProviderAvailability,
  type StrmTrack,
  type ZokoTrack,
} from '@/services/providers/providerRegistry'
import {
  isAnimeMetadata,
  resolveAnimeIds,
  type MappedAnimeIds,
} from '@/services/anime/animeIdMapper'
import EmbedVideoPlayer from '@/components/player/EmbedVideoPlayer'
import ServerSwitcher, { type ZokoResolveStatus } from '@/components/player/ServerSwitcher'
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

  // ─── Multi-Server Provider State (VidRift + Vidly + Anime-only ZokoAnime / AniPM) ───
  const isAnime = useMemo(
    () => isAnimeMetadata(movie || tvShow),
    [movie, tvShow],
  )
  const watchProviders = useMemo(() => getActiveWatchProviders(isAnime), [isAnime])
  const [activeProvider, setActiveProvider] = useState<ActiveWatchProviderId>(() =>
    getPreferredWatchProvider(true),
  )
  const effectiveProvider: ActiveWatchProviderId =
    (activeProvider === 'zokoanime' ||
      activeProvider === 'anipm' ||
      activeProvider === 'strm' ||
      activeProvider === 'anisnatch') &&
    !isAnime
      ? 'vidrift'
      : activeProvider

  const playerWrapRef = useRef<HTMLDivElement | null>(null)
  const playerIframeRef = useRef<HTMLIFrameElement | null>(null)
  const strmPortRef = useRef<MessagePort | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [availabilityEntry, setAvailabilityEntry] = useState<{
    key: string
    status: Exclude<ProviderAvailability, 'checking'>
  } | null>(null)
  const [zokoMappingEntry, setZokoMappingEntry] = useState<{
    key: string
    status: 'ready' | 'unavailable'
    mapping: MappedAnimeIds | null
  } | null>(null)
  const [zokoTrack, setZokoTrack] = useState<ZokoTrack>(() => getPreferredZokoTrack())
  const [zokoAutoSkip, setZokoAutoSkip] = useState<boolean>(() => getPreferredZokoAutoSkip())
  const [zokoAutoNext, setZokoAutoNext] = useState<boolean>(() => getPreferredZokoAutoNext())
  const [initialZokoAutoSkip] = useState<boolean>(zokoAutoSkip)
  const [initialZokoAutoNext] = useState<boolean>(zokoAutoNext)
  const zokoAutoSkipRef = useRef(zokoAutoSkip)
  const zokoAutoNextRef = useRef(zokoAutoNext)
  const [aniPmTrack, setAniPmTrack] = useState<AniPmTrack>(() => getPreferredAniPmTrack())
  const [aniPmAmbient, setAniPmAmbient] = useState<boolean>(() => getPreferredAniPmAmbient())
  const aniPmAmbientRef = useRef(aniPmAmbient)
  const [strmTrack, setStrmTrack] = useState<StrmTrack>(() => getPreferredStrmTrack())
  const [aniSnatchTrack, setAniSnatchTrack] = useState<AniSnatchTrack>(() =>
    getPreferredAniSnatchTrack(),
  )
  const [aniSnatchSkipIntro, setAniSnatchSkipIntro] = useState<boolean>(() =>
    getPreferredAniSnatchSkipIntro(),
  )
  const [aniSnatchSkipOutro, setAniSnatchSkipOutro] = useState<boolean>(() =>
    getPreferredAniSnatchSkipOutro(),
  )
  const hasRealProgressRef = useRef(false)
  const lastPostMsgSyncRef = useRef(0)
  const [autoFailoverEntry, setAutoFailoverEntry] = useState<{
    key: string
    failedIds: string[]
  } | null>(null)

  useEffect(() => {
    zokoAutoSkipRef.current = zokoAutoSkip
  }, [zokoAutoSkip])

  useEffect(() => {
    zokoAutoNextRef.current = zokoAutoNext
  }, [zokoAutoNext])

  useEffect(() => {
    aniPmAmbientRef.current = aniPmAmbient
  }, [aniPmAmbient])

  const currentMediaKey =
    mediaType === 'movie'
      ? `movie:${mediaId}`
      : `tv:${mediaId}:${currentSeason}:${currentEpisode}`

  const currentSeasonKey =
    mediaType === 'movie' ? `movie:${mediaId}:s1` : `tv:${mediaId}:s${currentSeason}`

  const vidlyAvailability: ProviderAvailability =
    availabilityEntry?.key === currentMediaKey
      ? availabilityEntry.status
      : 'checking'

  const zokoStatus: ZokoResolveStatus = !isAnime
    ? 'idle'
    : zokoMappingEntry?.key === currentSeasonKey
      ? zokoMappingEntry.status
      : 'resolving'

  const zokoMapping: MappedAnimeIds | null =
    isAnime && zokoMappingEntry?.key === currentSeasonKey
      ? zokoMappingEntry.mapping
      : null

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
  }, [mediaId, mediaType, currentSeason, currentEpisode, effectiveProvider])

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

  // ─── Resolve TMDB Anime ID → MAL / AniList for ZokoAnime ───
  useEffect(() => {
    if (!isAnime || isNaN(mediaId)) return
    const item = movie || tvShow
    if (!item) return

    const seasonMeta =
      mediaType === 'tv' && tvShow
        ? tvShow.seasons?.find((s) => s.season_number === currentSeason)
        : undefined
    const dateStr =
      mediaType === 'movie'
        ? movie?.release_date
        : seasonMeta?.air_date || tvShow?.first_air_date
    const parsedYear = dateStr ? parseInt(dateStr.slice(0, 4), 10) : undefined

    const controller = new AbortController()

    resolveAnimeIds(
      {
        tmdbId: mediaId,
        mediaType,
        title: movie?.title || tvShow?.name || '',
        originalTitle: movie?.original_title || tvShow?.original_name,
        season: mediaType === 'tv' ? currentSeason : 1,
        seasonName: seasonMeta?.name,
        year: parsedYear && !isNaN(parsedYear) ? parsedYear : undefined,
        episodeCount: seasonMeta?.episode_count,
      },
      controller.signal,
    ).then((mapping) => {
      if (controller.signal.aborted) return
      setZokoMappingEntry({
        key: currentSeasonKey,
        status: mapping ? 'ready' : 'unavailable',
        mapping,
      })
      if (!mapping) {
        setActiveProvider((prev) => {
          if (
            prev === 'zokoanime' ||
            prev === 'anipm' ||
            prev === 'strm' ||
            prev === 'anisnatch'
          ) {
            const label =
              prev === 'anipm'
                ? 'AniPM'
                : prev === 'strm'
                  ? 'STRM'
                  : prev === 'anisnatch'
                    ? 'AniSnatch'
                    : 'ZokoAnime'
            showToast(`Not matched on ${label} — switched to VidRift`)
            return 'vidrift'
          }
          return prev
        })
      }
    })

    return () => controller.abort()
  }, [isAnime, mediaId, mediaType, movie, tvShow, currentSeason, currentSeasonKey, showToast])

  const sendZokoMessage = useCallback((msg: Record<string, unknown>) => {
    playerIframeRef.current?.contentWindow?.postMessage(
      { channel: 'zokoanime', ...msg },
      ZOKOANIME_ORIGIN,
    )
  }, [])

  const sendAniPmAmbient = useCallback((on: boolean) => {
    playerIframeRef.current?.contentWindow?.postMessage(
      { type: 'setAmbient', ambient: on },
      ANIPM_ORIGIN,
    )
  }, [])

  const sendStrmCommand = useCallback((command: string, payload?: Record<string, unknown>) => {
    strmPortRef.current?.postMessage({
      protocol: 'strmcx/v1',
      type: 'command',
      command,
      payload,
    })
  }, [])

  const tellZokoFullscreen = useCallback(() => {
    const active = document.fullscreenElement === playerWrapRef.current
    sendZokoMessage({ type: 'fullscreen', active })
  }, [sendZokoMessage])

  // ─── Vidly postMessage Playback Sync (exact progress & history) ───
  useEffect(() => {
    if (effectiveProvider !== 'vidly' || isNaN(mediaId)) return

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
  }, [effectiveProvider, mediaId, mediaType, currentSeason, currentEpisode, movie, tvShow])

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

  // ─── Active Embed URL (VidRift, Vidly, or Anime-only ZokoAnime / AniPM) ───
  const embedUrl = useMemo(() => {
    if (isNaN(mediaId)) return ''
    if (effectiveProvider === 'zokoanime') {
      if (!zokoMapping) return ''
      return buildZokoAnimeUrl({
        source: zokoMapping.source,
        id: zokoMapping.id,
        episode: mediaType === 'movie' ? 1 : currentEpisode,
        track: zokoTrack,
        startTime: resumeStartTime,
        autoSkip: initialZokoAutoSkip,
        autoNext: initialZokoAutoNext,
      })
    }

    if (effectiveProvider === 'anipm') {
      if (!zokoMapping) return ''
      const source: 'anilist' | 'mal' = zokoMapping.anilistId
        ? 'anilist'
        : zokoMapping.source
      const id = zokoMapping.anilistId ?? zokoMapping.id
      return buildAniPmUrl({
        source,
        id,
        episode: mediaType === 'movie' ? 1 : currentEpisode,
        track: aniPmTrack,
      })
    }

    if (effectiveProvider === 'strm') {
      if (!zokoMapping) return ''
      const source: 'anilist' | 'mal' = zokoMapping.anilistId
        ? 'anilist'
        : zokoMapping.source
      const id = zokoMapping.anilistId ?? zokoMapping.id
      return buildStrmUrl({
        source,
        id,
        episode: mediaType === 'movie' ? 1 : currentEpisode,
        track: strmTrack,
        startTime: resumeStartTime,
      })
    }

    if (effectiveProvider === 'anisnatch') {
      if (!zokoMapping) return ''
      const source: 'anilist' | 'mal' = zokoMapping.malId
        ? 'mal'
        : zokoMapping.source
      const id = zokoMapping.malId ?? zokoMapping.id
      return buildAniSnatchUrl({
        source,
        id,
        episode: mediaType === 'movie' ? 1 : currentEpisode,
        track: aniSnatchTrack,
        skipIntro: aniSnatchSkipIntro,
        skipOutro: aniSnatchSkipOutro,
      })
    }

    const provider = getProviderById(effectiveProvider) || watchProviders[0]
    if (!provider) return ''
    return provider.buildUrl({
      id: mediaId,
      mediaType,
      season: currentSeason,
      episode: currentEpisode,
      startTime: resumeStartTime,
    })
  }, [
    effectiveProvider,
    watchProviders,
    mediaId,
    mediaType,
    currentSeason,
    currentEpisode,
    resumeStartTime,
    zokoMapping,
    zokoTrack,
    initialZokoAutoSkip,
    initialZokoAutoNext,
    aniPmTrack,
    strmTrack,
    aniSnatchTrack,
    aniSnatchSkipIntro,
    aniSnatchSkipOutro,
  ])

  const handleSelectProvider = useCallback(
    (providerId: ActiveWatchProviderId) => {
      if (providerId === effectiveProvider) return
      if (providerId === 'vidly' && vidlyAvailability === 'unavailable') return
      if (
        (providerId === 'zokoanime' ||
          providerId === 'anipm' ||
          providerId === 'strm' ||
          providerId === 'anisnatch') &&
        zokoStatus === 'unavailable'
      ) {
        return
      }

      hasRealProgressRef.current = false
      lastPostMsgSyncRef.current = 0
      setActiveProvider(providerId)
      setPreferredProviderId(providerId)
      const selected = getProviderById(providerId)
      if (selected) {
        showToast(`Switched to ${selected.name}`)
      }
    },
    [effectiveProvider, vidlyAvailability, zokoStatus, showToast],
  )

  const handleSelectZokoTrack = useCallback(
    (track: ZokoTrack) => {
      if (track === zokoTrack) return
      setZokoTrack(track)
      setPreferredZokoTrack(track)
      showToast(`ZokoAnime: ${track === 'hsub' ? 'Hard-Sub' : track === 'dub' ? 'Dub' : 'Sub'}`)
    },
    [zokoTrack, showToast],
  )

  const handleToggleZokoAutoSkip = useCallback(() => {
    setZokoAutoSkip((prev) => {
      const next = !prev
      setPreferredZokoAutoSkip(next)
      sendZokoMessage({ type: 'autoskip', on: next })
      return next
    })
  }, [sendZokoMessage])

  const handleToggleZokoAutoNext = useCallback(() => {
    setZokoAutoNext((prev) => {
      const next = !prev
      setPreferredZokoAutoNext(next)
      sendZokoMessage({ type: 'autonext', on: next })
      return next
    })
  }, [sendZokoMessage])

  const handleSelectAniPmTrack = useCallback(
    (track: AniPmTrack) => {
      if (track === aniPmTrack) return
      setAniPmTrack(track)
      setPreferredAniPmTrack(track)
      showToast(`AniPM: ${track === 'vostfr' ? 'VOSTFR' : track === 'dub' ? 'Dub' : 'Sub'}`)
    },
    [aniPmTrack, showToast],
  )

  const handleToggleAniPmAmbient = useCallback(() => {
    setAniPmAmbient((prev) => {
      const next = !prev
      setPreferredAniPmAmbient(next)
      sendAniPmAmbient(next)
      return next
    })
  }, [sendAniPmAmbient])

  const handleSelectStrmTrack = useCallback(
    (track: StrmTrack) => {
      if (track === strmTrack) return
      setStrmTrack(track)
      setPreferredStrmTrack(track)
      const label =
        track === 'ssub' ? 'Soft-Sub' : track === 'hsub' ? 'Hard-Sub' : track === 'dub' ? 'Dub' : 'Sub'
      showToast(`STRM: ${label}`)
    },
    [strmTrack, showToast],
  )

  const handleSelectAniSnatchTrack = useCallback(
    (track: AniSnatchTrack) => {
      if (track === aniSnatchTrack) return
      setAniSnatchTrack(track)
      setPreferredAniSnatchTrack(track)
      showToast(`AniSnatch: ${track === 'dub' ? 'Dub' : 'Sub'}`)
    },
    [aniSnatchTrack, showToast],
  )

  const handleToggleAniSnatchSkipIntro = useCallback(() => {
    setAniSnatchSkipIntro((prev) => {
      const next = !prev
      setPreferredAniSnatchSkipIntro(next)
      return next
    })
  }, [])

  const handleToggleAniSnatchSkipOutro = useCallback(() => {
    setAniSnatchSkipOutro((prev) => {
      const next = !prev
      setPreferredAniSnatchSkipOutro(next)
      return next
    })
  }, [])

  const handleReloadPlayer = useCallback(() => {
    setReloadKey((k) => k + 1)
  }, [])

  const handleAutoFailover = useCallback(() => {
    const prevFailed =
      autoFailoverEntry?.key === currentMediaKey ? autoFailoverEntry.failedIds : []
    if (prevFailed.includes(effectiveProvider)) return

    const candidateOrder: ActiveWatchProviderId[] = isAnime
      ? ['vidrift', 'vidly', 'zokoanime', 'anipm', 'strm', 'anisnatch']
      : ['vidrift', 'vidly']

    const currentIdx = candidateOrder.indexOf(effectiveProvider)
    const rotated = [
      ...candidateOrder.slice(currentIdx + 1),
      ...candidateOrder.slice(0, currentIdx),
    ]

    const nextProvider =
      rotated.find((id) => {
        if (prevFailed.includes(id)) return false
        if (id === 'vidly' && vidlyAvailability === 'unavailable') return false
        if (
          (id === 'zokoanime' ||
            id === 'anipm' ||
            id === 'strm' ||
            id === 'anisnatch') &&
          zokoStatus !== 'ready'
        ) {
          return false
        }
        return true
      }) || null

    if (!nextProvider) return

    setAutoFailoverEntry({
      key: currentMediaKey,
      failedIds: [...prevFailed, effectiveProvider],
    })
    hasRealProgressRef.current = false
    lastPostMsgSyncRef.current = 0
    setActiveProvider(nextProvider)

    const currentName = getProviderById(effectiveProvider)?.name || effectiveProvider
    const nextName = getProviderById(nextProvider)?.name || nextProvider
    showToast(`${currentName} took too long — switched to ${nextName}`)
  }, [
    autoFailoverEntry,
    currentMediaKey,
    effectiveProvider,
    isAnime,
    vidlyAvailability,
    zokoStatus,
    showToast,
  ])

  // ─── TV Episode Navigation ───
  const handleSelectEpisode = useCallback(
    (season: number, episode: number) => {
      setCurrentSeason(season)
      setCurrentEpisode(episode)
      setSearchParams({ s: String(season), e: String(episode) })
      if (tvShow) {
        document.title = `${tvShow.name} S${season}:E${episode} — AnixTV`
      }
      if (!document.fullscreenElement) {
        window.scrollTo({ top: 0, behavior: 'smooth' })
      }
    },
    [setSearchParams, tvShow],
  )

  const handleSelectSeason = (season: number) => {
    setCurrentSeason(season)
    setCurrentEpisode(1)
    setSearchParams({ s: String(season), e: '1' })
  }

  // ─── ZokoAnime postMessage Events + Fullscreen Across Episodes ───
  useEffect(() => {
    if (effectiveProvider !== 'zokoanime' || isNaN(mediaId)) return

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

    const advanceToNextEpisode = () => {
      if (mediaType !== 'tv' || !tvShow) return
      const currentEps = seasonDetails?.episodes || []
      const nextEp = currentEps.find((e) => e.episode_number === currentEpisode + 1)
      if (nextEp) {
        showToast(`Playing Episode ${nextEp.episode_number}`)
        handleSelectEpisode(currentSeason, nextEp.episode_number)
        return
      }
      const nextSeason = tvShow.seasons
        ?.filter((s) => s.season_number > currentSeason && s.episode_count > 0)
        .sort((a, b) => a.season_number - b.season_number)[0]
      if (nextSeason) {
        showToast(`Starting Season ${nextSeason.season_number}, Episode 1`)
        handleSelectEpisode(nextSeason.season_number, 1)
      }
    }

    const handleFullscreenChange = () => {
      tellZokoFullscreen()
    }

    const handleMessage = (event: MessageEvent) => {
      if (!isZokoAnimeOrigin(event.origin)) return
      const msg = event.data as {
        channel?: string
        type?: string
        position?: number
        currentTime?: number
        duration?: number
        name?: string
        auto_next?: boolean
        reason?: string
        request?: 'enter' | 'exit'
      } | null
      if (!msg || msg.channel !== 'zokoanime') return

      switch (msg.type) {
        case 'ready':
          tellZokoFullscreen()
          sendZokoMessage({ type: 'autoskip', on: zokoAutoSkipRef.current })
          sendZokoMessage({ type: 'autonext', on: zokoAutoNextRef.current })
          break
        case 'watching-log':
          if (typeof msg.currentTime === 'number' && typeof msg.duration === 'number') {
            syncProgress(msg.currentTime, msg.duration)
          }
          break
        case 'time':
          if (typeof msg.position === 'number' && typeof msg.duration === 'number') {
            syncProgress(msg.position, msg.duration)
          }
          break
        case 'pause':
          if (typeof msg.position === 'number' && typeof msg.duration === 'number') {
            syncProgress(msg.position, msg.duration, true)
          }
          break
        case 'skipped':
          if (msg.name === 'intro' || msg.name === 'outro') {
            showToast(`Skipped ${msg.name}`)
          }
          break
        case 'ended':
          if (typeof msg.duration === 'number' && msg.duration > 0) {
            syncProgress(msg.duration, msg.duration, true)
          }
          if (msg.auto_next) {
            advanceToNextEpisode()
          }
          break
        case 'complete':
          if (typeof msg.duration === 'number' && msg.duration > 0) {
            syncProgress(msg.duration, msg.duration, true)
          }
          break
        case 'fullscreen': {
          const wrap = playerWrapRef.current
          if (msg.request === 'enter' && wrap && wrap.requestFullscreen) {
            wrap.requestFullscreen().then(tellZokoFullscreen, tellZokoFullscreen)
          } else if (msg.request === 'exit' && document.fullscreenElement) {
            document.exitFullscreen().then(tellZokoFullscreen, tellZokoFullscreen)
          }
          break
        }
        case 'error':
          if (msg.reason === 'sandboxed') {
            showToast('ZokoAnime blocks sandboxed frames — switch to VidRift or open directly')
          } else {
            handleAutoFailover()
          }
          break
      }
    }

    document.addEventListener('fullscreenchange', handleFullscreenChange)
    window.addEventListener('message', handleMessage)
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange)
      window.removeEventListener('message', handleMessage)
    }
  }, [
    effectiveProvider,
    mediaId,
    mediaType,
    currentSeason,
    currentEpisode,
    movie,
    tvShow,
    seasonDetails,
    handleSelectEpisode,
    handleAutoFailover,
    sendZokoMessage,
    tellZokoFullscreen,
    showToast,
  ])

  // ─── AniPM postMessage Events (ambient sync + playback progress) ───
  useEffect(() => {
    if (effectiveProvider !== 'anipm' || isNaN(mediaId)) return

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
      if (!isAniPmOrigin(event.origin)) return
      const raw = event.data as Record<string, unknown> | null
      if (!raw || typeof raw !== 'object') return

      const eventType =
        typeof raw.type === 'string'
          ? raw.type
          : typeof raw.event === 'string'
            ? raw.event
            : ''
      const data =
        raw.data && typeof raw.data === 'object'
          ? (raw.data as Record<string, unknown>)
          : raw

      switch (eventType) {
        case 'ready':
        case 'loaded':
          if (aniPmAmbientRef.current) {
            sendAniPmAmbient(true)
          }
          break
        case 'ambientchange':
          if (typeof data.ambient === 'boolean') {
            setAniPmAmbient(data.ambient)
            setPreferredAniPmAmbient(data.ambient)
          }
          break
        case 'play':
        case 'playing':
        case 'pause':
        case 'seeked': {
          const pos =
            typeof data.currentTime === 'number'
              ? data.currentTime
              : typeof data.time === 'number'
                ? data.time
                : typeof data.position === 'number'
                  ? data.position
                  : NaN
          const dur =
            typeof data.duration === 'number' ? data.duration : NaN
          if (Number.isFinite(pos) && Number.isFinite(dur) && dur > 0) {
            syncProgress(pos, dur, eventType === 'pause' || eventType === 'seeked')
          }
          break
        }
      }
    }

    window.addEventListener('message', handleMessage)
    return () => window.removeEventListener('message', handleMessage)
  }, [
    effectiveProvider,
    mediaId,
    mediaType,
    currentSeason,
    currentEpisode,
    movie,
    tvShow,
    sendAniPmAmbient,
  ])

  // ─── STRM MessageChannel (strmcx/v1) Lifecycle, Fullscreen & F shortcut ───
  const connectStrmChannel = useCallback(() => {
    const frame = playerIframeRef.current
    if (!frame?.contentWindow) return

    strmPortRef.current?.close()
    const protocol = 'strmcx/v1'
    const channel = new MessageChannel()
    strmPortRef.current = channel.port1

    channel.port1.onmessage = ({ data }: MessageEvent) => {
      if (!data || data.protocol !== protocol || data.type !== 'event') return
      const payload = (data.payload || {}) as Record<string, unknown>

      switch (data.event) {
        case 'strmcx-fullscreen-request': {
          const target = playerWrapRef.current || frame
          if (document.fullscreenElement === target && document.exitFullscreen) {
            void document.exitFullscreen().catch(() => {})
          } else if (target.requestFullscreen) {
            void target.requestFullscreen().catch(() => {})
          }
          break
        }
        case 'strmcx-keydown':
          if (typeof payload.id === 'number') {
            sendStrmCommand('resolve-keydown', { id: payload.id, consumed: false })
          }
          break
        case 'strmcx-time-update':
        case 'strmcx-state-change': {
          const pos =
            typeof payload.currentTime === 'number'
              ? payload.currentTime
              : typeof payload.time === 'number'
                ? payload.time
                : typeof payload.position === 'number'
                  ? payload.position
                  : NaN
          const dur = typeof payload.duration === 'number' ? payload.duration : NaN
          if (Number.isFinite(pos) && Number.isFinite(dur) && dur > 0) {
            hasRealProgressRef.current = true
            const now = Date.now()
            const force =
              data.event === 'strmcx-state-change' && payload.paused === true
            if (force || now - lastPostMsgSyncRef.current >= 10000) {
              lastPostMsgSyncRef.current = now
              updateWatchProgress(mediaId, mediaType, {
                season: mediaType === 'tv' ? currentSeason : undefined,
                episode: mediaType === 'tv' ? currentEpisode : undefined,
                progress: Math.floor(pos),
                duration: Math.floor(dur),
                title: movie?.title || tvShow?.name,
                poster_path: movie?.poster_path || tvShow?.poster_path,
                backdrop_path: movie?.backdrop_path || tvShow?.backdrop_path,
                vote_average: movie?.vote_average || tvShow?.vote_average,
              })
            }
          }
          break
        }
        case 'strmcx-ended': {
          if (mediaType !== 'tv' || !tvShow) break
          const currentEps = seasonDetails?.episodes || []
          const nextEp = currentEps.find((e) => e.episode_number === currentEpisode + 1)
          if (nextEp) {
            showToast(`Playing Episode ${nextEp.episode_number}`)
            handleSelectEpisode(currentSeason, nextEp.episode_number)
          } else {
            const nextSeason = tvShow.seasons
              ?.filter((s) => s.season_number > currentSeason && s.episode_count > 0)
              .sort((a, b) => a.season_number - b.season_number)[0]
            if (nextSeason) {
              showToast(`Starting Season ${nextSeason.season_number}, Episode 1`)
              handleSelectEpisode(nextSeason.season_number, 1)
            }
          }
          break
        }
      }
    }

    frame.contentWindow.postMessage({ protocol, type: 'connect' }, STRM_ORIGIN, [
      channel.port2,
    ])
  }, [
    sendStrmCommand,
    mediaId,
    mediaType,
    currentSeason,
    currentEpisode,
    movie,
    tvShow,
    seasonDetails,
    handleSelectEpisode,
    showToast,
  ])

  useEffect(() => {
    if (effectiveProvider !== 'strm') {
      strmPortRef.current?.close()
      strmPortRef.current = null
      return
    }

    const handleFullscreenChange = () => {
      const target = playerWrapRef.current || playerIframeRef.current
      sendStrmCommand('set-external-fullscreen', {
        active: Boolean(target && document.fullscreenElement === target),
      })
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        event.key.toLowerCase() !== 'f' ||
        event.repeat ||
        event.defaultPrevented ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey
      ) {
        return
      }
      const el = event.target as HTMLElement | null
      if (el?.closest?.('input, textarea, select, [contenteditable]')) return
      event.preventDefault()
      const target = playerWrapRef.current || playerIframeRef.current
      if (!target) return
      if (document.fullscreenElement === target && document.exitFullscreen) {
        void document.exitFullscreen().catch(() => {})
      } else if (target.requestFullscreen) {
        void target.requestFullscreen().catch(() => {})
      }
    }

    document.addEventListener('fullscreenchange', handleFullscreenChange)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange)
      document.removeEventListener('keydown', handleKeyDown)
      strmPortRef.current?.close()
      strmPortRef.current = null
    }
  }, [effectiveProvider, sendStrmCommand])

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
            {/* Pure Embed Player (VidRift + Vidly + Anime-only ZokoAnime with 20s load timeout failover) */}
            <EmbedVideoPlayer
              embedUrl={embedUrl}
              title={title}
              reloadKey={reloadKey}
              loadTimeoutMs={20000}
              onAutoFailover={handleAutoFailover}
              containerRef={playerWrapRef}
              iframeRef={playerIframeRef}
              onIframeLoad={() => {
                if (effectiveProvider === 'zokoanime') {
                  tellZokoFullscreen()
                } else if (effectiveProvider === 'strm') {
                  connectStrmChannel()
                }
              }}
              emptyMessage={
                (effectiveProvider === 'zokoanime' ||
                  effectiveProvider === 'anipm' ||
                  effectiveProvider === 'strm' ||
                  effectiveProvider === 'anisnatch') &&
                zokoStatus === 'resolving'
                  ? 'Matching anime on AniList / MyAnimeList...'
                  : 'Loading player...'
              }
            />

            {/* Clean Server Switcher directly below player (zero video overlays) */}
            <ServerSwitcher
              providers={watchProviders}
              activeProviderId={effectiveProvider}
              vidlyAvailability={vidlyAvailability}
              zokoStatus={zokoStatus}
              zokoTrack={zokoTrack}
              zokoAutoSkip={zokoAutoSkip}
              zokoAutoNext={zokoAutoNext}
              aniPmTrack={aniPmTrack}
              aniPmAmbient={aniPmAmbient}
              strmTrack={strmTrack}
              aniSnatchTrack={aniSnatchTrack}
              aniSnatchSkipIntro={aniSnatchSkipIntro}
              aniSnatchSkipOutro={aniSnatchSkipOutro}
              onSelectProvider={handleSelectProvider}
              onSelectZokoTrack={handleSelectZokoTrack}
              onToggleZokoAutoSkip={handleToggleZokoAutoSkip}
              onToggleZokoAutoNext={handleToggleZokoAutoNext}
              onSelectAniPmTrack={handleSelectAniPmTrack}
              onToggleAniPmAmbient={handleToggleAniPmAmbient}
              onSelectStrmTrack={handleSelectStrmTrack}
              onSelectAniSnatchTrack={handleSelectAniSnatchTrack}
              onToggleAniSnatchSkipIntro={handleToggleAniSnatchSkipIntro}
              onToggleAniSnatchSkipOutro={handleToggleAniSnatchSkipOutro}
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
