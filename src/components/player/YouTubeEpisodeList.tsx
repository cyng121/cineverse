import { useState } from 'react'
import { ChevronDown, Play, Clock } from 'lucide-react'
import { tmdbImage } from '@/services/api/client'
import HalloweenPumpkinLogo from '@/components/common/HalloweenPumpkinLogo'
import type { Season, Episode } from '@/types/tv'

interface YouTubeEpisodeListProps {
  currentSeasonNumber: number
  currentEpisodeNumber: number
  seasons: Season[]
  episodes: Episode[]
  onSelectEpisode: (season: number, episode: number) => void
  onSelectSeason: (season: number) => void
  isLoadingSeason?: boolean
  backdropFallback: string | null
}

/**
 * YouTube-style TV Episodes Playlist Sidebar.
 * Clean layout without enclosing card boxes or border boxes.
 * Simple, natural text colors.
 */
export default function YouTubeEpisodeList({
  currentSeasonNumber,
  currentEpisodeNumber,
  seasons,
  episodes,
  onSelectEpisode,
  onSelectSeason,
  isLoadingSeason,
  backdropFallback,
}: YouTubeEpisodeListProps) {
  const [seasonDropdownOpen, setSeasonDropdownOpen] = useState(false)

  const validSeasons =
    seasons.filter((s) => s.season_number > 0).length > 0
      ? seasons.filter((s) => s.season_number > 0)
      : seasons

  return (
    <div className="w-full space-y-3 font-sans select-none">
      {/* ─── Header: Season Dropdown + Episode Counter (no box) ─── */}
      <div className="flex items-center justify-between pb-2 border-b border-white/[0.08]">
        <div className="flex items-center gap-3">
          <span className="text-sm sm:text-base font-bold text-white tracking-tight">
            Episodes
          </span>

          <div className="flex items-center gap-2">
            <div className="relative">
              <button
                onClick={() => setSeasonDropdownOpen(!seasonDropdownOpen)}
                className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-white font-semibold text-xs sm:text-sm transition-colors cursor-pointer"
              >
                <span>Season {currentSeasonNumber}</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-white/70 transition-transform ${
                    seasonDropdownOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {/* Dropdown Menu */}
              {seasonDropdownOpen && (
                <div className="absolute top-full left-0 mt-2 w-48 bg-[#202020] border border-white/15 rounded-xl shadow-2xl py-1 z-30 overflow-hidden">
                  {validSeasons.map((s) => (
                    <button
                      key={s.id}
                      onClick={() => {
                        onSelectSeason(s.season_number)
                        setSeasonDropdownOpen(false)
                      }}
                      className={`w-full text-left px-3.5 py-2 text-xs transition-colors cursor-pointer flex items-center justify-between ${
                        s.season_number === currentSeasonNumber
                          ? 'bg-[#E50914] text-white font-bold'
                          : 'text-white/80 hover:bg-white/10'
                      }`}
                    >
                      <span>{s.name}</span>
                      <span className="text-[11px] opacity-70">
                        {s.episode_count} eps
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <HalloweenPumpkinLogo glowing className="w-5 h-5 sm:w-6 sm:h-6 shrink-0" />
          </div>
        </div>

        <span className="text-xs font-medium text-white/50">
          Ep {currentEpisodeNumber} of {episodes.length}
        </span>
      </div>

      {/* ─── Episodes List (no boxes around items) ─── */}
      <div className="space-y-1.5 overflow-y-auto max-h-[520px] pr-1 custom-scrollbar">
        {isLoadingSeason ? (
          <div className="space-y-2">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="h-16 rounded-xl bg-white/[0.04] animate-pulse"
              />
            ))}
          </div>
        ) : episodes.length === 0 ? (
          <div className="py-6 text-center text-xs text-white/50">
            No episodes found for this season.
          </div>
        ) : (
          episodes.map((ep) => {
            const isPlaying = ep.episode_number === currentEpisodeNumber
            const thumb = ep.still_path
              ? tmdbImage(ep.still_path, 'w300')
              : backdropFallback
                ? tmdbImage(backdropFallback, 'w300')
                : null

            return (
              <div
                key={ep.id}
                onClick={() => onSelectEpisode(currentSeasonNumber, ep.episode_number)}
                className={`group flex items-start gap-3 p-1.5 rounded-xl transition-colors cursor-pointer select-none active:scale-[0.99] ${
                  isPlaying
                    ? 'bg-white/[0.08]'
                    : 'hover:bg-white/[0.05]'
                }`}
              >
                {/* Thumbnail */}
                <div className="relative w-28 sm:w-32 aspect-video rounded-lg overflow-hidden bg-black/60 shrink-0">
                  {thumb ? (
                    <img
                      src={thumb}
                      alt={ep.name}
                      loading="lazy"
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-white/30 text-[10px]">
                      No Preview
                    </div>
                  )}

                  {/* Play / Playing Badge */}
                  <div
                    className={`absolute inset-0 flex items-center justify-center transition-colors ${
                      isPlaying ? 'bg-black/40' : 'bg-black/30 group-hover:bg-black/10'
                    }`}
                  >
                    {isPlaying ? (
                      <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#E50914] text-white text-[9px] font-extrabold tracking-wider shadow-md">
                        <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />
                        <span>PLAYING</span>
                      </div>
                    ) : (
                      <div className="w-7 h-7 rounded-full bg-white/90 text-black flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-md">
                        <Play className="w-3 h-3 fill-black ml-0.5" />
                      </div>
                    )}
                  </div>

                  <span className="absolute bottom-1 left-1 px-1.5 py-0.2 rounded bg-black/80 text-[9px] font-bold text-white">
                    EP {ep.episode_number}
                  </span>
                </div>

                {/* Info — simple text on hover, no red text */}
                <div className="flex-1 min-w-0 space-y-1">
                  <h4
                    className={`text-xs sm:text-sm font-semibold truncate leading-tight ${
                      isPlaying ? 'text-[#E50914] font-bold' : 'text-white/90 group-hover:text-white'
                    }`}
                  >
                    {ep.episode_number}. {ep.name}
                  </h4>

                  {ep.runtime && (
                    <div className="flex items-center gap-1 text-[11px] text-white/50">
                      <Clock className="w-3 h-3 text-white/40" />
                      <span>{ep.runtime}m</span>
                    </div>
                  )}

                  <p className="text-[11px] text-white/60 line-clamp-2 leading-tight">
                    {ep.overview || 'No overview provided.'}
                  </p>
                </div>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
