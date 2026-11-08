// ──────────────────────────────────────────────────────────────
// Auth Service (Supabase Authentication & Identity Provider)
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

import { supabase } from '@/utils/supabase/client'
import {
  fetchRemoteProfile,
  saveRemoteProfile,
  subscribeRemoteProfile,
} from '@/services/database/profileService'

const STORAGE_KEY = 'cineverse_auth_user'

let cachedUser: AuthUser | null = null
let profileSubscriptionCleanup: (() => void) | null = null

type AuthListener = (user: AuthUser | null) => void
const listeners: Set<AuthListener> = new Set()

/**
 * Map Supabase Auth User to Cineverse AuthUser
 * auth.uid() is the single source of unique identity across all devices.
 */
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
    (typeof meta.avatarUrl === 'string' && meta.avatarUrl) ||
    ''

  const banner =
    (typeof meta.banner_url === 'string' && meta.banner_url) ||
    (typeof meta.bannerUrl === 'string' && meta.bannerUrl) ||
    ''

  const username =
    (typeof meta.username === 'string' && meta.username) ||
    (u.email ? u.email.split('@')[0] : `user_${u.id.slice(0, 8)}`)

  return {
    id: u.id,
    email: u.email || '',
    username,
    name: fullName,
    avatarUrl: avatar || undefined,
    bannerUrl: banner || undefined,
  }
}

/**
 * Sync remote profile from Supabase profiles table and attach realtime updates
 */
async function syncAndAttachProfile(authUser: AuthUser): Promise<void> {
  // Clean up any existing subscription
  if (profileSubscriptionCleanup) {
    profileSubscriptionCleanup()
    profileSubscriptionCleanup = null
  }

  // 1. Fetch remote persistent profile from Supabase
  try {
    const remote = await fetchRemoteProfile(authUser.id)
    if (remote) {
      // Merge: NEVER replace existing customized images with default/undefined
      const merged: AuthUser = {
        ...authUser,
        avatarUrl: remote.avatarUrl || authUser.avatarUrl,
        bannerUrl: remote.bannerUrl || authUser.bannerUrl,
        name: remote.name || authUser.name,
        username: remote.username || authUser.username,
      }
      cachedUser = merged
      saveLocalSession(merged)
      notify(merged)
    }
  } catch (err) {
    console.warn('Notice syncing profile from Supabase:', err)
  }

  // 2. Attach realtime profile synchronization for cross-device updates
  profileSubscriptionCleanup = subscribeRemoteProfile(authUser.id, (updates) => {
    const current = getCurrentUser()
    if (!current || current.id !== authUser.id) return

    const updated: AuthUser = {
      ...current,
      avatarUrl: updates.avatarUrl !== undefined ? updates.avatarUrl : current.avatarUrl,
      bannerUrl: updates.bannerUrl !== undefined ? updates.bannerUrl : current.bannerUrl,
      name: updates.name !== undefined ? updates.name : current.name,
      username: updates.username !== undefined ? updates.username : current.username,
    }
    cachedUser = updated
    saveLocalSession(updated)
    notify(updated)
  })
}

function saveLocalSession(user: AuthUser | null) {
  if (typeof window === 'undefined') return
  try {
    if (user) {
      // Guard against storing massive raw base64 in local storage
      const sanitized = {
        ...user,
        avatarUrl:
          user.avatarUrl?.startsWith('data:') && user.avatarUrl.length > 500000
            ? user.avatarUrl.slice(0, 50) + '...'
            : user.avatarUrl,
        bannerUrl:
          user.bannerUrl?.startsWith('data:') && user.bannerUrl.length > 500000
            ? user.bannerUrl.slice(0, 50) + '...'
            : user.bannerUrl,
      }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(sanitized))
    } else {
      localStorage.removeItem(STORAGE_KEY)
    }
  } catch {}
}

// Initialize session & auth listener
if (typeof window !== 'undefined') {
  if (supabase) {
    // 1. Check existing Supabase session
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        const authUser = mapSupabaseUserToAuthUser(session.user)
        cachedUser = authUser
        saveLocalSession(authUser)
        notify(authUser)
        syncAndAttachProfile(authUser)
      } else {
        // Clear cached user if no Supabase session exists to prevent stale auth leakage
        const stored = getCurrentUser()
        if (stored) {
          cachedUser = null
          saveLocalSession(null)
          notify(null)
        }
      }
    })

    // 2. React to auth state changes (login, logout, token refresh, cross-tab events)
    supabase.auth.onAuthStateChange(async (event, session) => {
      if (session?.user) {
        const authUser = mapSupabaseUserToAuthUser(session.user)
        cachedUser = authUser
        saveLocalSession(authUser)
        notify(authUser)
        await syncAndAttachProfile(authUser)
      } else if (event === 'SIGNED_OUT') {
        if (profileSubscriptionCleanup) {
          profileSubscriptionCleanup()
          profileSubscriptionCleanup = null
        }
        cachedUser = null
        saveLocalSession(null)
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

/**
 * Sign in using Supabase email & password authentication.
 * Every user authenticates into their own independent session using auth.uid().
 * Zero shared accounts. Zero hardcoded credentials.
 */
export async function signInWithEmailPassword(
  email: string,
  password: string,
): Promise<{ success: boolean; user?: AuthUser; error?: string }> {
  if (!supabase) {
    return { success: false, error: 'Database service is currently unreachable.' }
  }

  const cleanEmail = email.trim()
  if (!cleanEmail) {
    return { success: false, error: 'Please enter your email address.' }
  }
  if (!password) {
    return { success: false, error: 'Please enter your password.' }
  }

  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password,
    })

    if (error) {
      return { success: false, error: error.message }
    }

    if (!data.user) {
      return { success: false, error: 'No user account found with those credentials.' }
    }

    const authUser = mapSupabaseUserToAuthUser(data.user)
    cachedUser = authUser
    saveLocalSession(authUser)
    notify(authUser)
    await syncAndAttachProfile(authUser)

    return { success: true, user: authUser }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Authentication could not be completed.'
    return { success: false, error: message }
  }
}

