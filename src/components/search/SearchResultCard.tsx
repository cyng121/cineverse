import { memo, useRef } from 'react'
import { Link } from 'react-router-dom'

import { tmdbImage, handleImageError } from '@/services/api/client'
import type { SearchMediaItem } from '@/types/search'
import type { MediaItem } from '@/components/carousel/ExpandedPreviewCard'

interface SearchResultCardProps {
  item: SearchMediaItem
  onHover?: (item: MediaItem, mediaType: 'movie' | 'tv', rect: DOMRect) => void
  onLeave?: () => void
}

function SearchResultCard({
  item,
  onHover,
  onLeave,
}: SearchResultCardProps) {
  const cardRef = useRef<HTMLAnchorElement>(null)

  const detailPath = item.media_type === 'movie' ? `/movies/${item.id}` : `/tv/${item.id}`
  const year = item.release_date ? new Date(item.release_date).getFullYear() : null


  const toMediaItem = (): MediaItem => {
    if (item.media_type === 'movie') {
      return {
        id: item.id,
        title: item.title,
        overview: item.overview,
        poster_path: item.poster_path,
        backdrop_path: item.backdrop_path,
        release_date: item.release_date,
        vote_average: item.vote_average,
        vote_count: item.vote_count,
        genre_ids: item.genre_ids,
        adult: item.adult ?? false,
        original_language: item.original_language,
        popularity: item.popularity,
      }
    }
    return {
      id: item.id,
      name: item.title,
      overview: item.overview,
      poster_path: item.poster_path,
      backdrop_path: item.backdrop_path,
      first_air_date: item.release_date,
      vote_average: item.vote_average,
      vote_count: item.vote_count,
      genre_ids: item.genre_ids,
      original_language: item.original_language,
      popularity: item.popularity,
    }
  }

  const handleMouseEnter = () => {
    if (onHover && cardRef.current) {
      onHover(toMediaItem(), item.media_type, cardRef.current.getBoundingClientRect())
    }
  }

  const handleMouseLeave = () => {
    onLeave?.()
  }

  return (
    <Link
      ref={cardRef}
      to={detailPath}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      style={{ contentVisibility: 'auto', containIntrinsicSize: '200px 320px' }}
      className="group relative flex flex-col justify-between w-full select-none cursor-pointer focus:outline-none"
    >
      {/* Poster Image Container */}
      <div className="aspect-[2/3] w-full overflow-hidden rounded-lg bg-[#1f1f1f] relative shadow-lg shadow-black/50 border border-white/5 transition-all duration-300 group-hover:border-white/20">
        {item.poster_path ? (
          <img
            src={tmdbImage(item.poster_path, 'w342')}
            alt={item.title}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={handleImageError}
            className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center bg-[#242424] text-white/50">
            <span className="text-xs font-semibold line-clamp-3">{item.title}</span>
            <span className="text-[10px] text-white/30 mt-2">No Poster</span>
          </div>
        )}





        {/* Border accent highlight on hover */}
        <div
          className="pointer-events-none absolute inset-0 rounded-lg border-2 border-white/60 opacity-0 group-hover:opacity-100 transition-opacity duration-300 z-20"
          aria-hidden="true"
        />
      </div>

      {/* Info bottom text */}
      <div className="mt-1.5 sm:mt-2.5 px-0.5">
        <h3 className="text-[11px] sm:text-xs md:text-sm font-semibold text-white/95 group-hover:text-white transition-colors truncate">
          {item.title}
        </h3>
        <div className="flex items-center justify-between mt-0.5 sm:mt-1 text-[10px] sm:text-[11px] text-[#808080]">
          <span>{year || '2026'}</span>
          <span className="capitalize text-white/40">{item.original_language?.toUpperCase() || 'EN'}</span>
        </div>
      </div>
    </Link>
  )
}

export default memo(SearchResultCard)