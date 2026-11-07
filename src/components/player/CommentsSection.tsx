import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import {
  MessageSquare,
  ThumbsUp,
  Trash2,
  Send,
  Star,
  LogIn,
  SlidersHorizontal,
} from 'lucide-react'
import {
  getComments,
  addComment,
  toggleCommentLike,
  deleteComment,
  type MediaComment,
} from '@/services/database/reviewsService'
import { getCurrentUser, type AuthUser, onAuthStateChange } from '@/services/auth/authService'
import { isVideoMedia } from '@/utils/mediaStorage'

interface CommentsSectionProps {
  mediaId: number
  mediaType: 'movie' | 'tv'
  title: string
}

function formatTimeAgo(dateStr: string): string {
  try {
    const diff = Math.max(0, Date.now() - new Date(dateStr).getTime())
    const mins = Math.floor(diff / 60000)
    const hours = Math.floor(diff / 3600000)
    const days = Math.floor(diff / 86400000)
    if (mins < 1) return 'Just now'
    if (mins < 60) return `${mins}m ago`
    if (hours < 24) return `${hours}h ago`
    return `${days}d ago`
  } catch {
    return 'Recently'
  }
}

export default function CommentsSection({
  mediaId,
  mediaType,
  title,
}: CommentsSectionProps) {
  const [comments, setComments] = useState<MediaComment[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [content, setContent] = useState('')
  const [rating, setRating] = useState<number | null>(null)
  const [hoverRating, setHoverRating] = useState<number | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [sortBy, setSortBy] = useState<'newest' | 'top'>('newest')
  const [user, setUser] = useState<AuthUser | null>(() => getCurrentUser())
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    return onAuthStateChange((u) => setUser(u))
  }, [])

  useEffect(() => {
    let active = true
    setIsLoading(true)
    getComments(mediaId, mediaType).then((data) => {
      if (active) {
        setComments(data)
        setIsLoading(false)
      }
    })
    return () => {
      active = false
    }
  }, [mediaId, mediaType])

  const handlePostComment = async () => {
    if (!content.trim() || isSubmitting) return
    setIsSubmitting(true)
    setError(null)

    const res = await addComment({
      mediaId,
      mediaType,
      content,
      rating,
    })

    if (res.success && res.comment) {
      setComments((prev) => [res.comment!, ...prev])
      setContent('')
      setRating(null)
    } else {
      setError(res.error || 'Failed to post comment.')
    }
    setIsSubmitting(false)
  }

  const handleToggleLike = async (comment: MediaComment) => {
    const res = await toggleCommentLike(comment.id, !!comment.user_has_liked)
    if (res.success) {
      setComments((prev) =>
        prev.map((c) =>
          c.id === comment.id
            ? { ...c, user_has_liked: res.newLiked, likes_count: res.newLikesCount }
            : c,
        ),
      )
    }
  }

  const handleDelete = async (commentId: number) => {
    if (window.confirm('Are you sure you want to delete this comment?')) {
      const ok = await deleteComment(commentId, mediaId, mediaType)
      if (ok) {
        setComments((prev) => prev.filter((c) => c.id !== commentId))
      }
    }
  }

  const sortedComments = [...comments].sort((a, b) => {
    if (sortBy === 'top') {
      return (b.likes_count || 0) - (a.likes_count || 0)
    }
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  })

  return (
    <section className="w-full pt-8 pb-12 text-white font-sans select-none border-t border-white/10 mt-6">
      {/* ─── Header: Count + Sort Filter ─── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-white/5 border border-white/10 text-[#E50914] shrink-0">
            <MessageSquare className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base sm:text-xl font-bold text-white flex items-center gap-2">
              <span>Discussion & Reviews</span>
              <span className="text-xs sm:text-sm font-semibold text-neutral-400 px-2 py-0.5 rounded-full bg-white/10">
                {comments.length}
              </span>
            </h3>
            <p className="text-[11px] sm:text-xs text-neutral-400">
              Share your thoughts on {title}
            </p>
          </div>
        </div>

        {/* Sort Controls */}
        <div className="flex items-center gap-1.5 p-1 rounded-lg bg-white/5 border border-white/10 text-xs self-start sm:self-auto shrink-0">
          <SlidersHorizontal className="w-3.5 h-3.5 text-neutral-400 ml-1.5 shrink-0" />
          <button
            onClick={() => setSortBy('newest')}
            className={`px-2.5 py-1 rounded-md transition-colors font-medium cursor-pointer ${
              sortBy === 'newest'
                ? 'bg-white/15 text-white'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            Newest
          </button>
          <button
            onClick={() => setSortBy('top')}
            className={`px-2.5 py-1 rounded-md transition-colors font-medium cursor-pointer ${
              sortBy === 'top'
                ? 'bg-white/15 text-white'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            Top Liked
          </button>
        </div>
      </div>

      {/* ─── Add Comment Form ─── */}
      <div className="mb-8 p-3.5 sm:p-5 rounded-2xl bg-[#1c1d22] border border-white/10 shadow-xl">
        {user ? (
          <div className="space-y-3.5">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full overflow-hidden bg-gradient-to-br from-[#E50914] via-[#7F1D1D] to-[#1E3A8A] flex items-center justify-center text-xs font-bold shrink-0">
                {user.avatarUrl ? (
                  isVideoMedia(user.avatarUrl) ? (
                    <video
                      src={user.avatarUrl}
                      className="w-full h-full object-cover pointer-events-none transform-gpu"
                      autoPlay
                      loop
                      muted
                      playsInline
                      preload="auto"
                    />
                  ) : (
                    <img src={user.avatarUrl} alt={user.name} className="w-full h-full object-cover" />
                  )
                ) : (
                  (user.name || user.username || 'U')[0].toUpperCase()
                )}
              </div>
              <span className="text-xs sm:text-sm font-semibold text-white truncate max-w-[200px]">
                {user.name || user.username}
              </span>
            </div>

            {/* Optional Star Rating Selector (1 to 10) - Responsive wrap */}
            <div className="flex items-center gap-2 pt-1 flex-wrap">
              <span className="text-xs text-neutral-400 font-medium shrink-0">Your Rating:</span>
              <div className="flex items-center gap-0.5 sm:gap-1 flex-wrap">
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(rating === star ? null : star)}
                    onMouseEnter={() => setHoverRating(star)}
                    onMouseLeave={() => setHoverRating(null)}
                    className="p-1 sm:p-0.5 text-neutral-600 hover:text-yellow-400 transition-colors cursor-pointer touch-manipulation"
                    title={`Rate ${star}/10`}
                  >
                    <Star
                      className={`w-4 h-4 sm:w-3.5 sm:h-3.5 ${
                        (hoverRating !== null ? star <= hoverRating : rating !== null && star <= rating)
                          ? 'fill-yellow-400 text-yellow-400'
                          : 'text-neutral-600'
                      }`}
                    />
                  </button>
                ))}
              </div>
              {rating && (
                <span className="text-xs font-bold text-yellow-400 shrink-0">
                  {rating}/10
                </span>
              )}
            </div>

            {/* Comment Textarea */}
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Join the discussion... (What did you think of the plot, characters, or cinematography?)"
              rows={3}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#252730] border border-white/10 text-xs sm:text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500 transition-colors resize-none"
            />

            {error && <p className="text-xs text-red-400">{error}</p>}

            {/* Actions - Stacks cleanly on very small mobile screens */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-1">
              <p className="text-[11px] text-neutral-500">
                Markdown & friendly discourse welcome.
              </p>
              <div className="flex items-center justify-end gap-2 w-full sm:w-auto">
                {content && (
                  <button
                    type="button"
                    onClick={() => {
                      setContent('')
                      setRating(null)
                    }}
                    className="px-3 py-1.5 rounded-lg text-xs font-medium text-neutral-400 hover:text-white transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                )}
                <button
                  type="button"
                  onClick={handlePostComment}
                  disabled={!content.trim() || isSubmitting}
                  className="px-4 py-2 sm:py-1.5 rounded-lg bg-[#E50914] hover:bg-[#d00812] active:bg-[#b80710] disabled:opacity-50 text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-md active:scale-95 shrink-0"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{isSubmitting ? 'Posting...' : 'Comment'}</span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 py-2">
            <div>
              <p className="text-sm font-semibold text-white">Join the conversation</p>
              <p className="text-xs text-neutral-400">
                Sign in with your Google account to post comments, rate titles, and like reviews.
              </p>
            </div>
            <Link
              to="/auth"
              className="px-4 py-2.5 sm:py-2 rounded-lg bg-[#E50914] hover:bg-[#d00812] text-xs font-semibold text-white flex items-center justify-center gap-2 transition-all shadow-md shrink-0 w-full sm:w-auto text-center"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Sign in to comment</span>
            </Link>
          </div>
        )}
      </div>

      {/* ─── Comments List ─── */}
      {isLoading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="p-4 rounded-xl bg-white/[0.02] border border-white/5 animate-pulse flex gap-3">
              <div className="w-8 h-8 rounded-full bg-white/10 shrink-0" />
              <div className="space-y-2 flex-1">
                <div className="h-3 w-28 bg-white/10 rounded" />
                <div className="h-4 w-full bg-white/10 rounded" />
              </div>
            </div>
          ))}
        </div>
      ) : sortedComments.length === 0 ? (
        <div className="text-center py-12 rounded-xl bg-white/[0.02] border border-white/5">
          <MessageSquare className="w-10 h-10 text-neutral-600 mx-auto mb-2" />
          <h4 className="text-sm font-semibold text-white">No comments yet</h4>
          <p className="text-xs text-neutral-400 mt-1">
            Be the first cinephile to start the discussion for {title}!
          </p>
        </div>
      ) : (
        <div className="space-y-3.5">
          {sortedComments.map((comment) => {
            const isOwner = user && (user.id === comment.user_id || user.email === comment.user_id)

            return (
              <div
                key={comment.id}
                className="group p-4 rounded-xl bg-[#18191e] border border-white/5 hover:border-white/10 transition-colors shadow-sm"
              >
                <div className="flex items-start justify-between gap-3 min-w-0">
                  {/* User Avatar + Meta */}
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    <div className="w-8 h-8 rounded-full overflow-hidden bg-gradient-to-br from-[#E50914] via-[#7F1D1D] to-[#1E3A8A] flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">
                      {comment.user_avatar ? (
                        isVideoMedia(comment.user_avatar) ? (
                          <video
                            src={comment.user_avatar}
                            className="w-full h-full object-cover pointer-events-none transform-gpu"
                            autoPlay
                            loop
                            muted
                            playsInline
                            preload="auto"
                          />
                        ) : (
                          <img src={comment.user_avatar} alt={comment.user_name} className="w-full h-full object-cover" />
                        )
                      ) : (
                        comment.user_name[0].toUpperCase()
                      )}
                    </div>

                    <div className="space-y-1 min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs sm:text-sm font-bold text-white break-all">
                          {comment.user_name}
                        </span>
                        {comment.rating && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-yellow-500/15 border border-yellow-500/30 text-yellow-300 text-[10px] font-bold shrink-0">
                            <Star className="w-3 h-3 fill-yellow-400 text-yellow-400" />
                            <span>{comment.rating}/10</span>
                          </span>
                        )}
                        <span className="text-[11px] text-neutral-500 shrink-0">
                          {formatTimeAgo(comment.created_at)}
                        </span>
                      </div>

                      {/* Content with break-words */}
                      <p className="text-xs sm:text-sm text-neutral-200 leading-relaxed whitespace-pre-wrap select-text break-words">
                        {comment.content}
                      </p>

                      {/* Comment Footer: Like button & Delete */}
                      <div className="flex items-center gap-4 pt-2">
                        <button
                          onClick={() => handleToggleLike(comment)}
                          className={`inline-flex items-center gap-1.5 text-xs font-medium transition-colors cursor-pointer ${
                            comment.user_has_liked
                              ? 'text-[#E50914]'
                              : 'text-neutral-400 hover:text-white'
                          }`}
                        >
                          <ThumbsUp className={`w-3.5 h-3.5 ${comment.user_has_liked ? 'fill-[#E50914]' : ''}`} />
                          <span>{comment.likes_count || 0}</span>
                        </button>

                        {isOwner && (
                          <button
                            onClick={() => handleDelete(comment.id)}
                            className="inline-flex items-center gap-1 text-[11px] text-neutral-500 hover:text-red-400 transition-colors cursor-pointer"
                            title="Delete your comment"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>Delete</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}
