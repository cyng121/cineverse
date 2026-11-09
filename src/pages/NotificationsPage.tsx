import { useEffect, useState } from 'react'
import { useSEO } from '@/hooks/useSEO'
import {
  KIND_LABEL,
  fetchNotifications,
  markAllSeen,
  type NotificationKind,
  type SiteNotification,
} from '@/services/database/notificationsService'
import { NotificationRow } from '@/components/navigation/NotificationBell'

const FILTERS: { id: 'all' | NotificationKind; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'release', label: 'New releases' },
  { id: 'update', label: 'Site updates' },
  { id: 'announcement', label: 'Announcements' },
]

export default function NotificationsPage() {
  useSEO({
    title: 'Notifications — New Releases & Site Updates | Cineverse',
    description: 'New movie and show releases and updates from Cineverse.',
    noindex: true,
  })

  const [items, setItems] = useState<SiteNotification[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [filter, setFilter] = useState<'all' | NotificationKind>('all')

  useEffect(() => {
    let cancelled = false
    setFailed(false)
    setItems(null)
    void fetchNotifications(100).then((data) => {
      if (cancelled) return
      if (data === null) {
        setFailed(true)
        return
      }
      setItems(data)
      markAllSeen()
    })
    return () => {
      cancelled = true
    }
  }, [attempt])

  const shown = (items ?? []).filter((n) => filter === 'all' || n.kind === filter)

  return (
    <div className="pt-20 sm:pt-24 md:pt-28 pb-28 lg:pb-24 px-4 sm:px-6 md:px-8 max-w-3xl mx-auto min-h-[70vh]">
      <h1 className="text-2xl font-bold text-white">Notifications</h1>
      <div className="flex flex-wrap gap-2 mt-4">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            onClick={() => setFilter(f.id)}
            className={`px-3 py-1 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
              filter === f.id
                ? 'bg-[#E50914] border-[#E50914] text-white'
                : 'border-white/15 text-white/70 hover:text-white'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="mt-6 rounded-lg bg-[#191919] border border-white/10 overflow-hidden">
        {failed ? (
          <div className="px-4 py-12 text-center text-sm text-neutral-400">
            Could not load notifications.
            <button
              onClick={() => setAttempt((a) => a + 1)}
              className="block mx-auto mt-3 font-semibold text-white hover:underline cursor-pointer"
            >
              Retry
            </button>
          </div>
        ) : items === null ? (
          <p className="px-4 py-12 text-center text-sm text-neutral-400">Loading…</p>
        ) : shown.length === 0 ? (
          <p className="px-4 py-12 text-center text-sm text-neutral-400">
            No notifications here yet.
          </p>
        ) : (
          <ul className="divide-y divide-white/5">
            {shown.map((n) => (
              <li key={n.id}>
                <p className="px-4 pt-3 text-[10px] uppercase tracking-wider text-neutral-500">
                  {KIND_LABEL[n.kind]}
                </p>
                <NotificationRow n={n} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}