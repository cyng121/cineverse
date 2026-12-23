import React from 'react'

interface SnowCapProps {
  className?: string
}

/**
 * Sculpted snowdrift accent draped across the top of the CINEVERSE logo wordmark.
 * Sized to sit cleanly across the letters while complementing the SantaHat on the 'C'.
 */
export const LogoSnowCap: React.FC<SnowCapProps> = ({ className = '' }) => (
  <svg
    viewBox="0 0 180 26"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`select-none pointer-events-none drop-shadow-[0_1px_4px_rgba(186,230,253,0.45)] ${className}`}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="logoSnowGrad" x1="0" y1="0" x2="0" y2="26" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FFFFFF" />
        <stop offset="68%" stopColor="#F1F5F9" />
        <stop offset="100%" stopColor="#CBD5E1" />
      </linearGradient>
    </defs>
    {/* Continuous snow mounds over I-N-E-V-E-R-S-E */}
    <path
      d="M28 15C30 9 37 6 44 9C49 4 59 3 66 8C72 5 81 6 86 10C92 4 104 3 111 8C118 5 127 6 132 10C138 4 149 3 156 8C162 5 170 7 173 12C175 15 174 18 170 18C165 18 162 15 158 17C154 19 150 21 146 18C142 15 137 18 132 19C126 20 123 15 117 17C111 19 107 22 102 18C97 14 91 18 85 18C79 18 75 14 69 17C64 20 58 21 53 17C48 13 42 18 35 18C30 18 27 17 28 15Z"
      fill="url(#logoSnowGrad)"
    />
    {/* Delicate ice drips */}
    <path d="M56 18C55.5 22 57.5 24 58.5 22C59.3 20.4 58.5 18 58.5 18H56Z" fill="#E0F2FE" opacity="0.9" />
    <path d="M101 18C100.5 21.5 102.5 23.5 103.5 21.5C104.2 20 103.5 18 103.5 18H101Z" fill="#E0F2FE" opacity="0.85" />
    <path d="M148 18C147.6 22.2 149.4 24.5 150.5 22C151.3 20.2 150.4 18 150.4 18H148Z" fill="#E0F2FE" opacity="0.9" />
    {/* Soft top shimmer highlights */}
    <path d="M51 7.5C55 5.8 60 6.2 63 8" stroke="#FFFFFF" strokeWidth="1.4" strokeLinecap="round" opacity="0.95" />
    <path d="M95 7.5C99.5 5.5 105 5.8 108 8" stroke="#FFFFFF" strokeWidth="1.4" strokeLinecap="round" opacity="0.95" />
    <path d="M141 7.5C145 5.5 150.5 5.8 153 7.8" stroke="#FFFFFF" strokeWidth="1.4" strokeLinecap="round" opacity="0.95" />
  </svg>
)

/**
 * Plush snow blanket resting along the top rim of the pill-shaped Search Bar,
 * complete with subtle shaded ice underside and tiny dangling icicles.
 */
