import { Link } from 'react-router-dom'
import { Star } from 'lucide-react'
import { tmdbImage } from '@/services/api/client'
import HalloweenPumpkinLogo from '@/components/common/HalloweenPumpkinLogo'
import type { Movie } from '@/types/movie'
import type { TVShow } from '@/types/tv'

interface YouTubeUpNextListProps {
  mediaType: 'movie' | 'tv'
  items: (Movie | TVShow)[]
}

/**
 * YouTube-style "Up Next" sidebar list.
 * Displays 6 items in the initial view, with the remaining items in scroller mode.
 * Clean layout without enclosing card boxes or border boxes.
 * Simple, natural text colors.
 */
export default function YouTubeUpNextList({
  mediaType,
  items,
}: YouTubeUpNextListProps) {
  if (!items || items.length === 0) return null

  // Show up to 30 recommended titles in scroller mode
  const displayItems = items.slice(0, 30)

  return (
    <div className="w-full space-y-2.5 font-sans select-none">
      {/* Header — clean typography, no box */}
      <div className="flex items-center justify-between pb-2 border-b border-white/[0.08]">
        <div className="flex items-center gap-2">
          <h3 className="text-sm sm:text-base font-bold text-white tracking-tight">
            Up Next
          </h3>
          <HalloweenPumpkinLogo glowing className="w-5 h-5 sm:w-6 sm:h-6 shrink-0" />
        </div>
        <span className="text-[11px] text-white/50 font-medium">
          {displayItems.length} videos
        </span>
      </div>

      {/* Videos List — 6 visible at once, rest in scroller mode */}
      <div className="overflow-y-auto max-h-[495px] pr-1 space-y-1 custom-scrollbar">
        {displayItems.map((item) => {
          const itemTitle = 'title' in item ? item.title : item.name
          const releaseDate =
            'release_date' in item ? item.release_date : item.first_air_date
          const releaseYear = releaseDate
            ? new Date(releaseDate).getFullYear()
            : null
          const imgPath = item.backdrop_path || item.poster_path
          const thumb = imgPath ? tmdbImage(imgPath, 'w300') : null

          return (
            <Link
              key={item.id}
              to={`/watch/${mediaType}/${item.id}`}
              className="flex items-start gap-3 p-1.5 rounded-xl hover:bg-white/[0.05] transition-colors group active:scale-[0.99]"
            >
              {/* Thumbnail */}
              <div className="relative w-28 sm:w-32 aspect-video rounded-lg overflow-hidden bg-black/60 shrink-0">
                {thumb ? (
                  <img
                    src={thumb}
                    alt={itemTitle}
                    loading="lazy"
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-white/30 text-[10px]">
                    No Preview
                  </div>
                )}
              </div>

              {/* Info — simple text on hover, no red text */}
              <div className="flex-1 min-w-0 space-y-1">
                <h4 className="text-xs sm:text-sm font-semibold text-white/90 group-hover:text-white transition-colors truncate">
                  {itemTitle}
                </h4>

                <div className="flex items-center gap-2 text-[11px] text-white/50">
                  {item.vote_average > 0 && (
                    <span className="flex items-center gap-0.5 text-white/80 font-medium">
                      <Star className="w-3 h-3 fill-white/80 text-white/80" />
                      <span>{item.vote_average.toFixed(1)}</span>
                    </span>
                  )}
                  {releaseYear && <span>• {releaseYear}</span>}
                </div>
              </div>
            </Link>
          )
        })}
      </div>
    </div>
  )
}
