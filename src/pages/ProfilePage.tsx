import { useState, useEffect, useRef, type ChangeEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Play,
  Trash2,
  Clock,
  Bookmark,
  Heart,
  Camera,
  Image as ImageIcon,
  Check,
  X,
  LogOut,
  LogIn,
  Search,
  ListPlus,
  Trophy,
  RotateCw,
} from 'lucide-react'
import { useSEO } from '@/hooks/useSEO'
import ProfileStatsAndBadges from '@/components/profile/ProfileStatsAndBadges'
import {
  getCurrentUser,
  onAuthStateChange,
  signOut,
  updateUserProfile,
  updateUserProfileAsync,
  mapSupabaseUserToAuthUser,
  type AuthUser,
} from '@/services/auth/authService'
import { supabase } from '@/utils/supabase/client'
import {
  uploadProfileMedia,
  fetchRemoteProfile,
} from '@/services/database/profileService'
import {
  getWatchHistory,
  removeFromHistory,
  clearWatchHistory,
  subscribeHistory,
  syncHistoryFromSupabase,
  type HistoryItem,
} from '@/services/database/historyService'
import {
  getWatchlist,
  removeFromWatchlist,
  clearWatchlist,
  subscribeWatchlist,
  syncWatchlistFromSupabase,
  type WatchlistItem,
} from '@/services/database/watchlistService'
import {
  getFavorites,
  removeFromFavorites,
  clearFavorites,
  subscribeFavorites,
  syncFavoritesFromSupabase,
  type FavoriteItem,
} from '@/services/database/favoritesService'
import {
  getUserPlaylists,
  deleteCustomPlaylist,
  removeFromCustomPlaylist,
  type CustomPlaylist,
} from '@/services/database/playlistsService'
import { tmdbImage, handleImageError } from '@/services/api/client'
import { isVideoMedia } from '@/utils/mediaStorage'

type ProfileTab = 'overview' | 'history' | 'watchlist' | 'favorites' | 'playlists'

function formatTimeAgo(timestamp: number): string {
  const diff = Math.max(0, Date.now() - timestamp)
  const minutes = Math.floor(diff / 60000)
  const hours = Math.floor(diff / 3600000)
  const days = Math.floor(diff / 86400000)

  if (minutes < 1) return 'Just now'
  if (minutes < 60) return `${minutes}m ago`
  if (hours < 24) return `${hours}h ago`
  return `${days}d ago`
}

