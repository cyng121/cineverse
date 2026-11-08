// ──────────────────────────────────────────────────────────────
// Cineverse Community Service (Supabase 12-Table Architecture)
// Real-time, authenticated, persistent, moderated
// ──────────────────────────────────────────────────────────────

import { supabase } from '@/utils/supabase/client'
import { getCurrentUser } from '@/services/auth/authService'
import { checkMessageSafety, isSafeUrl } from '@/utils/chatSafety'

/** Fixed id of the "Cineverse Bot" account (created by the bot SQL). */
export const BOT_USER_ID = '00000000-0000-4000-8000-0000000c1be0'

/** Public Supabase Storage bucket for chat images (created by migration 006). */
export const COMMUNITY_MEDIA_BUCKET = 'community-media'

/** True when an RPC error just means "this function is not installed". */
function isMissingFunction(err: { code?: string; message?: string } | null | undefined): boolean {
  if (!err) return false
  return err.code === 'PGRST202' || err.code === '42883' || /could not find the function/i.test(err.message || '')
}

function cleanDbMessage(raw: string, fallback: string): string {
  if (!raw) return fallback
  if (raw.includes('413') || /entity too large/i.test(raw)) return 'Attachment is too large. Please use a smaller image.'
  if (raw.includes('<!DOCTYPE') || raw.includes('<html')) return 'Connection error. Please try again.'
  return raw
}

export interface CommunityRoom {
  id: string
  name: string
  slug: string
  description?: string
  is_private?: boolean
}

export const DEFAULT_COMMUNITY_ROOMS: CommunityRoom[] = [
  {
    id: 'general',
    name: 'General Lounge',
    slug: 'general',
    description: 'Worldwide hangout for cinephiles, hot takes & recommendations',
  },
  {
    id: 'anime',
    name: 'Anime & Manga',
    slug: 'anime',
    description: 'Seasonal episodes, hype fights, studio news & theories',
  },
  {
    id: 'theories',
    name: 'Theories & Spoilers',
    slug: 'theories',
    description: 'Deep dives, hidden Easter eggs, and crazy plot twists',
  },
  {
    id: 'memes',
    name: 'Memes & GIFs',
    slug: 'memes',
    description: 'Reaction GIFs, movie humor, and laugh-out-loud moments',
  },
]

export interface CommunityAttachment {
  id: string
  message_id: string
  file_type: 'image' | 'gif' | 'link'
  file_url: string
  thumbnail_url?: string
  metadata?: Record<string, unknown>
}

export interface CommunityMessage {
  id: string
  room_id: string
  user_id: string
  user_name: string
  user_avatar?: string
  content: string
  reply_to_id?: string
  reply_to?: {
    id: string
    user_name: string
    snippet: string
  }
  attachments: CommunityAttachment[]
  reactions: Record<string, number>
  user_reactions: string[] // emojis current user reacted with
  is_pinned?: boolean
  is_deleted?: boolean
  created_at: string
}

export interface MuteStatus {
  isMuted: boolean
  mutedUntil?: string
  reason?: string
}

/**
 * Fetch all available community rooms
 */
export async function getCommunityRooms(): Promise<CommunityRoom[]> {
  if (!supabase) return DEFAULT_COMMUNITY_ROOMS

  try {
    const { data, error } = await supabase
      .from('community_rooms')
      .select('*')
      .order('created_at', { ascending: true })

    if (error || !data || data.length === 0) {
      return DEFAULT_COMMUNITY_ROOMS
    }

    return data
  } catch {
    return DEFAULT_COMMUNITY_ROOMS
  }
}

/**
 * Fetch genuine messages for a room with attachments, profile, and reactions.
 * Never injects mock messages.
 */
