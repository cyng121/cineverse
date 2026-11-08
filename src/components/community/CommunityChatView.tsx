import { useState, useEffect, useRef, useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
  Send,
  Image as ImageIcon,
  Smile,
  ExternalLink,
  X,
  Upload,
  MessageSquare,
  Flag,
} from 'lucide-react'
import {
  type CommunityMessage,
  BOT_USER_ID,
  getCommunityMessages,
  sendCommunityMessage,
  toggleCommunityReaction,
  reportCommunityMessage,
  uploadCommunityImage,
  subscribeToCommunityRoom,
} from '@/services/database/communityChatService'
import { CURATED_COMMUNITY_GIFS } from '@/data/communityGifs'
import { checkMessageSafety } from '@/utils/chatSafety'
import { getCurrentUser, onAuthStateChange, type AuthUser } from '@/services/auth/authService'
import { isVideoMedia } from '@/utils/mediaStorage'

const ROOM_ID = 'general'
const REACTION_EMOJIS = ['🍿', '❤️', '🔥', '👍']
const REPORT_REASONS = ['Spam', 'Abusive language', 'Harassment', 'Other']
const MAX_UPLOAD_BYTES = 20 * 1024 * 1024
const MAX_GIF_BYTES = 5 * 1024 * 1024 // matches the community-media bucket limit

/** Resize/compress an image to a Blob that is uploaded to Supabase Storage. */
function compressImage(file: File, maxDimension = 1280, quality = 0.8): Promise<Blob> {
  return new Promise((resolve, reject) => {
    // Animated GIFs are uploaded untouched (re-encoding would drop the animation)
    if (file.type === 'image/gif') {
      if (file.size > MAX_GIF_BYTES) reject(new Error('GIFs must be under 5MB.'))
      else resolve(file)
      return
    }

    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('Could not read that image.'))
    }
    img.onload = () => {
      URL.revokeObjectURL(url)
      let { width, height } = img
      if (width > maxDimension || height > maxDimension) {
        if (width > height) {
          height = Math.round((height * maxDimension) / width)
          width = maxDimension
        } else {
          width = Math.round((width * maxDimension) / height)
          height = maxDimension
        }
      }
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      const ctx = canvas.getContext('2d')
      if (!ctx) {
        reject(new Error('Could not process that image.'))
        return
      }
      ctx.drawImage(img, 0, 0, width, height)
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error('Could not process that image.'))),
        'image/jpeg',
        quality,
      )
    }
    img.src = url
  })
}

function formatTimestamp(dateStr: string): string {
  try {
    const date = new Date(dateStr)
    const diff = Math.max(0, Date.now() - date.getTime())
    const mins = Math.floor(diff / 60000)
    const hours = Math.floor(diff / 3600000)
    const days = Math.floor(diff / 86400000)

    if (mins < 1) return 'Just now'
    if (mins < 60) return `${mins}m ago`
    if (hours < 24) return `${hours}h ago`
    if (days < 7) return `${days}d ago`
    return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
  } catch {
    return 'Recently'
  }
}

