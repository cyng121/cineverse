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

export async function fetchNotifications(limit = 40): Promise<SiteNotification[] | null> {
  try {
    const { data, error } = await supabase
      .from('site_notifications')
      .select('id,kind,title,body,image_url,link,media_id,media_type,created_at')
      .order('created_at', { ascending: false })
      .limit(limit)
    if (error) return null
    return (data ?? []) as SiteNotification[]
  } catch {
    return null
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

e