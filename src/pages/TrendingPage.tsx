import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { LayoutGrid, CalendarClock, Ticket, TrendingUp, Flame } from 'lucide-react'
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
import {
  getAiringThisWeekAnime,
  getNewReleasingAnime,
  getUpcomingAnime,
  getUpcomingAnimeMovies,
} from '@/services/anime/animeService'
import { useSEO } from '@/hooks/useSEO'
import type { Movie } from '@/types/movie'
import type { TVShow } from '@/types/tv'

const FILTER_TABS = [
  { id: 'all', label: 'All', icon: LayoutGrid },
  { id: 'anime', label: 'Anime', icon: Flame },
  { id: 'upcoming', label: 'Upcoming', icon: CalendarClock },
  { id: 'now_playing', label: 'In Theaters', icon: Ticket },
  { id: 'trending_today', label: 'Trending', icon: TrendingUp },
]

interface TrendingData {
  trendingMoviesDay: Movie[]
  trendingTVDay: TVShow[]
  upcomingMovies: Movie[]
  nowPlayingMovies: Movie[]
  airingTodayTV: TVShow[]
  airingThisWeekAnime: TVShow[]
  newReleasingAnime: TVShow[]
  upcomingAnime: TVShow[]
  upcomingAnimeMovies: Movie[]
}

export default function TrendingPage() {
  useSEO({
    title: 'Trending Movies & Shows Today — New & Popular Releases | AnixTV',
    description:
      'Check what is trending today in cinema and television. Discover upcoming theatrical movies, new episodes airing today, and the hottest global hits on AnixTV.',
    keywords:
      'trending movies, trending tv shows, new movies today, box office hits, coming soon movies, anixtv trending',
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: 'Trending Releases – AnixTV',
      description: 'Discover trending movies, upcoming films, and popular TV series today.',
      url: 'https://anixtv.buzz/trending',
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
          airingAnimeRes,
          newAnimeRes,
          upcomingAnimeRes,
          upcomingAnimeMoviesRes,
        ] = await Promise.all([
          getTrendingMovies('day'),
          getTrendingTVShows('day'),
          getUpcomingMovies(),
          getNowPlayingMovies(),
          getAiringTodayTVShows(),
          getAiringThisWeekAnime(),
          getNewReleasingAnime(),
          getUpcomingAnime(),
          getUpcomingAnimeMovies(),
        ])

        if (!cancelled) {
          setData({
            trendingMoviesDay: trendingMoviesRes.results,
            trendingTVDay: trendingTVRes.results,
            upcomingMovies: upcomingRes.results,
            nowPlayingMovies: nowPlayingRes.results,
            airingTodayTV: airingTodayRes.results,
            airingThisWeekAnime: airingAnimeRes.results,
            newReleasingAnime: newAnimeRes.results,
            upcomingAnime: upcomingAnimeRes.results,
            upcomingAnimeMovies: upcomingAnimeMoviesRes.results,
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
          <h2 className="text-2xl font-bold text-white mb-2">Unable to Load Schedule</h2>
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
      {/* ─── Filter Tabs (Clean Text + Icons, Sliding Underline) ─── */}
      <div className="px-4 sm:px-8 md:px-12 lg:px-16 xl:px-24 mb-6 sm:mb-8">
        <div className="flex items-center gap-6 sm:gap-8 overflow-x-auto border-b border-white/[0.08] scrollbar-hide select-none">
          {FILTER_TABS.map(({ id, label, icon: Icon }) => {
            const isSelected = activeTab === id
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`group relative shrink-0 pb-3 inline-flex items-center gap-2 text-sm whitespace-nowrap transition-colors duration-200 cursor-pointer ${
                  isSelected
                    ? 'text-white font-semibold'
                    : 'text-white/60 hover:text-white font-normal'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 transition-colors duration-200 ${
                    isSelected ? 'text-[#E50914]' : 'text-white/50 group-hover:text-white'
                  }`}
                />
                <span>{label}</span>
                {isSelected && (
                  <motion.span
                    layoutId="trending-tab-indicator"
                    transition={{ type: 'spring', stiffness: 420, damping: 34, mass: 0.7 }}
                    className="absolute left-0 right-0 bottom-0 h-[2px] rounded-full bg-[#E50914]"
                  />
                )}
              </button>
            )
          })}
        </div>
      </div>

      {/* ─── Content Rows: Matching Reference Layout with 'See All >' ─── */}
      <div className="relative z-10 flex flex-col gap-10 sm:gap-14 md:gap-16">
        {activeTab === 'anime' && (
          <>
            {data.airingThisWeekAnime.length > 0 && (
              <ContentRow
                title="Airing This Week"
                items={data.airingThisWeekAnime}
                mediaType="tv"
                isAnime={true}
              />
            )}
            {data.newReleasingAnime.length > 0 && (
              <ContentRow
                title="New Releasing Anime"
                items={data.newReleasingAnime}
                mediaType="tv"
                isAnime={true}
              />
            )}
            {data.upcomingAnime.length > 0 && (
              <ContentRow
                title="Upcoming Anime Series"
                items={data.upcomingAnime}
                mediaType="tv"
                isAnime={true}
              />
            )}
            {data.upcomingAnimeMovies.length > 0 && (
              <ContentRow
                title="Upcoming Anime Movies"
                items={data.upcomingAnimeMovies}
                mediaType="movie"
                isAnime={true}
              />
            )}
          </>
        )}

        {activeTab === 'upcoming' && (
          <>
            <ContentRow
              title="Worth The Wait — Coming Soon"
              items={data.upcomingMovies}
              mediaType="movie"
            />
            {data.upcomingAnime.length > 0 && (
              <ContentRow
                title="Upcoming Anime Series"
                items={data.upcomingAnime}
                mediaType="tv"
                isAnime={true}
              />
            )}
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
            {data.airingThisWeekAnime.length > 0 && (
              <ContentRow
                title="Anime Airing This Week"
                items={data.airingThisWeekAnime}
                mediaType="tv"
                isAnime={true}
              />
            )}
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
