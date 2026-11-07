// ──────────────────────────────────────────────────────────────
// Automated Tests for Cineverse Watch History Deduplication
// ──────────────────────────────────────────────────────────────

import { readFileSync } from 'fs'
import { join } from 'path'
import {
  getHistoryKey,
  deduplicateHistory,
} from '../src/services/database/historyService.ts'

const testResults = []

function assert(description, condition, details = '') {
  if (condition) {
    testResults.push({ description, status: 'PASSED', details })
    console.log(`✅ [PASSED] ${description}`)
  } else {
    testResults.push({ description, status: 'FAILED', details })
    console.error(`❌ [FAILED] ${description}: ${details}`)
  }
}

console.log('──────────────────────────────────────────────────────────────')
console.log('RUNNING WATCH HISTORY DEDUPLICATION & RESUME TESTS')
console.log('──────────────────────────────────────────────────────────────\n')

// ─── TEST 1: Unique History Key Generation ───
assert(
  'KEY 1: Movie produces canonical movie_ID key',
  getHistoryKey(550, 'movie') === 'movie_550',
  'Expected movie_550'
)

assert(
  'KEY 2: TV Episode produces tv_ID_s{S}_e{E} key',
  getHistoryKey(1399, 'tv', 1, 1) === 'tv_1399_s1_e1',
  'Expected tv_1399_s1_e1'
)

assert(
  'KEY 3: Different episode produces distinct key',
  getHistoryKey(1399, 'tv', 1, 2) === 'tv_1399_s1_e2' &&
  getHistoryKey(1399, 'tv', 1, 2) !== getHistoryKey(1399, 'tv', 1, 1),
  'Episodes 1 and 2 must have distinct keys'
)

// ─── TEST 2: Multiple Watches of Same Movie -> Single Entry Updated ───
const movieWatches = [
  {
    id: 550,
    mediaType: 'movie',
    title: 'Fight Club',
    poster_path: '/poster.jpg',
    backdrop_path: '/backdrop.jpg',
    vote_average: 8.4,
    watchedAt: 1000,
    last_watched_at: new Date(1000).toISOString(),
    progress: 120,
    duration: 7200,
  },
  {
    id: 550,
    mediaType: 'movie',
    title: 'Fight Club',
    poster_path: '/poster.jpg',
    backdrop_path: '/backdrop.jpg',
    vote_average: 8.4,
    watchedAt: 2000,
    last_watched_at: new Date(2000).toISOString(),
    progress: 300,
    duration: 7200,
  },
  {
    id: 550,
    mediaType: 'movie',
    title: 'Fight Club',
    poster_path: '/poster.jpg',
    backdrop_path: '/backdrop.jpg',
    vote_average: 8.4,
    watchedAt: 3000,
    last_watched_at: new Date(3000).toISOString(),
    progress: 450,
    duration: 7200,
  },
]

const dedupedMovies = deduplicateHistory(movieWatches)

assert(
  'DEDUP 1: Watching same movie 3 times produces exactly 1 entry',
  dedupedMovies.length === 1,
  `Expected length 1, got ${dedupedMovies.length}`
)

assert(
  'DEDUP 2: Latest watch timestamp is preserved on movie update',
  dedupedMovies[0].watchedAt === 3000,
  `Expected watchedAt 3000, got ${dedupedMovies[0].watchedAt}`
)

assert(
  'DEDUP 3: Latest playback progress is preserved on movie update',
  dedupedMovies[0].progress === 450,
  `Expected progress 450, got ${dedupedMovies[0].progress}`
)

// ─── TEST 3: Multiple Watches of Same TV Episode -> Single Entry Updated ───
const episodeWatches = [
  {
    id: 1399,
    mediaType: 'tv',
    title: 'Game of Thrones',
    poster_path: '/got.jpg',
    backdrop_path: '/got_bg.jpg',
    vote_average: 9.0,
    season: 1,
    episode: 1,
    watchedAt: 5000,
    progress: 600,
    duration: 3600,
  },
  {
    id: 1399,
    mediaType: 'tv',
    title: 'Game of Thrones',
    poster_path: '/got.jpg',
    backdrop_path: '/got_bg.jpg',
    vote_average: 9.0,
    season: 1,
    episode: 1,
    watchedAt: 8000,
    progress: 1800,
    duration: 3600,
  },
]

