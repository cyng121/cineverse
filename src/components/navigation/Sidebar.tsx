import { useState, useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  Home,
  Tv,
  Film,
  Flame,
  Search,
  Settings,
  User,
  ChevronDown,
  Menu,
  X,
} from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { AnimeIcon } from '@/components/navigation/Dock'

const NAV_LINKS = [
  { label: 'Home', path: '/', icon: Home },
  { label: 'TV Shows', path: '/tv', icon: Tv },
  { label: 'Movies', path: '/movies', icon: Film },
  { label: 'Anime', path: '/anime', icon: AnimeIcon },
  { label: 'Upcoming & New', path: '/trending', icon: Flame },
]

export default function Sidebar() {
  const location = useLocation()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false)

  // Close mobile drawer on route change
  useEffect(() => {
    setMobileOpen(false)
    setProfileDropdownOpen(false)
  }, [location.pathname])

  // Prevent body scroll when mobile menu is open
  useEffect(() => {
    if (mobileOpen) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = 'unset'
    }
    return () => {
      document.body.style.overflow = 'unset'
    }
  }, [mobileOpen])

  return (
    <>
      {/* ─── Mobile Top Header Bar (< md) ─────────────────────────── */}
      <header className="md:hidden fixed top-0 left-0 right-0 h-14 bg-[#141414]/95 backdrop-blur-xl border-b border-white/[0.08] z-40 flex items-center justify-between px-4">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setMobileOpen(true)}
            className="p-1.5 text-white/80 hover:text-white cursor-pointer"
            aria-label="Open navigation menu"
          >
            <Menu className="w-6 h-6" />
          </button>
          <Link to="/" className="flex items-center">
            <span className="font-[family-name:var(--font-logo)] text-2xl tracking-wider text-[#E50914] leading-none select-none">
              CINEVERSE
            </span>
          </Link>
        </div>

        <div className="flex items-center gap-3">
          <Link
            to="/search"
            className="p-1.5 text-white/80 hover:text-white transition-colors"
            aria-label="Search"
          >
            <Search className="w-5 h-5" />
          </Link>
          <Link
            to="/profile"
            className="w-7 h-7 rounded-full bg-gradient-to-br from-[#E50914] via-[#7F1D1D] to-[#1E3A8A] flex items-center justify-center text-[#F8FAFC] text-xs font-black shadow-md border border-white/20"
            aria-label="My Profile"
          >
            C
          </Link>
        </div>
      </header>

      {/* ─── Mobile Drawer Backdrop Overlay ───────────────────────── */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setMobileOpen(false)}
            className="md:hidden fixed inset-0 bg-black/80 backdrop-blur-sm z-50"
          />
        )}
      </AnimatePresence>

      {/* ─── Fixed Vertical Sidebar (Desktop & Mobile Drawer) ──────── */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 w-64 bg-[#141414] border-r border-white/[0.08] flex flex-col justify-between py-6 px-4 transition-transform duration-300 ease-in-out md:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
      >
        {/* Top: Logo & Close Button (on mobile) */}
        <div>
          <div className="flex items-center justify-between px-2 mb-6">
            <Link to="/" className="flex items-center">
              <span className="font-[family-name:var(--font-logo)] text-3xl tracking-wider text-[#E50914] leading-none select-none">
                CINEVERSE
              </span>
            </Link>

            {/* Mobile Close Button */}
            <button
              onClick={() => setMobileOpen(false)}
              className="md:hidden p-1 text-white/70 hover:text-white cursor-pointer"
              aria-label="Close menu"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          {/* Search Bar / Action */}
          <Link
            to="/search"
            className="flex items-center gap-3 px-3.5 py-2.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.09] border border-white/[0.07] text-[#e5e5e5] text-sm transition-all duration-200 mb-6 group cursor-pointer"
          >
            <Search className="w-4 h-4 text-white/60 group-hover:text-white transition-colors" />
            <span className="font-normal text-xs text-white/60 group-hover:text-white/90 transition-colors">
              Search movies, TV...
            </span>
          </Link>

          {/* Navigation Links */}
          <nav className="flex flex-col gap-1.5">
            <span className="text-[11px] font-bold text-white/40 tracking-wider uppercase px-3 mb-1">
              Menu
            </span>

            {NAV_LINKS.map(({ label, path, icon: Icon }) => {
              const isActive =
                path === '/' ? location.pathname === '/' : location.pathname.startsWith(path)

              return (
                <Link
                  key={path}
                  to={path}
                  className={`flex items-center gap-3.5 px-3.5 py-2.5 rounded-lg text-sm transition-all duration-200 group relative ${
                    isActive
                      ? 'bg-[#2563EB]/15 text-white font-bold'
                      : 'text-[#a3a3a3] hover:text-white hover:bg-white/[0.05] font-medium'
                  }`}
                >
                  {/* Left Active Indicator Bar */}
                  {isActive && (
                    <motion.div
                      layoutId="activeSidebarIndicator"
                      className="absolute left-0 top-1.5 bottom-1.5 w-1 rounded-r-full bg-gradient-to-b from-[#3B82F6] to-[#CBD5E1]"
                      transition={{ type: 'spring', stiffness: 350, damping: 30 }}
                    />
                  )}

                  <Icon
                    className={`w-5 h-5 transition-colors ${
                      isActive ? 'text-[#60A5FA]' : 'text-white/60 group-hover:text-white'
                    }`}
                  />
                  <span>{label}</span>
                </Link>
              )
            })}
          </nav>
        </div>

        {/* Bottom: User Profile & Account Dropdown */}
        <div className="pt-4 border-t border-white/[0.08]">
          <div className="relative">
            <button
              onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
              className="w-full flex items-center justify-between p-2 rounded-lg hover:bg-white/[0.06] transition-colors cursor-pointer group text-left"
              aria-label="User account menu"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#E50914] via-[#7F1D1D] to-[#1E3A8A] flex items-center justify-center text-[#F8FAFC] text-xs font-black shadow-md border border-white/20 ring-2 ring-transparent group-hover:ring-white/30 transition-all">
                  C
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="text-xs font-bold text-white truncate">Cineverse User</span>
                  <span className="text-[10px] text-white/50 truncate">Premium Member</span>
                </div>
              </div>
              <ChevronDown
                className={`w-4 h-4 text-white/60 group-hover:text-white transition-transform duration-200 ${
                  profileDropdownOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {/* Profile Dropdown Popover */}
            <AnimatePresence>
              {profileDropdownOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 8, scale: 0.95 }}
                  transition={{ duration: 0.15 }}
                  className="absolute bottom-full left-0 right-0 mb-2 rounded-lg bg-[#1a1a1a] border border-white/10 shadow-2xl py-2 z-50 text-xs"
                >
                  <Link
                    to="/profile"
                    className="flex items-center gap-2.5 px-3.5 py-2 text-[#e5e5e5] hover:text-white hover:bg-white/10 transition-colors"
                  >
                    <User className="w-4 h-4 text-white/60" />
                    <span>Account</span>
                  </Link>
                  <Link
                    to="/settings"
                    className="flex items-center gap-2.5 px-3.5 py-2 text-[#e5e5e5] hover:text-white hover:bg-white/10 transition-colors"
                  >
                    <Settings className="w-4 h-4 text-white/60" />
                    <span>Settings</span>
                  </Link>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </aside>
    </>
  )
}
