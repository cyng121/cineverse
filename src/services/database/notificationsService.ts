// ──────────────────────────────────────────────────────────────
// Site notifications (written by the Cineverse Bot, read by everyone)
// Read/unread state is kept per device in localStorage.
// ──────────────────────────────────────────────────────────────

import { supabase } from '@/utils/supabase/client'

export type NotificationKind = 'release' | 'update' | 'announcement' | 'alert'

export interface SiteNotification {
  id: number
  kind: NotificationKind
  title: string
  body: string | null
  image_url: string | null
  link: string | null
  media_id: number | null
  media_type: 'movie' | 'tv' | null
  created_at: string
}

const LAST_SEEN_KEY = 'cineverse_notifications_last_seen'
const CHANGE_EVENT = 'cineverse:notifications-seen'

export async function fetchNotifications(limit = 40): Promise<SiteNotification[]> {
  try {
    const { data, error } = await supabase
      .from('site_notifications')
      .select('id,kind,title,body,image_url,link,media_id,media_type,created_at')
      .order('created_at', { ascending: false })
      .limit(limit)
    if (error) return []
    return (data ?? []) as SiteNotification[]
  } catch {
    return []
  }
}

export function getLastSeen(): number {
  try {
    return Number(localStorage.getItem(LAST_SEEN_KEY)) || 0
  } catch {
    return 0
  }
}

export function countUnread(items: SiteNotification[]): number {
  const seen = getLastSeen()
  return items.filter((n) => Date.parse(n.created_at) > seen).length
}

export function markAllSeen(): void {
  try {
    localStorage.setItem(LAST_SEEN_KEY, String(Date.now()))
  } catch {
    /* storage unavailable: unread badge simply stays */
  }
  window.dispatchEvent(new Event(CHANGE_EVENT))
}

export function onSeenChange(cb: () => void): () => void {
  window.addEventListener(CHANGE_EVENT, cb)
  return () => window.removeEventListener(CHANGE_EVENT, cb)
}

export function timeAgo(iso: string): string {
  const mins = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 60000))
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  if (mins < 1440) return `${Math.round(mins / 60)}h ago`
  return `${Math.round(mins / 1440)}d ago`
}

export const KIND_LABEL: Record<NotificationKind, string> = {
  release: 'New release',
  update: 'Site update',
  announcement: 'Announcement',
  alert: 'Alert',
}