const dedupedEpisodes = deduplicateHistory(episodeWatches)

assert(
  'DEDUP 4: Watching same TV episode multiple times produces exactly 1 entry',
  dedupedEpisodes.length === 1,
  `Expected length 1, got ${dedupedEpisodes.length}`
)

assert(
  'DEDUP 5: TV Episode updates watched timestamp to latest visit',
  dedupedEpisodes[0].watchedAt === 8000,
  `Expected watchedAt 8000, got ${dedupedEpisodes[0].watchedAt}`
)

// ─── TEST 4: Distinct Episodes Remain Separate Entries ───
const multiEpisodes = [
  {
    id: 1399,
    mediaType: 'tv',
    title: 'Game of Thrones',
    poster_path: '/got.jpg',
    backdrop_path: '/got_bg.jpg',
    vote_average: 9.0,
    season: 1,
    episode: 1,
    watchedAt: 8000,
    progress: 1800,
  },
  {
    id: 1399,
    mediaType: 'tv',
    title: 'Game of Thrones',
    poster_path: '/got.jpg',
    backdrop_path: '/got_bg.jpg',
    vote_average: 9.0,
    season: 1,
    episode: 2,
    watchedAt: 9000,
    progress: 200,
  },
  // Repeat watch of Episode 1 later
  {
    id: 1399,
    mediaType: 'tv',
    title: 'Game of Thrones',
    poster_path: '/got.jpg',
    backdrop_path: '/got_bg.jpg',
    vote_average: 9.0,
    season: 1,
    episode: 1,
    watchedAt: 12000,
    progress: 2400,
  },
]

const dedupedMulti = deduplicateHistory(multiEpisodes)

assert(
  'DEDUP 6: Distinct episodes remain separate entries (Episode 1 and Episode 2)',
  dedupedMulti.length === 2,
  `Expected 2 entries (Ep1 & Ep2), got ${dedupedMulti.length}`
)

assert(
  'DEDUP 7: Re-watching Episode 1 moves it to top position ahead of Episode 2',
  dedupedMulti[0].episode === 1 && dedupedMulti[0].watchedAt === 12000,
  'Episode 1 should be most recent'
)

// ─── TEST 5: SQL Migration Verification ───
const sqlContent = readFileSync(join(process.cwd(), 'supabase/migrations/004_watch_history_unique_dedup.sql'), 'utf-8')

assert(
  'SQL 1: Migration defines unique_user_history_key constraint',
  sqlContent.includes('CONSTRAINT unique_user_history_key UNIQUE (user_id, history_key)'),
  'Unique constraint on (user_id, history_key) must be present'
)

assert(
  'SQL 2: Migration backfills history_key for existing rows',
  sqlContent.includes("WHEN media_type = 'movie' THEN 'movie_' || media_id::TEXT") &&
  sqlContent.includes("ELSE 'tv_' || media_id::TEXT"),
  'Backfill SQL must properly distinguish movies and TV episodes'
)

assert(
  'SQL 3: Migration removes pre-existing duplicates in Supabase',
  sqlContent.includes('DELETE FROM public.watch_history a') &&
  sqlContent.includes('a.history_key = b.history_key'),
  'Deduplication query must clean existing duplicate rows'
)

console.log('\n──────────────────────────────────────────────────────────────')
const totalPassed = testResults.filter((r) => r.status === 'PASSED').length
const totalFailed = testResults.filter((r) => r.status === 'FAILED').length
console.log(`TOTAL TESTS: ${testResults.length} | PASSED: ${totalPassed} | FAILED: ${totalFailed}`)
console.log('──────────────────────────────────────────────────────────────')

if (totalFailed > 0) {
  process.exit(1)
}
