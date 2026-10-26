import { tmdbImage } from '@/services/api/client'
import type { CastMember } from '@/types/movie'

interface CastRowProps {
  cast: CastMember[]
}

export default function CastRow({ cast }: CastRowProps) {
  if (!cast || cast.length === 0) {
    return (
      <div className="py-6 text-sm text-[#808080]">
        No cast information available.
      </div>
    )
  }

  return (
    <div className="relative">
      <div className="flex gap-4 sm:gap-5 overflow-x-auto pb-4 scrollbar-hide pt-1">
        {cast.slice(0, 18).map((person) => {
          const profileUrl = person.profile_path
            ? tmdbImage(person.profile_path, 'w185')
            : null

          return (
            <div
              key={person.id}
              className="flex flex-col shrink-0 w-[110px] sm:w-[130px] group select-none"
            >
              {/* Photo Frame */}
              <div className="aspect-[3/4] w-full rounded-lg overflow-hidden bg-[#222222] border border-white/10 group-hover:border-white/30 transition-all duration-300 shadow-md">
                {profileUrl ? (
                  <img
                    src={profileUrl}
                    alt={person.name}
                    loading="lazy"
                    className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-neutral-800 to-neutral-900 text-white/40 text-xl font-bold">
                    {person.name.charAt(0)}
                  </div>
                )}
              </div>

              {/* Names */}
              <div className="mt-2 text-left">
                <p className="text-xs sm:text-sm font-semibold text-white/95 group-hover:text-white truncate">
                  {person.name}
                </p>
                <p className="text-[11px] sm:text-xs text-[#808080] truncate mt-0.5">
                  {person.character || 'Self'}
                </p>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
