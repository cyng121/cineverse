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

const STORAGE_KEY = 'cineverse_auth_user'

let cachedUser: AuthUser | null = null

type AuthListener = (user: AuthUser | null) => void
const listeners: Set<AuthListener> = new Set()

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

export async function signInWithGoogle(
  customEmail?: string,
  customName?: string,
): Promise<{ success: boolean; user?: AuthUser; error?: string }> {
  // Simulate standard Google OAuth popup / handshake
  await new Promise((r) => setTimeout(r, 650))

  const email = customEmail || 'cyngcreator1234@gmail.com'
  const name = customName || 'Cyng Creator'
  const username = email.split('@')[0]

  const user: AuthUser = {
    id: `google_${Date.now()}`,
    username,
    name,
    email,
    avatarUrl: 'https://lh3.googleusercontent.com/a/default-user',
  }

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(user))
  } catch {
    // Ignore storage quota errors
  }

  notify(user)
  return { success: true, user }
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
  try {
    localStorage.removeItem(STORAGE_KEY)
    deleteMediaItem('cineverse_avatar_hq').catch(() => {})
    deleteMediaItem('cineverse_banner_hq').catch(() => {})
  } catch {
    // Ignore storage errors
  }
  notify(null)
}
