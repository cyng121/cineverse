import React from 'react'

interface SantaHatProps {
  className?: string
}

/**
 * High-quality vector Santa Hat accent.
 * Designed to sit gracefully over the first letter 'C' of Cineverse or avatars.
 */
export const SantaHat: React.FC<SantaHatProps> = ({ className = 'w-6 h-6' }) => {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`select-none pointer-events-none drop-shadow-[0_2px_8px_rgba(229,9,20,0.4)] ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="santaRed" x1="16" y1="12" x2="48" y2="44" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FF2E36" />
          <stop offset="0.6" stopColor="#E50914" />
          <stop offset="1" stopColor="#990008" />
        </linearGradient>
        <linearGradient id="santaTrim" x1="10" y1="40" x2="54" y2="48" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FFFFFF" />
          <stop offset="0.5" stopColor="#F1F5F9" />
          <stop offset="1" stopColor="#CBD5E1" />
        </linearGradient>
        <radialGradient id="pompomGlow" cx="54" cy="36" r="8" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FFFFFF" />
          <stop offset="0.8" stopColor="#E2E8F0" />
          <stop offset="1" stopColor="#94A3B8" />
        </radialGradient>
      </defs>

      {/* Red Velvet Cap body curving down to the right */}
      <path
        d="M16 42C17 28 28 14 36 10C42 7 46 16 49 24C51 30 52 35 54 36C50 34 44 32 38 34C28 36 20 40 16 42Z"
        fill="url(#santaRed)"
      />

      {/* Fold Shadow Detail */}
      <path
        d="M34 16C37 20 42 27 48 30C45 28 38 25 34 16Z"
        fill="#7F090E"
        opacity="0.4"
      />

      {/* Fluffy Bottom Trim */}
      <rect
        x="12"
        y="40"
        width="38"
        height="11"
        rx="5.5"
        fill="url(#santaTrim)"
        stroke="#E2E8F0"
        strokeWidth="0.75"
      />

      {/* Trim puffs for realistic texture */}
      <circle cx="16" cy="45.5" r="4.5" fill="#FFFFFF" opacity="0.9" />
      <circle cx="24" cy="45.5" r="5" fill="#FFFFFF" opacity="0.95" />
      <circle cx="32" cy="45.5" r="5" fill="#FFFFFF" />
      <circle cx="40" cy="45.5" r="5" fill="#FFFFFF" opacity="0.95" />
      <circle cx="46" cy="45.5" r="4.5" fill="#FFFFFF" opacity="0.9" />

      {/* Fluffy Pom-Pom at tip */}
      <circle cx="53.5" cy="36.5" r="5.5" fill="url(#pompomGlow)" stroke="#E2E8F0" strokeWidth="0.5" />
      <circle cx="52.5" cy="35" r="2" fill="#FFFFFF" opacity="0.8" />
    </svg>
  )
}

export default SantaHat
