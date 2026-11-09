import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Bell } from 'lucide-react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  countUnread,
  fetchNotifications,
  markAllSeen,
  onSeenChange,
  timeAgo,
  type SiteNotification,
} from '@/services/database/notificationsService'
import { tmdbImage } from '@/services/api/client'

const REFRESH_MS = 5 * 60 * 1000
const EMPTY_CLASS = 'px-4 py-8 text-center text-xs text-neutral-400'

export default function NotificationBell() {
  const [items, setItems] = useState<SiteNotification[]>([])
  const [unread, setUnread] = useState(0)
  const [failed, setFailed] = useState(false)
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)

  const load = useCallback(async () => {
    const data = await fetchNotifications(8)
    if (data === null) {
      setFailed(true)
      return
    }
    setFailed(false)
    setItems(data)
    setUnread(countUnread(data))
  }, [])

  useEffect(() => {
    void load()
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') void load()
    }, REFRESH_MS)
    const off = onSeenChange(() => setUnread(0))
    return () => {
      window.clearInterval(timer)
      off()
    }
  }, [load])

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [open])

  const toggle = () => {
    const next = !open
    setOpen(next)
    if (next) markAllSeen()
  }

  return (
    <div className="relative" ref={rootRef}>
      <button
        onClick={toggle}
        className="relative text-white/90 hover:text-white transition-colors cursor-pointer"
        aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'}
      >
        <Bell className="w-5 h-5" />
        {unread > 0 && (
          <span className="absolute -top-1.5 -right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-[#E50914] text-[10px] font-bold leading-4 text-center text-white">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.97 }}
            transition={{ duration: 0.15 }}
            className="absolute right-0 mt-3 w-[min(22rem,calc(100vw-1.5rem))] rounded-lg bg-[#191919] border border-white/10 shadow-2xl z-50 overflow-hidden"
          >
            <div className="px-4 py-2.5 border-b border-white/10 text-sm font-semibold text-white">
              Notifications
            </div>
            {failed && items.length === 0 ? (
              <div className="px-4 py-8 text-center text-xs text-neutral-400">
                Could not load notifications.
                <button
                  onClick={() => void load()}
                  className="block mx-auto mt-2 font-semibold text-white/90 hover:text-white cursor-pointer"
                >
                  Retry
                </button>
              </div>
            ) : items.length === 0 ? (
              <p className={EMPTY_CLASS}>Nothing new yet.</p>
            ) : (
              <ul className="max-h-96 overflow-y-auto divide-y divide-white/5">
                {items.map((n) => (
                  <li key={n.id}>
                    <NotificationRow n={n} onNavigate={() => setOpen(false)} />
                  </li>
                ))}
              </ul>
            )}
            <Link
              to="/notifications"
              onClick={() => setOpen(false)}
              className="block px-4 py-2.5 text-center text-xs font-semibold text-white/80 hover:text-white hover:bg-white/5 border-t border-white/10"
            >
              View all
            </Link>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export function NotificationRow({ n, onNavigate }: { n: SiteNotification; onNavigate?: () => void }) {
  const img = n.image_url ? tmdbImage(n.image_url, 'w92') : ''
  const inner = (
    <div className="flex gap-3 px-4 py-3 hover:bg-white/5 transition-colors">
      {img && <img src={img} alt="" loading="lazy" className="w-9 h-[54px] rounded object-cover shrink-0 bg-white/5" />}
      <div className="min-w-0">
        <p className="text-xs font-semibold text-white leading-snug">{n.title}</p>
        {n.body && <p className="text-[11px] text-neutral-400 mt-0.5 line-clamp-2">{n.body}</p>}
        <p className="text-[10px] text-neutral-500 mt-1">{timeAgo(n.created_at)}</p>
      </div>
    </div>
  )
  if (!n.link) return inner
  if (/^https?:\/\//i.test(n.link)) {
    return (
      <a href={n.link} target="_blank" rel="noopener noreferrer" onClick={onNavigate}>
        {inner}
      </a>
    )
  }
  return (
    <Link to={n.link} onClick={onNavigate}>
      {inner}
    </Link>
  )
}