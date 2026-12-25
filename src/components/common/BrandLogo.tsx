import React from 'react'
import SantaHat from '@/components/common/SantaHat'

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg'
  showSantaHat?: boolean
  className?: string
}

const SIZE_MAP = {
  sm: {
    icon: 'w-7 h-7 rounded-md',
    text: 'text-xl tracking-wide',
    gap: 'gap-2',
    hat: 'w-5 h-5 -top-2.5 -left-1.5',
  },
  md: {
    icon: 'w-8 h-8 sm:w-9 sm:h-9 rounded-lg',
    text: 'text-2xl sm:text-[26px] tracking-wide',
    gap: 'gap-2.5',
    hat: 'w-6 h-6 -top-3 -left-2',
  },
  lg: {
    icon: 'w-10 h-10 sm:w-11 sm:h-11 rounded-xl',
    text: 'text-3xl sm:text-[32px] tracking-wide',
    gap: 'gap-3',
    hat: 'w-7 h-7 -top-3.5 -left-2.5',
  },
}

/**
 * Official AnixTV brand lockup: rounded-square red "A" play icon paired with
 * bold white "ANIX" and crimson "TV" wordmark.
 */
export const BrandLogo: React.FC<BrandLogoProps> = ({
  size = 'md',
  showSantaHat = false,
  className = '',
}) => {
  const s = SIZE_MAP[size]

  return (
    <span className={`inline-flex items-center select-none shrink-0 relative group ${s.gap} ${className}`}>
      <span className="relative inline-flex shrink-0">
        {showSantaHat && (
          <span className={`absolute z-20 transition-transform group-hover:rotate-6 pointer-events-none ${s.hat}`}>
            <SantaHat className="w-full h-full" />
          </span>
        )}
        <img
          src="/assets/aistudio/image_5b688a3e.png"
          alt=""
          className={`${s.icon} object-contain shrink-0 drop-shadow-[0_2px_8px_rgba(229,9,20,0.35)]`}
          draggable={false}
        />
      </span>
      <span className={`font-[family-name:var(--font-display)] font-extrabold leading-none ${s.text}`}>
        <span className="text-white">ANIX</span>
        <span className="text-[#E50914]">TV</span>
      </span>
    </span>
  )
}

export default BrandLogo
