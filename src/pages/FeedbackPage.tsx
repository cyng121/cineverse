import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Star, ImagePlus, X } from 'lucide-react'
import { useSEO } from '@/hooks/useSEO'
import { getCurrentUser, onAuthStateChange, type AuthUser } from '@/services/auth/authService'
import { supabase } from '@/utils/supabase/client'
import { isVideoMedia } from '@/utils/mediaStorage'
import { timeAgo } from '@/services/database/notificationsService'
import {
  MAX_MESSAGE,
  MIN_MESSAGE,
  fetchApprovedFeedback,
  fetchMyPendingCount,
  submitFeedback,
  type FeedbackItem,
} from '@/services/database/feedbackService'

function Stars({ value, size = 16 }: { value: number; size?: number }) {
  return (
    <span className="inline-flex gap-0.5" aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          style={{ width: size, height: size }}
          className={n <= value ? 'text-amber-400 fill-amber-400' : 'text-white/20'}
        />
      ))}
    </span>
  )
}

function FeedbackCard({ item, onOpenImage }: { item: FeedbackItem; onOpenImage: (url: string) => void }) {
  const initial = (item.user_name || 'C').trim().charAt(0).toUpperCase()
  const [avatarFailed, setAvatarFailed] = useState(false)
  return (
    <article className="break-inside-avoid mb-4 rounded-lg bg-[#191919] border border-white/10 overflow-hidden">
      {item.image_url && (
        <button
          type="button"
          onClick={() => onOpenImage(item.image_url as string)}
          className="block w-full cursor-zoom-in"
          aria-label="View screenshot"
        >
          <img src={item.image_url} alt="Screenshot shared by a user" loading="lazy" className="w-full object-cover" />
        </button>
      )}
      <div className="p-4">
        <Stars value={item.rating} />
        <p className="mt-2 text-sm text-neutral-200 whitespace-pre-wrap break-words">{item.message}</p>
        <div className="mt-3 flex items-center gap-2">
          {item.avatar_url && !avatarFailed ? (
            isVideoMedia(item.avatar_url) ? (
              <video
                src={item.avatar_url}
                autoPlay
                loop
                muted
                playsInline
                onError={() => setAvatarFailed(true)}
                className="w-6 h-6 rounded-full object-cover pointer-events-none"
              />
            ) : (
              <img
                src={item.avatar_url}
                alt=""
                loading="lazy"
                referrerPolicy="no-referrer"
                onError={() => setAvatarFailed(true)}
                className="w-6 h-6 rounded-full object-cover"
              />
            )
          ) : (
            <span className="w-6 h-6 rounded-full bg-gradient-to-br from-[#E50914] to-[#1E3A8A] text-[11px] font-bold text-white flex items-center justify-center">
              {initial}
            </span>
          )}
          <span className="text-xs font-semibold text-white truncate">{item.user_name}</span>
          <span className="text-[11px] text-neutral-500 ml-auto shrink-0">{timeAgo(item.created_at)}</span>
        </div>
      </div>
    </article>
  )
}

