// ──────────────────────────────────────────────────────────────
// Anime ID Mapper — Maps TMDB IDs to AniList / MyAnimeList IDs
// Tier 1: ARM (Fribb/anime-lists) direct numeric TMDB mapping
// Tier 2: AniList GraphQL search (returns both AniList + MAL IDs)
// Tier 3: Jikan v4 (MyAnimeList) search fallback
// ──────────────────────────────────────────────────────────────

export interface MappedAnimeIds {
  source: 'anilist' | 'mal'
  id: number
  anilistId?: number
  malId?: number
}

export interface AnimeResolveInput {
  tmdbId: number
  mediaType: 'movie' | 'tv'
  title: string
  originalTitle?: string
  season?: number
  seasonName?: string
  year?: number
  episodeCount?: number
}

const CACHE_KEY = 'anixtv_anime_id_map_v1'
const memoryCache = new Map<string, MappedAnimeIds>()
const negativeCache = new Set<string>()
let cacheLoaded = false

function loadPersistentCache(): void {
  if (cacheLoaded || typeof window === 'undefined') return
  cacheLoaded = true
  try {
    const raw = localStorage.getItem(CACHE_KEY)
    if (!raw) return
    const parsed = JSON.parse(raw) as Record<string, MappedAnimeIds>
    for (const [key, val] of Object.entries(parsed)) {
      if (val && typeof val.id === 'number' && (val.source === 'anilist' || val.source === 'mal')) {
        memoryCache.set(key, val)
      }
    }
  } catch {
    // ignore corrupt cache
  }
}

function persistMapping(key: string, value: MappedAnimeIds): void {
  memoryCache.set(key, value)
  if (typeof window === 'undefined') return
  try {
    const obj: Record<string, MappedAnimeIds> = {}
    // Keep cache bounded to most recent 300 entries
    const entries = Array.from(memoryCache.entries()).slice(-300)
    for (const [k, v] of entries) {
      obj[k] = v
    }
    localStorage.setItem(CACHE_KEY, JSON.stringify(obj))
  } catch {
    // ignore quota errors
  }
}

/** Detect whether a TMDB movie or TV show is Japanese Anime (Animation genre 16 + ja). */
export function isAnimeMetadata(
  media: {
    original_language?: string
    genres?: Array<{ id: number; name?: string }>
    genre_ids?: number[]
  } | null | undefined,
): boolean {
  if (!media) return false
  if (media.original_language !== 'ja') return false
  if (media.genres && media.genres.some((g) => g.id === 16)) return true
  if (media.genre_ids && media.genre_ids.includes(16)) return true
  return false
}

function normalizeTitle(str: string): string {
  return str
    .toLowerCase()
    .replace(/[^a-z0-9\u3040-\u30ff\u4e00-\u9faf]+/g, ' ')
    .trim()
}

function titleSimilarity(a: string, b: string): number {
  const na = normalizeTitle(a)
  const nb = normalizeTitle(b)
  if (!na || !nb) return 0
  if (na === nb) return 1
  if (na.includes(nb) || nb.includes(na)) return 0.82

  const tokensA = new Set(na.split(' ').filter(Boolean))
  const tokensB = new Set(nb.split(' ').filter(Boolean))
  if (tokensA.size === 0 || tokensB.size === 0) return 0

  let overlap = 0
  for (const t of tokensA) {
    if (tokensB.has(t)) overlap++
  }
  return (2 * overlap) / (tokensA.size + tokensB.size)
}

function isGenericSeasonName(name?: string): boolean {
  if (!name) return true
  const trimmed = name.trim().toLowerCase()
  return (
    trimmed === '' ||
    trimmed === 'specials' ||
    /^season\s*\d+$/.test(trimmed) ||
    /^series\s*\d+$/.test(trimmed) ||
    /^part\s*\d+$/.test(trimmed) ||
    /^cour\s*\d+$/.test(trimmed)
  )
}

