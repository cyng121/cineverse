interface TelegramIconProps {
  className?: string
  variant?: 'circle' | 'glyph'
}

const PAPER_PLANE_PATH =
  'M5.32 11.78 17.35 7.16c.56-.21 1.05.13.87.96l-2.07 9.76c-.15.7-.57.87-1.15.54l-3.17-2.34-1.53 1.47c-.17.17-.31.31-.63.31l.22-3.24 5.9-5.33c.26-.23-.05-.36-.4-.14l-7.29 4.59-3.14-.98c-.68-.21-.69-.68.15-.92Z'

/**
 * Telegram brand mark: a circular badge by default, or just the paper-plane glyph.
 */
export default function TelegramIcon({ className = 'w-8 h-8', variant = 'circle' }: TelegramIconProps) {
  if (variant === 'glyph') {
    return (
      <svg
        viewBox="0 0 24 24"
        className={className}
        fill="currentColor"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <path d={PAPER_PLANE_PATH} />
      </svg>
    )
  }

  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="tg-circle-gradient" x1="3" y1="2" x2="21" y2="22" gradientUnits="userSpaceOnUse">
          <stop stopColor="#39B8F4" />
          <stop offset="1" stopColor="#1B8AC9" />
        </linearGradient>
      </defs>
      <circle cx="12" cy="12" r="12" fill="url(#tg-circle-gradient)" />
      <path fill="#FFFFFF" d={PAPER_PLANE_PATH} />
    </svg>
  )
}
