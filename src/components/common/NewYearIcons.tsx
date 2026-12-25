import React from 'react'

interface NewYearAccentProps {
  className?: string
}

/**
 * Handcrafted golden firework starburst emblem for New Year 2027 mode.
 */
export const NewYearStarburstIcon: React.FC<NewYearAccentProps> = ({
  className = 'w-5 h-5 sm:w-6 sm:h-6',
}) => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`inline-block shrink-0 select-none drop-shadow-[0_2px_8px_rgba(245,196,81,0.45)] ${className}`}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="nyGoldBurst" x1="4" y1="4" x2="28" y2="28" gradientUnits="userSpaceOnUse">
        <stop stopColor="#FEF3C7" />
        <stop offset="0.5" stopColor="#F5C451" />
        <stop offset="1" stopColor="#D97706" />
      </linearGradient>
    </defs>

    {/* Radiating crisp firework rays */}
    <path
      d="M16 3V9M16 23V29M3 16H9M23 16H29M6.8 6.8L11 11M21 21L25.2 25.2M25.2 6.8L21 11M11 21L6.8 25.2"
      stroke="url(#nyGoldBurst)"
      strokeWidth="1.8"
      strokeLinecap="round"
    />

    {/* Delicate inner spark dots */}
    <circle cx="16" cy="16" r="2.6" fill="#FEF3C7" />
    <circle cx="10.2" cy="5.8" r="1" fill="#FDE68A" />
    <circle cx="26.2" cy="10.4" r="1" fill="#F5C451" />
    <circle cx="21.8" cy="26.2" r="1" fill="#FDE68A" />
    <circle cx="5.8" cy="21.6" r="1" fill="#F5C451" />
  </svg>
)

/**
 * Handcrafted golden champagne flutes crest for New Year 2027 mode.
 */
export const NewYearToastIcon: React.FC<NewYearAccentProps> = ({
  className = 'w-5 h-5 sm:w-6 sm:h-6',
}) => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`inline-block shrink-0 select-none drop-shadow-[0_2px_8px_rgba(245,196,81,0.4)] ${className}`}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="nyChampagne" x1="8" y1="6" x2="24" y2="26" gradientUnits="userSpaceOnUse">
        <stop stopColor="#FEF3C7" />
        <stop offset="0.55" stopColor="#F5C451" />
        <stop offset="1" stopColor="#B45309" />
      </linearGradient>
    </defs>

    {/* Left glass */}
    <path
      d="M7.5 10L12.5 8L15.5 16.5C15.8 17.4 15.3 18.4 14.3 18.7L12.2 19.4C11.3 19.7 10.3 19.2 10 18.3L7.5 10Z"
      fill="url(#nyChampagne)"
      fillOpacity="0.32"
      stroke="url(#nyChampagne)"
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
    <path d="M13.2 19.1L15.2 25.5M12.4 26.4L18 24.6" stroke="url(#nyChampagne)" strokeWidth="1.5" strokeLinecap="round" />

    {/* Right glass */}
    <path
      d="M24.5 10L19.5 8L16.5 16.5C16.2 17.4 16.7 18.4 17.7 18.7L19.8 19.4C20.7 19.7 21.7 19.2 22 18.3L24.5 10Z"
      fill="url(#nyChampagne)"
      fillOpacity="0.32"
      stroke="url(#nyChampagne)"
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
    <path d="M18.8 19.1L16.8 25.5M14 24.6L19.6 26.4" stroke="url(#nyChampagne)" strokeWidth="1.5" strokeLinecap="round" />

    {/* Tiny effervescent burst at the rim */}
    <path d="M16 2.5V5.5M13.2 3.8L14.5 5.4M18.8 3.8L17.5 5.4" stroke="#FEF3C7" strokeWidth="1.4" strokeLinecap="round" />
  </svg>
)

/**
 * Refined hairline champagne-gold shimmer bar for top nav, dock, and footer edges.
 */
export const GoldTrimLine: React.FC<NewYearAccentProps> = ({ className = '' }) => (
  <div
    aria-hidden="true"
    className={`h-px w-full pointer-events-none bg-gradient-to-r from-transparent via-[#F5C451]/65 to-transparent ${className}`}
  />
)

export default NewYearStarburstIcon
