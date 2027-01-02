// ──────────────────────────────────────────────────────────────
// Provider Registry — Multi-Server Embed Providers with Autoplay
// ──────────────────────────────────────────────────────────────

export type MediaType = 'movie' | 'tv'

export interface ProviderOptions {
  id: number
  mediaType: MediaType
  season?: number
  episode?: number
  /** Optional resume position in seconds (used by providers supporting ?t=) */
  startTime?: number
}

export interface StreamProvider {
  id: string
  name: string
  tagline: string
  badge?: 'Recommended' | 'HD' | 'Fast' | 'Multi-Audio' | 'VIP'
  rank: number
  buildUrl: (options: ProviderOptions) => string
}

export type ActiveWatchProviderId =
  | 'vidrift'
  | 'vidly'
  | 'zokoanime'
  | 'anipm'
  | 'strm'
  | 'anisnatch'
export type ProviderAvailability = 'checking' | 'available' | 'unavailable' | 'unknown'
export type ZokoTrack = 'sub' | 'hsub' | 'dub'
export type AniPmTrack = 'sub' | 'dub' | 'vostfr'
export type StrmTrack = 'sub' | 'ssub' | 'hsub' | 'dub'
export type AniSnatchTrack = 'sub' | 'dub'

export interface ZokoAnimeUrlOptions {
  source: 'mal' | 'anilist'
  id: number
  episode: number
  track: ZokoTrack
  startTime?: number
  autoSkip?: boolean
  autoNext?: boolean
}

export interface AniPmUrlOptions {
  source: 'mal' | 'anilist'
  id: number
  episode: number
  track: AniPmTrack
}

export interface StrmUrlOptions {
  source: 'mal' | 'anilist'
  id: number
  episode: number
  track: StrmTrack
  startTime?: number
}

export interface AniSnatchUrlOptions {
  source: 'mal' | 'anilist'
  id: number
  episode: number
  track: AniSnatchTrack
  skipIntro?: boolean
  skipOutro?: boolean
}

const PREFERRED_PROVIDER_KEY = 'cineverse_preferred_provider'
const PROVIDER_EVENT = 'cineverse:provider-changed'
const ZOKO_TRACK_KEY = 'anixtv_zoko_track'
const ZOKO_AUTOSKIP_KEY = 'anixtv_zoko_autoskip'
const ZOKO_AUTONEXT_KEY = 'anixtv_zoko_autonext'
const ANIPM_TRACK_KEY = 'anixtv_anipm_track'
const ANIPM_AMBIENT_KEY = 'anixtv_anipm_ambient'
const STRM_TRACK_KEY = 'anixtv_strm_track'
const ANISNATCH_TRACK_KEY = 'anixtv_anisnatch_track'
const ANISNATCH_SKIP_INTRO_KEY = 'anixtv_anisnatch_skip_intro'
const ANISNATCH_SKIP_OUTRO_KEY = 'anixtv_anisnatch_skip_outro'

export const ACTIVE_WATCH_PROVIDER_IDS: readonly ActiveWatchProviderId[] = [
  'vidrift',
  'vidly',
] as const

export const ANIME_WATCH_PROVIDER_IDS: readonly ActiveWatchProviderId[] = [
  'vidrift',
  'vidly',
  'zokoanime',
  'anipm',
  'strm',
  'anisnatch',
] as const

const VIDLY_ORIGIN = 'https://vidly.pro'
export const ZOKOANIME_ORIGIN = 'https://zokoanime.video'
export const ANIPM_ORIGIN = 'https://ani.pm'
export const STRM_ORIGIN = 'https://strm.cx'
export const ANISNATCH_ORIGIN = 'https://anisnatch.to'
const vidlyAvailabilityCache = new Map<string, 'available' | 'unavailable'>()