export async function getCommunityMessages(
  roomId: string,
): Promise<{ messages: CommunityMessage[]; error?: string }> {
  if (!supabase) {
    return { messages: [], error: 'Supabase client not initialized.' }
  }

  const currentUser = getCurrentUser()

  try {
    // 1. Fetch messages
    const { data: rawMessages, error: msgsError } = await supabase
      .from('community_messages')
      .select('*')
      .eq('room_id', roomId)
      .eq('is_deleted', false)
      .order('created_at', { ascending: true })
      .limit(100)

    if (msgsError) {
      return { messages: [], error: msgsError.message }
    }

    if (!rawMessages || rawMessages.length === 0) {
      return { messages: [] }
    }

    const messageIds = rawMessages.map((m) => m.id)
    const userIds = Array.from(new Set(rawMessages.map((m) => m.user_id)))

    // 2. Fetch attachments for these messages in parallel
    const { data: attachmentsData } = await supabase
      .from('community_attachments')
      .select('*')
      .in('message_id', messageIds)

    const attachmentsByMsg: Record<string, CommunityAttachment[]> = {}
    if (attachmentsData) {
      for (const a of attachmentsData) {
        if (!attachmentsByMsg[a.message_id]) attachmentsByMsg[a.message_id] = []
        attachmentsByMsg[a.message_id].push(a)
      }
    }

    // 3. Fetch reactions for these messages
    const { data: reactionsData } = await supabase
      .from('community_reactions')
      .select('*')
      .in('message_id', messageIds)

    const reactionsByMsg: Record<string, Record<string, number>> = {}
    const userReactionsByMsg: Record<string, string[]> = {}

    if (reactionsData) {
      for (const r of reactionsData) {
        if (!reactionsByMsg[r.message_id]) reactionsByMsg[r.message_id] = {}
        reactionsByMsg[r.message_id][r.emoji] = (reactionsByMsg[r.message_id][r.emoji] || 0) + 1

        if (currentUser && currentUser.id === r.user_id) {
          if (!userReactionsByMsg[r.message_id]) userReactionsByMsg[r.message_id] = []
          userReactionsByMsg[r.message_id].push(r.emoji)
        }
      }
    }

    // 4. Fetch profiles for user details
    const { data: profilesData } = await supabase
      .from('profiles')
      .select('id, username, name, avatar_url')
      .in('id', userIds)

    const profilesMap = new Map<string, { username?: string; name?: string; avatar_url?: string }>()
    if (profilesData) {
      for (const p of profilesData) {
        profilesMap.set(p.id, p)
      }
    }

    // 5. Construct reply map
    const messagesById = new Map<string, { content: string; user_name: string }>()

    const mappedMessages: CommunityMessage[] = rawMessages.map((msg) => {
      const profile = profilesMap.get(msg.user_id)
      const authorName = profile?.name || profile?.username || 'Cinephile'
      messagesById.set(msg.id, { content: msg.content, user_name: authorName })

      let replySnippet: CommunityMessage['reply_to'] | undefined
      if (msg.reply_to_id && messagesById.has(msg.reply_to_id)) {
        const parent = messagesById.get(msg.reply_to_id)!
        replySnippet = {
          id: msg.reply_to_id,
          user_name: parent.user_name,
          snippet: parent.content.slice(0, 80),
        }
      }

      return {
        id: msg.id,
        room_id: msg.room_id,
        user_id: msg.user_id,
        user_name: authorName,
        user_avatar: profile?.avatar_url || undefined,
        content: msg.content,
        reply_to_id: msg.reply_to_id || undefined,
        reply_to: replySnippet,
        attachments: attachmentsByMsg[msg.id] || [],
        reactions: reactionsByMsg[msg.id] || {},
        user_reactions: userReactionsByMsg[msg.id] || [],
        is_pinned: !!msg.is_pinned,
        is_deleted: !!msg.is_deleted,
        created_at: msg.created_at,
      }
    })

    return { messages: mappedMessages }
  } catch (err) {
    return {
      messages: [],
      error: err instanceof Error ? err.message : 'Failed to retrieve messages.',
    }
  }
}

/**
 * Check and record single-welcome per user per room
 * Enforces: welcome each user only once using community_welcome_logs
 */
export async function welcomeCommunityUserOnce(
  roomId: string,
): Promise<{ isFirstWelcome: boolean }> {
  const user = getCurrentUser()
  if (!user || !user.id || !supabase) {
    return { isFirstWelcome: false }
  }

  try {
    // 1. Try secure stored function
    const { data: rpcData, error: rpcError } = await supabase.rpc('welcome_community_user', {
      p_room_id: roomId,
    })

    if (!rpcError && rpcData) {
      return { isFirstWelcome: !!rpcData.is_first_welcome }
    }

    // 2. Direct table fallback if function not yet applied
    const { data: existing } = await supabase
      .from('community_welcome_logs')
      .select('id')
      .eq('user_id', user.id)
      .eq('room_id', roomId)
      .maybeSingle()

    if (!existing) {
      await supabase.from('community_welcome_logs').insert({
        user_id: user.id,
        room_id: roomId,
      })
      return { isFirstWelcome: true }
    }

    return { isFirstWelcome: false }
  } catch {
    return { isFirstWelcome: false }
  }
}