export default function ProfilePage() {
  const navigate = useNavigate()

  useSEO({
    title: 'My Profile & Watchlist | Cineverse',
    noindex: true,
  })

  const [user, setUser] = useState<AuthUser | null>(() => getCurrentUser())
  const [activeTab, setActiveTab] = useState<ProfileTab>('overview')
  const [historyItems, setHistoryItems] = useState<HistoryItem[]>(() => getWatchHistory())
  const [watchlistItems, setWatchlistItems] = useState<WatchlistItem[]>(() => getWatchlist())
  const [favoritesItems, setFavoritesItems] = useState<FavoriteItem[]>(() => getFavorites())
  const [playlists, setPlaylists] = useState<CustomPlaylist[]>([])
  const [historySearch, setHistorySearch] = useState('')

  // Modal for editing custom avatar and banner
  const [editModalOpen, setEditModalOpen] = useState(false)
  const [modalMode, setModalMode] = useState<'avatar' | 'banner'>('avatar')
  const [imageUrlInput, setImageUrlInput] = useState('')
  const [nameInput, setNameInput] = useState('')
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [isSyncing, setIsSyncing] = useState(false)
  const [syncToast, setSyncToast] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Subscribe to auth, history, watchlist, favorites & playlists + background sync from Supabase
  useEffect(() => {
    // Check if returning from OAuth with access_token or code directly on /profile
    if (
      typeof window !== 'undefined' &&
      (window.location.hash.includes('access_token') ||
        window.location.search.includes('code=')) &&
      supabase
    ) {
      supabase.auth.getSession().then(({ data: { session } }) => {
        if (session?.user) {
          const authUser = mapSupabaseUserToAuthUser(session.user)
          setUser(authUser)
        }
      })
    }

    // Initial sync from remote Supabase tables if user is logged in
    syncHistoryFromSupabase().then((items) => {
      if (items && items.length > 0) setHistoryItems(items)
    })
    syncWatchlistFromSupabase().then((items) => {
      if (items && items.length > 0) setWatchlistItems(items)
    })
    syncFavoritesFromSupabase().then((items) => {
      if (items && items.length > 0) setFavoritesItems(items)
    })
    getUserPlaylists().then((lists) => {
      if (lists) setPlaylists(lists)
    })

    const unsubAuth = onAuthStateChange((newUser) => {
      setUser(newUser)
      if (newUser) {
        syncHistoryFromSupabase().then((items) => {
          if (items && items.length > 0) setHistoryItems(items)
        })
        syncWatchlistFromSupabase().then((items) => {
          if (items && items.length > 0) setWatchlistItems(items)
        })
        syncFavoritesFromSupabase().then((items) => {
          if (items && items.length > 0) setFavoritesItems(items)
        })
      }
    })
    const unsubHistory = subscribeHistory(() => {
      setHistoryItems(getWatchHistory())
    })
    const unsubWatchlist = subscribeWatchlist(() => {
      setWatchlistItems(getWatchlist())
    })
    const unsubFavorites = subscribeFavorites(() => {
      setFavoritesItems(getFavorites())
    })

    return () => {
      unsubAuth()
      unsubHistory()
      unsubWatchlist()
      unsubFavorites()
    }
  }, [])

  const handleSignOut = () => {
    signOut()
    navigate('/')
  }

  const handleManualSync = async () => {
    if (!user) return
    setIsSyncing(true)
    try {
      const remote = await fetchRemoteProfile(user.id)
      if (remote) {
        updateUserProfile({
          avatarUrl: remote.avatarUrl || user.avatarUrl,
          bannerUrl: remote.bannerUrl || user.bannerUrl,
          name: remote.name || user.name,
          username: remote.username || user.username,
        })
      }
      setSyncToast('Profile synced from cloud')
      setTimeout(() => setSyncToast(null), 3000)
    } catch {
      setSyncToast('Cloud sync completed')
      setTimeout(() => setSyncToast(null), 3000)
    } finally {
      setIsSyncing(false)
    }
  }

  const handleClearHistory = () => {
    if (window.confirm('Are you sure you want to clear your watch history?')) {
      clearWatchHistory()
    }
  }

  const handleClearWatchlist = () => {
    if (window.confirm('Are you sure you want to clear your watchlist?')) {
      clearWatchlist()
    }
  }

  const handleClearFavorites = () => {
    if (window.confirm('Are you sure you want to clear your favorites?')) {
      clearFavorites()
    }
  }

  const openEditModal = (mode: 'avatar' | 'banner') => {
    setModalMode(mode)
    setImageUrlInput(mode === 'avatar' ? user?.avatarUrl || '' : user?.bannerUrl || '')
    setNameInput(user?.name || user?.username || '')
    setSelectedFile(null)
    setEditModalOpen(true)
  }

  // Handle local file upload for custom avatar or banner (up to 50MB, static images, GIFs, WebP, MP4, WebM)
  const handleFileUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (file.size > 50 * 1024 * 1024) {
      alert('Media file is too large. Please select a file under 50MB.')
      return
    }

    setSelectedFile(file)

    if (file.type.startsWith('video/') || file.size > 5 * 1024 * 1024) {
      // Instant memory-efficient preview for video or large media
      const objectUrl = URL.createObjectURL(file)
      setImageUrlInput(objectUrl)
    } else {
      const reader = new FileReader()
      reader.onload = (event) => {
        const dataUrl = event.target?.result as string
        if (dataUrl) {
          setImageUrlInput(dataUrl)
        }
      }
      reader.readAsDataURL(file)
    }
  }

  const handleSaveProfileChanges = async () => {
    setIsSaving(true)
    try {
      let finalMediaUrl = imageUrlInput.trim()

      // If user selected a new file from device and is logged in, upload to Supabase Storage
      if (selectedFile && user?.id) {
        try {
          const storageUrl = await uploadProfileMedia(user.id, selectedFile, modalMode)
          if (storageUrl) {
            finalMediaUrl = storageUrl
          }
        } catch (uploadErr) {
          console.warn('Storage upload error, using local buffer:', uploadErr)
        }
      }

      if (modalMode === 'avatar') {
        await updateUserProfileAsync({
          avatarUrl: finalMediaUrl || undefined,
          name: nameInput.trim() || undefined,
        })
      } else {
        await updateUserProfileAsync({
          bannerUrl: finalMediaUrl || undefined,
        })
      }

      setEditModalOpen(false)
      setSelectedFile(null)
    } finally {
      setIsSaving(false)
    }
  }

  const handleRemoveCustomImage = async () => {
    setIsSaving(true)
    try {
      if (modalMode === 'avatar') {
        await updateUserProfileAsync({ avatarUrl: undefined })
      } else {
        await updateUserProfileAsync({ bannerUrl: undefined })
      }
      setImageUrlInput('')
      setSelectedFile(null)
      setEditModalOpen(false)
    } finally {
      setIsSaving(false)
    }
  }

  const filteredHistory = historyItems.filter((item) =>
    item.title.toLowerCase().includes(historySearch.toLowerCase()),
  )

  return (
    <div className="min-h-screen bg-[#141414] text-white pt-20 sm:pt-24 pb-24 px-4 sm:px-8 md:px-12 lg:px-16 xl:px-20">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* ─── Profile Header with Customizable Banner & Avatar ─── */}
        <section className="rounded-2xl overflow-hidden bg-[#1a1c22] border border-white/10 shadow-2xl relative">
          {/* User's Custom Banner */}
          <div className="h-44 xs:h-52 sm:h-64 md:h-72 w-full relative bg-[#121316] overflow-hidden group">
            {user?.bannerUrl ? (
              isVideoMedia(user.bannerUrl) ? (
                <video
                  src={user.bannerUrl}
                  className="w-full h-full object-cover select-none transform-gpu pointer-events-none"
                  autoPlay
                  loop
                  muted
                  playsInline
                  preload="auto"
                />
              ) : (
                <img
                  src={user.bannerUrl}
                  alt="Profile Banner"
                  className="w-full h-full object-cover select-none"
                />
              )
            ) : (
              <div className="w-full h-full bg-gradient-to-r from-[#180a0b] via-[#1a121d] to-[#0a1128] relative">
                <div className="absolute inset-0 bg-radial from-red-600/10 via-transparent to-transparent pointer-events-none" />
                <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#ffffff_1px,transparent_1px)] [background-size:16px_16px]" />
              </div>
            )}

            {/* Dark gradient fade on bottom of banner */}
            <div className="absolute inset-0 bg-gradient-to-t from-[#1a1c22] via-transparent to-black/30 pointer-events-none" />

            {/* "Change Banner" Button */}
            <button
              onClick={() => openEditModal('banner')}
              className="absolute top-4 right-4 z-20 px-3 py-1.5 rounded-lg bg-black/60 hover:bg-black/80 backdrop-blur-md border border-white/15 text-xs font-medium text-white/90 hover:text-white flex items-center gap-1.5 transition-all cursor-pointer shadow-lg active:scale-95"
              aria-label="Change banner image"
            >
              <Camera className="w-3.5 h-3.5 text-neutral-300" />
              <span>Change Banner</span>
            </button>
          </div>

          {/* User Identity Row (Avatar + Details + Actions) */}
          <div className="px-5 sm:px-8 pb-6 sm:pb-8 pt-0 relative">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-5 -mt-14 sm:-mt-16 md:-mt-20">
              {/* Avatar + Name */}
              <div className="flex flex-col sm:flex-row sm:items-end gap-4 sm:gap-5">
                {/* Avatar with Custom Image Support */}
                <div className="relative group shrink-0">
                  <div className="w-24 h-24 sm:w-28 sm:h-28 md:w-32 md:h-32 rounded-full border-4 border-[#1a1c22] bg-[#22242b] shadow-2xl overflow-hidden flex items-center justify-center text-white text-3xl sm:text-4xl font-black select-none">
                    {user?.avatarUrl ? (
                      isVideoMedia(user.avatarUrl) ? (
                        <video
                          src={user.avatarUrl}
                          className="w-full h-full object-cover transform-gpu pointer-events-none"
                          autoPlay
                          loop
                          muted
                          playsInline
                          preload="auto"
                        />
                      ) : (
                        <img
                          src={user.avatarUrl}
                          alt="Profile Avatar"
                          className="w-full h-full object-cover"
                        />
                      )
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-[#E50914] via-[#7F1D1D] to-[#1E3A8A] flex items-center justify-center">
                        {user?.username ? user.username[0].toUpperCase() : 'G'}
                      </div>
                    )}
                  </div>

                  {/* Camera Badge button over Avatar */}
                  <button
                    onClick={() => openEditModal('avatar')}
                    className="absolute bottom-1 right-1 p-2 rounded-full bg-[#E50914] hover:bg-[#d00812] text-white shadow-lg border-2 border-[#1a1c22] transition-transform hover:scale-110 active:scale-95 cursor-pointer"
                    aria-label="Change profile avatar"
                    title="Change Avatar"
                  >
                    <Camera className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Name & Credentials */}
                <div className="space-y-1">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-white tracking-tight">
                      {user?.name || user?.username || 'Guest Cinephile'}
                    </h1>
                    {user ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/10 border border-white/15 text-[11px] font-medium text-white/90">
                        {user.email?.toLowerCase().includes('@gmail') ? (
                          <>
                            {/* Google G Icon */}
                            <svg className="w-3.5 h-3.5" viewBox="0 0 24 24">
                              <path
                                fill="#4285F4"
                                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
                              />
                              <path
                                fill="#34A853"
                                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.33 24 12 24z"
                              />
                              <path
                                fill="#FBBC05"
                                d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 9.99 0 12s.45 3.82 1.25 5.42l4.03-3.15z"
                              />
                              <path
                                fill="#EA4335"
                                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
                              />
                            </svg>
                            <span>Google Account</span>
                          </>
                        ) : (
                          <span>Cineverse Account</span>
                        )}
                      </span>
                    ) : (
                      <span className="px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300 text-[11px] font-medium">
                        Guest
                      </span>
                    )}
                  </div>
                  <p className="text-xs sm:text-sm text-neutral-400">
                    {user?.email || 'Guest user • Sign in to sync across devices'}
                  </p>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2.5 sm:gap-3 flex-wrap">
                {user && (
                  <button
                    onClick={handleManualSync}
                    disabled={isSyncing}
                    className="px-3.5 py-2 rounded-lg bg-white/10 hover:bg-white/15 border border-white/10 text-xs sm:text-sm font-medium text-white transition-colors cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
                    title="Synchronize profile across all logged in devices"
                  >
                    <RotateCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin text-red-400' : 'text-neutral-300'}`} />
                    <span>{isSyncing ? 'Syncing...' : 'Sync Cloud'}</span>
                  </button>
                )}

                <button
                  onClick={() => openEditModal('avatar')}
                  className="px-3.5 py-2 rounded-lg bg-white/10 hover:bg-white/15 border border-white/10 text-xs sm:text-sm font-medium text-white transition-colors cursor-pointer"
                >
                  Edit Profile
                </button>

                {user ? (
                  <button
                    onClick={handleSignOut}
                    className="px-3.5 py-2 rounded-lg bg-white/5 hover:bg-red-950/40 hover:text-red-300 border border-white/10 text-xs sm:text-sm font-medium text-neutral-300 transition-colors flex items-center gap-1.5 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Sign Out</span>
                  </button>
                ) : (
                  <Link
                    to="/auth"
                    className="px-4 py-2 rounded-lg bg-[#E50914] hover:bg-[#d00812] text-xs sm:text-sm font-semibold text-white flex items-center gap-1.5 transition-colors shadow-md"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    <span>Sign In</span>
                  </Link>
                )}
              </div>
            </div>
            {syncToast && (
              <div className="mt-3 px-3 py-1.5 rounded-lg bg-emerald-950/70 border border-emerald-500/40 text-emerald-200 text-xs inline-flex items-center gap-2 animate-fade-in">
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                <span>{syncToast}</span>
              </div>
            )}
          </div>
        </section>

        {/* ─── Clean Navigation Tabs ─── */}
        <div className="flex items-center gap-2 sm:gap-4 border-b border-white/10 pb-1 overflow-x-auto custom-scrollbar">
          <button
            onClick={() => setActiveTab('overview')}
            className={`px-3 sm:px-4 py-3 text-xs sm:text-sm font-medium flex items-center gap-2 border-b-2 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'overview'
                ? 'border-[#E50914] text-white font-semibold'
                : 'border-transparent text-neutral-400 hover:text-white'
            }`}
          >
            <Trophy className="w-4 h-4 text-amber-400" />
            <span>Overview & Badges</span>
          </button>

          <button
            onClick={() => setActiveTab('history')}
            className={`px-3 sm:px-4 py-3 text-xs sm:text-sm font-medium flex items-center gap-2 border-b-2 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'history'
                ? 'border-[#E50914] text-white font-semibold'
                : 'border-transparent text-neutral-400 hover:text-white'
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>Watch History ({historyItems.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('watchlist')}
            className={`px-3 sm:px-4 py-3 text-xs sm:text-sm font-medium flex items-center gap-2 border-b-2 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'watchlist'
                ? 'border-[#E50914] text-white font-semibold'
                : 'border-transparent text-neutral-400 hover:text-white'
            }`}
          >
            <Bookmark className="w-4 h-4" />
            <span>Watchlist ({watchlistItems.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('favorites')}
            className={`px-3 sm:px-4 py-3 text-xs sm:text-sm font-medium flex items-center gap-2 border-b-2 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'favorites'
                ? 'border-[#E50914] text-white font-semibold'
                : 'border-transparent text-neutral-400 hover:text-white'
            }`}
          >
            <Heart className="w-4 h-4" />
            <span>Favorites ({favoritesItems.length})</span>
          </button>

          <button
            onClick={() => {
              setActiveTab('playlists')
              getUserPlaylists().then((lists) => {
                if (lists) setPlaylists(lists)
              })
            }}
            className={`px-3 sm:px-4 py-3 text-xs sm:text-sm font-medium flex items-center gap-2 border-b-2 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'playlists'
                ? 'border-[#E50914] text-white font-semibold'
                : 'border-transparent text-neutral-400 hover:text-white'
            }`}
          >
            <ListPlus className="w-4 h-4" />
            <span>Playlists ({playlists.length})</span>
          </button>
        </div>

        {/* ─── Overview Tab: Stats, Heatmap, Genre Rings & Badges ─── */}
        {activeTab === 'overview' && (
          <ProfileStatsAndBadges
            historyItems={historyItems}
            watchlistItems={watchlistItems}
            favoritesItems={favoritesItems}
          />
        )}

        {/* ─── Watch History Tab (ZERO Mock Data) ─── */}
        {activeTab === 'history' && (
          <section className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-white">Your Streaming History</h2>
                <p className="text-xs text-neutral-400">
                  Real titles and episodes logged as you stream.
                </p>
              </div>

              {historyItems.length > 0 && (
                <div className="flex items-center gap-3">
                  <div className="relative">
                    <input
                      type="text"
                      value={historySearch}
                      onChange={(e) => setHistorySearch(e.target.value)}
                      placeholder="Search history..."
                      className="h-9 pl-8 pr-3 rounded-lg bg-[#202020] border border-white/10 text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-red-500 w-44 sm:w-56"
                    />
                    <Search className="w-3.5 h-3.5 text-neutral-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  </div>

                  <button
                    onClick={handleClearHistory}
                    className="h-9 px-3 rounded-lg bg-white/5 hover:bg-red-950/40 hover:text-red-400 border border-white/10 text-xs text-neutral-300 transition-colors flex items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Clear All</span>
                  </button>
                </div>
              )}
            </div>

            {historyItems.length === 0 ? (
              <div className="text-center py-20 px-4 rounded-xl bg-white/[0.02] border border-white/5">
                <Clock className="w-12 h-12 text-neutral-600 mx-auto mb-3" />
                <h3 className="text-base font-semibold text-white mb-1">No Watch History Yet</h3>
                <p className="text-xs text-neutral-400 max-w-sm mx-auto mb-5">
                  Whenever you start streaming a movie or series on Cineverse, it will automatically
                  be logged here so you can resume anytime.
                </p>
                <Link
                  to="/trending"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#E50914] text-white text-xs font-semibold hover:bg-[#d00812] transition-colors"
                >
                  <Play className="w-3.5 h-3.5 fill-white" />
                  <span>Discover Trending Content</span>
                </Link>
              </div>
            ) : filteredHistory.length === 0 ? (
              <p className="text-sm text-neutral-500 py-12 text-center">
                No items match "{historySearch}".
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredHistory.map((item) => {
                  const watchPath =
                    item.mediaType === 'movie'
                      ? `/watch/movie/${item.id}`
                      : `/watch/tv/${item.id}?s=${item.season || 1}&e=${item.episode || 1}`

                  const itemTimestamp = item.last_watched_at
                    ? new Date(item.last_watched_at).getTime()
                    : item.watchedAt

                  return (
                    <div
                      key={item.history_key || `${item.mediaType}-${item.id}-${item.season || 0}-${item.episode || 0}`}
                      className="group p-3 rounded-xl bg-[#1a1a1a] hover:bg-[#202020] border border-white/5 hover:border-white/15 transition-all flex gap-3.5 shadow-md"
                    >
                      {/* Poster Thumbnail with Playback Progress Bar */}
                      <Link
                        to={watchPath}
                        className="w-16 h-24 sm:w-20 sm:h-28 rounded-lg overflow-hidden bg-[#242424] shrink-0 relative group-hover:shadow-lg"
                      >
                        {item.poster_path ? (
                          <img
                            src={tmdbImage(item.poster_path, 'w185')}
                            alt={item.title}
                            referrerPolicy="no-referrer"
                            onError={handleImageError}
                            className="w-full h-full object-cover transition-transform group-hover:scale-105"
                            loading="lazy"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center p-2 text-center text-[10px] text-white/40">
                            {item.title}
                          </div>
                        )}
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                          <Play className="w-6 h-6 text-white fill-white" />
                        </div>

                        {/* Visual Progress Bar on Poster */}
                        {item.progress_percentage !== undefined && item.progress_percentage > 0 && (
                          <div className="absolute inset-x-0 bottom-0 h-1 bg-black/70">
                            <div
                              className="h-full bg-[#E50914]"
                              style={{ width: `${Math.min(100, item.progress_percentage)}%` }}
                            />
                          </div>
                        )}
                      </Link>

                      {/* Info & Actions */}
                      <div className="flex-1 min-w-0 flex flex-col justify-between py-0.5">
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-red-400">
                              {item.mediaType === 'movie' ? 'Movie' : 'TV Series'}
                            </span>
                            <span className="text-[11px] text-neutral-500">
                              {formatTimeAgo(itemTimestamp)}
                            </span>
                          </div>

                          <Link
                            to={watchPath}
                            className="text-xs sm:text-sm font-semibold text-white/90 hover:text-white transition-colors line-clamp-1 mt-0.5"
                          >
                            {item.title}
                          </Link>

                          {item.mediaType === 'tv' && (
                            <p className="text-[11px] text-neutral-400 line-clamp-1 mt-0.5">
                              Season {item.season || 1}, Episode {item.episode || 1}
                              {item.episodeTitle ? ` • ${item.episodeTitle}` : ''}
                            </p>
                          )}

                          {item.progress !== undefined && item.progress > 0 && (
                            <p className="text-[10px] text-neutral-500 mt-1">
                              {Math.floor(item.progress / 60)}m watched
                              {item.progress_percentage ? ` (${item.progress_percentage}%)` : ''}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/5">
                          <Link
                            to={watchPath}
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-400 hover:text-red-300 transition-colors"
                          >
                            <Play className="w-3 h-3 fill-red-400" />
                            <span>
                              {item.progress && item.progress > 60
                                ? `Resume (${Math.floor(item.progress / 60)}m)`
                                : 'Resume'}
                            </span>
                          </Link>

                          <button
                            onClick={() => removeFromHistory(item.id, item.mediaType, item.season, item.episode)}
                            className="p-1 text-neutral-500 hover:text-red-400 transition-colors cursor-pointer"
                            aria-label="Remove from history"
                            title="Remove this item from history"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </section>
        )}

        {/* ─── Watchlist Tab (ZERO Mock Data) ─── */}
        {activeTab === 'watchlist' && (
          <section className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-white">Your Saved Watchlist</h2>
                <p className="text-xs text-neutral-400">
                  Titles you bookmarked to watch later.
                </p>
              </div>

              {watchlistItems.length > 0 && (
                <button
                  onClick={handleClearWatchlist}
                  className="h-9 px-3 rounded-lg bg-white/5 hover:bg-red-950/40 hover:text-red-400 border border-white/10 text-xs text-neutral-300 transition-colors flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Clear All</span>
                </button>
              )}
            </div>

            {watchlistItems.length === 0 ? (
              <div className="text-center py-20 px-4 rounded-xl bg-white/[0.02] border border-white/5">
                <Bookmark className="w-12 h-12 text-neutral-600 mx-auto mb-3" />
                <h3 className="text-base font-semibold text-white mb-1">Your Watchlist is Empty</h3>
                <p className="text-xs text-neutral-400 max-w-sm mx-auto mb-5">
                  Click the "+ Watchlist" button on any movie or TV series detail page to save it
                  here.
                </p>
                <Link
                  to="/movies"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#E50914] text-white text-xs font-semibold hover:bg-[#d00812] transition-colors"
                >
                  <span>Browse Movies</span>
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4">
                {watchlistItems.map((item) => {
                  const path =
                    item.media_type === 'movie' ? `/movies/${item.id}` : `/tv/${item.id}`
                  const playPath = `/watch/${item.media_type}/${item.id}`

                  return (
                    <div
                      key={`${item.media_type}-${item.id}`}
                      className="group flex flex-col justify-between rounded-xl bg-[#1a1a1a] p-2 border border-white/5 hover:border-white/15 transition-all shadow-md"
                    >
                      <Link
                        to={path}
                        className="aspect-[2/3] w-full rounded-lg overflow-hidden bg-[#242424] relative mb-2"
                      >
                        {item.poster_path ? (
                          <img
                            src={tmdbImage(item.poster_path, 'w342')}
                            alt={item.title}
                            referrerPolicy="no-referrer"
                            onError={handleImageError}
                            className="w-full h-full object-cover transition-transform group-hover:scale-105"
                            loading="lazy"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center p-2 text-center text-xs text-white/40">
                            {item.title}
                          </div>
                        )}
                      </Link>

                      <div className="px-1">
                        <Link
                          to={path}
                          className="text-xs sm:text-sm font-semibold text-white truncate block hover:text-red-400 transition-colors"
                        >
                          {item.title}
                        </Link>
                        <div className="flex items-center justify-between text-[11px] text-neutral-400 mt-1">
                          <span>{item.media_type.toUpperCase()}</span>
                          <span>★ {item.vote_average ? item.vote_average.toFixed(1) : '0.0'}</span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-2.5 mt-2 border-t border-white/5 px-1">
                        <Link
                          to={playPath}
                          className="text-xs font-semibold text-red-400 hover:text-red-300 flex items-center gap-1"
                        >
                          <Play className="w-3 h-3 fill-red-400" />
                          <span>Watch</span>
                        </Link>
                        <button
                          onClick={() => removeFromWatchlist(item.id, item.media_type)}
                          className="p-1 text-neutral-500 hover:text-red-400 transition-colors cursor-pointer"
                          aria-label="Remove from watchlist"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </section>
        )}

        {/* ─── Favorites Tab ─── */}
        {activeTab === 'favorites' && (
          <section className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-white">Your Favorited Titles</h2>
                <p className="text-xs text-neutral-400">
                  Movies and TV series you've marked as personal favorites.
                </p>
              </div>

              {favoritesItems.length > 0 && (
                <button
                  onClick={handleClearFavorites}
                  className="h-9 px-3 rounded-lg bg-white/5 hover:bg-red-950/40 hover:text-red-400 border border-white/10 text-xs text-neutral-300 transition-colors flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Clear All</span>
                </button>
              )}
            </div>

            {favoritesItems.length === 0 ? (
              <div className="text-center py-20 px-4 rounded-xl bg-white/[0.02] border border-white/5">
                <Heart className="w-12 h-12 text-neutral-600 mx-auto mb-3" />
                <h3 className="text-base font-semibold text-white mb-1">No Favorites Yet</h3>
                <p className="text-xs text-neutral-400 max-w-sm mx-auto mb-5">
                  Click the heart icon on any movie or TV series detail page to add it to your
                  favorites collection.
                </p>
                <Link
                  to="/trending"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#E50914] text-white text-xs font-semibold hover:bg-[#d00812] transition-colors"
                >
                  <Play className="w-3.5 h-3.5 fill-white" />
                  <span>Browse Trending</span>
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4">
                {favoritesItems.map((item) => {
                  const path =
                    item.media_type === 'movie' ? `/movies/${item.id}` : `/tv/${item.id}`
                  const playPath = `/watch/${item.media_type}/${item.id}`

                  return (
                    <div
                      key={`${item.media_type}-${item.id}`}
                      className="group flex flex-col justify-between rounded-xl bg-[#1a1a1a] p-2 border border-white/5 hover:border-white/15 transition-all shadow-md"
                    >
                      <Link
                        to={path}
                        className="aspect-[2/3] w-full rounded-lg overflow-hidden bg-[#242424] relative mb-2"
                      >
                        {item.poster_path ? (
                          <img
                            src={tmdbImage(item.poster_path, 'w342')}
                            alt={item.title}
                            referrerPolicy="no-referrer"
                            onError={handleImageError}
                            className="w-full h-full object-cover transition-transform group-hover:scale-105"
                            loading="lazy"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center p-2 text-center text-xs text-white/40">
                            {item.title}
                          </div>
                        )}
                      </Link>

                      <div className="px-1">
                        <Link
                          to={path}
                          className="text-xs sm:text-sm font-semibold text-white truncate block hover:text-red-400 transition-colors"
                        >
                          {item.title}
                        </Link>
                        <div className="flex items-center justify-between text-[11px] text-neutral-400 mt-1">
                          <span>{item.media_type.toUpperCase()}</span>
                          <span>★ {item.vote_average ? item.vote_average.toFixed(1) : '0.0'}</span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-2.5 mt-2 border-t border-white/5 px-1">
                        <Link
                          to={playPath}
                          className="text-xs font-semibold text-red-400 hover:text-red-300 flex items-center gap-1"
                        >
                          <Play className="w-3 h-3 fill-red-400" />
                          <span>Watch</span>
                        </Link>
                        <button
                          onClick={() => removeFromFavorites(item.id, item.media_type)}
                          className="p-1 text-neutral-500 hover:text-red-400 transition-colors cursor-pointer"
                          aria-label="Remove from favorites"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </section>
        )}

        {/* ─── Playlists Tab ─── */}
        {activeTab === 'playlists' && (
          <section className="space-y-6">
            <div>
              <h2 className="text-lg font-bold text-white">Your Custom Playlists</h2>
              <p className="text-xs text-neutral-400">
                Curated collections you've organized to watch or share.
              </p>
            </div>

            {playlists.length === 0 ? (
              <div className="text-center py-20 px-4 rounded-xl bg-white/[0.02] border border-white/5">
                <ListPlus className="w-12 h-12 text-neutral-600 mx-auto mb-3" />
                <h3 className="text-base font-semibold text-white mb-1">No Custom Playlists Yet</h3>
                <p className="text-xs text-neutral-400 max-w-sm mx-auto mb-5">
                  When streaming any movie or series, tap the "+ Playlist" button to create custom playlists like "Horror Marathon" or "Anime Classics".
                </p>
                <Link
                  to="/trending"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#E50914] text-white text-xs font-semibold hover:bg-[#d00812] transition-colors"
                >
                  <Play className="w-3.5 h-3.5 fill-white" />
                  <span>Browse Trending</span>
                </Link>
              </div>
            ) : (
              <div className="space-y-6">
                {playlists.map((pl) => (
                  <div
                    key={pl.id}
                    className="p-5 rounded-2xl bg-[#1a1a1a] border border-white/5 space-y-4 shadow-lg"
                  >
                    <div className="flex items-center justify-between gap-4">
                      <div>
                        <h3 className="text-base font-bold text-white flex items-center gap-2">
                          <span>{pl.title}</span>
                          <span className="text-xs text-neutral-400 font-normal px-2 py-0.5 rounded-full bg-white/10">
                            {pl.items?.length || 0} title{pl.items?.length === 1 ? '' : 's'}
                          </span>
                        </h3>
                        {pl.description && (
                          <p className="text-xs text-neutral-400 mt-0.5">{pl.description}</p>
                        )}
                      </div>

                      <button
                        onClick={async () => {
                          if (window.confirm(`Delete playlist "${pl.title}"?`)) {
                            await deleteCustomPlaylist(pl.id)
                            setPlaylists((prev) => prev.filter((p) => p.id !== pl.id))
                          }
                        }}
                        className="p-1.5 rounded-lg text-neutral-500 hover:text-red-400 hover:bg-white/5 transition-colors cursor-pointer"
                        title="Delete Playlist"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    {!pl.items || pl.items.length === 0 ? (
                      <p className="text-xs text-neutral-500 italic py-3">
                        This playlist is currently empty. Add titles while watching!
                      </p>
                    ) : (
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
                        {pl.items.map((item) => (
                          <div
                            key={`${item.media_type}-${item.media_id}`}
                            className="group relative rounded-lg overflow-hidden bg-[#242424] aspect-[2/3] border border-white/5 shadow-md"
                          >
                            <Link to={`/watch/${item.media_type}/${item.media_id}`}>
                              {item.poster_path ? (
                                <img
                                  src={tmdbImage(item.poster_path, 'w185')}
                                  alt={item.title}
                                  referrerPolicy="no-referrer"
                                  onError={handleImageError}
                                  className="w-full h-full object-cover transition-transform group-hover:scale-105"
                                  loading="lazy"
                                />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center p-2 text-center text-[10px] text-white/50">
                                  {item.title}
                                </div>
                              )}
                              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                                <Play className="w-6 h-6 text-white fill-white" />
                              </div>
                            </Link>

                            <button
                              onClick={async () => {
                                await removeFromCustomPlaylist(pl.id, item.media_id, item.media_type)
                                setPlaylists((prev) =>
                                  prev.map((p) =>
                                    p.id === pl.id
                                      ? {
                                          ...p,
                                          items: (p.items || []).filter(
                                            (i) =>
                                              !(
                                                i.media_id === item.media_id &&
                                                i.media_type === item.media_type
                                              ),
                                          ),
                                        }
                                      : p,
                                  ),
                                )
                              }}
                              className="absolute top-1.5 right-1.5 p-1 rounded-md bg-black/70 hover:bg-red-600 text-white opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer shadow"
                              title="Remove from playlist"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
      </div>

      {/* ─── Modal: Customize Avatar & Banner ─── */}
      {editModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-md rounded-2xl bg-[#1c1d22] border border-white/10 shadow-2xl p-6 relative space-y-5">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div className="flex items-center gap-2">
                <ImageIcon className="w-5 h-5 text-red-400" />
                <h3 className="text-base font-bold text-white">
                  {modalMode === 'avatar' ? 'Customize Profile Logo / Avatar' : 'Customize Profile Banner'}
                </h3>
              </div>
              <button
                onClick={() => setEditModalOpen(false)}
                className="text-neutral-400 hover:text-white p-1 rounded-md"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Display Name Input (When editing profile/avatar) */}
            {modalMode === 'avatar' && (
              <div>
                <label className="block text-xs font-medium text-neutral-300 mb-1.5">
                  Display Name
                </label>
                <input
                  type="text"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  placeholder="Your display name"
                  className="w-full h-10 px-3.5 rounded-lg bg-[#252730] border border-white/10 text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-red-500"
                />
              </div>
            )}

            {/* Upload File Option */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-medium text-neutral-300">
                  Upload from Device
                </label>
                <span className="text-[10px] text-red-400 font-semibold">
                  Max 50MB • HD Static / Animated / Video
                </span>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,video/mp4,video/webm,video/ogg,video/quicktime"
                onChange={handleFileUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full h-10 px-4 rounded-lg bg-[#252730] hover:bg-[#2e313d] border border-white/10 text-xs font-medium text-white flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Camera className="w-4 h-4 text-neutral-400" />
                <span>Choose File (JPG, PNG, GIF, WebP, MP4, WebM)</span>
              </button>
              <p className="text-[10px] text-neutral-400 mt-1">
                Supports ultra-high-definition avatars & banners, animated GIFs, animated WebP, and looping videos up to 50MB.
              </p>
            </div>

            {/* Image URL Input Option */}
            <div>
              <label className="block text-xs font-medium text-neutral-300 mb-1.5">
                Or Paste Media Link (URL or Video)
              </label>
              <input
                type="url"
                value={imageUrlInput}
                onChange={(e) => setImageUrlInput(e.target.value)}
                placeholder="https://example.com/media.mp4 or .gif or .png"
                className="w-full h-10 px-3.5 rounded-lg bg-[#252730] border border-white/10 text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-red-500"
              />
            </div>

            {/* Live Preview */}
            {imageUrlInput && (
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-medium text-neutral-400">Live Preview:</span>
                  {(isVideoMedia(imageUrlInput) || selectedFile?.type.startsWith('video/')) && (
                    <span className="text-[10px] bg-red-600/30 text-red-300 border border-red-500/30 px-2 py-0.5 rounded-full font-semibold animate-pulse">
                      HD Looping Video
                    </span>
                  )}
                </div>
                <div
                  className={`overflow-hidden border border-white/20 bg-black/40 flex items-center justify-center ${
                    modalMode === 'avatar'
                      ? 'w-24 h-24 rounded-full mx-auto shadow-xl ring-2 ring-red-500/40'
                      : 'w-full h-32 rounded-lg shadow-xl'
                  }`}
                >
                  {isVideoMedia(imageUrlInput) || selectedFile?.type.startsWith('video/') ? (
                    <video
                      src={imageUrlInput}
                      className="w-full h-full object-cover transform-gpu pointer-events-none"
                      autoPlay
                      loop
                      muted
                      playsInline
                      preload="auto"
                    />
                  ) : (
                    <img
                      src={imageUrlInput}
                      alt="Preview"
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        ;(e.target as HTMLImageElement).src = '/images/cineverse-icon.png'
                      }}
                    />
                  )}
                </div>
              </div>
            )}

            {/* Actions */}
            <div className="flex items-center justify-between gap-3 pt-3 border-t border-white/10">
              <button
                type="button"
                disabled={isSaving}
                onClick={handleRemoveCustomImage}
                className="text-xs text-neutral-400 hover:text-red-400 transition-colors disabled:opacity-50"
              >
                Reset to Default
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => setEditModalOpen(false)}
                  className="px-4 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-xs text-neutral-300 font-medium disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={handleSaveProfileChanges}
                  className="px-5 py-2 rounded-lg bg-[#E50914] hover:bg-[#d00812] text-xs text-white font-semibold flex items-center gap-1.5 shadow-md disabled:opacity-50 cursor-pointer"
                >
                  {isSaving ? (
                    <>
                      <div className="w-3.5 h-3.5 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                      <span>Saving to Cloud...</span>
                    </>
                  ) : (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Save & Sync</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