function buildVidlyUrl({
  id,
  mediaType,
  season = 1,
  episode = 1,
  startTime,
}: ProviderOptions): string {
  const path =
    mediaType === 'movie'
      ? `/movie/${id}`
      : `/tv/${id}/${season}/${episode}`

  const params = new URLSearchParams({
    theme: 'aurora',
    color: 'E50914',
    autoplay: '1',
  })

  if (typeof startTime === 'number' && Number.isFinite(startTime) && startTime > 5) {
    params.set('t', String(Math.floor(startTime)))
  }

  return `${VIDLY_ORIGIN}${path}?${params.toString()}`
}

/** Build an official ZokoAnime embed URL for a resolved MAL or AniList anime ID. */
export function buildZokoAnimeUrl({
  source,
  id,
  episode,
  track,
  startTime,
  autoSkip = true,
  autoNext = true,
}: ZokoAnimeUrlOptions): string {
  const safeEp = Math.max(1, Math.floor(episode || 1))
  const params = new URLSearchParams({
    color: 'e50914',
    autoplay: '1',
    asi: autoSkip ? '1' : '0',
    autonext: autoNext ? '1' : '0',
  })

  if (typeof startTime === 'number' && Number.isFinite(startTime) && startTime > 5) {
    params.set('time', String(Math.floor(startTime)))
  }

  return `${ZOKOANIME_ORIGIN}/stream/${source}/${id}/${safeEp}/${track}?${params.toString()}`
}

/** Build an official AniPM embed URL for a resolved AniList or MAL anime ID. */
export function buildAniPmUrl({
  source,
  id,
  episode,
  track,
}: AniPmUrlOptions): string {
  const safeEp = Math.max(1, Math.floor(episode || 1))
  const pathSource = source === 'anilist' ? 'ani' : 'mal'
  return `${ANIPM_ORIGIN}/embed/${pathSource}/${id}/${safeEp}/${track}`
}

/** Build an official STRM embed URL for a resolved AniList or MAL anime ID. */
export function buildStrmUrl({
  source,
  id,
  episode,
  track,
  startTime,
}: StrmUrlOptions): string {
  const safeEp = Math.max(1, Math.floor(episode || 1))
  const params = new URLSearchParams({
    color: 'e50914',
    autoplay: '1',
  })
  if (typeof startTime === 'number' && Number.isFinite(startTime) && startTime > 5) {
    params.set('start', String(Math.floor(startTime)))
  }
  return `${STRM_ORIGIN}/stream/${source}/${id}/${safeEp}/${track}?${params.toString()}`
}

/** Build an official AniSnatch embed URL for a resolved MAL or AniList anime ID. */
export function buildAniSnatchUrl({
  source,
  id,
  episode,
  track,
  skipIntro = true,
  skipOutro = true,
}: AniSnatchUrlOptions): string {
  const safeEp = Math.max(1, Math.floor(episode || 1))
  const pathSource = source === 'anilist' ? 'ani' : 'mal'
  const params = new URLSearchParams({
    autoplay: '1',
    skipintro: skipIntro ? '1' : '0',
    skipoutro: skipOutro ? '1' : '0',
  })
  return `${ANISNATCH_ORIGIN}/embed/server-1/${pathSource}/${id}/${safeEp}/${track}?${params.toString()}`
}

/**
 * Registry of available streaming embed sources ranked by reliability and speed.
 * Configured with auto-play flags and Netflix crimson theme (#E50914).
 */
