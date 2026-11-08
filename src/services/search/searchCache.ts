// ──────────────────────────────────────────────────────────────
// Search Cache & Request Deduplicator
// Provides:
// 1. In-memory LRU-like cache with TTL (0ms instant response)
// 2. In-flight promise deduplication (never fire duplicate network requests)
// ──────────────────────────────────────────────────────────────

import type { PaginatedResponse } from '@/types/api'
import type { SearchMediaItem } from '@/types/search'

interface CacheEntry {
  data: PaginatedResponse<SearchMediaItem>
  timestamp: number
}

const DEFAULT_TTL_MS = 10 * 60 * 1000 // 10 minutes cache
const MAX_CACHE_ENTRIES = 120

class SearchCacheManager {
  private cache = new Map<string, CacheEntry>()
  private inFlight = new Map<string, Promise<PaginatedResponse<SearchMediaItem>>>()

  private createKey(mediaType: string, query: string, page: number, year?: number): string {
    return `${mediaType.toLowerCase()}:${query.trim().toLowerCase()}:${page}:${year || ''}`
  }

  /**
   * Get cached search results if valid and not expired.
   */
  get(mediaType: string, query: string, page: number, year?: number): PaginatedResponse<SearchMediaItem> | null {
    const key = this.createKey(mediaType, query, page, year)
    const entry = this.cache.get(key)
    if (!entry) return null

    if (Date.now() - entry.timestamp > DEFAULT_TTL_MS) {
      this.cache.delete(key)
      return null
    }

    return entry.data
  }

  /**
   * Store results in cache and evict oldest if capacity exceeded.
   */
  set(
    mediaType: string,
    query: string,
    page: number,
    data: PaginatedResponse<SearchMediaItem>,
    year?: number
  ): void {
    const key = this.createKey(mediaType, query, page, year)

    if (this.cache.size >= MAX_CACHE_ENTRIES) {
      // Evict oldest inserted key
      const oldestKey = this.cache.keys().next().value
      if (oldestKey) this.cache.delete(oldestKey)
    }

    this.cache.set(key, {
      data,
      timestamp: Date.now(),
    })
  }

  /**
   * Deduplicate in-flight network requests.
   * If a fetch for this exact query & page is already pending, return the existing promise.
   */
  async deduplicate(
    mediaType: string,
    query: string,
    page: number,
    year: number | undefined,
    fetchFn: () => Promise<PaginatedResponse<SearchMediaItem>>
  ): Promise<PaginatedResponse<SearchMediaItem>> {
    // 1. Check local cache first (0ms)
    const cached = this.get(mediaType, query, page, year)
    if (cached) {
      return cached
    }

    const key = this.createKey(mediaType, query, page, year)

    // 2. Reuse in-flight request if present
    const existing = this.inFlight.get(key)
    if (existing) {
      return existing
    }

    // 3. Execute new fetch and track in-flight promise
    const promise = fetchFn()
      .then((data) => {
        this.set(mediaType, query, page, data, year)
        return data
      })
      .finally(() => {
        this.inFlight.delete(key)
      })

    this.inFlight.set(key, promise)
    return promise
  }

  clear(): void {
    this.cache.clear()
    this.inFlight.clear()
  }
}

export const searchCache = new SearchCacheManager()
