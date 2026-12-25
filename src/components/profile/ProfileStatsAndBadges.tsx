import { useMemo } from 'react'
import { Check } from 'lucide-react'
import type { HistoryItem } from '@/services/database/historyService'
import type { WatchlistItem } from '@/services/database/watchlistService'
import type { FavoriteItem } from '@/services/database/favoritesService'

interface ProfileStatsAndBadgesProps {
  historyItems: HistoryItem[]
  watchlistItems: WatchlistItem[]
  favoritesItems: FavoriteItem[]
}

interface MinimalBadge {
  id: string
  title: string
  criteria: string
  unlocked: boolean
  progress: number
  progressText: string
}

function computeStreakAndHeatmap(historyItems: HistoryItem[]) {
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const watchDayCounts = new Map<string, number>()
  historyItems.forEach((item) => {
    if (item.watchedAt) {
      const dateKey = new Date(item.watchedAt).toISOString().split('T')[0]
      watchDayCounts.set(dateKey, (watchDayCounts.get(dateKey) || 0) + 1)
    }
  })

  // Last 70 days (10 weeks)
  const days: { date: string; count: number }[] = []
  for (let i = 69; i >= 0; i--) {
    const d = new Date(today)
    d.setDate(d.getDate() - i)
    const dateKey = d.toISOString().split('T')[0]
    days.push({
      date: dateKey,
      count: watchDayCounts.get(dateKey) || 0,
    })
  }

  let streak = 0
  const cursor = new Date(today)
  const todayKey = cursor.toISOString().split('T')[0]

  if (watchDayCounts.has(todayKey)) {
    streak++
    cursor.setDate(cursor.getDate() - 1)
  } else {
    cursor.setDate(cursor.getDate() - 1)
    const yesterdayKey = cursor.toISOString().split('T')[0]
    if (watchDayCounts.has(yesterdayKey)) {
      streak++
      cursor.setDate(cursor.getDate() - 1)
    }
  }

  while (streak > 0) {
    const key = cursor.toISOString().split('T')[0]
    if (watchDayCounts.has(key)) {
      streak++
      cursor.setDate(cursor.getDate() - 1)
    } else {
      break
    }
  }

  return {
    currentStreak: streak,
    activeDaysCount: watchDayCounts.size,
    heatmapDays: days,
  }
}

