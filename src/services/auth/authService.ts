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

const STORAGE_KEY = 'cineverse_auth_user'

type AuthListener = (user: AuthUser | null) => void
const listeners: Set<AuthListener> = new Set()

export function getCurrentUser(): AuthUser | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    return JSON.parse(raw) as AuthUser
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

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated))
  } catch {
    // Ignore storage quota errors
  }

  notify(updated)
  return updated
}

export function signOut(): void {
  try {
    localStorage.removeItem(STORAGE_KEY)
  } catch {
    // Ignore storage errors
  }
  notify(null)
}
