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

// VM fallback storage is used ONLY when the primary Supabase Storage upload fails.
// It lives on the existing AnixTV domain (no extra DNS/domain required).
const FALLBACK_MEDIA_ORIGIN = (
  (import.meta.env.VITE_MEDIA_FALLBACK_ORIGIN as string | undefined) || 'https://anixtv.buzz'
).replace(/\/+$/, '')

/** True when a profile media URL points at this VM's fallback media service. */
export function isFallbackProfileMediaUrl(url: string | undefined, userId?: string): boolean {
  if (!url || !url.startsWith(`${FALLBACK_MEDIA_ORIGIN}/media/`)) return false
  if (userId) return url.startsWith(`${FALLBACK_MEDIA_ORIGIN}/media/${userId}/`)
  return true
}

async function getSupabaseAccessToken(): Promise<string | null> {
  if (!supabase) return null
  try {
    const { data } = await supabase.auth.getSession()
    return data.session?.access_token || null
  } catch {
    return null
  }
}

async function uploadToFallbackStorage(file: File, type: 'avatar' | 'banner'): Promise<string> {
  const token = await getSupabaseAccessToken()
  if (!token) throw new Error('Please sign in again and retry the upload.')

  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), 90_000)
  try {
    const form = new FormData()
    form.append('file', file, file.name || `${type}.${file.type.split('/').pop() || 'bin'}`)
    const res = await fetch(`${FALLBACK_MEDIA_ORIGIN}/api/media/upload?type=${type}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: form,
      signal: controller.signal,
    })
    const data = (await res.json().catch(() => null)) as { url?: string; message?: string; error?: string } | null
    if (!res.ok || !data?.url) {
      if (res.status === 507) throw new Error('Fallback media storage is full. Please try again later or paste a direct URL.')
      if (res.status === 413) throw new Error(data?.message || 'File is too large for fallback storage (10 MB images/GIFs, 25 MB videos).')
      if (res.status === 415) throw new Error('Unsupported file type. Use JPG, PNG, WebP, AVIF, GIF, MP4, WebM, MOV, or OGG.')
      if (res.status === 429) throw new Error('Too many uploads. Please wait a minute and try again.')
      if (res.status === 401) throw new Error('Session expired. Please sign in again and retry the upload.')
      throw new Error(data?.message || 'Fallback upload failed. Please try again.')
    }
    return data.url
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new Error('Fallback upload timed out. Please check your connection and try again.')
    }
    throw err instanceof Error ? err : new Error('Fallback upload failed. Please try again.')
  } finally {
    window.clearTimeout(timer)
  }
}

/**
 * Best-effort cleanup of the VM fallback copy for a slot. Called when a user
 * resets their media or successfully switches back to Supabase Storage.
 */
export async function deleteFallbackProfileMedia(type: 'avatar' | 'banner'): Promise<void> {
  try {
    const token = await getSupabaseAccessToken()
    if (!token) return
    const controller = new AbortController()
    const timer = window.setTimeout(() => controller.abort(), 15_000)
    try {
      await fetch(`${FALLBACK_MEDIA_ORIGIN}/api/media?type=${type}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
        signal: controller.signal,
      })
    } finally {
      window.clearTimeout(timer)
    }
  } catch (err) {
    console.warn('Fallback media cleanup notice:', err)
  }
}

/**
 * Upload a local avatar or banner media (static images, GIFs, animated WebP, or MP4/WebM videos)
 * to Supabase Storage in the 'profiles' bucket.
 * If Supabase Storage fails (quota, network error, timeout), falls back to the
 * AnixTV VM media service and returns its public cache-busted URL.
 * Generates an account-scoped storage path: `${userId}/${type}-${timestamp}.${ext}`
 * Sets appropriate MIME headers for smooth video streaming and animated playback.
 */
