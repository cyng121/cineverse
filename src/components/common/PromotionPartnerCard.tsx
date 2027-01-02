import { useState } from 'react'
import { ArrowUpRight } from 'lucide-react'
import DiscordIcon from '@/components/common/DiscordIcon'

interface PartnerLink {
  id: 'instagram' | 'youtube' | 'discord'
  label: string
  handle: string
  url: string
  ariaLabel: string
  hoverClass: string
  iconClass: string
}

const PARTNER = {
  name: 'VELVETX',
  avatarUrl: '/assets/aistudio/image_705961a4.png',
  kicker: 'Official Promotion Partner',
  description: 'Explore anime edits, creator drops, and community hangouts.',
  links: [
    {
      id: 'instagram',
      label: 'Instagram',
      handle: '@velvetx_am',
      url: 'https://www.instagram.com/velvetx_am?lqvp=MW9jcnpycmplaXVrcw==',
      ariaLabel: 'Follow velvetx_am on Instagram',
      hoverClass: 'hover:bg-[#E4405F]/[0.14] hover:text-white focus-visible:ring-[#E4405F]/60',
      iconClass: 'text-[#E4405F]',
    },
    {
      id: 'youtube',
      label: 'YouTube',
      handle: '@velvetx_am',
      url: 'https://youtube.com/@velvetx_am?si=5se-zGrToaqXig84',
      ariaLabel: 'Subscribe to velvetx_am on YouTube',
      hoverClass: 'hover:bg-[#FF0000]/[0.14] hover:text-white focus-visible:ring-[#FF0000]/60',
      iconClass: 'text-[#FF3333]',
    },
    {
      id: 'discord',
      label: 'Discord',
      handle: 'Join server',
      url: 'https://discord.gg/AgJV3K3eDJ',
      ariaLabel: 'Join velvetx_am Discord server',
      hoverClass: 'hover:bg-[#5865F2]/[0.16] hover:text-white focus-visible:ring-[#5865F2]/60',
      iconClass: 'text-[#7289DA]',
    },
  ] satisfies PartnerLink[],
}

function InstagramIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  )
}

function YouTubeIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
    </svg>
  )
}

function PartnerPlatformIcon({ id, className }: { id: PartnerLink['id']; className: string }) {
  if (id === 'instagram') return <InstagramIcon className={className} />
  if (id === 'youtube') return <YouTubeIcon className={className} />
  return <DiscordIcon className={className} />
}

/**
 * Standalone Promotion Partner spotlight band rendered in the Footer.
 * Highlights AnixTV's partner (velvetx_am) with direct Instagram, YouTube, and Discord actions.
 */
export default function PromotionPartnerCard() {
  const [avatarFailed, setAvatarFailed] = useState(false)

  return (
    <section
      aria-label={`Promotion Partner ${PARTNER.name}`}
      className="relative overflow-hidden rounded-xl bg-[#19191c] border border-white/[0.08]"
    >
      {/* Subtle velvet-tinted top highlight hairline */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#E4405F]/50 to-[#5865F2]/40"
      />
      {/* Restrained ambient glow behind partner emblem */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-16 -left-16 h-44 w-44 rounded-full bg-[#E4405F]/[0.07] blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-16 -right-12 h-44 w-44 rounded-full bg-[#5865F2]/[0.08] blur-3xl"
      />

      <div className="relative flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5 p-4 sm:p-5">
        {/* Partner Identity */}
        <div className="flex items-start sm:items-center gap-3.5 min-w-0">
          {!avatarFailed ? (
            <img
              src={PARTNER.avatarUrl}
              alt={`${PARTNER.name} logo`}
              referrerPolicy="no-referrer"
              onError={() => setAvatarFailed(true)}
              className="h-14 w-14 shrink-0 rounded-full object-cover object-center ring-1 ring-white/20 shadow-[0_6px_18px_rgba(228,64,95,0.22)]"
            />
          ) : (
            <div
              aria-hidden="true"
              className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#341825] via-[#221728] to-[#171822] text-white font-bold text-lg tracking-tight shadow-inner ring-1 ring-white/15"
            >
              VX
            </div>
          )}

          <div className="min-w-0 space-y-0.5">
            <p className="text-[11px] font-medium text-white/50 tracking-wide">
              {PARTNER.kicker}
            </p>
            <h3 className="text-base sm:text-lg font-semibold text-white tracking-tight truncate">
              {PARTNER.name}
            </h3>
            <p className="text-xs text-[#a0a0a0] leading-snug max-w-md">
              {PARTNER.description}
            </p>
          </div>
        </div>

        {/* Social Channel Actions */}
        <div className="grid grid-cols-1 sm:grid-cols-3 lg:flex lg:flex-nowrap items-stretch gap-2 shrink-0">
          {PARTNER.links.map((link) => (
            <a
              key={link.id}
              href={link.url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={link.ariaLabel}
              className={`group flex items-center justify-between gap-3 min-h-[44px] px-4 py-2 rounded-lg bg-white/[0.04] text-gray-200 transition-all duration-150 ease-out active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 whitespace-nowrap shrink-0 ${link.hoverClass}`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <PartnerPlatformIcon id={link.id} className={`w-4 h-4 shrink-0 ${link.iconClass}`} />
                <span className="flex flex-col leading-tight text-left">
                  <span className="text-xs font-semibold text-white">{link.label}</span>
                  <span className="text-[10px] text-white/45 group-hover:text-white/70 transition-colors">
                    {link.handle}
                  </span>
                </span>
              </span>
              <ArrowUpRight className="w-3.5 h-3.5 text-white/40 group-hover:text-white group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all duration-150 shrink-0" />
            </a>
          ))}
        </div>
      </div>
    </section>
  )
}
