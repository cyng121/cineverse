import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { ChevronDown, Play, Calendar, Clock } from 'lucide-react'
import { getTVSeasonDetails } from '@/services/tv/tvService'
import { tmdbImage } from '@/services/api/client'
import type { Season, Episode } from '@/types/tv'

interface SeasonEpisodeSelectorProps {
  tvId: number
  seasons: Season[]
  backdropFallback: string | null
}

export default function SeasonEpisodeSelector({
  tvId,
  seasons,
  backdropFallback,
}: SeasonEpisodeSelectorProps) {
  // Filter out season 0 (Specials) if there are regular seasons, but keep it if it's the only one
  const validSeasons = seasons.filter((s) => s.season_number > 0).length > 0
    ? seasons.filter((s) => s.season_number > 0)
    : seasons

  const [selectedSeasonNumber, setSelectedSeasonNumber] = useState<number>(
    validSeasons[0]?.season_number ?? 1,
  )
  const [episodes, setEpisodes] = useState<Episode[]>([])
  const [seasonOverview, setSeasonOverview] = useState<string>('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    setIsLoading(true)
    setError(null)

    getTVSeasonDetails(tvId, selectedSeasonNumber)
      .then((data) => {
        if (!cancelled) {
          setEpisodes(data.episodes || [])
          setSeasonOverview(data.overview || '')
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load season')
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
  }, [tvId, selectedSeasonNumber])

  const [selectedRangeIndex, setSelectedRangeIndex] = useState<number>(0)

  useEffect(() => {
    setSelectedRangeIndex(0)
  }, [selectedSeasonNumber])

  // Calculate 20-episode chunks (e.g. 1-20, 21-40, 41-60)
  const RANGE_SIZE = 20
  const episodeRanges: { start: number; end: number }[] = []
  if (episodes.length > 0) {
    for (let i = 0; i < episodes.length; i += RANGE_SIZE) {
      const start = i + 1
      const end = Math.min(i + RANGE_SIZE, episodes.length)
      episodeRanges.push({ start, end })
    }
  }

  const currentRange = episodeRanges[selectedRangeIndex] || { start: 1, end: episodes.length }
  const displayedEpisodes = episodeRanges.length > 1
    ? episodes.slice(currentRange.start - 1, currentRange.end)
    : episodes

  const currentSeason = validSeasons.find(
    (s) => s.season_number === selectedSeasonNumber,
  )

  return (
    <div className="space-y-6">
      {/* Header bar with Season Dropdown */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-4">
        <div>
          <h3 className="text-xl sm:text-2xl font-bold text-white">Episodes</h3>
          {currentSeason && (
            <p className="text-xs sm:text-sm text-[#808080] mt-1">
              {currentSeason.episode_count} Episodes
              {currentSeason.air_date && ` • Released ${new Date(currentSeason.air_date).getFullYear()}`}
            </p>
          )}
        </div>

        {/* Season Selector Dropdown */}
        {validSeasons.length > 1 && (
          <div className="relative inline-block w-full sm:w-auto">
            <select
              value={selectedSeasonNumber}
              onChange={(e) => setSelectedSeasonNumber(Number(e.target.value))}
              className="appearance-none w-full sm:w-60 bg-[#222222] hover:bg-[#282828] text-white text-sm font-semibold py-2.5 px-4 pr-10 rounded-lg border border-white/15 focus:outline-none focus:border-[#2563EB] transition-colors cursor-pointer"
            >
              {validSeasons.map((season) => (
                <option key={season.id} value={season.season_number} className="bg-[#1e1e1e]">
                  {season.name} ({season.episode_count} eps)
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/70" />
          </div>
        )}
      </div>

      {/* Season Synopsis if available */}
      {seasonOverview && (
        <p className="text-xs sm:text-sm text-white/75 leading-relaxed italic bg-white/5 p-4 rounded-xl border border-white/5">
          {seasonOverview}
        </p>
      )}

      {/* Loading Skeleton */}
      {isLoading && (
        <div className="space-y-4">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-28 sm:h-32 rounded-xl bg-white/5 animate-pulse flex gap-4 p-4 border border-white/5"
            >
              <div className="w-32 sm:w-44 bg-white/10 rounded-lg shrink-0" />
              <div className="flex-1 space-y-2 py-2">
                <div className="h-4 bg-white/10 rounded w-1/3" />
                <div className="h-3 bg-white/5 rounded w-1/2" />
                <div className="h-3 bg-white/5 rounded w-3/4" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Error state */}
      {error && !isLoading && (
        <div className="p-6 text-center text-sm text-[#EF4444] bg-red-500/10 rounded-xl border border-red-500/20">
          {error}
        </div>
      )}

      {/* Episode Range Buttons when > 20 episodes (e.g. 1-20, 21-40) */}
      {!isLoading && !error && episodeRanges.length > 1 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-2 pt-1 scrollbar-hide">
          <span className="text-xs text-[#808080] font-medium mr-1 shrink-0">Episodes:</span>
          {episodeRanges.map((range, index) => (
            <button
              key={`${range.start}-${range.end}`}
              onClick={() => setSelectedRangeIndex(index)}
              className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-all cursor-pointer whitespace-nowrap active:scale-95 ${
                selectedRangeIndex === index
                  ? 'bg-[#0070F3] text-white shadow-md shadow-blue-500/30'
                  : 'bg-[#181a24] hover:bg-[#222634] text-white/70 hover:text-white border border-white/10'
              }`}
            >
              {range.start}-{range.end}
            </button>
          ))}
        </div>
      )}

      {/* Episode List */}
      {!isLoading && !error && (
        <div className="space-y-3">
          {displayedEpisodes.map((ep) => {
            const stillUrl = ep.still_path
              ? tmdbImage(ep.still_path, 'w300')
              : backdropFallback
                ? tmdbImage(backdropFallback, 'w300')
                : null

            const playUrl = `/watch/tv/${tvId}?s=${ep.season_number}&e=${ep.episode_number}`

            return (
              <Link
                key={ep.id}
                to={playUrl}
                className="group flex flex-col sm:flex-row items-start sm:items-center gap-4 p-3.5 sm:p-4 rounded-xl bg-[#1b1b1b] hover:bg-[#242424] border border-white/5 hover:border-white/20 transition-all duration-200 select-none"
              >
                {/* Episode Thumbnail Container */}
                <div className="relative w-full sm:w-44 md:w-52 aspect-video rounded-lg overflow-hidden bg-[#2a2a2a] shrink-0">
                  {stillUrl ? (
                    <img
                      src={stillUrl}
                      alt={ep.name}
                      loading="lazy"
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-white/30 text-xs">
                      No Image
                    </div>
                  )}

                  {/* Play Button Overlay */}
                  <div className="absolute inset-0 bg-black/40 group-hover:bg-black/20 flex items-center justify-center transition-colors">
                    <div className="w-10 h-10 rounded-full bg-white/90 text-black flex items-center justify-center shadow-lg group-hover:scale-110 group-hover:bg-white transition-transform">
                      <Play className="w-4 h-4 fill-black ml-0.5" />
                    </div>
                  </div>

                  {/* Episode Number badge */}
                  <div className="absolute top-2 left-2 px-2 py-0.5 rounded bg-black/75 text-[11px] font-bold text-white backdrop-blur-sm">
                    EP {ep.episode_number}
                  </div>
                </div>

                {/* Episode Details */}
                <div className="flex-1 min-w-0 space-y-1.5 w-full">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="font-semibold text-sm sm:text-base text-white group-hover:text-[#60A5FA] transition-colors truncate">
                      {ep.episode_number}. {ep.name}
                    </h4>

                    {ep.runtime ? (
                      <span className="flex items-center gap-1 text-xs text-[#808080] shrink-0">
                        <Clock className="w-3 h-3" />
                        {ep.runtime}m
                      </span>
                    ) : null}
                  </div>

                  {ep.air_date && (
                    <p className="flex items-center gap-1 text-[11px] text-[#808080]">
                      <Calendar className="w-3 h-3" />
                      {new Date(ep.air_date).toLocaleDateString(undefined, {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                      })}
                    </p>
                  )}

                  <p className="text-xs text-white/70 line-clamp-2 leading-relaxed">
                    {ep.overview || 'No synopsis provided for this episode.'}
                  </p>
                </div>
              </Link>
            )
          })}

          {episodes.length === 0 && (
            <div className="py-12 text-center text-sm text-[#808080]">
              No episodes listed for this season.
            </div>
          )}
        </div>
      )}
    </div>
  )
}