/**
 * Check if the current authenticated user is muted
 */
export async function checkUserMuteStatus(roomId: string): Promise<MuteStatus> {
  const user = getCurrentUser()
  if (!user || !user.id || !supabase) {
    return { isMuted: false }
  }

  try {
    const { data } = await supabase
      .from('community_user_mutes')
      .select('*')
      .eq('user_id', user.id)
      .gt('muted_until', new Date().toISOString())
      .order('muted_until', { ascending: false })
      .limit(1)

    if (data && data.length > 0) {
      const mute = data[0]
      if (!mute.room_id || mute.room_id === roomId) {
        return {
          isMuted: true,
          mutedUntil: mute.muted_until,
          reason: mute.reason,
        }
      }
    }
  } catch {}

  return { isMuted: false }
}

/**
 * Send a message using database transaction or direct RLS insert.
 * Strictly requires authenticated Supabase user ID.
 * Never simulates success on failure.
 */
export async function sendCommunityMessage({
  roomId,
  content,
  imageUrl,
  gifUrl,
  replyToId,
}: {
  roomId: string
  content: string
  imageUrl?: string
  gifUrl?: string
  replyToId?: string
}): Promise<{ success: boolean; message?: CommunityMessage; error?: string }> {
  const user = getCurrentUser()
  if (!user || !user.id || user.id.startsWith('guest_')) {
    return {
      success: false,
      error: 'Please sign in with your Cineverse account to post messages.',
    }
  }

  if (!supabase) {
    return { success: false, error: 'Database service unavailable.' }
  }

  // Verify active Supabase auth session
  const { data: sessionData } = await supabase.auth.getSession()
  const activeSession = sessionData?.session
  if (!activeSession?.user) {
    return {
      success: false,
      error: 'Please sign in to Cineverse to chat in the community.',
    }
  }
  const authUserId = activeSession.user.id

  // Pre-flight safety check
  const safety = checkMessageSafety(content)
  if (!safety.isClean) {
    return {
      success: false,
      error: safety.reason || 'Message contains prohibited language.',
    }
  }

  const cleanText = safety.censoredText.trim()
  if (!cleanText && !imageUrl && !gifUrl) {
    return { success: false, error: 'Cannot send an empty message.' }
  }

  // Check mute status
  const muteStatus = await checkUserMuteStatus(roomId)
  if (muteStatus.isMuted) {
    return {
      success: false,
      error: `You are temporarily muted until ${new Date(muteStatus.mutedUntil!).toLocaleTimeString()} (${muteStatus.reason || 'Community guideline violation'}).`,
    }
  }

  // Prepare attachments payload
  const attachmentsPayload: Array<{
    file_type: 'image' | 'gif' | 'link'
    file_url: string
    thumbnail_url?: string
  }> = []

  if (imageUrl && isSafeUrl(imageUrl)) {
    attachmentsPayload.push({
      file_type: 'image',
      file_url: imageUrl,
    })
  }

  if (gifUrl && isSafeUrl(gifUrl)) {
    attachmentsPayload.push({
      file_type: 'gif',
      file_url: gifUrl,
    })
  }

  // Extract link previews
  const urlMatches = cleanText.match(/(https?:\/\/[^\s]+)/g)
  if (urlMatches) {
    for (const url of urlMatches) {
      if (isSafeUrl(url)) {
        attachmentsPayload.push({
          file_type: 'link',
          file_url: url,
        })
      }
    }
  }

  try {
    // 1. Attempt secure database transaction function post_community_message_tx
    const { data: txResult, error: txError } = await supabase.rpc('post_community_message_tx', {
      p_room_id: roomId,
      p_content: cleanText,
      p_reply_to_id: replyToId || null,
      p_attachments: attachmentsPayload.length > 0 ? attachmentsPayload : null,
    })

    if (!txError && txResult) {
      const newMessage: CommunityMessage = {
        id: txResult.id,
        room_id: txResult.room_id,
        user_id: txResult.user_id,
        user_name: txResult.user_name || user.name || user.username,
        user_avatar: txResult.user_avatar || user.avatarUrl,
        content: txResult.content,
        reply_to_id: txResult.reply_to_id,
        attachments: (txResult.attachments || []).map((a: any) => ({
          id: a.id || `att_${Date.now()}`,
          message_id: txResult.id,
          file_type: a.file_type,
          file_url: a.file_url,
          thumbnail_url: a.thumbnail_url,
        })),
        reactions: {},
        user_reactions: [],
        created_at: txResult.created_at || new Date().toISOString(),
      }
      return { success: true, message: newMessage }
    }

    // Any real rejection (muted, rate limit, not signed in...) must be shown to the user.
    // Falling back to a direct insert here would silently bypass the server-side
    // mute and rate-limit checks, so only fall back if the function is not installed.
    if (txError && !isMissingFunction(txError)) {
      return { success: false, error: cleanDbMessage(txError.message, 'Failed to send message.') }
    }
    if (txError) {
      console.warn('post_community_message_tx is not installed, using RLS insert:', txError.message)
    }

    // 2. Fallback (only when the function is missing): direct insert under Row-Level Security
    const { data: msgData, error: msgError } = await supabase
      .from('community_messages')
      .insert({
        room_id: roomId,
        user_id: authUserId,
        content: cleanText,
        reply_to_id: replyToId || null,
      })
      .select()
      .single()

    if (msgError) {
      console.error('Direct insert error:', msgError)
      let cleanMsg = msgError.message || 'Failed to send message.'
      if (cleanMsg.includes('413') || cleanMsg.includes('Request Entity Too Large') || cleanMsg.includes('Entity Too Large')) {
        cleanMsg = 'Attachment is too large. Please use a smaller image or link.'
      } else if (cleanMsg.includes('<!DOCTYPE') || cleanMsg.includes('<html')) {
        cleanMsg = 'Server rejected the request. Please try again.'
      }
      return { success: false, error: cleanMsg }
    }

    // Insert attachments if present
    const createdAttachments: CommunityAttachment[] = []
    if (attachmentsPayload.length > 0) {
      const { data: attachData } = await supabase
        .from('community_attachments')
        .insert(
          attachmentsPayload.map((att) => ({
            message_id: msgData.id,
            file_type: att.file_type,
            file_url: att.file_url,
          })),
        )
        .select()

      if (attachData) {
        createdAttachments.push(...attachData)
      }
    }

    const newMessage: CommunityMessage = {
      id: msgData.id,
      room_id: msgData.room_id,
      user_id: msgData.user_id,
      user_name: user.name || user.username || 'User',
      user_avatar: user.avatarUrl,
      content: msgData.content,
      reply_to_id: msgData.reply_to_id,
      attachments: createdAttachments,
      reactions: {},
      user_reactions: [],
      created_at: msgData.created_at,
    }

    return { success: true, message: newMessage }
  } catch (err) {
    const rawMsg = err instanceof Error ? err.message : 'Database network error.'
    let cleanMsg = rawMsg
    if (cleanMsg.includes('413') || cleanMsg.includes('Request Entity Too Large') || cleanMsg.includes('Entity Too Large')) {
      cleanMsg = 'Attachment is too large. Please use a smaller image or link.'
    } else if (cleanMsg.includes('<!DOCTYPE') || cleanMsg.includes('<html')) {
      cleanMsg = 'Connection error. Please try again.'
    }
    return {
      success: false,
      error: cleanMsg,
    }
  }
}

