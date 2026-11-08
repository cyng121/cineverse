import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import {
  X,
  ListPlus,
  Plus,
  Check,
  LogIn,
} from 'lucide-react'
import {
  getUserPlaylists,
  createPlaylist,
  addToCustomPlaylist,
  removeFromCustomPlaylist,
  type CustomPlaylist,
} from '@/services/database/playlistsService'
import { getCurrentUser } from '@/services/auth/authService'

interface AddToPlaylistModalProps {
  isOpen: boolean
  onClose: () => void
  media: {
    id: number
    media_type: 'movie' | 'tv'
    title: string
    poster_path: string | null
    backdrop_path: string | null
    vote_average: number
  }
}

export default function AddToPlaylistModal({
  isOpen,
  onClose,
  media,
}: AddToPlaylistModalProps) {
  const [playlists, setPlaylists] = useState<CustomPlaylist[]>([])
  const [newTitle, setNewTitle] = useState('')
  const [isCreating, setIsCreating] = useState(false)
  const [feedback, setFeedback] = useState<string | null>(null)
  const user = getCurrentUser()

  useEffect(() => {
    if (isOpen) {
      getUserPlaylists().then(setPlaylists)
    }
  }, [isOpen])

  if (!isOpen) return null

  const handleToggleInPlaylist = async (playlist: CustomPlaylist) => {
    const isAlreadyIn = playlist.items?.some(
      (i) => i.media_id === media.id && i.media_type === media.media_type,
    )

    if (isAlreadyIn) {
      await removeFromCustomPlaylist(playlist.id, media.id, media.media_type)
      setPlaylists((prev) =>
        prev.map((p) =>
          p.id === playlist.id
            ? {
                ...p,
                items: (p.items || []).filter(
                  (i) => !(i.media_id === media.id && i.media_type === media.media_type),
                ),
              }
            : p,
        ),
      )
      setFeedback(`Removed from ${playlist.title}`)
    } else {
      await addToCustomPlaylist(playlist.id, media)
      setPlaylists((prev) =>
        prev.map((p) =>
          p.id === playlist.id
            ? {
                ...p,
                items: [
                  ...(p.items || []),
                  {
                    playlist_id: playlist.id,
                    media_id: media.id,
                    media_type: media.media_type,
                    title: media.title,
                    poster_path: media.poster_path,
                    backdrop_path: media.backdrop_path,
                    vote_average: media.vote_average,
                  },
                ],
              }
            : p,
        ),
      )
      setFeedback(`Added to ${playlist.title}`)
    }

    setTimeout(() => setFeedback(null), 2500)
  }

  const handleCreateNew = async () => {
    if (!newTitle.trim()) return
    const res = await createPlaylist(newTitle)
    if (res.success && res.playlist) {
      // Also automatically add this item to the newly created playlist
      await addToCustomPlaylist(res.playlist.id, media)
      res.playlist.items = [
        {
          playlist_id: res.playlist.id,
          media_id: media.id,
          media_type: media.media_type,
          title: media.title,
          poster_path: media.poster_path,
          backdrop_path: media.backdrop_path,
          vote_average: media.vote_average,
        },
      ]
      setPlaylists((prev) => [res.playlist!, ...prev])
      setNewTitle('')
      setIsCreating(false)
      setFeedback(`Created "${res.playlist.title}" and added title!`)
      setTimeout(() => setFeedback(null), 2500)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in select-none">
      <div className="w-full max-w-md rounded-2xl bg-[#1c1d22] border border-white/10 shadow-2xl p-6 relative space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <div className="flex items-center gap-2">
            <ListPlus className="w-5 h-5 text-[#E50914]" />
            <h3 className="text-base font-bold text-white">Save to Playlist</h3>
          </div>
          <button
            onClick={onClose}
            className="text-neutral-400 hover:text-white p-1 rounded-md cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {feedback && (
          <div className="p-2.5 rounded-lg bg-emerald-950/40 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-400" />
            <span>{feedback}</span>
          </div>
        )}

        {!user ? (
          <div className="text-center py-6 space-y-3">
            <p className="text-xs text-neutral-300">
              Sign in with your Google account to create and manage custom playlists.
            </p>
            <Link
              to="/auth"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#E50914] text-white text-xs font-semibold hover:bg-[#d00812]"
            >
              <LogIn className="w-4 h-4" />
              <span>Sign In with Google</span>
            </Link>
          </div>
        ) : (
          <>
            {/* Playlists List */}
            <div className="max-h-60 overflow-y-auto space-y-2 pr-1 custom-scrollbar">
              {playlists.length === 0 ? (
                <p className="text-xs text-neutral-400 py-4 text-center">
                  You don't have any custom playlists yet. Create your first one below!
                </p>
              ) : (
                playlists.map((pl) => {
                  const isIn = pl.items?.some(
                    (i) => i.media_id === media.id && i.media_type === media.media_type,
                  )
                  return (
                    <button
                      key={pl.id}
                      onClick={() => handleToggleInPlaylist(pl)}
                      className={`w-full p-3 rounded-xl border flex items-center justify-between text-left transition-all cursor-pointer ${
                        isIn
                          ? 'bg-[#E50914]/15 border-[#E50914]/40 text-white'
                          : 'bg-[#252730] hover:bg-[#2c2f3b] border-white/5 text-neutral-300 hover:text-white'
                      }`}
                    >
                      <div>
                        <p className="text-xs sm:text-sm font-semibold">{pl.title}</p>
                        <p className="text-[11px] text-neutral-400">
                          {pl.items?.length || 0} title{pl.items?.length === 1 ? '' : 's'}
                        </p>
                      </div>
                      <div
                        className={`w-6 h-6 rounded-md flex items-center justify-center border ${
                          isIn
                            ? 'bg-[#E50914] border-[#E50914] text-white'
                            : 'border-white/20 text-transparent'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" />
                      </div>
                    </button>
                  )
                })
              )}
            </div>

            {/* Create Playlist Section */}
            <div className="pt-2 border-t border-white/10">
              {isCreating ? (
                <div className="space-y-3">
                  <input
                    type="text"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="Playlist title (e.g. 'Epic Sci-Fi Nights')"
                    className="w-full h-10 px-3.5 rounded-lg bg-[#252730] border border-white/10 text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-red-500"
                    autoFocus
                  />
                  <div className="flex items-center justify-end gap-2">
                    <button
                      onClick={() => setIsCreating(false)}
                      className="px-3 py-1.5 rounded-lg text-xs font-medium text-neutral-400 hover:text-white"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleCreateNew}
                      disabled={!newTitle.trim()}
                      className="px-4 py-1.5 rounded-lg bg-[#E50914] hover:bg-[#d00812] disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
                    >
                      Create & Add
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  onClick={() => setIsCreating(true)}
                  className="w-full h-10 px-4 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-medium text-white flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4 text-red-400" />
                  <span>Create New Playlist</span>
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
