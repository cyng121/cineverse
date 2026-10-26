import { Link } from 'react-router-dom'
import useSpookyTheme from '@/hooks/useSpookyTheme'

const FOOTER_LINKS = [
  { label: 'Audio Description', path: '/' },
  { label: 'Help Centre', path: '/' },
  { label: 'Gift Cards', path: '/' },
  { label: 'Media Centre', path: '/' },
  { label: 'Investor Relations', path: '/' },
  { label: 'Jobs', path: '/' },
  { label: 'Terms of Use', path: '/' },
  { label: 'Privacy', path: '/' },
  { label: 'Legal Notices', path: '/' },
  { label: 'Cookie Preferences', path: '/' },
  { label: 'Corporate Information', path: '/' },
  { label: 'Contact Us', path: '/' },
]

export default function Footer() {
  const { isSpooky, toggleSpooky } = useSpookyTheme()

  return (
    <footer className="w-full bg-[#141414] text-[#808080] text-xs pt-16 pb-28 sm:pb-28 md:pb-12 px-4 sm:px-8 md:px-12 lg:px-16 border-t border-white/[0.05]">
      <div className="max-w-5xl mx-auto">
        {/* About the Site */}
        <div className="mb-8">
          <h3 className="text-white/90 text-sm font-semibold mb-3 tracking-wide">
            About Cineverse
          </h3>
          <p className="text-[#a0a0a0] text-xs leading-relaxed max-w-2xl">
            Cineverse is your ultimate destination for discovering movies, TV shows, and anime.
            Browse trending titles, explore curated collections, and enjoy a seamless streaming
            experience — all in one beautifully crafted platform. Powered by the TMDB API,
            Cineverse delivers accurate metadata, ratings, and trailers so you never miss what's
            worth watching. Fully functional, fast, and always up to date.
          </p>
        </div>

        {/* 4-column Links Grid (Netflix Standard) */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-4 mb-8">
          {FOOTER_LINKS.map(({ label, path }) => (
            <Link
              key={label}
              to={path}
              className="hover:underline transition-colors leading-relaxed"
            >
              {label}
            </Link>
          ))}
        </div>

        {/* Actions Row */}
        <div className="flex items-center gap-3 mb-6">
          <button className="border border-[#808080] hover:text-white px-2.5 py-1.5 text-xs text-[#808080] transition-colors cursor-pointer">
            Service Code
          </button>
          <button
            onClick={toggleSpooky}
            type="button"
            className="border border-[#808080]/70 hover:border-white text-white/90 hover:text-white px-2.5 py-1.5 text-xs transition-colors cursor-pointer flex items-center gap-1.5"
            aria-pressed={isSpooky}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                isSpooky ? 'bg-[#ff7a1a]' : 'bg-[#505050]'
              }`}
            />
            <span>Spooky Mode: {isSpooky ? 'On' : 'Off'}</span>
          </button>
        </div>

        {/* Copyright */}
        <p className="text-[11px] text-[#606060]">
          © 2026 Cineverse. Powered by TMDB API.
        </p>
      </div>
    </footer>
  )
}