export const STREAM_PROVIDERS: StreamProvider[] = [
  {
    id: 'vidrift',
    name: 'VidRift',
    tagline: 'Primary Embed • Fast Playback',
    badge: 'Recommended',
    rank: 1,
    buildUrl: ({ id, mediaType, season = 1, episode = 1 }) => {
      return mediaType === 'movie'
        ? `https://embed.vidrift.net/embed/movie/${id}`
        : `https://embed.vidrift.net/embed/tv/${id}/${season}/${episode}`
    },
  },
  {
    id: 'vidly',
    name: 'Vidly',
    tagline: 'Aurora Player • Synced Progress • Multi-Sub',
    badge: 'HD',
    rank: 2,
    buildUrl: buildVidlyUrl,
  },
  {
    id: 'zokoanime',
    name: 'ZokoAnime',
    tagline: 'Anime Only • Sub / HSub / Dub • Auto-Skip Intro',
    badge: 'HD',
    rank: 3,
    buildUrl: () => '',
  },
  {
    id: 'anipm',
    name: 'AniPM',
    tagline: 'Anime Only • Sub / Dub / VOSTFR • Ambient Mode',
    badge: 'HD',
    rank: 4,
    buildUrl: () => '',
  },
  {
    id: 'strm',
    name: 'STRM',
    tagline: 'Anime Only • Sub / SSub / HSub / Dub • Anime4K',
    badge: 'HD',
    rank: 5,
    buildUrl: () => '',
  },
  {
    id: 'anisnatch',
    name: 'AniSnatch',
    tagline: 'Anime Only • Sub / Dub • Skip Intro & Outro',
    badge: 'HD',
    rank: 6,
    buildUrl: () => '',
  },
  {
    id: 'vidlink',
    name: 'VidLink',
    tagline: 'Fastest 1080p • Auto-Play',
    badge: 'Fast',
    rank: 3,
    buildUrl: ({ id, mediaType, season = 1, episode = 1 }) => {
      const baseUrl = 'https://vidlink.pro'
      const params = 'autoplay=true&primaryColor=e50914&secondaryColor=141414&iconColor=ffffff'
      return mediaType === 'movie'
        ? `${baseUrl}/movie/${id}?${params}`
        : `${baseUrl}/tv/${id}/${season}/${episode}?${params}`
    },
  },
  {
    id: 'vidy',
    name: 'Vidy',
    tagline: 'High Definition • Multi-Subtitles',
    badge: 'HD',
    rank: 4,
    buildUrl: ({ id, mediaType, season = 1, episode = 1 }) => {
      const params = 'color=E50914&autoplay=true'
      return mediaType === 'movie'
        ? `https://www.vidy.st/movie/${id}?${params}`
        : `https://www.vidy.st/tv/${id}/${season}/${episode}?${params}`
    },
  },
  {
    id: 'vidbolt',
    name: 'VidBolt',
    tagline: 'Multi-Server Cloud • Multi-Audio',
    badge: 'Multi-Audio',
    rank: 5,
    buildUrl: ({ id, mediaType, season = 1, episode = 1 }) => {
      return mediaType === 'movie'
        ? `https://vidbolt.pro/movie/${id}?autoplay=1`
        : `https://vidbolt.pro/tv/${id}/${season}/${episode}?autoplay=1`
    },
  },
  {
    id: 'vidsrc-vip',
    name: 'VidSrc VIP',
    tagline: 'Multi-Subtitles • High Uptime',
    badge: 'VIP',
    rank: 6,
    buildUrl: ({ id, mediaType, season = 1, episode = 1 }) => {
      return mediaType === 'movie'
        ? `https://vidsrc.cc/v2/embed/movie/${id}?autoPlay=true`
        : `https://vidsrc.cc/v2/embed/tv/${id}/${season}/${episode}?autoPlay=true`
    },
  },
  {
    id: 'autoembed',
    name: 'AutoEmbed',
    tagline: 'Auto-Balancing Cloud',
    badge: 'Fast',
    rank: 7,
    buildUrl: ({ id, mediaType, season = 1, episode = 1 }) => {
      return mediaType === 'movie'
        ? `https://player.autoembed.cc/embed/movie/${id}?autoplay=true`
        : `https://player.autoembed.cc/embed/tv/${id}/${season}/${episode}?autoplay=true`
    },
  },
  {
    id: 'zoryva',
    name: 'Zoryva',
    tagline: 'Smooth Stream • Low Latency',
    rank: 8,
    buildUrl: ({ id, mediaType, season = 1, episode = 1 }) => {
      return mediaType === 'movie'
        ? `https://zoryva.me/embed/movie/${id}?color=%23e50914`
        : `https://zoryva.me/embed/tv/${id}/${season}/${episode}?color=%23e50914`
    },
  },
  {
    id: 'xpass',
    name: 'XPass',
    tagline: 'Direct Stream Mirror',
    rank: 9,
    buildUrl: ({ id, mediaType, season = 1, episode = 1 }) => {
      return mediaType === 'movie'
        ? `https://play.xpass.top/movie/${id}`
        : `https://play.xpass.top/tv/${id}/${season}/${episode}`
    },
  },
  {
    id: 'vidsrc-to',
    name: 'VidSrc.to',
    tagline: 'Cloud Player Mirror',
    rank: 10,
    buildUrl: ({ id, mediaType, season = 1, episode = 1 }) => {
      return mediaType === 'movie'
        ? `https://vidsrc.to/embed/movie/${id}`
        : `https://vidsrc.to/embed/tv/${id}/${season}/${episode}`
    },
  },
  {
    id: 'smashystream',
    name: 'SmashyStream',
    tagline: 'Multi-Source Aggregator',
    rank: 11,
    buildUrl: ({ id, mediaType, season = 1, episode = 1 }) => {
      return mediaType === 'movie'
        ? `https://embed.smashystream.com/playere.php?tmdb=${id}`
        : `https://embed.smashystream.com/playere.php?tmdb=${id}&season=${season}&episode=${episode}`
    },
  },
  {
    id: 'multiembed',
    name: 'MultiEmbed',
    tagline: 'Global Mirror Balancer',
    rank: 12,
    buildUrl: ({ id, mediaType, season = 1, episode = 1 }) => {
      return mediaType === 'movie'
        ? `https://multiembed.mov/?video_id=${id}&tmdb=1`
        : `https://multiembed.mov/?video_id=${id}&tmdb=1&s=${season}&e=${episode}`
    },
  },
  {
    id: '2embed',
    name: '2Embed',
    tagline: 'Classic Failover Mirror',
    rank: 13,
    buildUrl: ({ id, mediaType, season = 1, episode = 1 }) => {
      return mediaType === 'movie'
        ? `https://www.2embed.cc/embed/${id}`
        : `https://www.2embed.cc/embedtv/${id}&s=${season}&e=${episode}`
    },
  },
]

