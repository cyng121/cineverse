import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Play, Info, ChevronLeft, ChevronRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { tmdbBackdrop } from '@/services/api/client'
import { getBatchMediaLogos } from '@/services/api/logoService'
import type { Movie } from '@/types/movie'
import type { TVShow } from '@/types/tv'

interface HeroSectionProps {
  movies?: Movie[]
  items?: (Movie | TVShow)[]
  mediaType?: 'movie' | 'tv'
}

export default function HeroSection({ movies, items, mediaType }: HeroSectionProps) {
  const [currentIndex, setCurrentIndex] = useState(0)
  const [logos, setLogos] = useState<Record<number, string | null>>({})
  const list = items || movies || []
  const featured = list.slice(0, 6)
  const current = featured[currentIndex]

  const itemMediaType: 'movie' | 'tv' =
    mediaType || (current && 'title' in current ? 'movie' : 'tv')

  // Fetch TMDB clear logos (transparent title art) for featured hero items
  useEffect(() => {
    if (!featured.length) return
    let active = true

    async function fetchLogos() {
      const ids = featured.map((m) => m.id)
      const targetType = mediaType || (featured[0] && 'title' in featured[0] ? 'movie' : 'tv')
      const logoMap = await getBatchMediaLogos(targetType, ids, 'en')
      if (active) {
        setLogos(logoMap)
      }
    }

    fetchLogos()
    return () => {
      active = false
    }
  }, [items, movies, mediaType])

  // Auto-rotate every 10 seconds
  useEffect(() => {
    if (featured.length <= 1) return
    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % featured.length)
    }, 10000)
    return () => clearInterval(timer)
  }, [featured.length])

  if (!current) return null

  const currentLogo = logos[current.id]
  const itemTitle = 'title' in current ? current.title : (current as TVShow).name
  const playUrl = `/watch/${itemMediaType}/${current.id}`
  const detailsUrl = itemMediaType === 'movie' ? `/movies/${current.id}` : `/tv/${current.id}`

  return (
    <section className="relative w-full h-[85vh] sm:h-screen min-h-[500px] sm:min-h-[640px] overflow-hidden select-none">
      {/* Full-Screen Billboard Backdrop */}
      <AnimatePresence mode="wait">
        <motion.div
          key={current.id}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
          className="absolute inset-0"
        >
          <img
            src={tmdbBackdrop(current.backdrop_path)}
            alt={itemTitle}
            className="w-full h-full object-cover object-top sm:object-center"
            loading="eager"
            fetchPriority="high"
            referrerPolicy="no-referrer"
          />
        </motion.div>
      </AnimatePresence>

      {/* Atmospheric Multi-layer Gradients */}
      {/* Left shadow for text readability */}
      <div className="absolute inset-0 bg-gradient-to-r from-[#141414] via-[#141414]/75 via-35% sm:via-45% to-transparent pointer-events-none" />
      {/* Top subtle vignette under fixed navbar */}
      <div className="absolute inset-x-0 top-0 h-36 bg-gradient-to-b from-black/90 via-black/40 to-transparent pointer-events-none" />
      {/* Bottom deep fade into the #141414 background */}
      <div className="absolute inset-x-0 bottom-0 h-64 sm:h-80 md:h-96 bg-gradient-to-t from-[#141414] via-[#141414]/85 via-40% to-transparent pointer-events-none" />

      {/* ─── Hero Content: Vertically anchored in the lower-third with comfortable bottom padding (bottom-16 / bottom-20 / bottom-24) ─── */}
      <div className="absolute bottom-20 sm:bottom-20 md:bottom-24 left-0 right-0 px-4 sm:px-8 md:px-12 lg:px-16 xl:px-24 pointer-events-none z-10">
        <div className="max-w-xl md:max-w-2xl pointer-events-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={current.id}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.35 }}
            >
              {/* Title: High-Quality TMDB Clear Logo Art with explicit height constraint & Graceful Text Fallback */}
              {currentLogo ? (
                <div className="mb-4 max-w-[85%] sm:max-w-[70%] md:max-w-[420px]">
                  <img
                    src={currentLogo}
                    alt={itemTitle}
                    className="h-16 sm:h-20 md:h-24 lg:h-28 max-h-[120px] w-auto object-contain object-left drop-shadow-[0_4px_16px_rgba(0,0,0,0.95)] select-none"
                    loading="eager"
                  />
                </div>
              ) : (
                <h1 className="font-[family-name:var(--font-display)] text-3xl sm:text-5xl md:text-6xl font-black text-white leading-[1.08] mb-3 sm:mb-4 tracking-tight drop-shadow-[0_4px_8px_rgba(0,0,0,0.9)]">
                  {itemTitle}
                </h1>
              )}

              {/* Overview / Synopsis */}
              <p className="text-xs sm:text-sm md:text-base text-white/85 line-clamp-2 sm:line-clamp-3 mb-6 max-w-xl leading-relaxed drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]">
                {current.overview}
              </p>

              {/* ─── Hero Action Buttons ─── */}
              <div className="flex items-center gap-3 sm:gap-4 pt-1">
                {/* Play Button: Solid White with Black Icon & Bold Typography */}
                <Link
                  to={playUrl}
                  className="inline-flex items-center justify-center gap-2.5 sm:gap-3 px-6 sm:px-8 py-2.5 sm:py-3 rounded-md bg-white text-black font-bold text-sm sm:text-base hover:bg-neutral-200 active:bg-neutral-300 transition-all duration-200 shadow-xl cursor-pointer select-none group"
                >
                  <Play className="w-5 h-5 sm:w-6 sm:h-6 fill-black shrink-0 transition-transform duration-200 group-hover:scale-110" />
                  <span className="tracking-wide">Play</span>
                </Link>

                {/* More Info Button: Translucent Glass with Crisp White Icon & Typography */}
                <Link
                  to={detailsUrl}
                  className="inline-flex items-center justify-center gap-2.5 sm:gap-3 px-6 sm:px-8 py-2.5 sm:py-3 rounded-md bg-neutral-600/70 hover:bg-neutral-600/50 active:bg-neutral-600/40 text-white font-semibold text-sm sm:text-base backdrop-blur-md transition-all duration-200 shadow-xl cursor-pointer select-none group"
                >
                  <Info className="w-5 h-5 sm:w-6 sm:h-6 text-white shrink-0 transition-transform duration-200 group-hover:scale-110" />
                  <span className="tracking-wide">More Info</span>
                </Link>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* ─── Subtle Circular Translucent Navigation Controls (Centered Vertically on Carousel Sides) ─── */}
      {featured.length > 1 && (
        <>
          <button
            onClick={() => setCurrentIndex((prev) => (prev - 1 + featured.length) % featured.length)}
            className="absolute left-4 sm:left-8 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-black/45 hover:bg-black/75 backdrop-blur-md border border-white/15 text-white/80 hover:text-white flex items-center justify-center transition-all duration-200 hover:scale-110 active:scale-95 cursor-pointer shadow-2xl"
            aria-label="Previous slide"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
          <button
            onClick={() => setCurrentIndex((prev) => (prev + 1) % featured.length)}
            className="absolute right-4 sm:right-8 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-black/45 hover:bg-black/75 backdrop-blur-md border border-white/15 text-white/80 hover:text-white flex items-center justify-center transition-all duration-200 hover:scale-110 active:scale-95 cursor-pointer shadow-2xl"
            aria-label="Next slide"
          >
            <ChevronRight className="w-6 h-6" />
          </button>
        </>
      )}
    </section>
  )
}
