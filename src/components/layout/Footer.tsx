import useSpookyTheme from '@/hooks/useSpookyTheme'

export default function Footer() {
  const { isSpooky, toggleSpooky } = useSpookyTheme()

  return (
    <footer className="w-full bg-[#141414] text-[#808080] text-xs pt-14 pb-28 sm:pb-28 md:pb-12 px-4 sm:px-8 md:px-12 lg:px-16 border-t border-white/[0.05]">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* About the Site */}
        <div>
          <h3 className="text-white/90 text-sm font-semibold mb-2.5 tracking-wide">
            About Cineverse
          </h3>
          <p className="text-[#a0a0a0] text-xs leading-relaxed max-w-3xl">
            Cineverse is your destination for discovering movies, TV shows, and anime.
            Browse trending titles, explore curated collections, and stay updated with
            comprehensive metadata, ratings, and trailers powered by the TMDB API.
          </p>
        </div>

        {/* Clean Disclaimer */}
        <div className="rounded-lg bg-white/[0.02] border border-white/[0.06] p-4">
          <h4 className="text-white/80 text-xs font-medium mb-1.5 uppercase tracking-wider">
            Disclaimer
          </h4>
          <p className="text-[#757575] text-[11px] leading-relaxed">
            Cineverse does not host, upload, or store any media or video files on its servers. All metadata, artwork, and descriptions are provided via third-party APIs (such as The Movie Database — TMDB). This platform operates purely as an informational catalog and media discovery tool.
          </p>
        </div>

        {/* Bottom Bar: Copyright & Actions */}
        <div className="pt-2 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-t border-white/[0.05]">
          <p className="text-[11px] text-[#606060]">
            © {new Date().getFullYear()} Cineverse. Powered by TMDB API. All rights reserved.
          </p>

          <button
            onClick={toggleSpooky}
            type="button"
            className="border border-[#808080]/50 hover:border-white text-white/80 hover:text-white px-2.5 py-1 text-xs transition-colors cursor-pointer flex items-center gap-1.5 rounded"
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
      </div>
    </footer>
  )
}
