import { useState, useEffect } from 'react'
import ContentRow from '@/components/carousel/ContentRow'
import { ContentRowSkeleton } from '@/components/feedback/Skeletons'
import {
  getTrendingMovies,
  getUpcomingMovies,
  getNowPlayingMovies,
} from '@/services/movies/movieService'
import {
  getTrendingTVShows,
  getAiringTodayTVShows,
} from '@/services/tv/tvService'
import { useSEO } from '@/hooks/useSEO'
import type { Movie } from '@/types/movie'
import type { TVShow } from '@/types/tv'

const FILTER_TABS = [
  { id: 'all', label: 'All New & Upcoming' },
  { id: 'upcoming', label: 'Coming Soon' },
  { id: 'now_playing', label: 'In Cinemas Now' },
  { id: 'trending_today', label: 'Trending Today' },
]

interface TrendingData {
  trendingMoviesDay: Movie[]
  trendingTVDay: TVShow[]
  upcomingMovies: Movie[]
  nowPlayingMovies: Movie[]
  airingTodayTV: TVShow[]
}

export default function TrendingPage() {
  useSEO({
    title: 'Trending Movies & Shows Today — New & Popular Releases | Cineverse',
    description:
      'Check what is trending today in cinema and television. Discover upcoming theatrical movies, new episodes airing today, and the hottest global hits on Cineverse.',
    keywords:
      'trending movies, trending tv shows, new movies today, box office hits, coming soon movies, cineverse trending',
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: 'Trending Releases – Cineverse',
      description: 'Discover trending movies, upcoming films, and popular TV series today.',
      url: 'https://cineverse.hiotaku.in/trending',
    },
  })

  const [data, setData] = useState<TrendingData | null>(null)
  const [activeTab, setActiveTab] = useState<string>('all')
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    async function fetchTrendingData() {
      try {
        setIsLoading(true)
        setError(null)
        const [
          trendingMoviesRes,
          trendingTVRes,
          upcomingRes,
          nowPlayingRes,
          airingTodayRes,
        ] = await Promise.all([
          getTrendingMovies('day'),
          getTrendingTVShows('day'),
          getUpcomingMovies(),
          getNowPlayingMovies(),
          getAiringTodayTVShows(),
        ])

        if (!cancelled) {
          setData({
            trendingMoviesDay: trendingMoviesRes.results,
            trendingTVDay: trendingTVRes.results,
            upcomingMovies: upcomingRes.results,
            nowPlayingMovies: nowPlayingRes.results,
            airingTodayTV: airingTodayRes.results,
          })
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load upcoming content')
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false)
        }
      }
    }

    fetchTrendingData()
    return () => {
      cancelled = true
    }
  }, [])

  if (isLoading) {
    return (
      <main className="min-h-screen bg-[#141414] pt-20 sm:pt-24 md:pt-28 pb-24 px-4 sm:px-8 md:px-12 lg:px-16 xl:px-24">
        <div className="h-10 w-48 bg-white/5 rounded-md animate-pulse mb-8" />
        <div className="flex flex-col gap-10 sm:gap-14">
          <ContentRowSkeleton />
          <ContentRowSkeleton />
          <ContentRowSkeleton />
        </div>
      </main>
    )
  }

  if (error || !data) {
    return (
      <main className="min-h-screen bg-[#141414] flex flex-col items-center justify-center px-4 text-center">
        <div className="max-w-md p-8 rounded-xl bg-white/[0.03] border border-white/10 shadow-2xl backdrop-blur-md">
          <h2 className="text-2xl font-bold text-white mb-2">Unable to Load New & Upcoming</h2>
          <p className="text-sm text-neutral-400 mb-6">{error || 'Something went wrong.'}</p>
          <button
            onClick={() => window.location.reload()}
            className="px-6 py-2.5 rounded bg-gradient-to-r from-[#FF334B] to-[#E50914] text-white font-semibold transition-transform hover:scale-105 active:scale-95 cursor-pointer shadow-lg shadow-red-900/30"
          >
            Try Again
          </button>
        </div>
      </main>
    )
  }

  return (
    <main className="min-h-screen bg-[#141414] pt-20 sm:pt-24 md:pt-28 pb-24">
      {/* ─── Compact Filter Tabs (Clean, No Bulky Subtitle) ─── */}
      <div className="px-3 sm:px-8 md:px-12 lg:px-16 xl:px-24 mb-5 sm:mb-8">
        <div className="flex items-center gap-2 sm:gap-3 overflow-x-auto py-2 sm:py-2.5 px-0.5 sm:px-1 -my-2.5 scrollbar-hide select-none">
          {FILTER_TABS.map((tab) => {
            const isSelected = activeTab === tab.id
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`shrink-0 px-3.5 sm:px-5 py-1.5 sm:py-2.5 rounded-full text-xs sm:text-sm font-medium tracking-wide whitespace-nowrap transition-all duration-200 cursor-pointer active:scale-95 ${
                  isSelected
                    ? 'bg-white text-black font-semibold shadow-md shadow-white/10 ring-1 ring-white/20'
                    : 'bg-white/10 text-white/80 hover:text-white hover:bg-white/15 backdrop-blur-md border border-white/10 hover:border-white/20'
                }`}
              >
                {tab.label}
              </button>
            )
          })}
        </div>
      </div>

      {/* ─── Content Rows: Matching Reference Layout with 'See All >' ─── */}
      <div className="relative z-10 flex flex-col gap-10 sm:gap-14 md:gap-16">
        {activeTab === 'upcoming' && (
          <>
            <ContentRow
              title="Worth The Wait — Coming Soon"
              items={data.upcomingMovies}
              mediaType="movie"
            />
            <ContentRow
              title="In Cinemas Now"
              items={data.nowPlayingMovies}
              mediaType="movie"
            />
          </>
        )}

        {activeTab === 'now_playing' && (
          <>
            <ContentRow
              title="Now Playing in Theaters"
              items={data.nowPlayingMovies}
              mediaType="movie"
            />
            <ContentRow
              title="Coming Soon to Theaters"
              items={data.upcomingMovies}
              mediaType="movie"
            />
          </>
        )}

        {activeTab === 'trending_today' && (
          <>
            <ContentRow
              title="Today's Trending Movies"
              items={data.trendingMoviesDay}
              mediaType="movie"
            />
            <ContentRow
              title="Today's Trending Series"
              items={data.trendingTVDay}
              mediaType="tv"
            />
          </>
        )}

        {activeTab === 'all' && (
          <>
            <ContentRow
              title="Today's Trending Movies"
              items={data.trendingMoviesDay}
              mediaType="movie"
            />
            <ContentRow
              title="Today's Trending Series"
              items={data.trendingTVDay}
              mediaType="tv"
            />
            <ContentRow
              title="Worth The Wait — Upcoming Releases"
              items={data.upcomingMovies}
              mediaType="movie"
            />
            <ContentRow
              title="Now Playing in Theaters"
              items={data.nowPlayingMovies}
              mediaType="movie"
            />
            <ContentRow
              title="New Episodes Airing Today"
              items={data.airingTodayTV}
              mediaType="tv"
            />
          </>
        )}
      </div>
    </main>
  )
}
