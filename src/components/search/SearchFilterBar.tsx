import { useRef, useState, useEffect } from 'react'
import { ChevronDown, Filter, ArrowUpDown, X } from 'lucide-react'
import type { SearchFilterType, SearchSortOption } from '@/types/search'

const MEDIA_TYPES: { id: SearchFilterType; label: string }[] = [
  { id: 'all', label: 'All Media' },
  { id: 'movie', label: 'Movies' },
  { id: 'tv', label: 'TV Shows' },
  { id: 'anime', label: 'Anime' },
]

const POPULAR_GENRES = [
  { id: 28, name: 'Action' },
  { id: 12, name: 'Adventure' },
  { id: 16, name: 'Animation' },
  { id: 35, name: 'Comedy' },
  { id: 80, name: 'Crime' },
  { id: 99, name: 'Documentary' },
  { id: 18, name: 'Drama' },
  { id: 14, name: 'Fantasy' },
  { id: 27, name: 'Horror' },
  { id: 9648, name: 'Mystery' },
  { id: 10749, name: 'Romance' },
  { id: 878, name: 'Sci-Fi' },
  { id: 53, name: 'Thriller' },
]

const SORT_OPTIONS: { id: SearchSortOption; label: string }[] = [
  { id: 'relevance', label: 'Most Relevant' },
  { id: 'rating', label: 'Highest Rated' },
  { id: 'newest', label: 'Newest Release' },
]

interface SearchFilterBarProps {
  mediaType: SearchFilterType
  onMediaTypeChange: (type: SearchFilterType) => void
  selectedGenre: number | null
  onGenreChange: (genreId: number | null) => void
  sortOption: SearchSortOption
  onSortChange: (sort: SearchSortOption) => void
  totalCount: number
  hasActiveQuery: boolean
}

export default function SearchFilterBar({
  mediaType,
  onMediaTypeChange,
  selectedGenre,
  onGenreChange,
  sortOption,
  onSortChange,
  totalCount,
  hasActiveQuery,
}: SearchFilterBarProps) {
  const [genreOpen, setGenreOpen] = useState(false)
  const [sortOpen, setSortOpen] = useState(false)

  const genreRef = useRef<HTMLDivElement>(null)
  const sortRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (genreRef.current && !genreRef.current.contains(e.target as Node)) {
        setGenreOpen(false)
      }
      if (sortRef.current && !sortRef.current.contains(e.target as Node)) {
        setSortOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const selectedGenreObj = POPULAR_GENRES.find((g) => g.id === selectedGenre)
  const selectedSortObj = SORT_OPTIONS.find((s) => s.id === sortOption)

  return (
    <div className="w-full flex flex-col md:flex-row md:items-center justify-between gap-4 py-4 border-b border-white/[0.06]">
      {/* Left: Media Type Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 md:pb-0 scrollbar-none">
        {MEDIA_TYPES.map((type) => {
          const isActive = mediaType === type.id
          return (
            <button
              key={type.id}
              onClick={() => onMediaTypeChange(type.id)}
              className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-all duration-200 shrink-0 cursor-pointer ${
                isActive
                  ? 'bg-white text-black shadow-sm'
                  : 'bg-white/[0.04] hover:bg-white/[0.08] text-white/60 hover:text-white border border-white/[0.06]'
              }`}
            >
              {type.label}
            </button>
          )
        })}
      </div>

      {/* Right: Genre Filter, Sort Dropdown & Results Counter */}
      <div className="flex items-center flex-wrap gap-2 sm:gap-2.5">
        {/* Results Counter if searching */}
        {hasActiveQuery && (
          <span className="text-xs text-white/40 mr-1 hidden lg:inline-block">
            {totalCount} {totalCount === 1 ? 'title' : 'titles'}
          </span>
        )}

        {/* Genre Dropdown */}
        <div ref={genreRef} className="relative">
          <button
            onClick={() => {
              setGenreOpen(!genreOpen)
              setSortOpen(false)
            }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium border transition-colors cursor-pointer ${
              selectedGenre !== null
                ? 'bg-white/10 border-white/20 text-white'
                : 'bg-white/[0.04] hover:bg-white/[0.08] border-white/[0.08] text-white/70 hover:text-white'
            }`}
          >
            <Filter className="w-3.5 h-3.5 text-white/50" />
            <span>{selectedGenreObj ? selectedGenreObj.name : 'All Genres'}</span>
            <ChevronDown
              className={`w-3.5 h-3.5 text-white/50 transition-transform ${
                genreOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {genreOpen && (
            <div className="absolute right-0 mt-2 w-52 max-h-64 overflow-y-auto rounded-xl bg-[#161616] border border-white/10 shadow-2xl p-1 z-40 text-xs">
              <button
                onClick={() => {
                  onGenreChange(null)
                  setGenreOpen(false)
                }}
                className={`w-full text-left px-3 py-2 rounded-lg transition-colors cursor-pointer ${
                  selectedGenre === null
                    ? 'bg-white/15 text-white font-medium'
                    : 'text-white/70 hover:bg-white/5'
                }`}
              >
                All Genres
              </button>
              {POPULAR_GENRES.map((g) => (
                <button
                  key={g.id}
                  onClick={() => {
                    onGenreChange(g.id)
                    setGenreOpen(false)
                  }}
                  className={`w-full text-left px-3 py-2 rounded-lg transition-colors cursor-pointer ${
                    selectedGenre === g.id
                      ? 'bg-white/15 text-white font-medium'
                      : 'text-white/70 hover:bg-white/5'
                  }`}
                >
                  {g.name}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Sort Dropdown */}
        <div ref={sortRef} className="relative">
          <button
            onClick={() => {
              setSortOpen(!sortOpen)
              setGenreOpen(false)
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-white/70 hover:text-white transition-colors cursor-pointer"
          >
            <ArrowUpDown className="w-3.5 h-3.5 text-white/50" />
            <span>{selectedSortObj?.label || 'Sort'}</span>
            <ChevronDown
              className={`w-3.5 h-3.5 text-white/50 transition-transform ${
                sortOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {sortOpen && (
            <div className="absolute right-0 mt-2 w-48 rounded-xl bg-[#161616] border border-white/10 shadow-2xl p-1 z-40 text-xs">
              {SORT_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  onClick={() => {
                    onSortChange(opt.id)
                    setSortOpen(false)
                  }}
                  className={`w-full text-left px-3 py-2 rounded-lg transition-colors cursor-pointer ${
                    sortOption === opt.id
                      ? 'bg-white/15 text-white font-medium'
                      : 'text-white/70 hover:bg-white/5'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Clear active genre filter if applied */}
        {selectedGenre !== null && (
          <button
            onClick={() => onGenreChange(null)}
            className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-white/60 hover:text-white border border-white/10 transition-colors cursor-pointer"
            title="Clear genre filter"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  )
}
