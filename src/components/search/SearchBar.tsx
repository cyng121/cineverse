import { useEffect, useRef } from 'react'
import { Search, X, Loader2, Snowflake } from 'lucide-react'
import useChristmasTheme from '@/hooks/useChristmasTheme'
import { SearchBarSnowCap } from '@/components/common/SnowDriftCap'

interface SearchBarProps {
  query: string
  onChange: (value: string) => void
  onClear: () => void
  onSubmit?: () => void
  isLoading?: boolean
  placeholder?: string
  autoFocus?: boolean
}

export default function SearchBar({
  query,
  onChange,
  onClear,
  onSubmit,
  isLoading = false,
  placeholder = 'Search titles, or use tags like #anime, #horror, 2024...',
  autoFocus = false,
}: SearchBarProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const { isChristmas } = useChristmasTheme()

  useEffect(() => {
    if (autoFocus && inputRef.current) {
      inputRef.current.focus()
    }
  }, [autoFocus])

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      onClear()
      inputRef.current?.blur()
    } else if (e.key === 'Enter') {
      onSubmit?.()
    }
  }

  return (
    <div className="relative w-full max-w-lg mx-auto group pt-3">
      {/* Sculpted winter snow blanket resting along the top rim of the search bar */}
      {isChristmas && (
        <SearchBarSnowCap className="absolute -top-0.5 inset-x-0 w-full h-9 z-20" />
      )}

      <div className="relative flex items-center">
        {/* Search Icon (with tiny frost sparkle in winter mode) */}
        <div
          className={`absolute left-4 flex items-center pointer-events-none transition-colors ${
            isChristmas
              ? 'text-sky-200/75 group-focus-within:text-sky-100'
              : 'text-white/40 group-focus-within:text-white/80'
          }`}
        >
          <Search className="w-4 h-4" />
        </div>

        {/* Input Field */}
        <input
          ref={inputRef}
          type="search"
          role="searchbox"
          value={query}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          aria-label="Search catalog"
          className={`w-full h-11 sm:h-12 pl-10.5 pr-20 rounded-full text-white text-sm font-normal border transition-all duration-200 focus:outline-none focus:ring-1 ${
            isChristmas
              ? 'bg-sky-100/[0.06] placeholder-sky-100/40 border-sky-100/25 shadow-[0_0_24px_rgba(186,230,253,0.12)] focus:border-sky-200/55 focus:bg-sky-100/[0.1] focus:ring-sky-200/25'
              : 'bg-white/[0.04] placeholder-white/30 border-white/10 focus:border-white/25 focus:bg-white/[0.07] focus:ring-white/15'
          }`}
        />

        {/* Right controls: Spinner + Clear Button + Snowflake/Shortcut */}
        <div className="absolute right-3.5 flex items-center gap-1.5">
          {isLoading && (
            <Loader2 className="w-3.5 h-3.5 text-white/50 animate-spin shrink-0" />
          )}

          {query && (
            <button
              type="button"
              onClick={() => {
                onClear()
                inputRef.current?.focus()
              }}
              className="p-1 rounded-full text-white/40 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              aria-label="Clear search text"
            >
              <X className="w-3 h-3" />
            </button>
          )}

          {isChristmas && !query && !isLoading && (
            <Snowflake className="w-3.5 h-3.5 text-sky-200/60 shrink-0 pointer-events-none" />
          )}

          {/* Keyboard hint badge */}
          <span
            className={`hidden sm:inline-block text-[10px] font-mono px-2 py-0.5 rounded-full border select-none ${
              isChristmas
                ? 'bg-sky-100/[0.06] border-sky-200/20 text-sky-100/50'
                : 'bg-white/[0.04] border-white/[0.08] text-white/30'
            }`}
          >
            ESC
          </span>
        </div>
      </div>
    </div>
  )
}
