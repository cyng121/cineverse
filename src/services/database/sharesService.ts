// ──────────────────────────────────────────────────────────────
// Shares Service (Supabase + Social Share Helpers)
// ──────────────────────────────────────────────────────────────

import { supabase } from '@/utils/supabase/client'
import { getCurrentUser } from '@/services/auth/authService'

export interface FriendShare {
  id?: string
  sender_id: string
  sender_name: string
  sender_avatar?: string
  media_id: number
  media_type: 'movie' | 'tv'
  title: string
  note?: string
  share_url: string
}

export async function recordFriendShare({
  mediaId,
  mediaType,
  title,
  shareUrl,
  note,
}: {
  mediaId: number
  mediaType: 'movie' | 'tv'
  title: string
  shareUrl: string
  note?: string
}): Promise<void> {
  const user = getCurrentUser()
  if (!user || !supabase) return

  try {
    await supabase.from('friend_shares').insert({
      sender_id: user.id || user.email || 'guest',
      sender_name: user.name || user.username || 'A friend',
      sender_avatar: user.avatarUrl || null,
      media_id: mediaId,
      media_type: mediaType,
      title,
      note: note?.trim() || null,
      share_url: shareUrl,
    })
  } catch (err) {
    console.debug('Failed to record share in Supabase:', err)
  }
}
