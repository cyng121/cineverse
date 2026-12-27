import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  Search,
  ChevronDown,
  Menu,
  X,
  Snowflake,
  Shuffle,
  RefreshCw,
  Home,
  Tv,
  Film,
  Flame,
  CalendarDays,
} from 'lucide-react'
import SantaHat from '@/components/common/SantaHat'
import { LogoSnowCap, BarSnowCap } from '@/components/common/SnowDriftCap'
import NotificationBell from '@/components/navigation/NotificationBell'
import useChristmasTheme from '@/hooks/useChristmasTheme'
import { getCurrentUser, onAuthStateChange, signOut, type AuthUser } from '@/services/auth/authService'
import { tmdbFetch } from '@/services/api/client'
import { isVideoMedia } from '@/utils/mediaStorage'
import type { PaginatedResponse } from '@/types/api'
import type { Movie } from '@/types/movie'
import type { TVShow } from '@/types/tv'

const NAV_LINKS = [
  { label: 'Home', path: '/', icon: Home },
  { label: 'TV Shows', path: '/tv', icon: Tv },
  { label: 'Movies', path: '/movies', icon: Film },
  { label: 'Anime', path: '/anime', icon: Flame },
  { label: 'Schedule', path: '/trending', icon: CalendarDays },
]

const TV_DROPDOWN_LINKS = [
  { label: 'All TV Shows', to: '/tv' },
  { label: 'Web Series Hindi', to: '/tv?industry=bollywood&lang=hi' },
  { label: 'Hollywood Series', to: '/tv?industry=hollywood&lang=en' },
  { label: 'K-Drama / Korean Series', to: '/tv?industry=korean&lang=ko' },
  { label: 'Japanese Series', to: '/tv?industry=japanese&lang=ja' },
  { label: 'Top Rated Series', to: '/tv?type=top_rated' },
  { label: 'Airing Today', to: '/tv?type=airing_today' },
]

