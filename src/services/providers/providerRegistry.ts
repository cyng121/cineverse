// ──────────────────────────────────────────────────────────────
// Provider Registry — Multi-Server Embed Providers with Autoplay
// ──────────────────────────────────────────────────────────────

export type MediaType = 'movie' | 'tv'

export interface ProviderOptions {
  id: number
  mediaType: MediaType
  season?: number
  episode?: number
}

export interface StreamProvider {
  id: string
  name: string
  tagline: string
  badge?: 'Recommended' | 'HD' | 'Fast' | 'Multi-Audio' | 'VIP'
  rank: number
  buildUrl: (options: ProviderOptions) => string
}

const PREFERRED_PROVIDER_KEY = 'cineverse_preferred_provider'
const PROVIDER_EVENT = 'cineverse:provider-changed'

/**
 * Registry of available streaming embed sources ranked by reliability and speed.
 * Configured with auto-play flags and Netflix crimson theme (#E50914).
 */
export const STREAM_PROVIDERS: StreamProvider[] = [
  {
    id: 'vidlink',
    name: 'VidLink',
    tagline: 'Fastest 1080p • Auto-Play',
    badge: 'Recommended',
    rank: 1,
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
    rank: 2,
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
    rank: 3,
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
    rank: 4,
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
    rank: 5,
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
    rank: 6,
    buildUrl: ({ id, mediaType, season = 1, episode = 1 }) => {
      return mediaType === 'movie'
        ? `https://zoryva.me/embed/movie/${id}?color=%23e50914`
        : `https://zoryva.me/embed/tv/${id}/${season}/${episode}?color=%23e50914`
    },
  },
  {
    id: 'vidly',
    name: 'Vidly',
    tagline: 'Universal Embed Stream',
    rank: 7,
    buildUrl: ({ id, mediaType, season = 1, episode = 1 }) => {
      return mediaType === 'movie'
        ? `https://vidly.pro/embed/movie/${id}`
        : `https://vidly.pro/embed/tv/${id}/${season}/${episode}`
    },
  },
  {
    id: 'xpass',
    name: 'XPass',
    tagline: 'Direct Stream Mirror',
    rank: 8,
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
    rank: 9,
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
    rank: 10,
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
    rank: 11,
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
    rank: 12,
    buildUrl: ({ id, mediaType, season = 1, episode = 1 }) => {
      return mediaType === 'movie'
        ? `https://www.2embed.cc/embed/${id}`
        : `https://www.2embed.cc/embedtv/${id}&s=${season}&e=${episode}`
    },
  },
]

/** Get all registered providers sorted by reliability rank. */
export function getProviders(): StreamProvider[] {
  return [...STREAM_PROVIDERS].sort((a, b) => a.rank - b.rank)
}

/** Find a provider by unique ID. */
export function getProviderById(id: string): StreamProvider | undefined {
  return STREAM_PROVIDERS.find((p) => p.id === id)
}

/** Get the default most reliable provider (VidLink). */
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

/** Get user's preferred provider from localStorage. Defaults to most reliable (VidLink). */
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