/**
 * Sign up using Supabase email & password authentication.
 */
export async function signUpWithEmailPassword(
  email: string,
  password: string,
): Promise<{ success: boolean; user?: AuthUser; error?: string; confirmationRequired?: boolean }> {
  if (!supabase) {
    return { success: false, error: 'Database service is currently unreachable.' }
  }

  const cleanEmail = email.trim()
  if (!cleanEmail) {
    return { success: false, error: 'Please enter a valid email address.' }
  }
  if (password.length < 6) {
    return { success: false, error: 'Password must be at least 6 characters long.' }
  }

  try {
    const username = cleanEmail.split('@')[0]
    const callbackUrl = typeof window !== 'undefined' ? `${window.location.origin}/auth` : undefined
    const { data, error } = await supabase.auth.signUp({
      email: cleanEmail,
      password,
      options: {
        data: {
          username,
          name: username,
        },
        emailRedirectTo: callbackUrl,
      },
    })

    if (error) {
      return { success: false, error: error.message }
    }

    if (data.session && data.user) {
      const authUser = mapSupabaseUserToAuthUser(data.user)
      cachedUser = authUser
      saveLocalSession(authUser)
      notify(authUser)
      await syncAndAttachProfile(authUser)
      return { success: true, user: authUser }
    }

    return {
      success: true,
      confirmationRequired: true,
      error: 'Account created! Please check your email to confirm registration or sign in.',
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Sign up could not be completed.'
    return { success: false, error: message }
  }
}

/**
 * Sign in as a temporary guest user with instant access
 * Saves to local session and allows full browsing, watchlist, and ratings immediately.
 */
export function signInAsGuest(): AuthUser {
  const guestUser: AuthUser = {
    id: `guest_${Math.random().toString(36).slice(2, 10)}`,
    username: 'cinephile_guest',
    name: 'Cineverse Explorer',
    avatarUrl: '/images/cineverse-icon.png',
  }
  cachedUser = guestUser
  saveLocalSession(guestUser)
  notify(guestUser)
  return guestUser
}

/**
 * Compatible wrapper for credential login
 */
export async function signInWithCredentials(
  emailOrUsername: string,
  password: string,
): Promise<{ success: boolean; user?: AuthUser; error?: string }> {
  return signInWithEmailPassword(emailOrUsername, password)
}

/**
 * Sign in using Google OAuth via Supabase Auth
 * Generates an independent, isolated session for each user.
 */
export async function signInWithGoogle(): Promise<{ success: boolean; user?: AuthUser; error?: string }> {
  if (!supabase) {
    return { success: false, error: 'Database service is currently unreachable.' }
  }

  try {
    const isIframe = typeof window !== 'undefined' && window.self !== window.top
    const callbackUrl = typeof window !== 'undefined' ? `${window.location.origin}/auth` : undefined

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

/**
 * Synchronous profile update helper with async remote persistence
 */
export function updateUserProfile(updates: Partial<AuthUser>): AuthUser | null {
  const current = getCurrentUser()
  if (!current) return null

  const updated: AuthUser = {
    ...current,
    ...updates,
  }

  cachedUser = updated
  saveLocalSession(updated)
  notify(updated)

  // Persist permanently to Supabase cloud (database table & auth metadata)
  saveRemoteProfile(current.id, updates).catch((err) => {
    console.warn('Background profile persistence notice:', err)
  })

  return updated
}

/**
 * Asynchronous profile update helper that awaits cloud synchronization
 */
export async function updateUserProfileAsync(updates: Partial<AuthUser>): Promise<AuthUser | null> {
  const current = getCurrentUser()
  if (!current) return null

  const updated: AuthUser = {
    ...current,
    ...updates,
  }

  cachedUser = updated
  saveLocalSession(updated)
  notify(updated)

  await saveRemoteProfile(current.id, updates)
  return updated
}

/**
 * Sign out of Cineverse
 * IMPORTANT SECURITY & RETENTION RULE:
 * 1. Clears ONLY the local user session.
 * 2. NEVER deletes uploaded images or database records during logout.
 * 3. Never deletes remote Supabase Storage files or profile rows.
 */
export function signOut(): void {
  if (profileSubscriptionCleanup) {
    profileSubscriptionCleanup()
    profileSubscriptionCleanup = null
  }

  if (supabase) {
    supabase.auth.signOut().catch(() => {})
  }

  cachedUser = null
  saveLocalSession(null)
  notify(null)
}