/** Prefer MAL when available (broad compatibility), otherwise AniList. */
function buildMappedResult(malId?: number | null, anilistId?: number | null): MappedAnimeIds | null {
  const validMal = typeof malId === 'number' && Number.isFinite(malId) && malId > 0 ? malId : undefined
  const validAnilist =
    typeof anilistId === 'number' && Number.isFinite(anilistId) && anilistId > 0 ? anilistId : undefined

  if (validMal) {
    return {
      source: 'mal',
      id: validMal,
      malId: validMal,
      ...(validAnilist ? { anilistId: validAnilist } : {}),
    }
  }
  if (validAnilist) {
    return {
      source: 'anilist',
      id: validAnilist,
      anilistId: validAnilist,
    }
  }
  return null
}

/** Tier 1: ARM (Fribb/anime-lists) direct numeric TMDB lookup. */
async function lookupViaArm(
  tmdbId: number,
  mediaType: 'movie' | 'tv',
  season: number,
  signal?: AbortSignal,
): Promise<MappedAnimeIds | null> {
  if (mediaType === 'tv' && season > 1) return null

  try {
    const res = await fetch(`https://arm.haglund.dev/api/v2/themoviedb?id=${tmdbId}`, {
      signal,
    })
    if (!res.ok) return null

    const data = (await res.json()) as unknown
    const entries = Array.isArray(data) ? data : data && typeof data === 'object' ? [data] : []
    if (entries.length === 0) return null

    // If ARM returns exactly one clear mapping for a movie or season 1, use it directly.
    // For multi-entry TV responses, prefer AniList title+year scoring for higher accuracy.
    if (mediaType === 'movie' || entries.length === 1) {
      const entry = entries[0] as {
        myanimelist?: number | null
        mal?: number | null
        anilist?: number | null
      }
      return buildMappedResult(entry.myanimelist ?? entry.mal, entry.anilist)
    }

    return null
  } catch {
    return null
  }
}

interface AniListMediaNode {
  id: number
  idMal?: number | null
  format?: string | null
  seasonYear?: number | null
  startDate?: { year?: number | null } | null
  episodes?: number | null
  title?: {
    romaji?: string | null
    english?: string | null
    native?: string | null
  } | null
  synonyms?: string[] | null
}

/** Tier 2: AniList GraphQL search (returns both AniList ID and MAL ID). */
async function lookupViaAniList(
  input: AnimeResolveInput,
  signal?: AbortSignal,
): Promise<MappedAnimeIds | null> {
  const { mediaType, title, originalTitle, season = 1, seasonName, year, episodeCount } = input
  const isGenericSeason = isGenericSeasonName(seasonName)

  const queries: string[] = []
  if (mediaType === 'tv' && season > 1) {
    if (!isGenericSeason && seasonName) {
      queries.push(`${title} ${seasonName}`)
      queries.push(seasonName)
    }
    queries.push(`${title} Season ${season}`)
  }
  queries.push(title)
  if (originalTitle && originalTitle !== title) {
    queries.push(originalTitle)
  }

  const gql = `
    query ($search: String, $type: MediaType) {
      Page(perPage: 10) {
        media(search: $search, type: $type, sort: [SEARCH_MATCH, POPULARITY_DESC]) {
          id
          idMal
          format
          seasonYear
          startDate { year }
          episodes
          title { romaji english native }
          synonyms
        }
      }
    }
  `

  const uniqueQueries = Array.from(new Set(queries.map((q) => q.trim()).filter(Boolean)))

  for (const search of uniqueQueries.slice(0, 3)) {
    try {
      const res = await fetch('https://graphql.anilist.co', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          query: gql,
          variables: { search, type: 'ANIME' },
        }),
        signal,
      })
      if (!res.ok) continue

      const json = (await res.json()) as {
        data?: { Page?: { media?: AniListMediaNode[] } }
      }
      const list = json.data?.Page?.media || []
      if (list.length === 0) continue

      let best: AniListMediaNode | null = null
      let bestScore = -Infinity

      const targetTitles = [title, originalTitle].filter((t): t is string => Boolean(t))
      if (mediaType === 'tv' && season > 1) {
        targetTitles.push(`${title} Season ${season}`)
        if (!isGenericSeason && seasonName) {
          targetTitles.push(`${title} ${seasonName}`)
          targetTitles.push(seasonName)
        }
      }

      for (const node of list) {
        const nodeTitles = [
          node.title?.english,
          node.title?.romaji,
          node.title?.native,
          ...(node.synonyms || []),
        ].filter((t): t is string => Boolean(t))

        let titleScore = 0
        for (const tt of targetTitles) {
          for (const nt of nodeTitles) {
            const sim = titleSimilarity(tt, nt)
            if (sim > titleScore) titleScore = sim
          }
        }

        // Format alignment
        let formatScore = 0
        if (mediaType === 'movie') {
          formatScore = node.format === 'MOVIE' ? 0.45 : -0.45
        } else {
          if (node.format === 'TV' || node.format === 'TV_SHORT' || node.format === 'ONA') {
            formatScore = 0.25
          } else if (node.format === 'MOVIE') {
            formatScore = -0.5
          }
        }

        // Year alignment
        let yearScore = 0
        const nodeYear = node.seasonYear ?? node.startDate?.year ?? null
        if (year && nodeYear) {
          const diff = Math.abs(year - nodeYear)
          if (diff === 0) yearScore = 0.35
          else if (diff === 1) yearScore = 0.15
          else if (diff >= 3) yearScore = -0.25
        }

        // Episode count alignment
        let epScore = 0
        if (mediaType === 'tv' && episodeCount && node.episodes) {
          if (episodeCount === node.episodes) epScore = 0.25
          else if (Math.abs(episodeCount - node.episodes) <= 2) epScore = 0.12
        }

        const total = titleScore + formatScore + yearScore + epScore
        if (total > bestScore) {
          bestScore = total
          best = node
        }
      }

      if (best && bestScore >= 0.72) {
        const mapped = buildMappedResult(best.idMal, best.id)
        if (mapped) return mapped
      }
    } catch {
      if (signal?.aborted) return null
    }
  }

  return null
}

