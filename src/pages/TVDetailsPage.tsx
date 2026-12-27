import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { ArrowLeft, Tv } from 'lucide-react'
import { getTVShowDetails } from '@/services/tv/tvService'
import { DetailSkeleton } from '@/components/feedback/Skeletons'
import MediaDetailView from '@/components/media/MediaDetailView'
import { useSEO } from '@/hooks/useSEO'
import { selectBestBackdropPath } from '@/services/api/logoService'
import type { TVShowDetails } from '@/types/tv'

interface TVDetailsPageProps {
  isAnimeRoute?: boolean
}

export default function TVDetailsPage({ isAnimeRoute = false }: TVDetailsPageProps) {
  const { id } = useParams<{ id: string }>()
  const tvId = id ? parseInt(id, 10) : NaN

  const [tvShow, setTvShow] = useState<TVShowDetails | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const creatorName = tvShow?.created_by?.[0]?.name
  const castList = tvShow?.credits?.cast?.slice(0, 5).map((c) => c.name) || []
  const showYear = tvShow?.first_air_date ? ` (${tvShow.first_air_date.slice(0, 4)})` : ''
  const bestShowBackdrop = selectBestBackdropPath(tvShow?.images?.backdrops, tvShow?.backdrop_path)
  const showImage = bestShowBackdrop
    ? `https://image.tmdb.org/t/p/original${bestShowBackdrop}`
    : tvShow?.poster_path
      ? `https://image.tmdb.org/t/p/original${tvShow.poster_path}`
      : undefined

  const schemaJsonLd = tvShow
    ? [
        {
          '@context': 'https://schema.org',
          '@type': 'TVSeries',
          name: tvShow.name,
          description: tvShow.overview,
          image: showImage,
          startDate: tvShow.first_air_date,
          numberOfSeasons: tvShow.number_of_seasons,
          numberOfEpisodes: tvShow.number_of_episodes,
          genre: tvShow.genres?.map((g) => g.name) || [],
          ...(tvShow.vote_average
            ? {
                aggregateRating: {
                  '@type': 'AggregateRating',
                  ratingValue: tvShow.vote_average.toFixed(1),
                  bestRating: '10',
                  worstRating: '1',
                  ratingCount: tvShow.vote_count || 100,
                },
              }
            : {}),
          ...(creatorName
            ? {
                creator: {
                  '@type': 'Person',
                  name: creatorName,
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
              name: isAnimeRoute ? 'Anime' : 'TV Shows',
              item: isAnimeRoute ? 'https://anixtv.buzz/anime' : 'https://anixtv.buzz/tv',
            },
            {
              '@type': 'ListItem',
              position: 3,
              name: tvShow.name,
              item: typeof window !== 'undefined' ? window.location.href : '',
            },
          ],
        },
      ]
    : undefined

  useSEO({
    title: tvShow
      ? `${tvShow.name}${showYear} — Watch All Seasons Online | AnixTV`
      : 'Watch TV Series Online in HD | AnixTV',
    description:
      tvShow?.overview ||
      (tvShow?.name
        ? `Stream all seasons and episodes of ${tvShow.name} in HD on AnixTV. High-fidelity video streaming with episode guides and trailers.`
        : 'Watch full TV shows and series online in high definition on AnixTV.'),
    image: showImage,
    type: 'video.tv_show',
    keywords: tvShow
      ? `${tvShow.name}, watch ${tvShow.name} online, stream ${tvShow.name} free, all episodes, ${tvShow.genres?.map((g) => g.name).join(', ')}, anixtv series`
      : undefined,
    jsonLd: schemaJsonLd,
  })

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
            to={isAnimeRoute ? '/anime' : '/tv'}
            className="px-5 py-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-sm font-semibold transition-colors flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{isAnimeRoute ? 'Browse Anime' : 'Browse TV Shows'}</span>
          </Link>
        </div>
      </div>
    )
  }

  return <MediaDetailView mediaType="tv" data={tvShow} isAnime={isAnimeRoute} />
}
