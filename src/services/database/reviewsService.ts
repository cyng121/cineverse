// ──────────────────────────────────────────────────────────────
// Reviews & Comments Service (Supabase + Local Cache)
// ──────────────────────────────────────────────────────────────

import { supabase } from '@/utils/supabase/client'
import { getCurrentUser } from '@/services/auth/authService'

export interface MediaComment {
  id: number
  media_id: number
  media_type: 'movie' | 'tv'
  user_id: string
  user_name: string
  user_avatar?: string
  rating?: number | null
  content: string
  likes_count: number
  created_at: string
  user_has_liked?: boolean
}

const LOCAL_STORAGE_PREFIX = 'cineverse_comments_'
const LIKES_STORAGE_KEY = 'cineverse_user_likes'

function getLocalLikes(): Set<number> {
  if (typeof window === 'undefined') return new Set()
  try {
    const raw = localStorage.getItem(LIKES_STORAGE_KEY)
    return raw ? new Set(JSON.parse(raw)) : new Set()
  } catch {
    return new Set()
  }
}

function saveLocalLike(commentId: number, liked: boolean) {
  if (typeof window === 'undefined') return
  try {
    const likes = getLocalLikes()
    if (liked) likes.add(commentId)
    else likes.delete(commentId)
    localStorage.setItem(LIKES_STORAGE_KEY, JSON.stringify(Array.from(likes)))
  } catch {}
}

export async function getComments(
  mediaId: number,
  mediaType: 'movie' | 'tv',
): Promise<MediaComment[]> {
  const localKey = `${LOCAL_STORAGE_PREFIX}${mediaType}_${mediaId}`
  const user = getCurrentUser()
  const localLikes = getLocalLikes()

  let cached: MediaComment[] = []
  if (typeof window !== 'undefined') {
    try {
      const raw = localStorage.getItem(localKey)
      if (raw) cached = JSON.parse(raw)
    } catch {}
  }

  if (!supabase) {
    return cached.map((c) => ({
      ...c,
      user_has_liked: localLikes.has(c.id),
    }))
  }

  try {
    const { data, error } = await supabase
      .from('media_reviews')
      .select('*')
      .eq('media_id', mediaId)
      .eq('media_type', mediaType)
      .order('created_at', { ascending: false })

    if (error) {
      return cached.map((c) => ({
        ...c,
        user_has_liked: localLikes.has(c.id),
      }))
    }

    if (data) {
      // Check which comments the user has liked from comment_likes if logged in
      let likedCommentIds = new Set<number>()
      if (user?.id) {
        const { data: userLikes } = await supabase
          .from('comment_likes')
          .select('comment_id')
          .eq('user_id', user.id)

        if (userLikes) {
          likedCommentIds = new Set(userLikes.map((l: { comment_id: number }) => l.comment_id))
        }
      }

      const formatted: MediaComment[] = data.map((item) => ({
        id: item.id,
        media_id: item.media_id,
        media_type: item.media_type,
        user_id: item.user_id,
        user_name: item.user_name,
        user_avatar: item.user_avatar || undefined,
        rating: item.rating,
        content: item.content,
        likes_count: item.likes_count || 0,
        created_at: item.created_at,
        user_has_liked: likedCommentIds.has(item.id) || localLikes.has(item.id),
      }))

      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem(localKey, JSON.stringify(formatted))
        } catch {}
      }

      return formatted
    }
  } catch (err) {
    console.debug('Failed to fetch comments from Supabase:', err)
  }

  return cached.map((c) => ({
    ...c,
    user_has_liked: localLikes.has(c.id),
  }))
}