export const SearchBarSnowCap: React.FC<SnowCapProps> = ({ className = '' }) => (
  <svg
    viewBox="0 0 512 36"
    fill="none"
    preserveAspectRatio="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`select-none pointer-events-none drop-shadow-[0_2px_6px_rgba(186,230,253,0.45)] ${className}`}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="searchSnowBody" x1="0" y1="0" x2="0" y2="30" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FFFFFF" />
        <stop offset="65%" stopColor="#F1F5F9" />
        <stop offset="100%" stopColor="#CBD5E1" />
      </linearGradient>
      <linearGradient id="icicleGrad" x1="0" y1="16" x2="0" y2="35" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#F0F9FF" stopOpacity="0.95" />
        <stop offset="100%" stopColor="#7DD3FC" stopOpacity="0.45" />
      </linearGradient>
    </defs>

    {/* Left snow pile */}
    <path
      d="M22 18C26 11 36 7 47 9C55 3 70 3 79 9C88 6 101 8 108 13C114 9 124 11 129 16C131 19 127 21 121 20C115 19 112 16 106 18C99 20 94 23 87 20C80 17 74 19 67 21C59 23 52 19 44 21C35 23 26 24 22 18Z"
      fill="url(#searchSnowBody)"
    />

    {/* Center snow bank */}
    <path
      d="M174 17C182 10 194 7 206 10C214 4 230 3 241 8C251 2 271 2 281 9C292 5 307 7 315 12C324 9 336 12 341 17C343 20 338 22 332 20C325 18 320 16 312 19C303 22 296 24 287 20C279 16 271 20 262 21C252 22 246 17 236 20C227 23 218 22 209 19C200 16 193 21 183 21C177 21 172 19 174 17Z"
      fill="url(#searchSnowBody)"
    />

    {/* Right snow pile */}
    <path
      d="M382 16C389 10 399 8 408 11C416 4 432 3 443 8C452 5 466 6 474 11C482 9 491 12 495 17C497 20 492 22 486 21C479 20 474 17 467 19C459 21 452 23 444 20C436 17 429 20 421 21C413 22 406 18 398 20C391 22 380 21 382 16Z"
      fill="url(#searchSnowBody)"
    />

    {/* Tiny crystalline icicles */}
    <path d="M58 20L61 31L64 20Z" fill="url(#icicleGrad)" />
    <path d="M90 21L92 28L94 21Z" fill="url(#icicleGrad)" />
    <path d="M222 21L225 32L228 21Z" fill="url(#icicleGrad)" />
    <path d="M262 20L264.5 29L267 20Z" fill="url(#icicleGrad)" />
    <path d="M300 20L302.5 27L305 20Z" fill="url(#icicleGrad)" />
    <path d="M428 20L431 31L434 20Z" fill="url(#icicleGrad)" />
    <path d="M466 19L468 27L470 19Z" fill="url(#icicleGrad)" />

    {/* Bright top rim gleam */}
    <path d="M58 7.2C64 5.2 71 5.4 76 7.5" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" opacity="0.95" />
    <path d="M254 5.2C261 3.5 270 3.8 276 6.5" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" opacity="0.95" />
    <path d="M422 6.8C428 5 435 5.2 440 7.2" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" opacity="0.95" />
  </svg>
)

/**
 * Repeating soft winter snowdrift trim for full-width horizontal bars (navbar edge, dock, footer).
 */
export const BarSnowCap: React.FC<SnowCapProps> = ({ className = 'w-full h-3.5' }) => (
  <svg
    viewBox="0 0 1200 18"
    fill="none"
    preserveAspectRatio="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`select-none pointer-events-none w-full ${className}`}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="barSnowGrad" x1="0" y1="0" x2="0" y2="18" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.92" />
        <stop offset="65%" stopColor="#E2E8F0" stopOpacity="0.7" />
        <stop offset="100%" stopColor="#BAE6FD" stopOpacity="0.18" />
      </linearGradient>
    </defs>
    <path
      d="M0 10C32 4 68 3 98 9C126 14 152 2 188 7C218 11 246 4 282 9C318 14 350 2 386 7C424 12 458 3 494 8C530 13 564 2 602 7C640 12 674 3 712 8C750 13 782 2 820 7C856 12 890 3 928 8C966 13 998 2 1036 7C1074 12 1110 3 1148 8C1170 11 1188 9 1200 6V12C1166 15 1132 10 1096 14C1060 18 1020 11 982 14C946 17 908 10 870 14C834 18 796 11 758 14C720 17 684 10 646 14C608 18 572 11 534 14C496 17 458 10 420 14C384 18 346 11 308 14C270 17 234 10 196 14C158 18 122 11 84 14C50 17 22 13 0 15V10Z"
      fill="url(#barSnowGrad)"
    />
  </svg>
)

export default LogoSnowCap