/** Check whether a postMessage origin belongs to Vidly. */
export function isVidlyOrigin(origin: string): boolean {
  return origin === VIDLY_ORIGIN
}

/** Check whether a postMessage origin belongs to ZokoAnime. */
export function isZokoAnimeOrigin(origin: string): boolean {
  return origin === ZOKOANIME_ORIGIN
}

/** Check whether a postMessage origin belongs to AniPM. */
export function isAniPmOrigin(origin: string): boolean {
  return origin === ANIPM_ORIGIN || origin === 'https://anipm.pk'
}

/** Get the active watch-page servers (adds ZokoAnime for anime titles only). */
export function getActiveWatchProviders(isAnime = false): StreamProvider[] {
  const ids = isAnime ? ANIME_WATCH_PROVIDER_IDS : ACTIVE_WATCH_PROVIDER_IDS
  return ids
    .map((id) => STREAM_PROVIDERS.find((p) => p.id === id))
    .filter((p): p is StreamProvider => Boolean(p))
}

/** Get all registered providers sorted by reliability rank. */
export function getProviders(): StreamProvider[] {
  return [...STREAM_PROVIDERS].sort((a, b) => a.rank - b.rank)
}

/** Find a provider by unique ID. */
export function getProviderById(id: string): StreamProvider | undefined {
  return STREAM_PROVIDERS.find((p) => p.id === id)
}

/** Get the default primary watch provider (VidRift). */
export function getDefaultProvider(): StreamProvider {
  return STREAM_PROVIDERS[0]
}

/**
 * Get next healthy provider when the current one fails.
 * Searches in ranked order, excluding previously failed IDs.
 */
