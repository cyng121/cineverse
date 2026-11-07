import { useState, useEffect } from 'react'
import HeroSection from '@/components/hero/HeroSection'
import ContentRow from '@/components/carousel/ContentRow'
import { HeroSkeleton, ContentRowSkeleton } from '@/components/feedback/Skeletons'
import {
  getTrendingMovies,
  getPopularMovies,
  getTopRatedMovies,
  getNowPlayingMovies,
  getHolidayMovies,
} from '@/services/movies/movieService'
import { getTrendingTVShows, getPopularTVShows } from '@/services/tv/tvService'
import useChristmasTheme from '@/hooks/useChristmasTheme'
import { useSEO } from '@/hooks/useSEO'
import type { Movie } from '@/types/movie'
import type { TVShow } from '@/types/tv'

interface HomeData {
  trendingMovies: Movie[]
  popularMovies: Movie[]
  topRatedMovies: Movie[]
  nowPlaying: Movie[]
  trendingTV: TVShow[]
  popularTV: TVShow[]
  holidayMovies: Movie[]
}

export default function HomePage() {
  useSEO({
    title: 'Cineverse – Watch Free Movies, TV Shows & Anime in HD',
    description: 'Stream trending movies, top-rated TV shows, and animated classics on Cineverse. Unlimited HD entertainment with trailers, cast details, and personalized watchlists.',
    keywords: 'movies online, free streaming, hd movies, binge tv shows, cineverse watch, movie streaming',
  })

  const { isChristmas } = useChristmasTheme()
  const [data, setData] = useState<HomeData | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    async function fetchAll() {
      try {
        const [
          trendingMoviesRes,
          popularMoviesRes,
          topRatedMoviesRes,
          nowPlayingRes,
          trendingTVRes,
          popularTVRes,
          holidayMoviesRes,
        ] = await Promise.all([
          getTrendingMovies('week'),
          getPopularMovies(),
          getTopRatedMovies(),
          getNowPlayingMovies(),
          getTrendingTVShows('week'),
          getPopularTVShows(),
          getHolidayMovies(),
        ])

        if (!cancelled) {
          setData({
            trendingMovies: trendingMoviesRes.results,
            popularMovies: popularMoviesRes.results,
            topRatedMovies: topRatedMoviesRes.results,
            nowPlaying: nowPlayingRes.results,
            trendingTV: trendingTVRes.results,
            popularTV: popularTVRes.results,
            holidayMovies: holidayMoviesRes.results,
          })
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load content')
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false)
        }
      }
    }

    fetchAll()
    return () => {
      cancelled = true
    }
  }, [])

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#141414]">
        <div className="text-center max-w-md px-6">
          <h2 className="text-2xl font-bold text-[#60A5FA] mb-2">Something went wrong</h2>
          <p className="text-[#808080] mb-6">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="px-6 py-2.5 rounded bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-semibold transition-colors cursor-pointer shadow-md"
          >
            Try Again
          </button>
        </div>
      </div>
    )
  }

  if (isLoading || !data) {
    return (
      <div className="bg-[#141414]">
        <HeroSkeleton />
        <ContentRowSkeleton />
        <ContentRowSkeleton />
        <ContentRowSkeleton />
      </div>
    )
  }

  return (
    <div className="bg-[#141414] overflow-x-hidden">
      {/* Netflix Hero Billboard */}
      <HeroSection movies={data.trendingMovies} />

      {/* Netflix Rows Section */}
      <div className="relative z-20 -mt-8 sm:-mt-12 md:-mt-16 pb-24 space-y-8 sm:space-y-11 md:space-y-14">
        {/* Curated Christmas / Holiday Row (Only visible when Holiday Mode is active) */}
        {isChristmas && data.holidayMovies.length > 0 && (
          <ContentRow
            title="Holiday Classics & Winter Cinema"
            items={data.holidayMovies}
            mediaType="movie"
          />
        )}

        <ContentRow title="Trending Now" items={data.trendingMovies} mediaType="movie" />
        <ContentRow title="Now Playing in Theatres" items={data.nowPlaying} mediaType="movie" />
        <ContentRow title="Top Rated Movies" items={data.topRatedMovies} mediaType="movie" />
        <ContentRow title="Popular on Cineverse" items={data.popularMovies} mediaType="movie" />
        <ContentRow title="Trending TV Shows" items={data.trendingTV} mediaType="tv" />
        <ContentRow title="Popular TV Shows" items={data.popularTV} mediaType="tv" />
      </div>
    </div>
  )
}