interface JikanAnimeItem {
  mal_id: number
  type?: string | null
  title?: string | null
  title_english?: string | null
  title_japanese?: string | null
  year?: number | null
  aired?: { prop?: { from?: { year?: number | null } } } | null
  episodes?: number | null
}

/** Tier 3: Jikan v4 (MyAnimeList) search fallback. */
async function lookupViaJikan(
  input: AnimeResolveInput,
  signal?: AbortSignal,
): Promise<MappedAnimeIds | null> {
  const { mediaType, title, season = 1, seasonName, year, episodeCount } = input
  const isGenericSeason = isGenericSeasonName(seasonName)
  const query =
    mediaType === 'tv' && season > 1
      ? !isGenericSeason && seasonName
        ? `${title} ${seasonName}`
        : `${title} Season ${season}`
      : title

  try {
    const params = new URLSearchParams({
      q: query,
      limit: '8',
      sfw: 'false',
    })
    if (mediaType === 'movie') {
      params.set('type', 'movie')
    }

    const res = await fetch(`https://api.jikan.moe/v4/anime?${params.toString()}`, {
      signal,
    })
    if (!res.ok) return null

    const json = (await res.json()) as { data?: JikanAnimeItem[] }
    const list = json.data || []
    if (list.length === 0) return null

    let best: JikanAnimeItem | null = null
    let bestScore = -Infinity

    for (const item of list) {
      const candidates = [item.title, item.title_english, item.title_japanese].filter(
        (t): t is string => Boolean(t),
      )
      let titleScore = 0
      for (const c of candidates) {
        const sim = titleSimilarity(query, c)
        if (sim > titleScore) titleScore = sim
        const baseSim = titleSimilarity(title, c)
        if (baseSim > titleScore) titleScore = baseSim
      }

      const itemYear = item.year ?? item.aired?.prop?.from?.year ?? null
      let yearScore = 0
      if (year && itemYear) {
        const diff = Math.abs(year - itemYear)
        if (diff === 0) yearScore = 0.35
        else if (diff === 1) yearScore = 0.15
        else if (diff >= 3) yearScore = -0.25
      }

      let epScore = 0
      if (mediaType === 'tv' && episodeCount && item.episodes) {
        if (episodeCount === item.episodes) epScore = 0.2
      }

      let typeScore = 0
      if (mediaType === 'movie') {
        typeScore = item.type === 'Movie' ? 0.4 : -0.4
      } else {
        typeScore = item.type === 'TV' || item.type === 'ONA' || item.type === 'OVA' ? 0.2 : -0.4
      }

      const total = titleScore + yearScore + epScore + typeScore
      if (total > bestScore) {
        bestScore = total
        best = item
      }
    }

    if (best && bestScore >= 0.72) {
      return buildMappedResult(best.mal_id, null)
    }
    return null
  } catch {
    return null
  }
}

