interface GenreItem {
  id: number | string
  name?: string
  label?: string
}

interface GenreChipsProps<T extends GenreItem> {
  genres: T[]
  selectedId: number | string
  onSelect: (id: T['id']) => void
  className?: string
}

export default function GenreChips<T extends GenreItem>({
  genres,
  selectedId,
  onSelect,
  className = '',
}: GenreChipsProps<T>) {
  return (
    <div className={`relative select-none ${className}`}>
      <div className="flex items-center gap-2 sm:gap-2.5 overflow-x-auto py-2.5 px-1 -my-2.5 scrollbar-none">
        {genres.map((genre) => {
          const isSelected = selectedId === genre.id
          const displayName = genre.name || genre.label || ''

          return (
            <button
              key={String(genre.id)}
              onClick={() => onSelect(genre.id)}
              className={`relative shrink-0 px-4.5 sm:px-5 py-2 sm:py-2.5 rounded-full text-sm font-medium tracking-wide whitespace-nowrap transition-all duration-200 cursor-pointer active:scale-95 ${
                isSelected
                  ? 'bg-gradient-to-r from-[#E50914] via-[#DC2626] to-[#1E3A8A] text-white font-semibold shadow-md shadow-red-950/60 border border-white/25 ring-1 ring-white/20'
                  : 'bg-[#1e1e1e]/80 hover:bg-[#282828] text-neutral-300 hover:text-white border border-white/[0.08] hover:border-white/20 backdrop-blur-md'
              }`}
            >
              {displayName}
            </button>
          )
        })}
      </div>
    </div>
  )
}
