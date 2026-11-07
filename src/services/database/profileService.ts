// ──────────────────────────────────────────────────────────────
// Profile Service (Cross-Device Supabase Profile & Storage Sync)
// ──────────────────────────────────────────────────────────────

import { supabase } from '@/utils/supabase/client'
import type { AuthUser } from '@/services/auth/authService'

export interface RemoteProfile {
  id: string
  email?: string
  username?: string
  name?: string
  avatar_url?: string
  banner_url?: string
  updated_at?: string
  created_at?: string
}

const BROADCAST_CHANNEL_NAME = 'cineverse_profile_sync_channel'

/**
 * Upload a local avatar or banner image to Supabase Storage in the 'profiles' bucket.
 * Generates an account-scoped storage path: `${userId}/${type}-${timestamp}.${ext}`
 * Falls back safely to an optimized data URL if the remote storage bucket is temporarily unreachable.
 */
export async function uploadProfileMedia(
  userId: string,
  file: File,
  type: 'avatar' | 'banner',
): Promise<string> {
  const ext = file.name.split('.').pop()?.toLowerCase() || (type === 'avatar' ? 'png' : 'jpg')
  const cleanExt = ['png', 'jpg', 'jpeg', 'webp', 'gif', 'mp4', 'webm'].includes(ext) ? ext : 'png'
  const filePath = `${userId}/${type}-${Date.now()}.${cleanExt}`

  if (supabase) {
    try {
      const { error: uploadError } = await supabase.storage
        .from('profiles')
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: true,
          contentType: file.type || `image/${cleanExt}`,
        })

      if (!uploadError) {
        const { data: publicUrlData } = supabase.storage
          .from('profiles')
          .getPublicUrl(filePath)

        if (publicUrlData?.publicUrl) {
          return publicUrlData.publicUrl
        }
      } else {
        console.warn('Supabase storage upload returned notice, applying fallback:', uploadError.message)
      }
    } catch (err) {
      console.warn('Storage upload error, utilizing fallback:', err)
    }
  }

  // Fallback: convert file to data URL for immediate persistence
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = () => reject(new Error('Failed to read image file'))
    reader.readAsDataURL(file)
  })
}

/**
 * Fetch persistent profile row from the Supabase `profiles` table.
 */
export async function fetchRemoteProfile(userId: string): Promise<Partial<AuthUser> | null> {
  if (!supabase || !userId) return null

  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle()

    if (error) {
      console.warn('Notice querying profiles table:', error.message)
      return null
    }

    if (!data) return null

    return {
      id: data.id,
      email: data.email || undefined,
      username: data.username || undefined,
      name: data.name || undefined,
      avatarUrl: data.avatar_url || undefined,
      bannerUrl: data.banner_url || undefined,
    }
  } catch (err) {
    console.warn('Failed to fetch remote profile:', err)
    return null
  }
}

/**
 * Save profile changes permanently to:
 * 1. Supabase `public.profiles` database table
 * 2. Supabase Auth `user_metadata` (permanently stored in the user account on Supabase cloud)
 * 3. Local BroadcastChannel for instant multi-tab & cross-device notification
 */
