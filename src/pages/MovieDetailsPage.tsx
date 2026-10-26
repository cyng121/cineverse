import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { ArrowLeft, Film } from 'lucide-react'
import { getMovieDetails } from '@/services/movies/movieService'
import { DetailSkeleton } from '@/components/feedback/Skeletons'
import MediaDetailView from '@/components/media/MediaDetailView'
import type { MovieDetails } from '@/types/movie'

export default function MovieDetailsPage() {
  const { id } = useParams<{ id: string }>()
  const movieId = id ? parseInt(id, 10) : NaN

  const [movie, setMovie] = useState<MovieDetails | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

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
          if (data.title) {
            document.title = `${data.title} — Cineverse`
          }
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