export default function FeedbackPage() {
  useSEO({
    title: 'Feedback & Reviews | Cineverse',
    description: 'See what people say about Cineverse and share your own feedback.',
  })

  const [user, setUser] = useState<AuthUser | null>(() => getCurrentUser())
  const [hasSession, setHasSession] = useState(false)
  const [items, setItems] = useState<FeedbackItem[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [pending, setPending] = useState(0)

  const [rating, setRating] = useState(0)
  const [hover, setHover] = useState(0)
  const [message, setMessage] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)
  const [lightbox, setLightbox] = useState<string | null>(null)
  const fileInput = useRef<HTMLInputElement>(null)

  const preview = useMemo(() => (file ? URL.createObjectURL(file) : null), [file])
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview) }, [preview])

  useEffect(() => onAuthStateChange(setUser), [])

  useEffect(() => {
    let cancelled = false
    void supabase.auth.getSession().then(({ data }) => {
      if (cancelled) return
      const ok = !!data.session
      setHasSession(ok)
      if (ok) void fetchMyPendingCount().then((n) => !cancelled && setPending(n))
    })
    return () => { cancelled = true }
  }, [user])

  useEffect(() => {
    let cancelled = false
    setFailed(false)
    setItems(null)
    void fetchApprovedFeedback().then((data) => {
      if (cancelled) return
      if (data === null) setFailed(true)
      else setItems(data)
    })
    return () => { cancelled = true }
  }, [attempt])

  const canSend = hasSession && !!user && !user.id.startsWith('guest_')

  const pickFile = (f: File | null) => {
    setError('')
    if (!f) return setFile(null)
    if (!/^image\/(jpeg|png|webp)$/.test(f.type)) return setError('Please choose a JPG, PNG or WebP image.')
    if (f.size > 15 * 1024 * 1024) return setError('That image is too big. Pick one under 15 MB.')
    setFile(f)
  }

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (busy) return
    setBusy(true)
    setError('')
    const res = await submitFeedback({
      rating,
      message,
      image: file,
      displayName: user?.name || user?.username || 'Cineverse user',
      avatarUrl: user?.avatarUrl,
    })
    setBusy(false)
    if (!res.ok) return setError(res.error)
    setSent(true)
    setPending((p) => p + 1)
    setRating(0)
    setMessage('')
    setFile(null)
    if (fileInput.current) fileInput.current.value = ''
  }

  return (
    <div className="pt-24 md:pt-28 pb-24 px-4 sm:px-8 md:px-16 max-w-5xl mx-auto min-h-[70vh]">
      <h1 className="text-2xl font-bold text-white">Feedback &amp; Reviews</h1>
      <p className="text-sm text-neutral-400 mt-1">
        Tell us what you like about Cineverse. Approved feedback shows up here.
      </p>

      <section className="mt-6 rounded-lg bg-[#191919] border border-white/10 p-4 sm:p-6">
        {!canSend ? (
          <div className="text-center py-6">
            <p className="text-sm text-neutral-300">Sign in with your account to send feedback.</p>
            <Link
              to="/auth"
              className="inline-block mt-3 px-4 py-2 rounded-md bg-[#E50914] hover:bg-[#d00812] text-white text-sm font-semibold transition-colors"
            >
              Sign in / Register
            </Link>
          </div>
        ) : sent ? (
          <div className="text-center py-6">
            <p className="text-white font-semibold">Thank you! Your feedback was sent.</p>
            <p className="text-sm text-neutral-400 mt-1">It will appear here after it is approved.</p>
            <button
              onClick={() => setSent(false)}
              className="mt-3 text-sm font-semibold text-white hover:underline cursor-pointer"
            >
              Send another
            </button>
          </div>
        ) : (
          <form onSubmit={onSubmit} className="space-y-4">
            <div>
              <p className="text-xs uppercase tracking-wider text-neutral-500 mb-2">Your rating</p>
              <div className="flex gap-1" onMouseLeave={() => setHover(0)}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onMouseEnter={() => setHover(n)}
                    onClick={() => setRating(n)}
                    aria-label={`${n} star${n > 1 ? 's' : ''}`}
                    className="p-0.5 cursor-pointer"
                  >
                    <Star
                      className={`w-7 h-7 transition-colors ${
                        n <= (hover || rating) ? 'text-amber-400 fill-amber-400' : 'text-white/25'
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>

            <div>
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value.slice(0, MAX_MESSAGE))}
                rows={4}
                placeholder="What do you like? What could be better?"
                className="w-full rounded-md bg-[#0f0f0f] border border-white/10 focus:border-white/30 outline-none p-3 text-sm text-white placeholder:text-neutral-500 resize-y"
              />
              <p className="text-[11px] text-neutral-500 text-right mt-1">
                {message.trim().length}/{MAX_MESSAGE} (min {MIN_MESSAGE})
              </p>
            </div>

            <div>
              <input
                ref={fileInput}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => pickFile(e.target.files?.[0] ?? null)}
              />
              {preview ? (
                <div className="relative inline-block">
                  <img src={preview} alt="Selected screenshot" className="max-h-40 rounded-md border border-white/10" />
                  <button
                    type="button"
                    onClick={() => {
                      setFile(null)
                      if (fileInput.current) fileInput.current.value = ''
                    }}
                    aria-label="Remove image"
                    className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-black border border-white/30 text-white flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileInput.current?.click()}
                  className="inline-flex items-center gap-2 px-3 py-2 rounded-md border border-white/15 text-sm text-neutral-300 hover:text-white hover:border-white/30 transition-colors cursor-pointer"
                >
                  <ImagePlus className="w-4 h-4" />
                  Add a screenshot (optional)
                </button>
              )}
            </div>

            {error && <p className="text-sm text-red-400">{error}</p>}
            {pending > 0 && (
              <p className="text-xs text-neutral-500">
                You have {pending} feedback waiting for approval.
              </p>
            )}

            <button
              type="submit"
              disabled={busy}
              className="px-5 py-2 rounded-md bg-[#E50914] hover:bg-[#d00812] disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              {busy ? 'Sending…' : 'Send feedback'}
            </button>
          </form>
        )}
      </section>

      <h2 className="text-lg font-bold text-white mt-10 mb-4">What people say</h2>
      {failed ? (
        <div className="py-12 text-center text-sm text-neutral-400">
          Could not load feedback.
          <button
            onClick={() => setAttempt((a) => a + 1)}
            className="block mx-auto mt-3 font-semibold text-white hover:underline cursor-pointer"
          >
            Retry
          </button>
        </div>
      ) : items === null ? (
        <p className="py-12 text-center text-sm text-neutral-400">Loading…</p>
      ) : items.length === 0 ? (
        <p className="py-12 text-center text-sm text-neutral-400">No reviews yet. Be the first!</p>
      ) : (
        <div className="columns-1 sm:columns-2 lg:columns-3 gap-4">
          {items.map((it) => (
            <FeedbackCard key={it.id} item={it} onOpenImage={setLightbox} />
          ))}
        </div>
      )}

      {lightbox && (
        <div
          className="fixed inset-0 z-[100] bg-black/90 flex items-center justify-center p-4 cursor-zoom-out"
          onClick={() => setLightbox(null)}
        >
          <img src={lightbox} alt="Screenshot" className="max-w-full max-h-full rounded-md" />
        </div>
      )}
    </div>
  )
}