/**
 * Upload a chat image to Supabase Storage and return its public URL.
 * (Images used to be sent as base64 data: URLs, which isSafeUrl() silently dropped.)
 */
export async function uploadCommunityImage(
  blob: Blob,
): Promise<{ url?: string; error?: string }> {
  if (!supabase) return { error: 'Database service unavailable.' }

  const { data: sessionData } = await supabase.auth.getSession()
  const uid = sessionData?.session?.user?.id
  if (!uid) return { error: 'Please sign in to upload images.' }

  const ext =
    blob.type === 'image/gif' ? 'gif' : blob.type === 'image/png' ? 'png' : blob.type === 'image/webp' ? 'webp' : 'jpg'
  const path = `${uid}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`

  try {
    const { error } = await supabase.storage.from(COMMUNITY_MEDIA_BUCKET).upload(path, blob, {
      contentType: blob.type || 'image/jpeg',
      cacheControl: '31536000',
      upsert: false,
    })
    if (error) {
      if (/bucket not found/i.test(error.message)) {
        return { error: 'Image uploads are not set up yet (run migration 006_community_media_bucket.sql).' }
      }
      return { error: cleanDbMessage(error.message, 'Image upload failed.') }
    }
    const { data } = supabase.storage.from(COMMUNITY_MEDIA_BUCKET).getPublicUrl(path)
    return { url: data.publicUrl }
  } catch (err) {
    return { error: cleanDbMessage(err instanceof Error ? err.message : '', 'Image upload failed.') }
  }
}