export default function CommunityChatView() {
  const [messages, setMessages] = useState<CommunityMessage[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [sendError, setSendError] = useState<string | null>(null)
  const [inputText, setInputText] = useState('')
  const [user, setUser] = useState<AuthUser | null>(() => getCurrentUser())

  // Media attachments
  const [showGifPicker, setShowGifPicker] = useState(false)
  const [gifSearch, setGifSearch] = useState('')
  const [selectedGifUrl, setSelectedGifUrl] = useState<string | null>(null)

  const [showImageModal, setShowImageModal] = useState(false)
  const [imageInputUrl, setImageInputUrl] = useState('')
  const [attachedImageUrl, setAttachedImageUrl] = useState<string | null>(null)

  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [reportingId, setReportingId] = useState<string | null>(null)

  const messagesEndRef = useRef<HTMLDivElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Track auth state
  useEffect(() => {
    return onAuthStateChange((u) => setUser(u))
  }, [])

  // Safety check on input text
  const safetyCheck = useMemo(() => {
    return checkMessageSafety(inputText)
  }, [inputText])

  const scrollToBottom = (smooth = true) => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({
        behavior: smooth ? 'smooth' : 'auto',
        block: 'end',
      })
    }
  }

  // Load messages and subscribe to real-time events
  useEffect(() => {
    let isSubscribed = true
    setIsLoading(true)

    const reload = () => {
      getCommunityMessages(ROOM_ID).then((res) => {
        if (isSubscribed) {
          setMessages(res.messages)
          setIsLoading(false)
          scrollToBottom(false)
        }
      })
    }
    reload()

    const unsubscribe = subscribeToCommunityRoom(
      ROOM_ID,
      () => {
        reload()
        setTimeout(() => scrollToBottom(true), 60)
      },
      () => reload(),
      () => reload(), // a message was removed by the bot or a moderator
    )

    return () => {
      isSubscribed = false
      unsubscribe()
    }
  }, [])

  const handleSendMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    if (isSubmitting) return

    setSendError(null)

    if (!user) {
      setSendError('Please sign in to send messages.')
      return
    }

    if (!safetyCheck.isClean) {
      setSendError(safetyCheck.reason || 'Message contains prohibited language.')
      return
    }

    if (!inputText.trim() && !selectedGifUrl && !attachedImageUrl) {
      return
    }

    setIsSubmitting(true)

    const res = await sendCommunityMessage({
      roomId: ROOM_ID,
      content: inputText,
      gifUrl: selectedGifUrl || undefined,
      imageUrl: attachedImageUrl || undefined,
    })

    if (res.success && res.message) {
      const newMsg = res.message
      setMessages((prev) => {
        if (prev.some((m) => m.id === newMsg.id)) return prev
        return [...prev, newMsg]
      })
      setInputText('')
      setSelectedGifUrl(null)
      setAttachedImageUrl(null)
      setShowGifPicker(false)
      setShowImageModal(false)
      setTimeout(() => scrollToBottom(true), 60)
    } else {
      setSendError(res.error || 'Failed to send message.')
    }

    setIsSubmitting(false)
  }

  const handleReaction = async (messageId: string, emoji: string) => {
    if (!user) {
      setSendError('Sign in to react to messages.')
      return
    }

    setMessages((prev) =>
      prev.map((m) => {
        if (m.id !== messageId) return m
        const hasReacted = m.user_reactions.includes(emoji)
        const updatedUserReactions = hasReacted
          ? m.user_reactions.filter((e) => e !== emoji)
          : [...m.user_reactions, emoji]

        const currentCount = m.reactions[emoji] || 0
        const updatedReactions = { ...m.reactions }
        if (hasReacted) {
          if (currentCount <= 1) delete updatedReactions[emoji]
          else updatedReactions[emoji] = currentCount - 1
        } else {
          updatedReactions[emoji] = currentCount + 1
        }

        return {
          ...m,
          reactions: updatedReactions,
          user_reactions: updatedUserReactions,
        }
      }),
    )

    await toggleCommunityReaction(messageId, emoji)
  }

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setSendError(null)
    if (!file.type.startsWith('image/')) {
      setSendError('Please choose an image file.')
      return
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setSendError('Image must be under 20MB.')
      return
    }

    setIsUploading(true)
    try {
      const blob = await compressImage(file)
      const { url, error } = await uploadCommunityImage(blob)
      if (!url) {
        setSendError(error || 'Image upload failed.')
        return
      }
      setSelectedGifUrl(null)
      setAttachedImageUrl(url)
      setShowImageModal(false)
    } catch (err) {
      setSendError(err instanceof Error ? err.message : 'Failed to process image. Please try another image.')
    } finally {
      setIsUploading(false)
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    }
  }

  const handleReport = async (messageId: string, reason: string) => {
    setReportingId(null)
    setSendError(null)
    const res = await reportCommunityMessage(messageId, reason)
    if (res.success) {
      setNotice('Thanks, a moderator will review this message.')
      setTimeout(() => setNotice(null), 4000)
    } else {
      setSendError(res.error || 'Could not send your report.')
    }
  }

  const filteredGifs = useMemo(() => {
    return CURATED_COMMUNITY_GIFS.filter((gif) =>
      gif.title.toLowerCase().includes(gifSearch.toLowerCase()),
    )
  }, [gifSearch])

  return (
    <div className="w-full min-h-[calc(100vh-4rem)] md:min-h-[calc(100vh-[70px])] flex flex-col justify-between text-white font-sans select-none">
      {/* ─── Messages List Container (Same Cineverse background) ─── */}
      <div className="flex-1 w-full max-w-2xl mx-auto px-4 sm:px-6 py-6 space-y-4 select-text">
        {isLoading ? (
          <div className="space-y-4 py-8">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex items-start gap-3 animate-pulse">
                <div className="w-8 h-8 rounded-full bg-white/10 shrink-0" />
                <div className="space-y-2 flex-1 max-w-sm">
                  <div className="h-3 w-24 bg-white/10 rounded" />
                  <div className="h-4 w-full bg-white/10 rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : messages.length === 0 ? (
          <div className="py-20 text-center text-neutral-400">
            <div className="w-10 h-10 rounded-full border border-white/10 flex items-center justify-center mx-auto mb-3">
              <MessageSquare className="w-4 h-4 text-neutral-400" />
            </div>
            <p className="text-sm font-semibold text-white">No messages yet</p>
            <p className="text-xs text-neutral-400 mt-1">Start the conversation below.</p>
          </div>
        ) : (
          messages.map((msg) => {
            const isOwner = user && user.id === msg.user_id
            const isBot = msg.user_id === BOT_USER_ID
            const canReport = !!user && !user.id.startsWith('guest_') && !isOwner && !isBot

            return (
              <div
                key={msg.id}
                className="flex items-start gap-3 p-3 rounded-2xl hover:bg-white/[0.03] transition-colors"
              >
                {/* User Avatar */}
                <div className="w-8 h-8 rounded-full overflow-hidden bg-gradient-to-br from-[#E50914] via-[#7F1D1D] to-[#1E3A8A] border border-white/15 flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">
                  {msg.user_avatar ? (
                    isVideoMedia(msg.user_avatar) ? (
                      <video
                        src={msg.user_avatar}
                        autoPlay
                        loop
                        muted
                        playsInline
                        className="w-full h-full object-cover pointer-events-none"
                      />
                    ) : (
                      <img src={msg.user_avatar} alt={msg.user_name} className="w-full h-full object-cover" />
                    )
                  ) : (
                    (msg.user_name || 'U')[0].toUpperCase()
                  )}
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-white truncate">
                      {msg.user_name}
                    </span>
                    {isBot && (
                      <span className="text-[9px] font-semibold tracking-wide px-1.5 py-px rounded border border-white/20 text-neutral-300">
                        BOT
                      </span>
                    )}
                    {isOwner && (
                      <span className="text-[10px] text-neutral-400">You</span>
                    )}
                    <span className="text-[10px] text-neutral-400">
                      {formatTimestamp(msg.created_at)}
                    </span>
                    {canReport && (
                      <button
                        type="button"
                        onClick={() => setReportingId(reportingId === msg.id ? null : msg.id)}
                        className="ml-auto text-neutral-500 hover:text-white p-0.5 cursor-pointer"
                        aria-label="Report message"
                        title="Report"
                      >
                        <Flag className="w-3 h-3" />
                      </button>
                    )}
                  </div>

                  {/* Report reasons */}
                  {reportingId === msg.id && (
                    <div className="flex items-center gap-1.5 flex-wrap text-[11px]">
                      <span className="text-neutral-400">Report as:</span>
                      {REPORT_REASONS.map((reason) => (
                        <button
                          key={reason}
                          type="button"
                          onClick={() => handleReport(msg.id, reason)}
                          className="px-2 py-0.5 rounded-full border border-white/15 text-neutral-200 hover:bg-white/10 cursor-pointer"
                        >
                          {reason}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Text */}
                  {msg.content && (
                    <p className="text-xs sm:text-sm text-neutral-200 leading-relaxed whitespace-pre-wrap break-words">
                      {msg.content}
                    </p>
                  )}

                  {/* Media */}
                  {msg.attachments && msg.attachments.length > 0 && (
                    <div className="mt-2 space-y-2">
                      {msg.attachments.map((att) => {
                        if (att.file_type === 'image' || att.file_type === 'gif') {
                          return (
                            <div
                              key={att.id}
                              className="max-w-sm rounded-xl overflow-hidden border border-white/10 bg-black/40 cursor-pointer"
                              onClick={() => setLightboxUrl(att.file_url)}
                            >
                              <img
                                src={att.file_url}
                                alt="Attachment"
                                className="max-h-64 w-auto object-contain hover:opacity-95"
                                loading="lazy"
                              />
                            </div>
                          )
                        }
                        if (att.file_type === 'link') {
                          let domain = att.file_url
                          try {
                            domain = new URL(att.file_url).hostname.replace('www.', '')
                          } catch {}

                          return (
                            <a
                              key={att.id}
                              href={att.file_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center gap-2 p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 transition-colors text-xs text-white max-w-sm"
                            >
                              <ExternalLink className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                              <span className="truncate underline">{att.file_url}</span>
                              <span className="ml-auto text-[10px] text-neutral-400 uppercase shrink-0">
                                {domain}
                              </span>
                            </a>
                          )
                        }
                        return null
                      })}
                    </div>
                  )}

                  {/* Reactions */}
                  <div className="flex items-center gap-1.5 pt-1 flex-wrap">
                    {REACTION_EMOJIS.map((emoji) => {
                      const count = msg.reactions[emoji] || 0
                      const hasReacted = msg.user_reactions.includes(emoji)

                      return (
                        <button
                          key={emoji}
                          onClick={() => handleReaction(msg.id, emoji)}
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                            hasReacted
                              ? 'bg-white text-black font-semibold'
                              : count > 0
                              ? 'bg-white/10 border border-white/15 text-white'
                              : 'text-neutral-400 hover:text-white'
                          }`}
                        >
                          <span>{emoji}</span>
                          {count > 0 && <span className="font-mono text-[10px]">{count}</span>}
                        </button>
                      )
                    })}
                  </div>
                </div>
              </div>
            )
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* ─── Seamless Floating Chat Box Over The Same Background ─── */}
      <div className="sticky bottom-0 w-full bg-[#141414]/90 backdrop-blur-xl border-t border-white/10 p-3 sm:p-4 z-20">
        <div className="max-w-2xl mx-auto w-full space-y-2">
          {/* Media previews */}
          {(selectedGifUrl || attachedImageUrl) && (
            <div className="flex items-center gap-2.5 p-2 rounded-xl bg-white/5 border border-white/10 w-fit">
              <img
                src={selectedGifUrl || attachedImageUrl!}
                alt="Attachment"
                className="w-12 h-12 object-cover rounded-lg border border-white/10"
              />
              <div className="text-xs">
                <p className="text-white font-medium">
                  {selectedGifUrl ? 'GIF selected' : 'Image attached'}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedGifUrl(null)
                    setAttachedImageUrl(null)
                  }}
                  className="text-neutral-400 hover:text-white underline text-[11px] cursor-pointer mt-0.5"
                >
                  Remove
                </button>
              </div>
            </div>
          )}

          {/* Send error notification */}
          {sendError && (
            <div className="p-2.5 rounded-xl bg-white/5 border border-white/20 text-xs text-white flex items-center justify-between gap-2">
              <span className="flex-1">{sendError}</span>
              {sendError.toLowerCase().includes('sign in') && (
                <Link
                  to="/auth"
                  className="px-2.5 py-1 rounded-md bg-white text-black text-[11px] font-semibold hover:bg-neutral-200 shrink-0"
                >
                  Sign In
                </Link>
              )}
              <button
                onClick={() => setSendError(null)}
                className="text-neutral-400 hover:text-white px-1 text-sm cursor-pointer"
                aria-label="Dismiss error"
              >
                ×
              </button>
            </div>
          )}

          {/* Info notice (e.g. report sent) */}
          {notice && (
            <div className="p-2.5 rounded-xl bg-white/5 border border-white/10 text-xs text-neutral-200">
              {notice}
            </div>
          )}

          {/* Upload in progress */}
          {isUploading && (
            <div className="p-2 rounded-lg bg-white/5 border border-white/10 text-xs text-neutral-300">
              Uploading image...
            </div>
          )}

          {/* Safety alert */}
          {!safetyCheck.isClean && (
            <div className="p-2 rounded-lg bg-white/5 border border-white/20 text-xs text-white">
              Prohibited language detected. Please keep discussions clean and respectful.
            </div>
          )}

          {/* Input Box or Sign In CTA */}
          {user && !user.id.startsWith('guest_') ? (
            <form onSubmit={handleSendMessage} className="flex items-center gap-2">
              <div className="flex-1 flex items-center gap-2 px-3.5 py-2 rounded-full bg-white/5 border border-white/15 focus-within:border-white/30 transition-colors">
                {/* Media icon triggers */}
                <button
                  type="button"
                  onClick={() => setShowGifPicker(!showGifPicker)}
                  className={`p-1 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                    showGifPicker ? 'text-white' : 'text-neutral-400 hover:text-white'
                  }`}
                  title="GIF"
                >
                  <Smile className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => setShowImageModal(!showImageModal)}
                  className={`p-1 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                    showImageModal ? 'text-white' : 'text-neutral-400 hover:text-white'
                  }`}
                  title="Image"
                >
                  <ImageIcon className="w-4 h-4" />
                </button>

                <input
                  type="text"
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  placeholder="Send a message..."
                  className="flex-1 bg-transparent border-0 text-xs sm:text-sm text-white placeholder-neutral-400 focus:outline-none"
                />
              </div>

              {/* Send Button */}
              <button
                type="submit"
                disabled={
                  (!inputText.trim() && !selectedGifUrl && !attachedImageUrl) ||
                  !safetyCheck.isClean ||
                  isSubmitting ||
                  isUploading
                }
                className="w-10 h-10 rounded-full bg-white text-black hover:bg-neutral-200 active:bg-neutral-300 disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center transition-colors cursor-pointer shrink-0"
                aria-label="Send message"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          ) : (
            <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-white">Join the Cineverse Community</p>
                <p className="text-[11px] text-neutral-400">Sign in with your account to chat in real-time.</p>
              </div>
              <Link
                to="/auth"
                className="px-4 py-2 rounded-full bg-white text-black text-xs font-semibold hover:bg-neutral-200 transition-colors shrink-0"
              >
                Sign In
              </Link>
            </div>
          )}

          {/* GIF Picker Popover */}
          {showGifPicker && (
            <div className="p-3 rounded-2xl bg-[#1c1d22] border border-white/10 shadow-2xl space-y-2">
              <div className="flex items-center justify-between pb-1 border-b border-white/10">
                <span className="text-xs font-semibold text-white">Select Reaction GIF</span>
                <button onClick={() => setShowGifPicker(false)} className="text-neutral-400 hover:text-white p-0.5">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              <input
                type="text"
                value={gifSearch}
                onChange={(e) => setGifSearch(e.target.value)}
                placeholder="Search GIFs..."
                className="w-full px-3 py-1.5 rounded-lg bg-black/40 border border-white/10 text-xs text-white placeholder-neutral-400 focus:outline-none"
              />

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 max-h-44 overflow-y-auto pr-1">
                {filteredGifs.map((gif) => (
                  <button
                    key={gif.id}
                    type="button"
                    onClick={() => {
                      setSelectedGifUrl(gif.url)
                      setShowGifPicker(false)
                    }}
                    className="rounded-lg overflow-hidden border border-white/10 hover:border-white/30 aspect-video bg-black cursor-pointer group"
                  >
                    <img src={gif.url} alt={gif.title} className="w-full h-full object-cover group-hover:opacity-90" loading="lazy" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Image Upload Popover */}
          {showImageModal && (
            <div className="p-3 rounded-2xl bg-[#1c1d22] border border-white/10 shadow-2xl space-y-2.5">
              <div className="flex items-center justify-between pb-1 border-b border-white/10">
                <span className="text-xs font-semibold text-white">Attach Image</span>
                <button onClick={() => setShowImageModal(false)} className="text-neutral-400 hover:text-white p-0.5">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              <input type="file" ref={fileInputRef} accept="image/*" onChange={handleFileUpload} className="hidden" />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full py-2 rounded-xl border border-dashed border-white/20 hover:border-white/40 bg-white/5 text-xs font-medium text-white flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Upload image from device</span>
              </button>

              <div className="flex gap-1.5 pt-1">
                <input
                  type="url"
                  value={imageInputUrl}
                  onChange={(e) => setImageInputUrl(e.target.value)}
                  placeholder="https://image-url..."
                  className="flex-1 px-3 py-1.5 rounded-xl bg-black/40 border border-white/10 text-xs text-white placeholder-neutral-400 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (imageInputUrl.trim()) {
                      setAttachedImageUrl(imageInputUrl.trim())
                      setImageInputUrl('')
                      setShowImageModal(false)
                    }
                  }}
                  disabled={!imageInputUrl.trim()}
                  className="px-3.5 py-1.5 rounded-xl bg-white text-black hover:bg-neutral-200 disabled:opacity-40 text-xs font-semibold cursor-pointer"
                >
                  Add
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Lightbox */}
      {lightboxUrl && (
        <div
          onClick={() => setLightboxUrl(null)}
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4 cursor-zoom-out"
        >
          <div className="relative max-w-4xl max-h-[90vh]">
            <img
              src={lightboxUrl}
              alt="Enlarged media"
              className="max-h-[85vh] w-auto object-contain rounded-2xl border border-white/15"
            />
            <button
              onClick={() => setLightboxUrl(null)}
              className="absolute top-2 right-2 p-1.5 rounded-full bg-black/80 hover:bg-black text-white transition-colors border border-white/15"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
