import { useState } from 'react'
import {
  X,
  Copy,
  Check,
  Share2,
  Send,
  MessageCircle,
} from 'lucide-react'
import { recordFriendShare } from '@/services/database/sharesService'

interface FriendShareModalProps {
  isOpen: boolean
  onClose: () => void
  mediaId: number
  mediaType: 'movie' | 'tv'
  title: string
  currentSeason?: number
  currentEpisode?: number
}

export default function FriendShareModal({
  isOpen,
  onClose,
  mediaId,
  mediaType,
  title,
  currentSeason,
  currentEpisode,
}: FriendShareModalProps) {
  const [copied, setCopied] = useState(false)
  const [customNote, setCustomNote] = useState('')

  if (!isOpen) return null

  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://cineverse.hiotaku.in'
  const sharePath =
    mediaType === 'tv' && currentSeason && currentEpisode
      ? `/watch/tv/${mediaId}?s=${currentSeason}&e=${currentEpisode}`
      : `/watch/${mediaType}/${mediaId}`

  const fullShareUrl = `${origin}${sharePath}`

  const handleCopyLink = () => {
    navigator.clipboard.writeText(fullShareUrl)
    setCopied(true)
    recordFriendShare({
      mediaId,
      mediaType,
      title,
      shareUrl: fullShareUrl,
      note: customNote || 'Direct Link Copied',
    })
    setTimeout(() => setCopied(false), 2500)
  }

  const shareText = customNote
    ? `${customNote} — Watch "${title}" on Cineverse:`
    : `Check out "${title}" on Cineverse:`

  const handleWhatsApp = () => {
    recordFriendShare({
      mediaId,
      mediaType,
      title,
      shareUrl: fullShareUrl,
      note: customNote || 'Shared via WhatsApp',
    })
    window.open(
      `https://api.whatsapp.com/send?text=${encodeURIComponent(`${shareText} ${fullShareUrl}`)}`,
      '_blank',
    )
  }

  const handleTwitter = () => {
    recordFriendShare({
      mediaId,
      mediaType,
      title,
      shareUrl: fullShareUrl,
      note: customNote || 'Shared via X/Twitter',
    })
    window.open(
      `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(fullShareUrl)}`,
      '_blank',
    )
  }

  const handleTelegram = () => {
    recordFriendShare({
      mediaId,
      mediaType,
      title,
      shareUrl: fullShareUrl,
      note: customNote || 'Shared via Telegram',
    })
    window.open(
      `https://t.me/share/url?url=${encodeURIComponent(fullShareUrl)}&text=${encodeURIComponent(shareText)}`,
      '_blank',
    )
  }

  const handleNativeShare = async () => {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: `${title} — Cineverse`,
          text: shareText,
          url: fullShareUrl,
        })
        recordFriendShare({
          mediaId,
          mediaType,
          title,
          shareUrl: fullShareUrl,
          note: customNote || 'Native Device Share',
        })
      } catch {}
    } else {
      handleCopyLink()
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-md rounded-2xl bg-[#1c1d22] border border-white/10 shadow-2xl p-6 relative space-y-5 select-none">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <div className="flex items-center gap-2">
            <Share2 className="w-5 h-5 text-[#E50914]" />
            <h3 className="text-base font-bold text-white">Share with Friends</h3>
          </div>
          <button
            onClick={onClose}
            className="text-neutral-400 hover:text-white p-1 rounded-md cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Media Snippet */}
        <div className="p-3 rounded-xl bg-white/5 border border-white/5 flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-white">{title}</p>
            {mediaType === 'tv' && currentSeason && currentEpisode && (
              <p className="text-[11px] text-red-400 font-medium">
                Season {currentSeason}, Episode {currentEpisode}
              </p>
            )}
          </div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 bg-white/10 px-2 py-0.5 rounded">
            {mediaType}
          </span>
        </div>

        {/* Personal Note */}
        <div>
          <label className="block text-xs font-medium text-neutral-300 mb-1.5">
            Personal Note (Optional)
          </label>
          <input
            type="text"
            value={customNote}
            onChange={(e) => setCustomNote(e.target.value)}
            placeholder="e.g. 'You have to watch this scene at 15:30!'"
            className="w-full h-10 px-3.5 rounded-lg bg-[#252730] border border-white/10 text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-red-500"
          />
        </div>

        {/* Share Link Copy */}
        <div>
          <label className="block text-xs font-medium text-neutral-300 mb-1.5">
            Direct Share Link
          </label>
          <div className="flex items-center gap-2">
            <input
              type="text"
              readOnly
              value={fullShareUrl}
              className="w-full h-10 px-3.5 rounded-lg bg-[#252730] border border-white/10 text-xs text-neutral-300 font-mono truncate select-all"
            />
            <button
              onClick={handleCopyLink}
              className="h-10 px-4 rounded-lg bg-[#E50914] hover:bg-[#d00812] active:bg-[#b80710] text-xs font-semibold text-white flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer shadow-md"
            >
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
        </div>

        {/* Quick Social Share Buttons */}
        <div className="grid grid-cols-4 gap-2.5 pt-2">
          <button
            onClick={handleWhatsApp}
            className="flex flex-col items-center justify-center p-2.5 rounded-xl bg-[#252730] hover:bg-[#25D366]/20 hover:text-[#25D366] text-neutral-300 transition-colors text-xs font-medium gap-1.5 cursor-pointer"
          >
            <MessageCircle className="w-5 h-5 text-[#25D366]" />
            <span className="text-[10px]">WhatsApp</span>
          </button>

          <button
            onClick={handleTwitter}
            className="flex flex-col items-center justify-center p-2.5 rounded-xl bg-[#252730] hover:bg-[#1DA1F2]/20 hover:text-[#1DA1F2] text-neutral-300 transition-colors text-xs font-medium gap-1.5 cursor-pointer"
          >
            <svg className="w-5 h-5 fill-current text-[#1DA1F2]" viewBox="0 0 24 24">
              <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
            </svg>
            <span className="text-[10px]">X / Twitter</span>
          </button>

          <button
            onClick={handleTelegram}
            className="flex flex-col items-center justify-center p-2.5 rounded-xl bg-[#252730] hover:bg-[#229ED9]/20 hover:text-[#229ED9] text-neutral-300 transition-colors text-xs font-medium gap-1.5 cursor-pointer"
          >
            <Send className="w-5 h-5 text-[#229ED9]" />
            <span className="text-[10px]">Telegram</span>
          </button>

          <button
            onClick={handleNativeShare}
            className="flex flex-col items-center justify-center p-2.5 rounded-xl bg-[#252730] hover:bg-white/15 text-neutral-300 hover:text-white transition-colors text-xs font-medium gap-1.5 cursor-pointer"
          >
            <Share2 className="w-5 h-5 text-red-400" />
            <span className="text-[10px]">More...</span>
          </button>
        </div>
      </div>
    </div>
  )
}
