import { POPULAR_SEARCH_KEYWORDS } from '@/services/search/searchService'

interface SearchSuggestionsProps {
  onSelectKeyword: (keyword: string) => void
  onSelectGenre: (genreId: number) => void
}

const TOP_GENRES = [
  { id: 28, name: 'Action' },
  { id: 878, name: 'Sci-Fi' },
  { id: 16, name: 'Animation' },
  { id: 27, name: 'Horror' },
  { id: 35, name: 'Comedy' },
  { id: 9648, name: 'Mystery' },
  { id: 53, name: 'Thriller' },
  { id: 18, name: 'Drama' },
]

export default function SearchSuggestions({
  onSelectKeyword,
  onSelectGenre,
}: SearchSuggestionsProps) {
  return (
    <div className="w-full space-y-8 pt-2 pb-4">
      {/* ─── Trending Searches ─────────────────────────────── */}
      <div>
        <h2 className="text-xs font-semibold text-white/40 uppercase tracking-wider mb-3">
          Trending
        </h2>

        <div className="flex flex-wrap gap-2">
          {POPULAR_SEARCH_KEYWORDS.map((keyword) => (
            <button
              key={keyword}
              onClick={() => onSelectKeyword(keyword)}
              className="px-3.5 py-1.5 rounded-full bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.08] hover:border-white/25 text-xs sm:text-sm text-white/70 hover:text-white transition-colors cursor-pointer"
            >
              {keyword}
            </button>
          ))}
        </div>
      </div>

      {/* ─── Browse by Genre ───────────────────────────────── */}
      <div>
        <h2 className="text-xs font-semibold text-white/40 uppercase tracking-wider mb-3">
          Genres
        </h2>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
          {TOP_GENRES.map((genre) => (
            <button
              key={genre.id}
              onClick={() => onSelectGenre(genre.id)}
              className="h-12 rounded-xl bg-white/[0.03] hover:bg-white/[0.08] border border-white/[0.07] hover:border-white/20 px-3 flex items-center justify-center text-center transition-colors cursor-pointer group"
            >
              <span className="text-xs sm:text-sm font-medium text-white/70 group-hover:text-white transition-colors">
                {genre.name}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
