import { useEffect, useState } from 'react'
import { NewYearStarburstIcon } from '@/components/common/NewYearIcons'
import { triggerNewYearFireworkBurst } from '@/hooks/useChristmasTheme'

interface TimeRemaining {
  days: number
  hours: number
  minutes: number
  seconds: number
  isPast: boolean
}

const TARGET_YEAR = 2027

function getTimeRemaining(): TimeRemaining {
  const target = new Date(TARGET_YEAR, 0, 1, 0, 0, 0).getTime()
  const now = Date.now()
  const diff = target - now

  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isPast: true }
  }

  const days = Math.floor(diff / (1000 * 60 * 60 * 24))
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24)
  const minutes = Math.floor((diff / (1000 * 60)) % 60)
  const seconds = Math.floor((diff / 1000) % 60)

  return { days, hours, minutes, seconds, isPast: false }
}

function pad2(value: number) {
  return String(value).padStart(2, '0')
}

/**
 * Compact New Year 2027 countdown strip rendered cleanly inside the Footer.
 * Displays live tabular time remaining and a button to launch celebratory fireworks.
 */
export default function NewYearBanner() {
  const [remaining, setRemaining] = useState<TimeRemaining>(() => getTimeRemaining())

  useEffect(() => {
    const timer = window.setInterval(() => {
      setRemaining(getTimeRemaining())
    }, 1000)
    return () => window.clearInterval(timer)
  }, [])

  return (
    <div
      aria-label={`New Year ${TARGET_YEAR} countdown`}
      className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 py-3.5 px-4 rounded-lg bg-[#F5C451]/[0.05] border border-[#F5C451]/20"
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <NewYearStarburstIcon className="w-5 h-5 shrink-0" />
        <div className="min-w-0">
          <p className="text-xs sm:text-sm font-semibold text-[#FEF3C7]">
            {remaining.isPast ? `Happy New Year ${TARGET_YEAR}` : `New Year ${TARGET_YEAR} Countdown`}
          </p>
          <p className="text-[11px] text-[#FDE68A]/65">
            {remaining.isPast
              ? 'Wishing you a great year of cinema on AnixTV.'
              : 'Counting down to midnight on January 1.'}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 sm:gap-4 shrink-0">
        {!remaining.isPast && (
          <div className="flex items-baseline gap-2.5 tabular-nums" aria-live="off">
            <div className="flex items-baseline gap-0.5">
              <span className="text-sm sm:text-base font-bold text-[#FDE68A]">
                {pad2(remaining.days)}
              </span>
              <span className="text-[10px] text-white/50">d</span>
            </div>
            <span className="text-white/20" aria-hidden="true">·</span>
            <div className="flex items-baseline gap-0.5">
              <span className="text-sm sm:text-base font-bold text-[#FDE68A]">
                {pad2(remaining.hours)}
              </span>
              <span className="text-[10px] text-white/50">h</span>
            </div>
            <span className="text-white/20" aria-hidden="true">·</span>
            <div className="flex items-baseline gap-0.5">
              <span className="text-sm sm:text-base font-bold text-[#FDE68A]">
                {pad2(remaining.minutes)}
              </span>
              <span className="text-[10px] text-white/50">m</span>
            </div>
            <span className="text-white/20" aria-hidden="true">·</span>
            <div className="flex items-baseline gap-0.5">
              <span className="text-sm sm:text-base font-bold text-white">
                {pad2(remaining.seconds)}
              </span>
              <span className="text-[10px] text-white/50">s</span>
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={triggerNewYearFireworkBurst}
          className="px-3 py-1.5 rounded-md border border-[#F5C451]/40 bg-[#F5C451]/15 hover:bg-[#F5C451]/25 text-[#FEF3C7] text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C451]/60"
        >
          Launch Fireworks
        </button>
      </div>
    </div>
  )
}