export function getNextHealthyProvider(
  currentId: string,
  failedIds: Set<string>,
): StreamProvider | null {
  const sorted = getProviders()
  const currentIndex = sorted.findIndex((p) => p.id === currentId)

  // First search after current index
  for (let i = currentIndex + 1; i < sorted.length; i++) {
    if (!failedIds.has(sorted[i].id)) {
      return sorted[i]
    }
  }

  // Then wrap around from start
  for (let i = 0; i <= currentIndex; i++) {
    if (!failedIds.has(sorted[i].id)) {
      return sorted[i]
    }
  }

  return null
}

/** Get user's preferred active watch server. Only returns ZokoAnime when isAnime is true. */
export function getPreferredWatchProvider(isAnime = false): ActiveWatchProviderId {
  if (typeof window === 'undefined') return 'vidrift'
  try {
    const saved = localStorage.getItem(PREFERRED_PROVIDER_KEY)
    const allowed = isAnime ? ANIME_WATCH_PROVIDER_IDS : ACTIVE_WATCH_PROVIDER_IDS
    if (saved && allowed.includes(saved as ActiveWatchProviderId)) {
      return saved as ActiveWatchProviderId
    }
  } catch {
    // ignore
  }
  return 'vidrift'
}

export function getPreferredZokoTrack(): ZokoTrack {
  if (typeof window === 'undefined') return 'sub'
  try {
    const saved = localStorage.getItem(ZOKO_TRACK_KEY)
    if (saved === 'sub' || saved === 'hsub' || saved === 'dub') return saved
  } catch {
    // ignore
  }
  return 'sub'
}

export function setPreferredZokoTrack(track: ZokoTrack): void {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem(ZOKO_TRACK_KEY, track)
  } catch {
    // ignore
  }
}

export function getPreferredZokoAutoSkip(): boolean {
  if (typeof window === 'undefined') return true
  try {
    const saved = localStorage.getItem(ZOKO_AUTOSKIP_KEY)
    if (saved === '0') return false
  } catch {
    // ignore
  }
  return true
}

export function setPreferredZokoAutoSkip(on: boolean): void {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem(ZOKO_AUTOSKIP_KEY, on ? '1' : '0')
  } catch {
    // ignore
  }
}

export function getPreferredZokoAutoNext(): boolean {
  if (typeof window === 'undefined') return true
  try {
    const saved = localStorage.getItem(ZOKO_AUTONEXT_KEY)
    if (saved === '0') return false
  } catch {
    // ignore
  }
  return true
}

export function setPreferredZokoAutoNext(on: boolean): void {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem(ZOKO_AUTONEXT_KEY, on ? '1' : '0')
  } catch {
    // ignore
  }
}

export function getPreferredAniPmTrack(): AniPmTrack {
  if (typeof window === 'undefined') return 'sub'
  try {
    const saved = localStorage.getItem(ANIPM_TRACK_KEY)
    if (saved === 'sub' || saved === 'dub' || saved === 'vostfr') return saved
  } catch {
    // ignore
  }
  return 'sub'
}

export function setPreferredAniPmTrack(track: AniPmTrack): void {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem(ANIPM_TRACK_KEY, track)
  } catch {
    // ignore
  }
}

export function getPreferredAniPmAmbient(): boolean {
  if (typeof window === 'undefined') return false
  try {
    return localStorage.getItem(ANIPM_AMBIENT_KEY) === '1'
  } catch {
    // ignore
  }
  return false
}

export function setPreferredAniPmAmbient(on: boolean): void {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem(ANIPM_AMBIENT_KEY, on ? '1' : '0')
  } catch {
    // ignore
  }
}

export function getPreferredStrmTrack(): StrmTrack {
  if (typeof window === 'undefined') return 'sub'
  try {
    const saved = localStorage.getItem(STRM_TRACK_KEY)
    if (saved === 'sub' || saved === 'ssub' || saved === 'hsub' || saved === 'dub') {
      return saved
    }
  } catch {
    // ignore
  }
  return 'sub'
}

export function setPreferredStrmTrack(track: StrmTrack): void {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem(STRM_TRACK_KEY, track)
  } catch {
    // ignore
  }
}