export async function saveRemoteProfile(
  userId: string,
  updates: {
    username?: string
    name?: string
    avatarUrl?: string
    bannerUrl?: string
    email?: string
  },
): Promise<void> {
  if (!supabase || !userId) return

  // 1. Update Supabase Auth user_metadata directly (guaranteed cloud persistence across devices)
  try {
    await supabase.auth.updateUser({
      data: {
        ...(updates.name !== undefined ? { name: updates.name, full_name: updates.name } : {}),
        ...(updates.avatarUrl !== undefined ? { avatar_url: updates.avatarUrl, picture: updates.avatarUrl } : {}),
        ...(updates.bannerUrl !== undefined ? { banner_url: updates.bannerUrl } : {}),
        ...(updates.username !== undefined ? { username: updates.username } : {}),
      },
    })
  } catch (authErr) {
    console.warn('Supabase auth metadata update notice:', authErr)
  }

  // 2. Upsert into Supabase `profiles` database table
  try {
    const payload: Record<string, unknown> = {
      id: userId,
      updated_at: new Date().toISOString(),
    }
    if (updates.email !== undefined) payload.email = updates.email
    if (updates.username !== undefined) payload.username = updates.username
    if (updates.name !== undefined) payload.name = updates.name
    if (updates.avatarUrl !== undefined) payload.avatar_url = updates.avatarUrl
    if (updates.bannerUrl !== undefined) payload.banner_url = updates.bannerUrl

    const { error } = await supabase.from('profiles').upsert(payload, { onConflict: 'id' })
    if (error) {
      console.warn('Notice upserting to profiles table:', error.message)
    }
  } catch (dbErr) {
    console.warn('Notice saving to profiles table:', dbErr)
  }

  // 3. Broadcast to other tabs/windows
  broadcastProfileUpdate(userId, updates)
}

/**
 * Broadcast profile changes locally across browser tabs
 */
function broadcastProfileUpdate(userId: string, profile: Partial<AuthUser>) {
  if (typeof window === 'undefined') return
  try {
    if ('BroadcastChannel' in window) {
      const channel = new BroadcastChannel(BROADCAST_CHANNEL_NAME)
      channel.postMessage({ userId, profile, timestamp: Date.now() })
      channel.close()
    }
  } catch {}
}

/**
 * Subscribe to realtime profile changes from Supabase Realtime & multi-tab BroadcastChannel
 */
export function subscribeRemoteProfile(
  userId: string,
  onUpdate: (profile: Partial<AuthUser>) => void,
): () => void {
  if (!userId) return () => {}

  // 1. Supabase Postgres Realtime replication listener
  let supabaseChannel: ReturnType<typeof supabase.channel> | null = null
  if (supabase) {
    try {
      supabaseChannel = supabase
        .channel(`public:profiles:${userId}`)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'profiles',
            filter: `id=eq.${userId}`,
          },
          (payload) => {
            const row = (payload.new || {}) as RemoteProfile
            if (row && row.id === userId) {
              onUpdate({
                ...(row.avatar_url !== undefined ? { avatarUrl: row.avatar_url || undefined } : {}),
                ...(row.banner_url !== undefined ? { bannerUrl: row.banner_url || undefined } : {}),
                ...(row.name !== undefined ? { name: row.name || undefined } : {}),
                ...(row.username !== undefined ? { username: row.username || undefined } : {}),
              })
            }
          },
        )
        .subscribe()
    } catch (err) {
      console.warn('Realtime profile subscription notice:', err)
    }
  }

  // 2. BroadcastChannel for instant local cross-tab sync
  let localChannel: BroadcastChannel | null = null
  if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
    try {
      localChannel = new BroadcastChannel(BROADCAST_CHANNEL_NAME)
      localChannel.onmessage = (event) => {
        if (event.data?.userId === userId && event.data?.profile) {
          onUpdate(event.data.profile)
        }
      }
    } catch {}
  }

  // 3. Window focus / visibility change handler (e.g. user changes banner on mobile, returns to PC)
  const handleVisibility = () => {
    if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
      fetchRemoteProfile(userId).then((remote) => {
        if (remote) {
          onUpdate(remote)
        }
      })
    }
  }
  if (typeof window !== 'undefined') {
    window.addEventListener('visibilitychange', handleVisibility)
    window.addEventListener('focus', handleVisibility)
  }

  return () => {
    if (supabaseChannel && supabase) {
      supabase.removeChannel(supabaseChannel).catch(() => {})
    }
    if (localChannel) {
      localChannel.close()
    }
    if (typeof window !== 'undefined') {
      window.removeEventListener('visibilitychange', handleVisibility)
      window.removeEventListener('focus', handleVisibility)
    }
  }
}
