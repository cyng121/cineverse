import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Bell, X } from 'lucide-react'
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
    const onDown = (e: MouseEvent | TouchEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('touchstart', onDown, { passive: true })
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('touchstart', onDown)
    }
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
        className="relative p-1 text-white/90 hover:text-white transition-colors cursor-pointer flex items-center justify-center focus:outline-none"
        aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'}
      >
        <Bell className="w-5 h-5" />
        {unread > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#E50914] text-[10px] font-bold leading-4 text-center text-white shadow-sm">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <>
            {/* Subtle mobile backdrop to catch outside taps and blur background */}
            <div
              className="fixed inset-0 z-40 bg-black/60 backdrop-blur-[2px] sm:hidden"
              onClick={() => setOpen(false)}
              aria-hidden="true"
            />

            <motion.div
              initial={{ opacity: 0, y: 8, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.97 }}
              transition={{ duration: 0.15 }}
              className="fixed inset-x-3 top-[64px] max-w-sm mx-auto sm:max-w-none sm:mx-0 sm:fixed-none sm:absolute sm:inset-x-auto sm:right-[-2.5rem] md:right-[-1.5rem] lg:right-0 sm:top-full sm:mt-2.5 sm:w-88 md:w-96 rounded-xl bg-[#191919] border border-white/10 shadow-2xl z-50 overflow-hidden"
            >
              <div className="flex items-center justify-between px-4 py-2.5 border-b border-white/10 bg-white/[0.02]">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-white">Notifications</span>
                  {unread > 0 && (
                    <span className="text-[10px] font-bold bg-[#E50914] text-white px-1.5 py-0.5 rounded-full">
                      {unread} new
                    </span>
                  )}
                </div>
                <button
                  onClick={() => setOpen(false)}
                  className="sm:hidden text-white/60 hover:text-white p-1 rounded hover:bg-white/10 transition-colors"
                  aria-label="Close notifications"
                >
                  <X className="w-4 h-4" />
                </button>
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
                <ul className="max-h-[min(24rem,calc(100vh-180px))] overflow-y-auto divide-y divide-white/5 overscroll-contain">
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
                className="block px-4 py-2.5 text-center text-xs font-semibold text-white/80 hover:text-white hover:bg-white/5 border-t border-white/10 transition-colors"
              >
                View all notifications →
              </Link>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  )
}

export function NotificationRow({ n, onNavigate }: { n: SiteNotification; onNavigate?: () => void }) {
  const img = n.image_url ? tmdbImage(n.image_url, 'w92') : ''
  const inner = (
    <div className="flex gap-3 px-4 py-3 hover:bg-white/5 transition-colors">
      {img && (
        <img
          src={img}
          alt=""
          loading="lazy"
          className="w-10 h-[56px] rounded-md object-cover shrink-0 bg-white/5 border border-white/5"
        />
      )}
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold text-white leading-snug line-clamp-2">{n.title}</p>
        {n.body && <p className="text-[11px] text-neutral-400 mt-0.5 line-clamp-2 leading-relaxed">{n.body}</p>}
        <p className="text-[10px] text-neutral-500 mt-1 font-medium">{timeAgo(n.created_at)}</p>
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