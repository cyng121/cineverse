// ──────────────────────────────────────────────────────────────
// Custom Playlists Service (Supabase + Local Cache)
// ──────────────────────────────────────────────────────────────

import { supabase } from '@/utils/supabase/client'
import { getCurrentUser } from '@/services/auth/authService'

export interface PlaylistItem {
  id?: number
  playlist_id: string
  media_id: number
  media_type: 'movie' | 'tv'
  title: string
  poster_path: string | null
  backdrop_path: string | null
  vote_average: number
  added_at?: string
}

export interface CustomPlaylist {
  id: string
  user_id: string
  title: string
  description?: string
  is_public: boolean
  created_at: string
  items?: PlaylistItem[]
}

const LOCAL_PLAYLISTS_KEY = 'cineverse_custom_playlists'

export function getLocalPlaylists(): CustomPlaylist[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = localStorage.getItem(LOCAL_PLAYLISTS_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

export function saveLocalPlaylists(lists: CustomPlaylist[]): void {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem(LOCAL_PLAYLISTS_KEY, JSON.stringify(lists))
  } catch {}
}

export async function getUserPlaylists(): Promise<CustomPlaylist[]> {
  const local = getLocalPlaylists()
  const user = getCurrentUser()
  if (!user || !supabase) return local

  try {
    const { data: playlists, error } = await supabase
      .from('custom_playlists')
      .select('*, playlist_items(*)')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })

    if (error) {
      console.debug('Failed to fetch playlists:', error)
      return local
    }

    if (playlists) {
      const formatted: CustomPlaylist[] = playlists.map((p) => ({
        id: p.id,
        user_id: p.user_id,
        title: p.title,
        description: p.description,
        is_public: p.is_public,
        created_at: p.created_at,
        items: p.playlist_items || [],
      }))
      saveLocalPlaylists(formatted)
      return formatted
    }
  } catch (err) {
    console.debug('Supabase playlists error:', err)
  }

  return local
}

export async function createPlaylist(
  title: string,
  description?: string,
): Promise<{ success: boolean; playlist?: CustomPlaylist; error?: string }> {
  const user = getCurrentUser()
  if (!user) {
    return { success: false, error: 'Please sign in to create a playlist.' }
  }

  const cleanTitle = title.trim()
  if (!cleanTitle) {
    return { success: false, error: 'Playlist title is required.' }
  }

  const newPlaylist: CustomPlaylist = {
    id: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `pl_${Date.now()}`,
    user_id: user.id || user.email || 'guest',
    title: cleanTitle,
    description: description?.trim() || '',
    is_public: true,
    created_at: new Date().toISOString(),
    items: [],
  }

  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('custom_playlists')
        .insert({
          id: newPlaylist.id,
          user_id: newPlaylist.user_id,
          title: newPlaylist.title,
          description: newPlaylist.description,
          is_public: newPlaylist.is_public,
        })
        .select()
        .single()

      if (!error && data) {
        newPlaylist.id = data.id
      }
    } catch {}
  }

  const local = getLocalPlaylists()
  saveLocalPlaylists([newPlaylist, ...local])
  return { success: true, playlist: newPlaylist }
}

export async function addToCustomPlaylist(
  playlistId: string,
  media: {
    id: number
    media_type: 'movie' | 'tv'
    title: string
    poster_path: string | null
    backdrop_path: string | null
    vote_average: number
  },
): Promise<{ success: boolean; error?: string }> {
  const item: PlaylistItem = {
    playlist_id: playlistId,
    media_id: media.id,
    media_type: media.media_type,
    title: media.title,
    poster_path: media.poster_path,
    backdrop_path: media.backdrop_path,
    vote_average: media.vote_average,
    added_at: new Date().toISOString(),
  }

  if (supabase) {
    try {
      const { error } = await supabase.from('playlist_items').upsert(
        {
          playlist_id: playlistId,
          media_id: media.id,
          media_type: media.media_type,
          title: media.title,
          poster_path: media.poster_path,
          backdrop_path: media.backdrop_path,
          vote_average: media.vote_average,
        },
        { onConflict: 'playlist_id,media_id,media_type' },
      )
      if (error) {
        console.debug('Error adding item to playlist in Supabase:', error)
      }
    } catch {}
  }

  // Update local
  const lists = getLocalPlaylists()
  const target = lists.find((l) => l.id === playlistId)
  if (target) {
    if (!target.items) target.items = []
    if (!target.items.some((i) => i.media_id === media.id && i.media_type === media.media_type)) {
      target.items.unshift(item)
      saveLocalPlaylists([...lists])
    }
  }

  return { success: true }
}

export async function removeFromCustomPlaylist(
  playlistId: string,
  mediaId: number,
  mediaType: 'movie' | 'tv',
): Promise<boolean> {
  if (supabase) {
    try {
      await supabase
        .from('playlist_items')
        .delete()
        .eq('playlist_id', playlistId)
        .eq('media_id', mediaId)
        .eq('media_type', mediaType)
    } catch {}
  }

  const lists = getLocalPlaylists()
  const target = lists.find((l) => l.id === playlistId)
  if (target && target.items) {
    target.items = target.items.filter(
      (i) => !(i.media_id === mediaId && i.media_type === mediaType),
    )
    saveLocalPlaylists([...lists])
  }

  return true
}

export async function deleteCustomPlaylist(playlistId: string): Promise<boolean> {
  if (supabase) {
    try {
      await supabase.from('custom_playlists').delete().eq('id', playlistId)
    } catch {}
  }

  const lists = getLocalPlaylists()
  saveLocalPlaylists(lists.filter((l) => l.id !== playlistId))
  return true
}
