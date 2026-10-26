import { Link } from 'react-router-dom'

function GithubIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
      />
    </svg>
  )
}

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
  return (
    <footer className="w-full bg-[#141414] text-[#808080] text-xs pt-16 pb-12 px-4 sm:px-8 md:px-12 lg:px-16 border-t border-white/[0.05]">
      <div className="max-w-5xl mx-auto">
        {/* Social Icons */}
        <div className="flex items-center gap-4 mb-6 text-white/70">
          <a
            href="https://github.com"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-white transition-colors"
            aria-label="GitHub"
          >
            <GithubIcon className="w-6 h-6" />
          </a>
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

        {/* Service Code Button */}
        <div className="mb-6">
          <button className="border border-[#808080] hover:text-white px-2 py-1.5 text-xs text-[#808080] transition-colors cursor-pointer">
            Service Code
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
