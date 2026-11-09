// ──────────────────────────────────────────────────────────────
// Site feedback (users send, owner approves in Telegram, approved ones show on /feedback)
// ──────────────────────────────────────────────────────────────

import { supabase } from '@/utils/supabase/client'

export interface FeedbackItem {
  id: number
  user_id: string
  user_name: string
  avatar_url: string | null
  rating: number
  message: string
  image_url: string | null
  status: 'pending' | 'approved'
  created_at: string
}

const COLUMNS = 'id,user_id,user_name,avatar_url,rating,message,image_url,status,created_at'
export const MAX_MESSAGE = 600
export const MIN_MESSAGE = 10

export async function fetchApprovedFeedback(limit = 60): Promise<FeedbackItem[] | null> {
  try {
    const { data, error } = await supabase
      .from('site_feedback')
      .select(COLUMNS)
      .eq('status', 'approved')
      .order('created_at', { ascending: false })
      .limit(limit)
    if (error) return null
    const items = (data ?? []) as FeedbackItem[]

    // Use each user's CURRENT profile name and avatar, so changes there show here too.
    const ids = [...new Set(items.map((i) => i.user_id))]
    if (ids.length) {
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id,name,username,avatar_url')
        .in('id', ids)
      const byId = new Map(
        (profiles ?? []).map((p) => [p.id as string, p as { name: string | null; username: string | null; avatar_url: string | null }]),
      )
      for (const it of items) {
        const p = byId.get(it.user_id)
        if (!p) continue
        it.avatar_url = p.avatar_url || it.avatar_url
        it.user_name = p.name || p.username || it.user_name
      }
    }
    return items
  } catch {
    return null
  }
}

/** The signed-in user's own feedback that is still waiting for approval. */
export async function fetchMyPendingCount(): Promise<number> {
  try {
    const { data: sess } = await supabase.auth.getSession()
    const uid = sess.session?.user.id
    if (!uid) return 0
    const { count } = await supabase
      .from('site_feedback')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', uid)
      .eq('status', 'pending')
    return count ?? 0
  } catch {
    return 0
  }
}

/** Shrinks a screenshot so uploads stay small and quick. Returns a JPEG/WebP blob. */
async function shrinkImage(file: File): Promise<Blob> {
  const url = URL.createObjectURL(file)
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image()
      el.onload = () => resolve(el)
      el.onerror = () => reject(new Error('That file is not a valid image.'))
      el.src = url
    })
    const MAX = 1600
    const scale = Math.min(1, MAX / Math.max(img.width, img.height))
    const w = Math.max(1, Math.round(img.width * scale))
    const h = Math.max(1, Math.round(img.height * scale))
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')
    if (!ctx) return file
    ctx.drawImage(img, 0, 0, w, h)
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.85))
    return blob ?? file
  } finally {
    URL.revokeObjectURL(url)
  }
}

export interface SubmitInput {
  rating: number
  message: string
  image: File | null
  displayName: string
  avatarUrl?: string
}

export async function submitFeedback(input: SubmitInput): Promise<{ ok: true } | { ok: false; error: string }> {
  const message = input.message.trim()
  if (input.rating < 1 || input.rating > 5) return { ok: false, error: 'Please pick a star rating.' }
  if (message.length < MIN_MESSAGE) return { ok: false, error: `Please write at least ${MIN_MESSAGE} characters.` }
  if (message.length > MAX_MESSAGE) return { ok: false, error: `Please keep it under ${MAX_MESSAGE} characters.` }

  try {
    const { data: sess } = await supabase.auth.getSession()
    const uid = sess.session?.user.id
    if (!uid) return { ok: false, error: 'Please sign in with your account first.' }

    let imageUrl: string | null = null
    if (input.image) {
      if (!/^image\/(jpeg|png|webp)$/.test(input.image.type)) {
        return { ok: false, error: 'Please choose a JPG, PNG or WebP image.' }
      }
      const blob = await shrinkImage(input.image)
      if (blob.size > 3 * 1024 * 1024) return { ok: false, error: 'That image is too large (max 3 MB).' }
      const path = `${uid}/${Date.now()}.jpg`
      const up = await supabase.storage.from('feedback').upload(path, blob, {
        contentType: blob.type || 'image/jpeg',
        upsert: false,
      })
      if (up.error) return { ok: false, error: 'Could not upload the image. Try a smaller one.' }
      imageUrl = supabase.storage.from('feedback').getPublicUrl(path).data.publicUrl
    }

    // Never store data: URLs or huge strings (they bloat auth tokens and rows)
    const avatar = input.avatarUrl && /^https:\/\//i.test(input.avatarUrl) && input.avatarUrl.length <= 2000
      ? input.avatarUrl
      : null

    const { error } = await supabase.from('site_feedback').insert({
      user_name: (input.displayName || 'Cineverse user').slice(0, 60),
      avatar_url: avatar,
      rating: input.rating,
      message,
      image_url: imageUrl,
    })
    if (error) {
      const msg = /per day|3 feedback/i.test(error.message)
        ? 'You can send up to 3 feedback messages per day.'
        : 'Could not send your feedback. Please try again.'
      return { ok: false, error: msg }
    }
    return { ok: true }
  } catch {
    return { ok: false, error: 'Network problem. Please try again.' }
  }
}