export function getPreferredAniSnatchTrack(): AniSnatchTrack {
  if (typeof window === 'undefined') return 'sub'
  try {
    const saved = localStorage.getItem(ANISNATCH_TRACK_KEY)
    if (saved === 'sub' || saved === 'dub') return saved
  } catch {
    // ignore
  }
  return 'sub'
}

export function setPreferredAniSnatchTrack(track: AniSnatchTrack): void {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem(ANISNATCH_TRACK_KEY, track)
  } catch {
    // ignore
  }
}

export function getPreferredAniSnatchSkipIntro(): boolean {
  if (typeof window === 'undefined') return true
  try {
    return localStorage.getItem(ANISNATCH_SKIP_INTRO_KEY) !== '0'
  } catch {
    // ignore
  }
  return true
}

export function setPreferredAniSnatchSkipIntro(on: boolean): void {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem(ANISNATCH_SKIP_INTRO_KEY, on ? '1' : '0')
  } catch {
    // ignore
  }
}

export function getPreferredAniSnatchSkipOutro(): boolean {
  if (typeof window === 'undefined') return true
  try {
    return localStorage.getItem(ANISNATCH_SKIP_OUTRO_KEY) !== '0'
  } catch {
    // ignore
  }
  return true
}

export function setPreferredAniSnatchSkipOutro(on: boolean): void {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem(ANISNATCH_SKIP_OUTRO_KEY, on ? '1' : '0')
  } catch {
    // ignore
  }
}

/** Get user's preferred provider from localStorage. Defaults to primary (VidRift). */
export function getPreferredProviderId(): string {
  if (typeof window === 'undefined') return getDefaultProvider().id
  try {
    const saved = localStorage.getItem(PREFERRED_PROVIDER_KEY)
    if (saved && STREAM_PROVIDERS.some((p) => p.id === saved)) {
      return saved
    }
  } catch {
    // ignore
  }
  return getDefaultProvider().id
}

/**
 * Query Vidly's public Availability API (no key, CORS open to any origin).
 * Returns 'unknown' on transient errors (429/502/network) so playback is never blocked.
 */
export async function checkVidlyAvailability(
  options: Pick<ProviderOptions, 'id' | 'mediaType' | 'season' | 'episode'>,
  signal?: AbortSignal,
): Promise<'available' | 'unavailable' | 'unknown'> {
  const { id, mediaType, season = 1, episode = 1 } = options
  const cacheKey =
    mediaType === 'movie'
      ? `movie:${id}`
      : `tv:${id}:${season}:${episode}`

  const cached = vidlyAvailabilityCache.get(cacheKey)
  if (cached) return cached

  const params = new URLSearchParams({
    type: mediaType,
    tmdbId: String(id),
  })
  if (mediaType === 'tv') {
    params.set('season', String(season))
    params.set('episode', String(episode))
  }

  try {
    const res = await fetch(`${VIDLY_ORIGIN}/api/available?${params.toString()}`, {
      signal,
    })
    if (!res.ok) return 'unknown'

    const data = (await res.json()) as { available?: unknown }
    if (typeof data.available !== 'boolean') return 'unknown'

    const status = data.available ? 'available' : 'unavailable'
    vidlyAvailabilityCache.set(cacheKey, status)
    return status
  } catch {
    return 'unknown'
  }
}

/** Save preferred provider to localStorage. */
export function setPreferredProviderId(providerId: string): void {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem(PREFERRED_PROVIDER_KEY, providerId)
    window.dispatchEvent(
      new CustomEvent(PROVIDER_EVENT, { detail: { providerId } }),
    )
  } catch {
    // ignore
  }
}

/** Subscribe to provider changes across components. */
export function subscribeProvider(callback: (id: string) => void): () => void {
  if (typeof window === 'undefined') return () => {}
  const handler = (event: Event) => {
    const custom = event as CustomEvent<{ providerId: string }>
    callback(custom.detail.providerId)
  }
  window.addEventListener(PROVIDER_EVENT, handler)
  return () => window.removeEventListener(PROVIDER_EVENT, handler)
}
