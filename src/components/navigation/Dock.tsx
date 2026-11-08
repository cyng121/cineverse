import { Link, useLocation } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Home, Tv, Film, Flame, Search, MessageSquare } from 'lucide-react'
import useChristmasTheme from '@/hooks/useChristmasTheme'

// Anime-inspired icon component using '仝' glyph
export function AnimeIcon({ className }: { className?: string; strokeWidth?: number }) {
  return (
    <span
      className={`inline-flex items-center justify-center font-bold select-none text-[19px] leading-none ${className ?? ''}`}
      aria-hidden="true"
    >
      仝
    </span>
  )
}

const DOCK_ITEMS = [
  { label: 'Home', path: '/', icon: Home },
  { label: 'TV Shows', path: '/tv', icon: Tv },
  { label: 'Movies', path: '/movies', icon: Film },
  { label: 'Anime', path: '/anime', icon: AnimeIcon },
  { label: 'Trending', path: '/trending', icon: Flame },
  { label: 'Community', path: '/community', icon: MessageSquare },
  { label: 'Search', path: '/search', icon: Search },
]

/**
 * Mobile/tablet bottom dock navigation.
 * Rectangular glassmorphism bar pinned to the viewport bottom.
 * Hidden on desktop (md+) where the top Navbar handles navigation.
 */
export default function Dock() {
  const location = useLocation()
  const { isChristmas } = useChristmasTheme()

  return (
    <nav
      className={`
        md:hidden fixed bottom-0 left-0 right-0 z-50
        bg-[#0a0a0a]/85 backdrop-blur-2xl
        border-t ${isChristmas ? 'border-white/15 shadow-[0_-4px_24px_rgba(229,9,20,0.15)]' : 'border-white/[0.08]'}
        safe-area-bottom
      `}
      role="navigation"
      aria-label="Mobile navigation dock"
    >
      <div className="flex items-center justify-around h-16 px-1">
        {DOCK_ITEMS.map(({ label, path, icon: Icon }) => {
          const isActive =
            path === '/' ? location.pathname === '/' : location.pathname.startsWith(path)

          return (
            <Link
              key={path}
              to={path}
              className="relative flex flex-col items-center justify-center gap-0.5 flex-1 h-full group"
              aria-label={label}
              aria-current={isActive ? 'page' : undefined}
            >
              {/* Active indicator dot/bar at top */}
              {isActive && (
                <motion.div
                  layoutId="dockActiveIndicator"
                  className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-[3px] rounded-b-full bg-gradient-to-r from-[#E50914] to-[#3B82F6]"
                  transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                />
              )}

              {/* Icon with scale animation on active */}
              <motion.div
                animate={{
                  scale: isActive ? 1.15 : 1,
                  y: isActive ? -1 : 0,
                }}
                transition={{ type: 'spring', stiffness: 350, damping: 25 }}
              >
                <Icon
                  className={`w-[22px] h-[22px] transition-colors duration-200 ${
                    isActive
                      ? 'text-white drop-shadow-[0_0_8px_rgba(229,9,20,0.5)]'
                      : 'text-white/45 group-hover:text-white/70 group-active:text-white/80'
                  }`}
                  strokeWidth={isActive ? 2.2 : 1.8}
                />
              </motion.div>

              {/* Label */}
              <span
                className={`text-[10px] leading-tight transition-colors duration-200 ${
                  isActive
                    ? 'text-white font-semibold'
                    : 'text-white/40 group-hover:text-white/60 font-medium'
                }`}
              >
                {label}
              </span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
