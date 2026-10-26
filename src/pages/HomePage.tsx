import { useState, useEffect } from 'react'
import HeroSection from '@/components/hero/HeroSection'
import ContentRow from '@/components/carousel/ContentRow'
import { HeroSkeleton, ContentRowSkeleton } from '@/components/feedback/Skeletons'
import SpiderWebCorners from '@/components/common/SpiderWebCorners'
import { getTrendingMovies, getPopularMovies, getTopRatedMovies, getNowPlayingMovies } from '@/services/movies/movieService'
import { getTrendingTVShows, getPopularTVShows } from '@/services/tv/tvService'
import type { Movie } from '@/types/movie'
import type { TVShow } from '@/types/tv'

interface HomeData {
  trendingMovies: Movie[]
  popularMovies: Movie[]
  topRatedMovies: Movie[]
  nowPlaying: Movie[]
  trendingTV: TVShow[]
  popularTV: TVShow[]
}

export default function HomePage() {
  const [data, setData] = useState<HomeData | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Ensure clean body state if halloween.js previously added elements
  useEffect(() => {
    document.body.classList.remove(
      'halloween',
      'halloween-screen-left-top',
      'halloween-screen-right-top',
      'halloween-screen-left-bottom',
      'halloween-screen-right-bottom'
    )
    document.querySelectorAll('.halloween-page-layer, #halloween-styles').forEach(el => el.remove())
  }, [])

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
        ] = await Promise.all([
          getTrendingMovies('week'),
          getPopularMovies(),
          getTopRatedMovies(),
          getNowPlayingMovies(),
          getTrendingTVShows('week'),
          getPopularTVShows(),
        ])

        if (!cancelled) {
          setData({
            trendingMovies: trendingMoviesRes.results,
            popularMovies: popularMoviesRes.results,
            topRatedMovies: topRatedMoviesRes.results,
            nowPlaying: nowPlayingRes.results,
            trendingTV: trendingTVRes.results,
            popularTV: popularTVRes.results,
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
    return () => { cancelled = true }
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
      {/* Halloween Theme: Top-Left and Bottom-Right Webs */}
      <SpiderWebCorners />

      {/* Netflix Hero Billboard */}
      <HeroSection movies={data.trendingMovies} />

      {/* Netflix Rows Section */}
      <div className="relative z-20 -mt-8 sm:-mt-12 md:-mt-16 pb-24 space-y-8 sm:space-y-11 md:space-y-14">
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
