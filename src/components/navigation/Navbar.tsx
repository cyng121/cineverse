import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Link, useLocation } from 'react-router-dom'
import { Search, ChevronDown, Menu, X, Snowflake } from 'lucide-react'
import SantaHat from '@/components/common/SantaHat'
import { LogoSnowCap, BarSnowCap } from '@/components/common/SnowDriftCap'
import NotificationBell from '@/components/navigation/NotificationBell'
import useChristmasTheme from '@/hooks/useChristmasTheme'
import { getCurrentUser, onAuthStateChange, signOut, type AuthUser } from '@/services/auth/authService'
import { isVideoMedia } from '@/utils/mediaStorage'

const NAV_LINKS = [
  { label: 'Home', path: '/' },
  { label: 'TV Shows', path: '/tv' },
  { label: 'Movies', path: '/movies' },
  { label: 'Anime', path: '/anime' },
  { label: 'Upcoming & New', path: '/trending' },
]

export default function Navbar() {
  const location = useLocation()
  const { isChristmas, toggleChristmas } = useChristmasTheme()
  const [isScrolled, setIsScrolled] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false)
  const [user, setUser] = useState<AuthUser | null>(() => getCurrentUser())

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
    setProfileDropdownOpen(false)
  }, [location.pathname])

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-colors duration-400 ease-in-out ${
        isScrolled
          ? 'bg-[#141414] shadow-lg shadow-black/70'
          : 'bg-gradient-to-b from-black/90 via-black/50 to-transparent'
      }`}
    >
      {/* Generous edge padding so logo and profile never touch the screen border */}
      <div className="h-16 md:h-[70px] px-8 sm:px-12 md:px-16 lg:px-20 xl:px-24 flex items-center justify-between">
        {/* Left Side: Brand Logo + Primary Nav Links */}
        <div className="flex items-center gap-10 lg:gap-14">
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
              className={`font-[family-name:var(--font-logo)] text-3xl sm:text-4xl tracking-wider text-[#E50914] leading-none select-none ${
                isChristmas ? 'drop-shadow-[0_0_12px_rgba(224,242,254,0.22)]' : ''
              }`}
            >
              CINEVERSE
            </span>
          </Link>

          {/* Desktop Nav Links */}
          <nav className="hidden md:flex items-center gap-6 lg:gap-7 text-sm">
            {NAV_LINKS.map(({ label, path }) => {
              const isActive =
                path === '/' ? location.pathname === '/' : location.pathname.startsWith(path)
              return (
                <Link
                  key={path}
                  to={path}
                  className={`transition-colors duration-200 select-none ${
                    isActive
                      ? 'text-white font-bold'
                      : 'text-[#e5e5e5] hover:text-[#b3b3b3] font-normal'
                  }`}
                >
                  {label}
                </Link>
              )
            })}
          </nav>
        </div>

        {/* Right Side: Search & Profile Avatar */}
        <div className="flex items-center gap-6 lg:gap-7 text-white">
          <Link
            to="/search"
            className="text-white/90 hover:text-white transition-colors cursor-pointer"
            aria-label="Search"
          >
            <Search className="w-5 h-5" />
          </Link>

          <NotificationBell />

          {/* Crimson + Navy Circular Profile Avatar with dropdown arrow */}
          <div className="relative">
            <button
              onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
              className="flex items-center gap-2 group cursor-pointer focus:outline-none"
              aria-label="User profile"
            >
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#E50914] via-[#7F1D1D] to-[#1E3A8A] flex items-center justify-center text-[#F8FAFC] text-xs font-black shadow-md border border-white/20 ring-2 ring-transparent group-hover:ring-white/40 transition-all overflow-hidden">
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
            className="md:hidden bg-[#141414]/98 backdrop-blur-xl border-b border-white/10 px-8 py-5 flex flex-col gap-3 shadow-2xl"
          >
            {NAV_LINKS.map(({ label, path }) => {
              const isActive =
                path === '/' ? location.pathname === '/' : location.pathname.startsWith(path)
              return (
                <Link
                  key={path}
                  to={path}
                  className={`py-2 text-base ${
                    isActive ? 'text-white font-bold' : 'text-[#b3b3b3] hover:text-white font-normal'
                  }`}
                >
                  {label}
                </Link>
              )
            })}
          </motion.div>
        )}
      </AnimatePresence>
      {/* Subtle frosted snowdrift edge along the navbar when scrolled */}
      {isChristmas && isScrolled && (
        <BarSnowCap className="absolute left-0 right-0 -bottom-2.5 h-3 opacity-70" />
      )}
    </header>
  )
}