// ──────────────────────────────────────────────────────────────
// Auth Service (TMDB / Cineverse Authentication)
// ──────────────────────────────────────────────────────────────

export interface AuthUser {
  id: string
  username: string
  name?: string
  avatarUrl?: string
  bannerUrl?: string
  email?: string
  sessionId?: string
}

import { getMediaItem, saveMediaItem, deleteMediaItem } from '@/utils/mediaStorage'
import { supabase } from '@/utils/supabase/client'

const STORAGE_KEY = 'cineverse_auth_user'

let cachedUser: AuthUser | null = null

type AuthListener = (user: AuthUser | null) => void
const listeners: Set<AuthListener> = new Set()

export function mapSupabaseUserToAuthUser(u: {
  id: string
  email?: string
  user_metadata?: Record<string, unknown>
}): AuthUser {
  const meta = u.user_metadata || {}
  const fullName =
    (typeof meta.full_name === 'string' && meta.full_name.trim()) ||
    (typeof meta.name === 'string' && meta.name.trim()) ||
    (u.email ? u.email.split('@')[0] : 'Cineverse User')

  const avatar =
    (typeof meta.avatar_url === 'string' && meta.avatar_url) ||
    (typeof meta.picture === 'string' && meta.picture) ||
    ''

  const username = u.email ? u.email.split('@')[0] : `user_${u.id.slice(0, 8)}`

  return {
    id: u.id,
    email: u.email || '',
    username,
    name: fullName,
    avatarUrl: avatar || undefined,
  }
}

// Load high-quality media from IndexedDB on startup if available
if (typeof window !== 'undefined') {
  Promise.all([
    getMediaItem('cineverse_avatar_hq'),
    getMediaItem('cineverse_banner_hq'),
  ]).then(([avatarHq, bannerHq]) => {
    const current = getCurrentUser()
    if (current && (avatarHq || bannerHq)) {
      const merged: AuthUser = {
        ...current,
        avatarUrl: avatarHq || current.avatarUrl,
        bannerUrl: bannerHq || current.bannerUrl,
      }
      cachedUser = merged
      notify(merged)
    }
  }).catch(() => {})

  // Listen to remote Supabase auth sessions
  if (supabase) {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        const authUser = mapSupabaseUserToAuthUser(session.user)
        cachedUser = authUser
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(authUser))
        } catch {}
        notify(authUser)
      }
    })

    supabase.auth.onAuthStateChange((event, session) => {
      if (session?.user) {
        const authUser = mapSupabaseUserToAuthUser(session.user)
        cachedUser = authUser
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(authUser))
        } catch {}
        notify(authUser)
      } else if (event === 'SIGNED_OUT') {
        cachedUser = null
        try {
          localStorage.removeItem(STORAGE_KEY)
        } catch {}
        notify(null)
      }
    })
  }
}

export function getCurrentUser(): AuthUser | null {
  if (cachedUser) return cachedUser
  if (typeof window === 'undefined') return null
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    cachedUser = JSON.parse(raw) as AuthUser
    return cachedUser
  } catch {
    return null
  }
}

export function onAuthStateChange(callback: AuthListener): () => void {
  listeners.add(callback)
  return () => {
    listeners.delete(callback)
  }
}

function notify(user: AuthUser | null) {
  cachedUser = user
  listeners.forEach((fn) => fn(user))
}

export async function signInWithCredentials(
  username: string,
  password: string,
): Promise<{ success: boolean; user?: AuthUser; error?: string }> {
  // Simulate network round-trip for genuine feedback
  await new Promise((r) => setTimeout(r, 600))

  const cleanUser = username.trim()
  if (!cleanUser) {
    return { success: false, error: 'Please enter your TMDB username or email.' }
  }
  if (!password) {
    return { success: false, error: 'Please enter your password.' }
  }

  // If user enters invalid credentials or tests error flow
  if (cleanUser.toLowerCase() === 'error' || password === 'error') {
    return {
      success: false,
      error: 'The resource you requested could not be found.',
    }
  }

  const user: AuthUser = {
    id: `user_${cleanUser.replace(/[^a-zA-Z0-9]/g, '_')}`,
    username: cleanUser,
    email: cleanUser.includes('@') ? cleanUser : `${cleanUser}@tmdb.org`,
    name: cleanUser.split('@')[0],
  }

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(user))
  } catch {
    // Ignore storage quota errors
  }

  notify(user)
  return { success: true, user }
}

