import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { ArrowLeft, Film } from 'lucide-react'
import { getMovieDetails } from '@/services/movies/movieService'
import { DetailSkeleton } from '@/components/feedback/Skeletons'
import MediaDetailView from '@/components/media/MediaDetailView'
import { useSEO } from '@/hooks/useSEO'
import { selectBestBackdropPath } from '@/services/api/logoService'
import type { MovieDetails } from '@/types/movie'

export default function MovieDetailsPage() {
  const { id } = useParams<{ id: string }>()
  const movieId = id ? parseInt(id, 10) : NaN

  const [movie, setMovie] = useState<MovieDetails | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Construct dynamic SEO metadata and Schema.org rich snippets
  const director = movie?.credits?.crew?.find((c) => c.job === 'Director')
  const castList = movie?.credits?.cast?.slice(0, 5).map((c) => c.name) || []
  const movieYear = movie?.release_date ? ` (${movie.release_date.slice(0, 4)})` : ''
  const bestMovieBackdrop = selectBestBackdropPath(movie?.images?.backdrops, movie?.backdrop_path)
  const movieImage = bestMovieBackdrop
    ? `https://image.tmdb.org/t/p/original${bestMovieBackdrop}`
    : movie?.poster_path
      ? `https://image.tmdb.org/t/p/original${movie.poster_path}`
      : undefined

  const schemaJsonLd = movie
    ? [
        {
          '@context': 'https://schema.org',
          '@type': 'Movie',
          name: movie.title,
          description: movie.overview,
          image: movieImage,
          dateCreated: movie.release_date,
          genre: movie.genres?.map((g) => g.name) || [],
          ...(movie.vote_average
            ? {
                aggregateRating: {
                  '@type': 'AggregateRating',
                  ratingValue: movie.vote_average.toFixed(1),
                  bestRating: '10',
                  worstRating: '1',
                  ratingCount: movie.vote_count || 100,
                },
              }
            : {}),
          ...(director
            ? {
                director: {
                  '@type': 'Person',
                  name: director.name,
                },
              }
            : {}),
          ...(castList.length > 0
            ? {
                actor: castList.map((name) => ({
                  '@type': 'Person',
                  name,
                })),
              }
            : {}),
        },
        {
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            {
              '@type': 'ListItem',
              position: 1,
              name: 'Home',
              item: 'https://anixtv.buzz/',
            },
            {
              '@type': 'ListItem',
              position: 2,
              name: 'Movies',
              item: 'https://anixtv.buzz/movies',
            },
            {
              '@type': 'ListItem',
              position: 3,
              name: movie.title,
              item: typeof window !== 'undefined' ? window.location.href : '',
            },
          ],
        },
      ]
    : undefined

  useSEO({
    title: movie
      ? `${movie.title}${movieYear} — Watch Free Online | AnixTV`
      : 'Watch Movie Online in HD | AnixTV',
    description:
      movie?.overview ||
      (movie?.title
        ? `Stream ${movie.title} in HD on AnixTV. Watch trailers, check cast, and track in your watchlist.`
        : 'Watch full movies online in high definition on AnixTV.'),
    image: movieImage,
    type: 'video.movie',
    keywords: movie
      ? `${movie.title}, watch ${movie.title} online, stream ${movie.title} hd, ${movie.genres?.map((g) => g.name).join(', ')}, anixtv movies`
      : undefined,
    jsonLd: schemaJsonLd,
  })

  useEffect(() => {
    // Scroll to top on id change
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })

    if (isNaN(movieId)) {
      setError('Invalid Movie ID')
      setIsLoading(false)
      return
    }

    let cancelled = false
    setIsLoading(true)
    setError(null)

    getMovieDetails(movieId)
      .then((data) => {
        if (!cancelled) {
          setMovie(data)
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load movie details')
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false)
        }
      })

    return () => {
      cancelled = true
    }
  }, [movieId])

  if (isLoading) {
    return <DetailSkeleton />
  }

  if (error || !movie) {
    return (
      <div className="min-h-screen bg-[#141414] flex flex-col items-center justify-center p-6 text-center">
        <div className="w-16 h-16 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-[#E50914] mb-4">
          <Film className="w-8 h-8" />
        </div>
        <h2 className="text-2xl font-bold text-white mb-2">Movie Not Found</h2>
        <p className="text-sm text-[#808080] max-w-md mb-6">
          {error || "We couldn't retrieve the details for this title."}
        </p>
        <div className="flex gap-4">
          <button
            onClick={() => window.location.reload()}
            className="px-5 py-2.5 rounded-lg bg-[#2563EB] hover:bg-[#1d4ed8] text-white text-sm font-semibold transition-colors cursor-pointer shadow-lg"
          >
            Try Again
          </button>
          <Link
            to="/movies"
            className="px-5 py-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-sm font-semibold transition-colors flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Browse Movies</span>
          </Link>
        </div>
      </div>
    )
  }

  return <MediaDetailView mediaType="movie" data={movie} />
}