export default function Navbar() {
  const location = useLocation()
  const navigate = useNavigate()
  const { isChristmas, toggleChristmas } = useChristmasTheme()
  const [isScrolled, setIsScrolled] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [mobileTvOpen, setMobileTvOpen] = useState(false)
  const [tvDropdownOpen, setTvDropdownOpen] = useState(false)
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false)
  const [isPickingRandom, setIsPickingRandom] = useState(false)
  const [randomToast, setRandomToast] = useState<string | null>(null)
  const [user, setUser] = useState<AuthUser | null>(() => getCurrentUser())
  const tvDropdownRef = useRef<HTMLDivElement>(null)
  const tvCloseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const showRandomToast = (message: string) => {
    setRandomToast(message)
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
    toastTimerRef.current = setTimeout(() => {
      setRandomToast(null)
      toastTimerRef.current = null
    }, 2800)
  }

  useEffect(() => {
    return onAuthStateChange((newUser) => {
      setUser(newUser)
    })
  }, [])

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20)
    }
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  useEffect(() => {
    setMobileMenuOpen(false)
    setMobileTvOpen(false)
    setTvDropdownOpen(false)
    setProfileDropdownOpen(false)
  }, [location.pathname, location.search])

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (tvDropdownRef.current && !tvDropdownRef.current.contains(e.target as Node)) {
        setTvDropdownOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      if (tvCloseTimerRef.current) clearTimeout(tvCloseTimerRef.current)
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
    }
  }, [])

  const openTvDropdown = () => {
    if (tvCloseTimerRef.current) {
      clearTimeout(tvCloseTimerRef.current)
      tvCloseTimerRef.current = null
    }
    setTvDropdownOpen(true)
  }

  const scheduleCloseTvDropdown = () => {
    if (tvCloseTimerRef.current) clearTimeout(tvCloseTimerRef.current)
    tvCloseTimerRef.current = setTimeout(() => {
      setTvDropdownOpen(false)
      tvCloseTimerRef.current = null
    }, 150)
  }

  const handleRandomPick = async () => {
    if (isPickingRandom) return
    setIsPickingRandom(true)
    setMobileMenuOpen(false)
    try {
      const targetType: 'movie' | 'tv' =
        location.pathname.startsWith('/movies')
          ? 'movie'
          : location.pathname.startsWith('/tv') || location.pathname.startsWith('/anime')
            ? 'tv'
            : Math.random() < 0.5
              ? 'movie'
              : 'tv'

      const isAnimePage = location.pathname.startsWith('/anime')
      const randomPage = Math.floor(Math.random() * 15) + 1
      const params: Record<string, string> = {
        page: String(randomPage),
        sort_by: 'popularity.desc',
      }
      if (isAnimePage) {
        params.with_original_language = 'ja'
        params.with_genres = '16'
      }

      const res = await tmdbFetch<PaginatedResponse<Movie | TVShow>>(
        `/discover/${targetType}`,
        params,
      )
      const results = res.results || []
      if (results.length > 0) {
        const pick = results[Math.floor(Math.random() * results.length)]
        navigate(
          targetType === 'movie'
            ? `/movies/${pick.id}`
            : isAnimePage
              ? `/anime/${pick.id}`
              : `/tv/${pick.id}`,
        )
      } else {
        showRandomToast('No title found — try again')
      }
    } catch {
      showRandomToast('Could not pick a title right now')
    } finally {
      setIsPickingRandom(false)
    }
  }

  const activeIndicatorTransition = {
    type: 'spring' as const,
    stiffness: 420,
    damping: 34,
    mass: 0.7,
  }

  const activeNavPath =
    NAV_LINKS.find(({ path }) =>
      path === '/' ? location.pathname === '/' : location.pathname.startsWith(path),
    )?.path ?? null

  return (
    <motion.header
      layoutRoot
      className={`fixed top-0 left-0 right-0 z-50 transition-colors duration-400 ease-in-out ${
        isScrolled
          ? 'bg-[#141414] shadow-lg shadow-black/70'
          : 'bg-gradient-to-b from-black/90 via-black/50 to-transparent'
      }`}
    >
      {/* Generous edge padding so logo and profile never touch the screen border */}
      <div className="h-16 md:h-[68px] lg:h-[70px] px-4 sm:px-6 md:px-6 lg:px-14 xl:px-24 flex items-center justify-between gap-2 md:gap-3 lg:gap-4">
        {/* Left Side: Brand Logo + Primary Nav Links */}
        <div className="flex items-center gap-4 md:gap-5 lg:gap-10 xl:gap-12 min-w-0">
          {/* Brand Logo - Crisp Solid Red text with Santa Hat & Snow Cap in Christmas mode */}
          <Link to="/" className="flex items-center shrink-0 relative group">
            {isChristmas && (
              <>
                <span className="absolute -top-3.5 -left-2.5 z-20 transition-transform group-hover:rotate-6 pointer-events-none">
                  <SantaHat className="w-6 h-6 sm:w-7 sm:h-7" />
                </span>
                <LogoSnowCap className="absolute -top-2.5 -left-0.5 w-[108%] h-5 sm:h-6 z-10" />
              </>
            )}
            <span
              className={`font-[family-name:var(--font-logo)] text-2xl sm:text-3xl md:text-[26px] lg:text-4xl tracking-wider text-[#E50914] leading-none select-none ${
                isChristmas ? 'drop-shadow-[0_0_12px_rgba(224,242,254,0.22)]' : ''
              }`}
            >
              ANIXTV
            </span>
          </Link>

          {/* Desktop & Tablet Nav Links — sleek, zero boxes, sliding underline transition */}
          <nav className="hidden md:flex items-center gap-3.5 md:gap-4 lg:gap-7 xl:gap-9 text-[12px] lg:text-[13px] min-w-0">
            {NAV_LINKS.map(({ label, path, icon: Icon }) => {
              const isActive =
                path === '/' ? location.pathname === '/' : location.pathname.startsWith(path)

              if (path === '/tv') {
                return (
                  <div
                    key={path}
                    ref={tvDropdownRef}
                    className="relative"
                    onMouseEnter={openTvDropdown}
                    onMouseLeave={scheduleCloseTvDropdown}
                  >
                    <button
                      type="button"
                      onClick={() => setTvDropdownOpen((prev) => !prev)}
                      className={`group relative py-1.5 inline-flex items-center gap-1.5 lg:gap-2 whitespace-nowrap transition-colors duration-200 select-none cursor-pointer ${
                        isActive
                          ? 'text-white font-semibold'
                          : 'text-[#d4d4d4] hover:text-white font-normal'
                      }`}
                      aria-expanded={tvDropdownOpen}
                      aria-haspopup="menu"
                    >
                      <Icon
                        className={`w-3.5 h-3.5 shrink-0 transition-colors duration-200 ${
                          isActive ? 'text-[#E50914]' : 'text-white/60 group-hover:text-white'
                        }`}
                      />
                      <span>{label}</span>
                      <ChevronDown
                        className={`w-3 h-3 shrink-0 transition-transform duration-200 ${
                          tvDropdownOpen ? 'rotate-180 text-white' : 'text-white/55 group-hover:text-white'
                        }`}
                      />
                      {isActive && (
                        <motion.span
                          layoutId="navbar-active-indicator"
                          layoutDependency={activeNavPath}
                          transition={activeIndicatorTransition}
                          className="absolute left-0 right-0 -bottom-0.5 h-[2px] rounded-full bg-[#E50914]"
                        />
                      )}
                    </button>

                    <AnimatePresence>
                      {tvDropdownOpen && (
                        <motion.div
                          initial={{ opacity: 0, y: 8, scale: 0.98 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: 6, scale: 0.98 }}
                          transition={{ duration: 0.16, ease: 'easeOut' }}
                          className="absolute left-0 top-full mt-2.5 w-60 rounded-lg bg-[#0d0d0d]/98 backdrop-blur-md border border-white/10 shadow-2xl overflow-hidden z-50 divide-y divide-white/[0.06]"
                          role="menu"
                        >
                          {TV_DROPDOWN_LINKS.map((item) => (
                            <Link
                              key={item.to}
                              to={item.to}
                              role="menuitem"
                              className="block px-4 py-2.5 text-[13px] font-medium text-[#e5e5e5] hover:text-white hover:bg-white/[0.08] hover:pl-5 transition-all duration-150"
                            >
                              {item.label}
                            </Link>
                          ))}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                )
              }

              return (
                <Link
                  key={path}
                  to={path}
                  className={`group relative py-1.5 inline-flex items-center gap-1.5 lg:gap-2 whitespace-nowrap transition-colors duration-200 select-none ${
                    isActive
                      ? 'text-white font-semibold'
                      : 'text-[#d4d4d4] hover:text-white font-normal'
                  }`}
                >
                  <Icon
                    className={`w-3.5 h-3.5 shrink-0 transition-colors duration-200 ${
                      isActive ? 'text-[#E50914]' : 'text-white/60 group-hover:text-white'
                    }`}
                  />
                  <span>{label}</span>
                  {isActive && (
                    <motion.span
                      layoutId="navbar-active-indicator"
                      layoutDependency={activeNavPath}
                      transition={activeIndicatorTransition}
                      className="absolute left-0 right-0 -bottom-0.5 h-[2px] rounded-full bg-[#E50914]"
                    />
                  )}
                </Link>
              )
            })}
          </nav>
        </div>

        {/* Right Side: Random Icon, Search, Notifications & Profile Avatar */}
        <div className="flex items-center gap-3 md:gap-3.5 lg:gap-5 xl:gap-6 text-white shrink-0">
          <button
            type="button"
            onClick={handleRandomPick}
            disabled={isPickingRandom}
            className="group text-white/85 hover:text-[#E50914] transition-colors duration-200 cursor-pointer active:scale-90 disabled:opacity-60"
            title="Random title"
            aria-label="Random title"
          >
            {isPickingRandom ? (
              <RefreshCw className="w-[18px] h-[18px] animate-spin text-[#E50914]" />
            ) : (
              <Shuffle className="w-[18px] h-[18px] transition-transform duration-300 group-hover:rotate-180" />
            )}
          </button>

          <Link
            to="/search"
            className="text-white/85 hover:text-white transition-colors duration-200 cursor-pointer"
            aria-label="Search"
          >
            <Search className="w-[18px] h-[18px]" />
          </Link>

          <NotificationBell />

          {/* Crimson + Navy Circular Profile Avatar with dropdown arrow */}
          <div className="relative">
            <button
              onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
              className="flex items-center gap-2 group cursor-pointer focus:outline-none"
              aria-label="User profile"
            >
              <div className="w-7 h-7 lg:w-8 lg:h-8 rounded-full bg-gradient-to-br from-[#E50914] via-[#7F1D1D] to-[#1E3A8A] flex items-center justify-center text-[#F8FAFC] text-xs font-black shadow-md border border-white/20 ring-2 ring-transparent group-hover:ring-white/40 transition-all overflow-hidden">
                {user?.avatarUrl ? (
                  isVideoMedia(user.avatarUrl) ? (
                    <video
                      src={user.avatarUrl}
                      autoPlay
                      loop
                      muted
                      playsInline
                      preload="auto"
                      className="w-full h-full object-cover pointer-events-none transform-gpu"
                    />
                  ) : (
                    <img src={user.avatarUrl} alt={user.username} className="w-full h-full object-cover" />
                  )
                ) : user?.username ? (
                  user.username[0].toUpperCase()
                ) : (
                  'C'
                )}
              </div>
              <ChevronDown
                className={`w-3.5 h-3.5 text-white/80 group-hover:text-white transition-transform duration-200 ${
                  profileDropdownOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {/* Profile Dropdown */}
            <AnimatePresence>
              {profileDropdownOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 8, scale: 0.95 }}
                  transition={{ duration: 0.15 }}
                  className="absolute right-0 mt-3 w-52 rounded-lg bg-[#191919] border border-white/10 shadow-2xl py-2 z-50 text-sm overflow-hidden"
                >
                  {user ? (
                    <div className="px-4 py-2 border-b border-white/10">
                      <p className="text-[11px] text-neutral-400">Signed in as</p>
                      <p className="text-xs font-semibold text-white truncate">{user.name || user.username}</p>
                      {user.email && <p className="text-[10px] text-neutral-400 truncate mt-0.5">{user.email}</p>}
                    </div>
                  ) : (
                    <div className="p-2 border-b border-white/10">
                      <Link
                        to="/auth"
                        className="w-full px-3 py-1.5 rounded-md bg-[#E50914] hover:bg-[#d00812] text-white text-xs font-semibold flex items-center justify-center transition-colors shadow-sm"
                      >
                        Sign In / Register
                      </Link>
                    </div>
                  )}

                  <Link
                    to="/profile"
                    className="block px-4 py-2 text-[#e5e5e5] hover:text-white hover:bg-white/10 transition-colors"
                  >
                    Account
                  </Link>

                  <Link
                    to="/feedback"
                    className="block px-4 py-2 text-[#e5e5e5] hover:text-white hover:bg-white/10 transition-colors"
                  >
                    Send Feedback
                  </Link>

                  {/* Holiday Mode Quick Toggle */}
                  <button
                    onClick={() => {
                      toggleChristmas()
                    }}
                    className="w-full text-left px-4 py-2 text-xs flex items-center justify-between text-[#e5e5e5] hover:text-white hover:bg-white/10 transition-colors border-t border-white/5 cursor-pointer"
                  >
                    <span className="flex items-center gap-1.5">
                      <Snowflake className="w-3.5 h-3.5 text-blue-300" />
                      Holiday Mode
                    </span>
                    <span
                      className={`text-[10px] px-1.5 py-0.5 rounded font-semibold ${
                        isChristmas ? 'bg-[#E50914] text-white' : 'bg-white/10 text-white/50'
                      }`}
                    >
                      {isChristmas ? 'ON' : 'OFF'}
                    </span>
                  </button>

                  {user && (
                    <button
                      onClick={() => {
                        signOut()
                        setProfileDropdownOpen(false)
                      }}
                      className="w-full text-left px-4 py-2 text-xs text-red-400 hover:text-red-300 hover:bg-white/5 transition-colors border-t border-white/5 cursor-pointer"
                    >
                      Sign Out
                    </button>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Mobile Menu Toggle */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden text-white/90 hover:text-white cursor-pointer ml-1"
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="md:hidden bg-[#141414]/98 backdrop-blur-xl border-b border-white/10 px-8 py-5 flex flex-col gap-2 shadow-2xl"
          >
            {NAV_LINKS.map(({ label, path, icon: Icon }) => {
              const isActive =
                path === '/' ? location.pathname === '/' : location.pathname.startsWith(path)

              if (path === '/tv') {
                return (
                  <div key={path} className="flex flex-col">
                    <button
                      type="button"
                      onClick={() => setMobileTvOpen((prev) => !prev)}
                      className={`py-2.5 text-base flex items-center justify-between cursor-pointer transition-colors ${
                        isActive ? 'text-white font-bold' : 'text-[#b3b3b3] hover:text-white font-normal'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2.5">
                        <Icon className={`w-4 h-4 ${isActive ? 'text-[#E50914]' : 'text-white/60'}`} />
                        <span>{label}</span>
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 transition-transform duration-200 ${
                          mobileTvOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {mobileTvOpen && (
                      <div className="pl-6 flex flex-col divide-y divide-white/[0.06] border-l border-white/10 ml-2 mb-1">
                        {TV_DROPDOWN_LINKS.map((item) => (
                          <Link
                            key={item.to}
                            to={item.to}
                            className="py-2 text-sm text-[#cfcfcf] hover:text-white transition-colors"
                          >
                            {item.label}
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                )
              }

              return (
                <Link
                  key={path}
                  to={path}
                  className={`py-2.5 text-base inline-flex items-center gap-2.5 transition-colors ${
                    isActive ? 'text-white font-bold' : 'text-[#b3b3b3] hover:text-white font-normal'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? 'text-[#E50914]' : 'text-white/60'}`} />
                  <span>{label}</span>
                </Link>
              )
            })}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Random Pick Feedback Toast */}
      <AnimatePresence>
        {randomToast && (
          <motion.div
            initial={{ opacity: 0, y: -12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.96 }}
            transition={{ duration: 0.18 }}
            className="fixed top-20 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-lg bg-[#191919]/95 border border-[#E50914]/40 text-xs font-medium text-white shadow-2xl backdrop-blur-md pointer-events-none"
          >
            {randomToast}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Subtle frosted snowdrift edge along the navbar when scrolled */}
      {isChristmas && isScrolled && (
        <BarSnowCap className="absolute left-0 right-0 -bottom-2.5 h-3 opacity-70" />
      )}
    </motion.header>
  )
}