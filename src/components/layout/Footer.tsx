import { ExternalLink, Snowflake } from 'lucide-react'
import { Link } from 'react-router-dom'
import useChristmasTheme from '@/hooks/useChristmasTheme'
import DiscordIcon from '@/components/common/DiscordIcon'
import TelegramIcon from '@/components/common/TelegramIcon'
import { BarSnowCap } from '@/components/common/SnowDriftCap'
import NewYearBanner from '@/components/common/NewYearBanner'
import { BrandLogo } from '@/components/common/BrandLogo'

const CURRENT_YEAR = new Date().getFullYear()
const DISCORD_INVITE_URL = 'https://discord.gg/AgFTWxj4ds'
const TELEGRAM_CHANNEL_URL = 'https://t.me/+Akx-ab6v5bE5NDhl'
const ANIME_SITES = [
  { label: 'AniHosts', url: 'https://anihosts.xyz/' },
  { label: 'AnimeTVPlus', url: 'https://animetvplus.xyz/' },
]

export default function Footer() {
  const { isChristmas, toggleChristmas } = useChristmasTheme()

  return (
    <footer className="relative w-full bg-[#141414] text-[#808080] text-xs pt-14 pb-28 sm:pb-28 lg:pb-12 px-4 sm:px-8 md:px-12 lg:px-16 border-t border-white/[0.05]">
      {isChristmas && (
        <BarSnowCap className="absolute -top-2 left-0 right-0 h-3 opacity-65" />
      )}
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Brand Logo + Telegram Channel CTA */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Link to="/" className="inline-flex items-center" aria-label="AnixTV Home">
            <BrandLogo size="md" />
          </Link>
          <a
            href={TELEGRAM_CHANNEL_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="group inline-flex items-center gap-3 rounded-full border border-[#229ED9]/40 bg-[#229ED9]/10 px-4 py-2 transition-all hover:border-[#229ED9]/80 hover:bg-[#229ED9]/20"
            aria-label="Join AnixTV Updates on Telegram"
          >
            <TelegramIcon className="h-9 w-9 shrink-0 transition-transform group-hover:scale-105" />
            <span className="flex flex-col leading-tight">
              <span className="text-[10px] font-semibold uppercase tracking-widest text-[#7FD3F7]">
                Telegram Channel
              </span>
              <span className="text-sm font-semibold text-white transition-colors group-hover:text-[#DFF5FF]">
                Join AnixTV Updates
              </span>
            </span>
            <ExternalLink className="ml-1 h-3.5 w-3.5 text-[#7FD3F7] opacity-70 transition-opacity group-hover:opacity-100" />
          </a>
        </div>

        {/* Navigational Links */}
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-gray-400">
          <Link to="/" className="hover:text-white transition-colors">Home</Link>
          <Link to="/movies" className="hover:text-white transition-colors">Movies</Link>
          <Link to="/tv" className="hover:text-white transition-colors">TV Shows</Link>
          <Link to="/anime" className="hover:text-white transition-colors">Anime</Link>
          <Link to="/trending" className="hover:text-white transition-colors">Trending</Link>
          <Link to="/search" className="hover:text-white transition-colors">Search</Link>
          <a
            href={DISCORD_INVITE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-white text-gray-400 transition-colors inline-flex items-center gap-1.5 font-medium"
            aria-label="Join our Discord community"
          >
            <DiscordIcon className="w-3.5 h-3.5 text-[#5865F2]" />
            <span>Discord</span>
          </a>
        </div>

        {/* Anime Sites */}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs">
          <span className="text-white/80 font-semibold">Watch Anime</span>
          {ANIME_SITES.map((site) => (
            <a
              key={site.url}
              href={site.url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-gray-400 hover:text-white transition-colors inline-flex items-center gap-1 font-medium"
            >
              <span>{site.label}</span>
              <ExternalLink className="w-3 h-3 opacity-70" />
            </a>
          ))}
        </div>

        {/* About the Site */}
        <div>
          <h3 className="text-white/90 text-sm font-semibold mb-2.5 tracking-wide">
            About AnixTV
          </h3>
          <p className="text-[#a0a0a0] text-xs leading-relaxed max-w-3xl">
            AnixTV is your destination for discovering movies, TV shows, and anime.
            Browse trending titles, explore curated collections, and stay updated with
            comprehensive metadata, ratings, and trailers powered by the TMDB API.
          </p>
        </div>

        {/* New Year 2027 Countdown */}
        <NewYearBanner />

        {/* Clean Disclaimer */}
        <div className="rounded-lg bg-white/[0.02] border border-white/[0.06] p-4">
          <h4 className="text-white/80 text-xs font-medium mb-1.5 uppercase tracking-wider">
            Disclaimer
          </h4>
          <p className="text-[#757575] text-[11px] leading-relaxed">
            AnixTV does not host, upload, or store any media or video files on its servers. All metadata, artwork, and descriptions are provided via third-party APIs (such as The Movie Database — TMDB). This platform operates purely as an informational catalog and media discovery tool.
          </p>
        </div>

        {/* Bottom Bar: Copyright, Community & Holiday Mode Toggle */}
        <div className="pt-2 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-t border-white/[0.05]">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[#606060]">
            <p>© {CURRENT_YEAR} AnixTV. All rights reserved.</p>
            <span className="hidden sm:inline text-white/10">•</span>
            <a
              href={DISCORD_INVITE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#5865F2] hover:text-[#7983f5] transition-colors"
            >
              Discord Server
            </a>
          </div>

          <button
            onClick={toggleChristmas}
            type="button"
            className="border border-white/10 hover:border-white/30 text-white/80 hover:text-white px-3 py-1.5 text-xs transition-all cursor-pointer flex items-center gap-2 rounded-lg bg-white/[0.03] active:scale-95"
            aria-label="Toggle Holiday Theme"
            aria-pressed={isChristmas}
          >
            <Snowflake
              className={`w-3.5 h-3.5 ${
                isChristmas ? 'text-sky-300' : 'text-white/40'
              }`}
            />
            <span>Holiday Mode</span>
            <span
              className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                isChristmas
                  ? 'bg-[#E50914] text-white shadow-sm shadow-[#E50914]/40'
                  : 'bg-white/10 text-white/50'
              }`}
            >
              {isChristmas ? 'ON' : 'OFF'}
            </span>
          </button>
        </div>
      </div>
    </footer>
  )
}