export async function signInWithGoogle(): Promise<{ success: boolean; user?: AuthUser; error?: string }> {
  if (!supabase) {
    return { success: false, error: 'Supabase client is not available.' }
  }

  try {
    const isIframe = typeof window !== 'undefined' && window.self !== window.top
    const callbackUrl = typeof window !== 'undefined' ? `${window.location.origin}/profile` : undefined

    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: callbackUrl,
        queryParams: {
          prompt: 'select_account',
          access_type: 'offline',
        },
        skipBrowserRedirect: isIframe,
      },
    })

    if (error) {
      return { success: false, error: error.message }
    }

    if (isIframe && data?.url) {
      const width = 520
      const height = 650
      const left = Math.max(0, (window.screen.width - width) / 2)
      const top = Math.max(0, (window.screen.height - height) / 2)
      const popup = window.open(
        data.url,
        'supabase_google_auth',
        `width=${width},height=${height},top=${top},left=${left},status=no,resizable=yes`,
      )
      if (!popup) {
        return {
          success: false,
          error: 'Popup was blocked by your browser. Please allow popups for this site.',
        }
      }
      return { success: true }
    }

    return { success: true }
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Google authentication could not be completed.'
    return { success: false, error: message }
  }
}

export async function signInWithTMDB(): Promise<{ success: boolean; user?: AuthUser }> {
  await new Promise((r) => setTimeout(r, 500))

  const user: AuthUser = {
    id: 'user_tmdb_verified',
    username: 'Cyngcreator1234',
    name: 'Cyngcreator',
    email: 'cyngcreator1234@gmail.com',
  }

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(user))
  } catch {
    // Ignore storage quota errors
  }

  notify(user)
  return { success: true, user }
}

export function updateUserProfile(updates: Partial<AuthUser>): AuthUser | null {
  const current = getCurrentUser()
  if (!current) return null

  const updated: AuthUser = {
    ...current,
    ...updates,
  }

  // Handle high quality media in IndexedDB
  if (updates.avatarUrl !== undefined) {
    if (updates.avatarUrl) {
      saveMediaItem('cineverse_avatar_hq', updates.avatarUrl).catch(() => {})
    } else {
      deleteMediaItem('cineverse_avatar_hq').catch(() => {})
    }
  }

  if (updates.bannerUrl !== undefined) {
    if (updates.bannerUrl) {
      saveMediaItem('cineverse_banner_hq', updates.bannerUrl).catch(() => {})
    } else {
      deleteMediaItem('cineverse_banner_hq').catch(() => {})
    }
  }

  // Save lightweight version to localStorage to avoid QuotaExceededError
  try {
    const forStorage = {
      ...updated,
      avatarUrl: updated.avatarUrl?.startsWith('data:') && updated.avatarUrl.length > 200000 ? 'idb:avatar' : updated.avatarUrl,
      bannerUrl: updated.bannerUrl?.startsWith('data:') && updated.bannerUrl.length > 200000 ? 'idb:banner' : updated.bannerUrl,
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(forStorage))
  } catch {
    // Ignore storage quota errors
  }

  notify(updated)
  return updated
}

export function signOut(): void {
  if (supabase) {
    supabase.auth.signOut().catch(() => {})
  }
  try {
    localStorage.removeItem(STORAGE_KEY)
    deleteMediaItem('cineverse_avatar_hq').catch(() => {})
    deleteMediaItem('cineverse_banner_hq').catch(() => {})
  } catch {
    // Ignore storage errors
  }
  notify(null)
}
