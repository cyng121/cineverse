import { useState } from 'react'
import { Link } from 'react-router-dom'
import { X, Star, Check, LogIn } from 'lucide-react'
import { setUserRating } from '@/services/database/ratingsService'
import { getCurrentUser } from '@/services/auth/authService'

interface RatingModalProps {
  isOpen: boolean
  onClose: () => void
  mediaId: number
  mediaType: 'movie' | 'tv'
  title: string
  currentRating?: number | null
  onRatingSaved: (newRating: number) => void
}

export default function RatingModal({
  isOpen,
  onClose,
  mediaId,
  mediaType,
  title,
  currentRating,
  onRatingSaved,
}: RatingModalProps) {
  const [selected, setSelected] = useState<number | null>(currentRating || null)
  const [hovered, setHovered] = useState<number | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [saved, setSaved] = useState(false)
  const user = getCurrentUser()

  if (!isOpen) return null

  const handleSave = async (ratingVal: number) => {
    setSelected(ratingVal)
    setIsSubmitting(true)
    const res = await setUserRating(mediaId, mediaType, ratingVal)
    if (res.success) {
      onRatingSaved(ratingVal)
      setSaved(true)
      setTimeout(() => {
        setSaved(false)
        onClose()
      }, 900)
    }
    setIsSubmitting(false)
  }

  const activeStar = hovered !== null ? hovered : selected

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in select-none">
      <div className="w-full max-w-sm rounded-2xl bg-[#1c1d22] border border-white/10 shadow-2xl p-6 relative space-y-4 text-center">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-neutral-400 hover:text-white p-1 rounded-md cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Title */}
        <div className="pt-2">
          <h3 className="text-base font-bold text-white">Rate this Title</h3>
          <p className="text-xs text-neutral-400 mt-0.5 line-clamp-1">{title}</p>
        </div>

        {!user ? (
          <div className="py-4 space-y-3">
            <p className="text-xs text-neutral-400">
              Please sign in with your Google account to save your rating.
            </p>
            <Link
              to="/auth"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#E50914] text-white text-xs font-semibold hover:bg-[#d00812]"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Sign In with Google</span>
            </Link>
          </div>
        ) : (
          <div className="space-y-4 py-2">
            {/* 10 Stars */}
            <div className="flex items-center justify-center gap-1.5 flex-wrap">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((star) => (
                <button
                  key={star}
                  type="button"
                  onMouseEnter={() => setHovered(star)}
                  onMouseLeave={() => setHovered(null)}
                  onClick={() => handleSave(star)}
                  disabled={isSubmitting}
                  className="p-1 hover:scale-125 transition-transform cursor-pointer"
                  title={`${star}/10`}
                >
                  <Star
                    className={`w-6 h-6 transition-colors ${
                      activeStar !== null && star <= activeStar
                        ? 'fill-yellow-400 text-yellow-400 drop-shadow-[0_0_8px_rgba(250,204,21,0.5)]'
                        : 'text-neutral-600'
                    }`}
                  />
                </button>
              ))}
            </div>

            {/* Score label */}
            <div className="h-6 flex items-center justify-center">
              {saved ? (
                <span className="text-xs font-bold text-emerald-400 flex items-center gap-1">
                  <Check className="w-4 h-4" /> Rating Saved!
                </span>
              ) : activeStar !== null ? (
                <span className="text-sm font-extrabold text-yellow-400">
                  {activeStar} / 10
                </span>
              ) : (
                <span className="text-xs text-neutral-500">Tap a star to rate</span>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
