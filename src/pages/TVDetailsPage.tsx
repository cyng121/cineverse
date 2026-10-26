import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { ArrowLeft, Tv } from 'lucide-react'
import { getTVShowDetails } from '@/services/tv/tvService'
import { DetailSkeleton } from '@/components/feedback/Skeletons'
import MediaDetailView from '@/components/media/MediaDetailView'
import type { TVShowDetails } from '@/types/tv'

export default function TVDetailsPage() {
  const { id } = useParams<{ id: string }>()
  const tvId = id ? parseInt(id, 10) : NaN

  const [tvShow, setTvShow] = useState<TVShowDetails | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    // Scroll to top on id change
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })

    if (isNaN(tvId)) {
      setError('Invalid TV Show ID')
      setIsLoading(false)
      return
    }

    let cancelled = false
    setIsLoading(true)
    setError(null)

    getTVShowDetails(tvId)
      .then((data) => {
        if (!cancelled) {
          setTvShow(data)
          if (data.name) {
            document.title = `${data.name} — Cineverse`
          }
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load series details')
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
  }, [tvId])

  if (isLoading) {
    return <DetailSkeleton />
  }

  if (error || !tvShow) {
    return (
      <div className="min-h-screen bg-[#141414] flex flex-col items-center justify-center p-6 text-center">
        <div className="w-16 h-16 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-[#2563EB] mb-4">
          <Tv className="w-8 h-8" />
        </div>
        <h2 className="text-2xl font-bold text-white mb-2">Series Not Found</h2>
        <p className="text-sm text-[#808080] max-w-md mb-6">
          {error || "We couldn't retrieve the details for this series."}
        </p>
        <div className="flex gap-4">
          <button
            onClick={() => window.location.reload()}
            className="px-5 py-2.5 rounded-lg bg-[#2563EB] hover:bg-[#1d4ed8] text-white text-sm font-semibold transition-colors cursor-pointer shadow-lg"
          >
            Try Again
          </button>
          <Link
            to="/tv"
            className="px-5 py-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-sm font-semibold transition-colors flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Browse TV Shows</span>
          </Link>
        </div>
      </div>
    )
  }

  return <MediaDetailView mediaType="tv" data={tvShow} />
}