/**
 * Resolve a TMDB anime title (and optional season) to a MAL or AniList ID.
 * Uses localStorage caching + ARM -> AniList -> Jikan resolution chain.
 */
export async function resolveAnimeIds(
  input: AnimeResolveInput,
  signal?: AbortSignal,
): Promise<MappedAnimeIds | null> {
  loadPersistentCache()

  const season = input.mediaType === 'movie' ? 1 : input.season || 1
  const cacheKey = `${input.mediaType}:${input.tmdbId}:s${season}`

  const cached = memoryCache.get(cacheKey)
  if (cached) return cached
  if (negativeCache.has(cacheKey)) return null

  const armMatch = await lookupViaArm(input.tmdbId, input.mediaType, season, signal)
  if (signal?.aborted) return null
  if (armMatch) {
    persistMapping(cacheKey, armMatch)
    return armMatch
  }

  const anilistMatch = await lookupViaAniList(input, signal)
  if (signal?.aborted) return null
  if (anilistMatch) {
    persistMapping(cacheKey, anilistMatch)
    return anilistMatch
  }

  const jikanMatch = await lookupViaJikan(input, signal)
  if (signal?.aborted) return null
  if (jikanMatch) {
    persistMapping(cacheKey, jikanMatch)
    return jikanMatch
  }

  negativeCache.add(cacheKey)
  return null
}

export interface AniListAiringInfo {
  status: string | null
  season: string | null
  seasonYear: number | null
  episodes: number | null
  nextAiringEpisode: {
    episode: number
    airingAt: number
    timeUntilAiring: number
  } | null
}

const AIRING_CACHE_TTL_MS = 10 * 60 * 1000
const airingCache = new Map<string, { data: AniListAiringInfo | null; expiresAt: number }>()

/** Format remaining seconds into a compact countdown string (e.g. "2d 5h", "4h 12m"). */
export function formatCountdown(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 60) return 'Airing soon'
  const days = Math.floor(seconds / 86400)
  const hours = Math.floor((seconds % 86400) / 3600)
  const mins = Math.floor((seconds % 3600) / 60)

  if (days > 0) return hours > 0 ? `${days}d ${hours}h` : `${days}d`
  if (hours > 0) return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`
  return `${mins}m`
}

/**
 * Fetch live anime airing schedule & next-episode countdown from AniList GraphQL.
 * Uses a 10-minute in-memory cache and fails silently so UI falls back to TMDB dates.
 */
export async function fetchAniListAiringInfo(
  mapping: MappedAnimeIds,
  signal?: AbortSignal,
): Promise<AniListAiringInfo | null> {
  const key = `${mapping.source}:${mapping.id}`
  const cached = airingCache.get(key)
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data
  }

  const variableDecl = mapping.anilistId ? '$id: Int' : '$idMal: Int'
  const mediaArg = mapping.anilistId ? 'id: $id' : 'idMal: $idMal'
  const variables = mapping.anilistId ? { id: mapping.anilistId } : { idMal: mapping.id }

  const query = `
    query (${variableDecl}) {
      Media(${mediaArg}, type: ANIME) {
        status
        season
        seasonYear
        episodes
        nextAiringEpisode {
          episode
          airingAt
          timeUntilAiring
        }
      }
    }
  `

  try {
    const res = await fetch('https://graphql.anilist.co', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({ query, variables }),
      signal,
    })
    if (!res.ok) return null

    const json = (await res.json()) as {
      data?: { Media?: AniListAiringInfo | null }
    }
    const info = json.data?.Media ?? null
    airingCache.set(key, {
      data: info,
      expiresAt: Date.now() + AIRING_CACHE_TTL_MS,
    })
    return info
  } catch {
    return null
  }
}