export async function addComment({
  mediaId,
  mediaType,
  content,
  rating,
}: {
  mediaId: number
  mediaType: 'movie' | 'tv'
  content: string
  rating?: number | null
}): Promise<{ success: boolean; comment?: MediaComment; error?: string }> {
  const user = getCurrentUser()
  if (!user) {
    return { success: false, error: 'Please sign in to post a comment.' }
  }

  const cleanContent = content.trim()
  if (!cleanContent) {
    return { success: false, error: 'Comment content cannot be empty.' }
  }

  const newComment: Omit<MediaComment, 'id'> = {
    media_id: mediaId,
    media_type: mediaType,
    user_id: user.id || user.email || 'guest',
    user_name: user.name || user.username || 'Cinephile',
    user_avatar: user.avatarUrl,
    rating: rating || null,
    content: cleanContent,
    likes_count: 0,
    created_at: new Date().toISOString(),
    user_has_liked: false,
  }

  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('media_reviews')
        .insert({
          media_id: mediaId,
          media_type: mediaType,
          user_id: newComment.user_id,
          user_name: newComment.user_name,
          user_avatar: newComment.user_avatar || null,
          rating: newComment.rating || null,
          content: newComment.content,
          likes_count: 0,
        })
        .select()
        .single()

      if (error) {
        console.error('Supabase comment insert error:', error)
      } else if (data) {
        const fullComment: MediaComment = {
          ...data,
          user_has_liked: false,
        }
        updateLocalCommentsCache(mediaId, mediaType, fullComment)
        return { success: true, comment: fullComment }
      }
    } catch (err) {
      console.debug('Network error saving comment:', err)
    }
  }

  // Local fallback
  const fallbackComment: MediaComment = {
    ...newComment,
    id: Date.now(),
  }
  updateLocalCommentsCache(mediaId, mediaType, fallbackComment)
  return { success: true, comment: fallbackComment }
}

function updateLocalCommentsCache(mediaId: number, mediaType: 'movie' | 'tv', comment: MediaComment) {
  if (typeof window === 'undefined') return
  const localKey = `${LOCAL_STORAGE_PREFIX}${mediaType}_${mediaId}`
  try {
    const raw = localStorage.getItem(localKey)
    const list: MediaComment[] = raw ? JSON.parse(raw) : []
    const updated = [comment, ...list]
    localStorage.setItem(localKey, JSON.stringify(updated))
  } catch {}
}

export async function toggleCommentLike(
  commentId: number,
  currentLiked: boolean,
): Promise<{ success: boolean; newLiked: boolean; newLikesCount: number }> {
  const user = getCurrentUser()
  const userId = user?.id || user?.email || 'guest_user'
  const newLiked = !currentLiked

  saveLocalLike(commentId, newLiked)

  if (supabase) {
    try {
      if (newLiked) {
        await supabase.from('comment_likes').insert({
          comment_id: commentId,
          user_id: userId,
        })
        // Increment likes_count
        const { data } = await supabase
          .from('media_reviews')
          .select('likes_count')
          .eq('id', commentId)
          .single()

        const currentCount = data?.likes_count || 0
        const updatedCount = currentCount + 1
        await supabase
          .from('media_reviews')
          .update({ likes_count: updatedCount })
          .eq('id', commentId)

        return { success: true, newLiked: true, newLikesCount: updatedCount }
      } else {
        await supabase
          .from('comment_likes')
          .delete()
          .eq('comment_id', commentId)
          .eq('user_id', userId)

        const { data } = await supabase
          .from('media_reviews')
          .select('likes_count')
          .eq('id', commentId)
          .single()

        const currentCount = data?.likes_count || 1
        const updatedCount = Math.max(0, currentCount - 1)
        await supabase
          .from('media_reviews')
          .update({ likes_count: updatedCount })
          .eq('id', commentId)

        return { success: true, newLiked: false, newLikesCount: updatedCount }
      }
    } catch (err) {
      console.debug('Error toggling like:', err)
    }
  }

  return { success: true, newLiked, newLikesCount: newLiked ? 1 : 0 }
}

export async function deleteComment(
  commentId: number,
  mediaId: number,
  mediaType: 'movie' | 'tv',
): Promise<boolean> {
  const user = getCurrentUser()
  if (!user) return false

  if (supabase) {
    try {
      await supabase
        .from('media_reviews')
        .delete()
        .eq('id', commentId)
    } catch {}
  }

  if (typeof window !== 'undefined') {
    const localKey = `${LOCAL_STORAGE_PREFIX}${mediaType}_${mediaId}`
    try {
      const raw = localStorage.getItem(localKey)
      if (raw) {
        const list: MediaComment[] = JSON.parse(raw)
        const updated = list.filter((c) => c.id !== commentId)
        localStorage.setItem(localKey, JSON.stringify(updated))
      }
    } catch {}
  }

  return true
}