export default function ProfileStatsAndBadges({
  historyItems = [],
  watchlistItems = [],
  favoritesItems = [],
}: ProfileStatsAndBadgesProps) {
  const { currentStreak, activeDaysCount, heatmapDays } = useMemo(() => {
    return computeStreakAndHeatmap(historyItems)
  }, [historyItems])

  const realGenres = useMemo(() => {
    const allTitles = [
      ...historyItems.map((h) => ({ title: h.title, type: h.mediaType })),
      ...watchlistItems.map((w) => ({ title: w.title, type: w.media_type })),
      ...favoritesItems.map((f) => ({ title: f.title, type: f.media_type })),
    ]

    if (allTitles.length === 0) {
      return []
    }

    const counts: Record<string, number> = {}

    allTitles.forEach(({ title, type }) => {
      const lower = title.toLowerCase()
      let category = type === 'tv' ? 'TV Series' : 'Movies'

      if (
        lower.includes('anime') ||
        lower.includes('titan') ||
        lower.includes('demon') ||
        lower.includes('jujutsu') ||
        lower.includes('naruto') ||
        lower.includes('hero') ||
        lower.includes('slayer') ||
        lower.includes('piece') ||
        lower.includes('ghibli')
      ) {
        category = 'Anime'
      } else if (
        lower.includes('dune') ||
        lower.includes('interstellar') ||
        lower.includes('star') ||
        lower.includes('matrix') ||
        lower.includes('cyber')
      ) {
        category = 'Sci-Fi'
      } else if (
        lower.includes('spider') ||
        lower.includes('batman') ||
        lower.includes('avenger') ||
        lower.includes('action') ||
        lower.includes('wick')
      ) {
        category = 'Action'
      }

      counts[category] = (counts[category] || 0) + 1
    })

    const total = Object.values(counts).reduce((a, b) => a + b, 0)
    if (total === 0) return []

    // Restrained monochrome + brand crimson ramp
    const palette = ['#E50914', '#e5e5e5', '#a3a3a3', '#737373', '#525252']

    return Object.entries(counts)
      .map(([name, count], i) => ({
        name,
        count,
        percentage: Math.round((count / total) * 100),
        color: palette[i % palette.length],
      }))
      .sort((a, b) => b.count - a.count)
  }, [historyItems, watchlistItems, favoritesItems])

  const badges: MinimalBadge[] = useMemo(() => {
    const historyCount = historyItems.length
    const watchlistCount = watchlistItems.length
    const favoritesCount = favoritesItems.length

    const hasNightWatch = historyItems.some((item) => {
      if (!item.watchedAt) return false
      const h = new Date(item.watchedAt).getHours()
      return h >= 23 || h <= 5
    })

    return [
      {
        id: 'first_watch',
        title: 'First Stream',
        criteria: 'Stream 1 movie or episode',
        unlocked: historyCount >= 1,
        progress: Math.min(100, historyCount * 100),
        progressText: `${Math.min(1, historyCount)}/1`,
      },
      {
        id: 'binger',
        title: 'Marathon Binger',
        criteria: 'Stream 5 titles',
        unlocked: historyCount >= 5,
        progress: Math.min(100, (historyCount / 5) * 100),
        progressText: `${Math.min(5, historyCount)}/5`,
      },
      {
        id: 'night_owl',
        title: 'Night Owl',
        criteria: 'Stream between 11 PM and 5 AM',
        unlocked: hasNightWatch,
        progress: hasNightWatch ? 100 : 0,
        progressText: hasNightWatch ? '1/1' : '0/1',
      },
      {
        id: 'watchlist_collector',
        title: 'Curator',
        criteria: 'Save 5 titles to your watchlist',
        unlocked: watchlistCount >= 5,
        progress: Math.min(100, (watchlistCount / 5) * 100),
        progressText: `${Math.min(5, watchlistCount)}/5`,
      },
      {
        id: 'favorites_fan',
        title: 'Connoisseur',
        criteria: 'Save 3 favorites',
        unlocked: favoritesCount >= 3,
        progress: Math.min(100, (favoritesCount / 3) * 100),
        progressText: `${Math.min(3, favoritesCount)}/3`,
      },
    ]
  }, [historyItems, watchlistItems, favoritesItems])

  const unlockedCount = badges.filter((b) => b.unlocked).length

  return (
    <div className="space-y-12 text-white">
      {/* ─── Open Editorial Stat Strip ─── */}
      <dl className="grid grid-cols-2 sm:grid-cols-4 gap-y-6 gap-x-8 pb-8 border-b border-white/[0.08]">
        <div>
          <dt className="text-xs text-neutral-400">Current streak</dt>
          <dd className="mt-1.5 text-2xl sm:text-3xl font-[family-name:var(--font-display)] font-semibold tracking-tight tabular-nums text-white">
            {currentStreak}
            <span className="ml-1.5 text-sm font-normal text-neutral-500">
              {currentStreak === 1 ? 'day' : 'days'}
            </span>
          </dd>
        </div>

        <div>
          <dt className="text-xs text-neutral-400">Titles watched</dt>
          <dd className="mt-1.5 text-2xl sm:text-3xl font-[family-name:var(--font-display)] font-semibold tracking-tight tabular-nums text-white">
            {historyItems.length}
          </dd>
        </div>

        <div>
          <dt className="text-xs text-neutral-400">Active days</dt>
          <dd className="mt-1.5 text-2xl sm:text-3xl font-[family-name:var(--font-display)] font-semibold tracking-tight tabular-nums text-white">
            {activeDaysCount}
          </dd>
        </div>

        <div>
          <dt className="text-xs text-neutral-400">Milestones</dt>
          <dd className="mt-1.5 text-2xl sm:text-3xl font-[family-name:var(--font-display)] font-semibold tracking-tight tabular-nums text-white">
            {unlockedCount}
            <span className="ml-1 text-sm font-normal text-neutral-500">/ {badges.length}</span>
          </dd>
        </div>
      </dl>

      {/* ─── Activity Grid & Library Breakdown ─── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 pb-10 border-b border-white/[0.08]">
        {/* Activity over the last 10 weeks */}
        <section className="lg:col-span-7 space-y-4">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="text-base font-[family-name:var(--font-display)] font-semibold text-white">
              Watching activity
            </h2>
            <span className="text-xs text-neutral-400 tabular-nums">
              {historyItems.length === 0 ? 'No activity yet' : `Last 10 weeks · ${historyItems.length} logged`}
            </span>
          </div>

          <div className="overflow-x-auto pb-1">
            <div className="grid grid-flow-col grid-rows-7 gap-1.5 w-max">
              {heatmapDays.map((d) => {
                let cellColor = 'bg-white/[0.06]'
                if (d.count >= 3) cellColor = 'bg-[#E50914]'
                else if (d.count === 2) cellColor = 'bg-[#991b1b]'
                else if (d.count === 1) cellColor = 'bg-[#4c1114]'

                return (
                  <div
                    key={d.date}
                    className={`w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-[3px] ${cellColor} transition-colors`}
                    title={`${d.date}: ${d.count} watch${d.count === 1 ? '' : 'es'}`}
                  />
                )
              })}
            </div>
          </div>

          <div className="flex items-center justify-between text-xs text-neutral-500 max-w-[260px] sm:max-w-[290px]">
            <span>10 weeks ago</span>
            <div className="flex items-center gap-1.5">
              <span>Less</span>
              <span className="w-2.5 h-2.5 rounded-[2px] bg-white/[0.06]" />
              <span className="w-2.5 h-2.5 rounded-[2px] bg-[#4c1114]" />
              <span className="w-2.5 h-2.5 rounded-[2px] bg-[#991b1b]" />
              <span className="w-2.5 h-2.5 rounded-[2px] bg-[#E50914]" />
              <span>More</span>
            </div>
            <span>Today</span>
          </div>
        </section>

        {/* Library breakdown */}
        <section className="lg:col-span-5 space-y-4">
          <h2 className="text-base font-[family-name:var(--font-display)] font-semibold text-white">
            Library breakdown
          </h2>

          {realGenres.length === 0 ? (
            <p className="text-sm text-neutral-500 leading-relaxed max-w-sm pt-1">
              Watch or save movies and series to see what makes up your library.
            </p>
          ) : (
            <div className="space-y-5 pt-1">
              <div className="h-1.5 w-full rounded-full overflow-hidden flex gap-px bg-white/[0.06]">
                {realGenres.map((g) => (
                  <div
                    key={g.name}
                    style={{ width: `${g.percentage}%`, backgroundColor: g.color }}
                    title={`${g.name}: ${g.percentage}%`}
                  />
                ))}
              </div>

              <ul className="divide-y divide-white/[0.06]">
                {realGenres.map((g) => (
                  <li key={g.name} className="flex items-center justify-between py-2.5 text-sm">
                    <span className="flex items-center gap-2.5 text-neutral-200">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: g.color }}
                        aria-hidden="true"
                      />
                      <span>{g.name}</span>
                    </span>
                    <span className="text-neutral-400 tabular-nums text-xs">
                      {g.count}
                      <span className="mx-1.5 text-neutral-600">·</span>
                      {g.percentage}%
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      </div>

      {/* ─── Milestones (Clean Hairline List) ─── */}
      <section className="space-y-3">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="text-base font-[family-name:var(--font-display)] font-semibold text-white">
            Milestones
          </h2>
          <span className="text-xs text-neutral-400 tabular-nums">
            {unlockedCount} of {badges.length} completed
          </span>
        </div>

        <ul className="divide-y divide-white/[0.07]">
          {badges.map((b) => (
            <li
              key={b.id}
              className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-6"
            >
              <div className="min-w-0">
                <p
                  className={`text-sm font-medium ${
                    b.unlocked ? 'text-white' : 'text-neutral-300'
                  }`}
                >
                  {b.title}
                </p>
                <p className="text-xs text-neutral-500 mt-0.5">{b.criteria}</p>
              </div>

              <div className="flex items-center gap-4 shrink-0 sm:w-48 sm:justify-end">
                {!b.unlocked && (
                  <div className="h-[2px] flex-1 sm:w-28 bg-white/[0.08] overflow-hidden rounded-full">
                    <div
                      className="h-full bg-[#E50914] transition-transform origin-left"
                      style={{ width: `${b.progress}%` }}
                    />
                  </div>
                )}

                {b.unlocked ? (
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-white whitespace-nowrap">
                    <Check className="w-3.5 h-3.5 text-[#E50914]" />
                    <span>Completed</span>
                  </span>
                ) : (
                  <span className="text-xs text-neutral-500 tabular-nums w-8 text-right">
                    {b.progressText}
                  </span>
                )}
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