export async function uploadProfileMedia(
  userId: string,
  file: File,
  type: 'avatar' | 'banner',
  previousUrl?: string,
): Promise<string> {
  const mimeMap: Record<string, string> = {
    'video/mp4': 'mp4',
    'video/webm': 'webm',
    'video/quicktime': 'mov',
    'video/ogg': 'ogg',
    'image/gif': 'gif',
    'image/webp': 'webp',
    'image/png': 'png',
    'image/jpeg': 'jpg',
  }

  let ext = file.name.split('.').pop()?.toLowerCase() || ''
  if (!ext || ext.length > 5) {
    if (file.type && mimeMap[file.type]) {
      ext = mimeMap[file.type]
    } else if (file.type.includes('gif')) ext = 'gif'
    else if (file.type.includes('webp')) ext = 'webp'
    else if (file.type.includes('mp4')) ext = 'mp4'
    else if (file.type.includes('webm')) ext = 'webm'
    else if (file.type.includes('quicktime')) ext = 'mov'
    else if (file.type.includes('ogg')) ext = 'ogg'
    else if (file.type.includes('jpeg') || file.type.includes('jpg')) ext = 'jpg'
    else ext = 'png'
  }

  const allowedExts = ['png', 'jpg', 'jpeg', 'webp', 'gif', 'avif', 'svg', 'mp4', 'webm', 'mov', 'ogg', 'm4v']
  const cleanExt = allowedExts.includes(ext)
    ? ext
    : (file.type.startsWith('video/') ? 'mp4' : 'png')

  const filePath = `${userId}/${type}-${Date.now()}.${cleanExt}`

  const contentType = file.type || (
    cleanExt === 'mp4' ? 'video/mp4' :
    cleanExt === 'webm' ? 'video/webm' :
    cleanExt === 'gif' ? 'image/gif' :
    cleanExt === 'webp' ? 'image/webp' :
    cleanExt === 'avif' ? 'image/avif' :
    `image/${cleanExt}`
  )

  if (supabase) {
    try {
      const { error: uploadError } = await supabase.storage
        .from('profiles')
        .upload(filePath, file, {
          cacheControl: '31536000', // 1 year cache for immutable media URLs
          upsert: true,
          contentType,
        })

      if (!uploadError) {
        const { data: publicUrlData } = supabase.storage
          .from('profiles')
          .getPublicUrl(filePath)

        if (publicUrlData?.publicUrl) {
          // Successfully back on primary storage: remove an older VM fallback copy for this slot.
          if (previousUrl && isFallbackProfileMediaUrl(previousUrl, userId)) {
            await deleteFallbackProfileMedia(type)
          }
          return publicUrlData.publicUrl
        }
      } else {
        console.warn('Supabase storage upload notice, utilizing fallback:', uploadError.message)
      }
    } catch (err) {
      console.warn('Storage upload error, utilizing fallback:', err)
    }
  }

  // Fallback: upload to the VM fallback media service (HTTPS, per-user, quota guarded).
  return uploadToFallbackStorage(file, type)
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
    avatarUrl?: string | null
    bannerUrl?: string | null
    email?: string
  },
): Promise<void> {
  if (!supabase || !userId) return

  // Never store inline images (data: URLs) in the cloud. They get copied into
  // the login token and make every request too large for Supabase to accept.
  const isInline = (v?: string | null) =>
    typeof v === 'string' && (v.startsWith('data:') || v.startsWith('blob:') || v.length > 2000)
  if (isInline(updates.avatarUrl) || isInline(updates.bannerUrl)) {
    console.warn('Profile image was not saved to the cloud: upload to storage failed. Please try again.')
    updates = {
      ...updates,
      avatarUrl: isInline(updates.avatarUrl) ? undefined : updates.avatarUrl,
      bannerUrl: isInline(updates.bannerUrl) ? undefined : updates.bannerUrl,
    }
  }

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
  broadcastProfileUpdate(userId, {
    ...updates,
    ...(updates.avatarUrl !== undefined ? { avatarUrl: updates.avatarUrl || undefined } : {}),
    ...(updates.bannerUrl !== undefined ? { bannerUrl: updates.bannerUrl || undefined } : {}),
  } as Partial<AuthUser>)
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