/**
 * Toggle emoji reaction with atomic persistence
 */
export async function toggleCommunityReaction(
  messageId: string,
  emoji: string,
): Promise<{ success: boolean; error?: string }> {
  const user = getCurrentUser()
  if (!user || !user.id || !supabase) {
    return { success: false, error: 'Sign in to react.' }
  }

  try {
    // 1. Try secure stored procedure
    const { error: rpcError } = await supabase.rpc('toggle_community_reaction', {
      p_message_id: messageId,
      p_emoji: emoji,
    })

    if (!rpcError) {
      return { success: true }
    }

    // 2. Direct table fallback
    const { data: existing } = await supabase
      .from('community_reactions')
      .select('id')
      .eq('message_id', messageId)
      .eq('user_id', user.id)
      .eq('emoji', emoji)
      .maybeSingle()

    if (existing) {
      await supabase.from('community_reactions').delete().eq('id', existing.id)
    } else {
      await supabase.from('community_reactions').insert({
        message_id: messageId,
        user_id: user.id,
        emoji,
      })
    }

    return { success: true }
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : 'Reaction failed.' }
  }
}

/**
 * Report a message to moderators
 */
export async function reportCommunityMessage(
  messageId: string,
  reason: string,
): Promise<{ success: boolean; error?: string }> {
  const user = getCurrentUser()
  if (!user || !user.id || !supabase) {
    return { success: false, error: 'Sign in required to report messages.' }
  }

  try {
    const { error } = await supabase.rpc('report_community_message', {
      p_message_id: messageId,
      p_reason: reason,
    })

    if (!error) return { success: true }

    // Direct fallback
    const { error: insertError } = await supabase.from('community_message_reports').insert({
      message_id: messageId,
      reporter_id: user.id,
      reason,
      status: 'pending',
    })

    if (insertError) return { success: false, error: insertError.message }
    return { success: true }
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : 'Report failed.' }
  }
}

/**
 * Update user presence in community_user_presence table
 */
export async function updateCommunityPresence(
  roomId: string,
  status: 'online' | 'idle' | 'offline' = 'online',
): Promise<void> {
  const user = getCurrentUser()
  if (!user || !user.id || !supabase) return

  try {
    await supabase.from('community_user_presence').upsert({
      user_id: user.id,
      room_id: roomId,
      status,
      last_seen: new Date().toISOString(),
    })
  } catch {}
}

/**
 * Check if the current user has moderator roles
 */
export async function checkIsModerator(): Promise<boolean> {
  const user = getCurrentUser()
  if (!user || !user.id || !supabase) return false

  try {
    const { data } = await supabase
      .from('community_moderator_roles')
      .select('role')
      .eq('user_id', user.id)
      .maybeSingle()

    return !!data
  } catch {
    return false
  }
}

/**
 * Subscribe to real-time events for messages and reactions
 */
export function subscribeToCommunityRoom(
  roomId: string,
  onNewMessage: (msg: any) => void,
  onReactionChange: () => void,
  onMessageRemoved?: () => void,
): () => void {
  if (!supabase) return () => {}

  const channel = supabase
    .channel(`room_${roomId}`)
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'community_messages',
        filter: `room_id=eq.${roomId}`,
      },
      (payload) => {
        if (payload.new) {
          onNewMessage(payload.new)
        }
      },
    )
    // Messages removed by the moderation bot or a moderator must disappear live.
    // (DELETE events carry only the primary key, so they cannot be filtered by room.)
    .on(
      'postgres_changes',
      { event: 'DELETE', schema: 'public', table: 'community_messages' },
      () => onMessageRemoved?.(),
    )
    .on(
      'postgres_changes',
      {
        event: 'UPDATE',
        schema: 'public',
        table: 'community_messages',
        filter: `room_id=eq.${roomId}`,
      },
      () => onMessageRemoved?.(),
    )
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'community_reactions',
      },
      () => {
        onReactionChange()
      },
    )
    .subscribe()

  return () => {
    supabase.removeChannel(channel)
  }
}
