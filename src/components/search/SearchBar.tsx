import { useEffect, useRef } from 'react'
import { Search, X, Loader2 } from 'lucide-react'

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
    <div className="relative w-full max-w-lg mx-auto group">
      <div className="relative flex items-center">
        {/* Search Icon */}
        <div className="absolute left-4 flex items-center pointer-events-none text-white/40 group-focus-within:text-white/80 transition-colors">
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
          className="w-full h-11 sm:h-12 pl-10.5 pr-20 rounded-full bg-white/[0.04] text-white placeholder-white/30 text-sm font-normal border border-white/10 transition-all duration-200 focus:outline-none focus:border-white/25 focus:bg-white/[0.07] focus:ring-1 focus:ring-white/15"
        />

        {/* Right controls: Spinner + Clear Button + Shortcut */}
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

          {/* Keyboard hint badge */}
          <span className="hidden sm:inline-block text-[10px] font-mono px-2 py-0.5 rounded-full bg-white/[0.04] border border-white/[0.08] text-white/30 select-none">
            ESC
          </span>
        </div>
      </div>
    </div>
  )
}
