import React from 'react'
import useChristmasTheme from '@/hooks/useChristmasTheme'

interface ChristmasIconProps {
  className?: string
}

/**
 * Handcrafted vector Christmas Tree Icon.
 * Features a glowing golden topper star, evergreen pine layers, and festive ornament baubles.
 * Only renders when Holiday Mode is active.
 */
export const ChristmasTreeIcon: React.FC<ChristmasIconProps> = ({
  className = 'w-5 h-5 sm:w-6 sm:h-6',
}) => {
  const { isChristmas } = useChristmasTheme()
  if (!isChristmas) return null

  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`inline-block shrink-0 select-none drop-shadow-[0_2px_8px_rgba(34,197,94,0.35)] ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="treeGreen1" x1="16" y1="6" x2="16" y2="15" gradientUnits="userSpaceOnUse">
          <stop stopColor="#22C55E" />
          <stop offset="1" stopColor="#15803D" />
        </linearGradient>
        <linearGradient id="treeGreen2" x1="16" y1="12" x2="16" y2="21" gradientUnits="userSpaceOnUse">
          <stop stopColor="#16A34A" />
          <stop offset="1" stopColor="#166534" />
        </linearGradient>
        <linearGradient id="treeGreen3" x1="16" y1="18" x2="16" y2="28" gradientUnits="userSpaceOnUse">
          <stop stopColor="#15803D" />
          <stop offset="1" stopColor="#14532D" />
        </linearGradient>
        <linearGradient id="starGold" x1="16" y1="1" x2="16" y2="7" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FDE047" />
          <stop offset="1" stopColor="#EAB308" />
        </linearGradient>
      </defs>

      {/* Tree Trunk */}
      <rect x="14" y="26" width="4" height="5" rx="1" fill="#78350F" />

      {/* Bottom Pine Tier */}
      <path
        d="M6 26C6 26 12 25 16 25C20 25 26 26 26 26L23 20H20.5L24 17L19.5 17L16 12L12.5 17L16 17L9 26Z"
        fill="url(#treeGreen3)"
      />
      <path
        d="M6 26L16 24L26 26L22.5 19H9.5L6 26Z"
        fill="url(#treeGreen3)"
      />

      {/* Middle Pine Tier */}
      <path
        d="M8.5 20L16 18.5L23.5 20L20 14H12L8.5 20Z"
        fill="url(#treeGreen2)"
      />

      {/* Top Pine Tier */}
      <path
        d="M11 14.5L16 6.5L21 14.5L16 13.5L11 14.5Z"
        fill="url(#treeGreen1)"
      />

      {/* Bauble Ornaments */}
      <circle cx="16" cy="11" r="1.25" fill="#EF4444" />
      <circle cx="13" cy="17" r="1.25" fill="#FACC15" />
      <circle cx="19" cy="17" r="1.25" fill="#38BDF8" />
      <circle cx="10" cy="23" r="1.25" fill="#EF4444" />
      <circle cx="15.5" cy="22.5" r="1.25" fill="#F472B6" />
      <circle cx="21.5" cy="23" r="1.25" fill="#FACC15" />

      {/* Top Star */}
      <polygon
        points="16,1.5 17.3,4.5 20.5,4.8 18,7 18.8,10.2 16,8.5 13.2,10.2 14,7 11.5,4.8 14.7,4.5"
        fill="url(#starGold)"
        stroke="#CA8A04"
        strokeWidth="0.5"
      />
    </svg>
  )
}

/**
 * Handcrafted vector Christmas Gift Box Icon.
 * Features a festive crimson gift box with metallic golden ribbon and bow.
 * Only renders when Holiday Mode is active.
 */
export const ChristmasGiftIcon: React.FC<ChristmasIconProps> = ({
  className = 'w-5 h-5 sm:w-6 sm:h-6',
}) => {
  const { isChristmas } = useChristmasTheme()
  if (!isChristmas) return null

  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`inline-block shrink-0 select-none drop-shadow-[0_2px_8px_rgba(229,9,20,0.4)] ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="giftRed" x1="6" y1="13" x2="26" y2="28" gradientUnits="userSpaceOnUse">
          <stop stopColor="#EF4444" />
          <stop offset="0.7" stopColor="#DC2626" />
          <stop offset="1" stopColor="#991B1B" />
        </linearGradient>
        <linearGradient id="giftGold" x1="14" y1="7" x2="18" y2="28" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FDE047" />
          <stop offset="0.5" stopColor="#EAB308" />
          <stop offset="1" stopColor="#CA8A04" />
        </linearGradient>
      </defs>

      {/* Gift Box Base */}
      <rect x="7" y="14" width="18" height="14" rx="2" fill="url(#giftRed)" />

      {/* Gift Box Lid */}
      <rect x="5.5" y="10" width="21" height="5" rx="1.5" fill="#EF4444" stroke="#B91C1C" strokeWidth="0.5" />

      {/* Vertical Ribbon */}
      <rect x="14.5" y="10" width="3" height="18" fill="url(#giftGold)" />

      {/* Horizontal Ribbon on Lid */}
      <rect x="5.5" y="12" width="21" height="1.5" fill="url(#giftGold)" opacity="0.3" />

      {/* Bow Left Loop */}
      <path
        d="M16 10C13 6 8 6 10 9C11.5 11 15 10 16 10Z"
        fill="url(#giftGold)"
        stroke="#CA8A04"
        strokeWidth="0.5"
      />

      {/* Bow Right Loop */}
      <path
        d="M16 10C19 6 24 6 22 9C20.5 11 17 10 16 10Z"
        fill="url(#giftGold)"
        stroke="#CA8A04"
        strokeWidth="0.5"
      />

      {/* Bow Center Knot */}
      <circle cx="16" cy="10" r="1.5" fill="#FACC15" stroke="#CA8A04" strokeWidth="0.5" />
    </svg>
  )
}

export default ChristmasTreeIcon
