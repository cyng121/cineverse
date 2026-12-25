import { useState, useEffect, useRef, type ChangeEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Play,
  Trash2,
  Camera,
  Check,
  X,
  LogOut,
  LogIn,
  Search,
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
  type AuthUser,
} from '@/services/auth/authService'
import {
  uploadProfileMedia,
  fetchRemoteProfile,
  isFallbackProfileMediaUrl,
  deleteFallbackProfileMedia,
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
    title: 'My Profile & Watchlist | AnixTV',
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
      const previousUrl = modalMode === 'avatar' ? user?.avatarUrl : user?.bannerUrl
      let finalMediaUrl = imageUrlInput.trim()

      if (selectedFile && user?.id) {
        try {
          const storageUrl = await uploadProfileMedia(user.id, selectedFile, modalMode, previousUrl)
          if (storageUrl) {
            finalMediaUrl = storageUrl
          }
        } catch (uploadErr) {
          console.warn('Storage upload error:', uploadErr)
          alert(uploadErr instanceof Error ? uploadErr.message : 'Upload failed. Please try again.')
          return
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

      // Replacing/clearing a VM fallback URL with a pasted URL or empty value:
      // remove the old fallback file once the profile update is saved.
      if (
        !selectedFile &&
        user?.id &&
        previousUrl &&
        isFallbackProfileMediaUrl(previousUrl, user.id) &&
        !isFallbackProfileMediaUrl(finalMediaUrl, user.id)
      ) {
        await deleteFallbackProfileMedia(modalMode)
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
      const previousUrl = modalMode === 'avatar' ? user?.avatarUrl : user?.bannerUrl
      if (modalMode === 'avatar') {
        await updateUserProfileAsync({ avatarUrl: undefined })
      } else {
        await updateUserProfileAsync({ bannerUrl: undefined })
      }
      if (user?.id && previousUrl && isFallbackProfileMediaUrl(previousUrl, user.id)) {
        await deleteFallbackProfileMedia(modalMode)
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

  const displayName = user?.name || user?.username || 'Guest Cinephile'
  const accountLabel = user
    ? user.email?.toLowerCase().includes('@gmail')
      ? 'Google account'
      : 'AnixTV account'
    : 'Guest'

  const tabs: { id: ProfileTab; label: string; count?: number }[] = [
    { id: 'overview', label: 'Overview' },
    { id: 'history', label: 'History', count: historyItems.length },
    { id: 'watchlist', label: 'Watchlist', count: watchlistItems.length },
    { id: 'favorites', label: 'Favorites', count: favoritesItems.length },
    { id: 'playlists', label: 'Playlists', count: playlists.length },
  ]

  return (
    <div className="min-h-screen bg-[#141414] text-white pb-28">
      {/* ─── Full-Bleed Cinematic Banner ─── */}
      <div className="relative w-full h-52 sm:h-64 md:h-72 lg:h-80 bg-[#0d0d0d] overflow-hidden group">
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
              alt="Profile banner"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover select-none"
            />
          )
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-[#232326] via-[#171719] to-[#0f0f10] relative">
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,rgba(229,9,20,0.12)_0%,transparent_55%)] pointer-events-none" />
          </div>
        )}

        {/* Seamless fade into the #141414 page canvas */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#141414] via-[#141414]/35 to-black/35 pointer-events-none" />

        <button
          onClick={() => openEditModal('banner')}
          className="absolute bottom-5 right-5 sm:right-8 md:right-12 z-20 px-3.5 py-2 rounded-md bg-black/55 hover:bg-black/80 backdrop-blur-sm text-xs font-medium text-white/90 hover:text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          aria-label="Change banner image"
        >
          <Camera className="w-3.5 h-3.5" />
          <span>Change banner</span>
        </button>
      </div>

      <div className="max-w-6xl mx-auto px-5 sm:px-8 md:px-10">
        {/* ─── Profile Identity Row (Directly on Canvas) ─── */}
        <section className="-mt-12 sm:-mt-16 relative z-10 flex flex-col sm:flex-row sm:items-end justify-between gap-6 pb-8">
          <div className="flex items-end gap-5 sm:gap-6 min-w-0">
            {/* Avatar */}
            <div className="relative shrink-0 group">
              <div className="w-24 h-24 sm:w-28 sm:h-28 md:w-32 md:h-32 rounded-full ring-4 ring-[#141414] bg-[#222] overflow-hidden flex items-center justify-center text-white text-3xl sm:text-4xl font-[family-name:var(--font-display)] font-semibold select-none">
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
                      alt={displayName}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  )
                ) : (
                  <div className="w-full h-full bg-[#262629] text-neutral-100 flex items-center justify-center">
                    {user?.username ? user.username[0].toUpperCase() : displayName[0].toUpperCase()}
                  </div>
                )}
              </div>

              <button
                onClick={() => openEditModal('avatar')}
                className="absolute inset-0 rounded-full bg-black/50 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 flex items-center justify-center text-white transition-opacity cursor-pointer"
                aria-label="Change profile avatar"
                title="Change avatar"
              >
                <Camera className="w-5 h-5" />
              </button>

              <button
                onClick={() => openEditModal('avatar')}
                className="sm:hidden absolute bottom-0 right-0 w-8 h-8 rounded-full bg-[#262626] ring-2 ring-[#141414] text-white flex items-center justify-center cursor-pointer"
                aria-label="Edit avatar"
              >
                <Camera className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Name & Clean Inline Metadata */}
            <div className="min-w-0 pb-1">
              <h1 className="text-2xl sm:text-3xl md:text-4xl font-[family-name:var(--font-display)] font-semibold tracking-tight text-white truncate">
                {displayName}
              </h1>
              <p className="mt-1 text-sm text-neutral-400 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                {user?.email ? (
                  <>
                    <span className="truncate">{user.email}</span>
                    <span className="text-neutral-600" aria-hidden="true">·</span>
                    <span>{accountLabel}</span>
                  </>
                ) : (
                  <>
                    <span>{accountLabel}</span>
                    <span className="text-neutral-600" aria-hidden="true">·</span>
                    <span>Sign in to sync across devices</span>
                  </>
                )}
              </p>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2.5 flex-wrap sm:flex-nowrap shrink-0 pb-1">
            {user && (
              <button
                onClick={handleManualSync}
                disabled={isSyncing}
                className="h-9 px-3.5 rounded-md bg-white/[0.06] hover:bg-white/[0.12] text-sm font-medium text-neutral-200 hover:text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
                title="Sync profile across devices"
              >
                <RotateCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                <span>{isSyncing ? 'Syncing' : 'Sync'}</span>
              </button>
            )}

            <button
              onClick={() => openEditModal('avatar')}
              className="h-9 px-4 rounded-md bg-white/[0.08] hover:bg-white/[0.14] text-sm font-medium text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Edit profile
            </button>

            {user ? (
              <button
                onClick={handleSignOut}
                className="h-9 px-3.5 rounded-md text-sm font-medium text-neutral-400 hover:text-white hover:bg-white/[0.06] inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign out</span>
              </button>
            ) : (
              <Link
                to="/auth"
                className="h-9 px-4 rounded-md bg-[#E50914] hover:bg-[#c80812] text-sm font-medium text-white inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Sign in</span>
              </Link>
            )}
          </div>
        </section>

        {syncToast && (
          <div
            role="status"
            className="mb-6 text-sm text-neutral-200 inline-flex items-center gap-2"
          >
            <Check className="w-4 h-4 text-[#46d369]" />
            <span>{syncToast}</span>
          </div>
        )}

        {/* ─── Clean Underline Tabs ─── */}
        <nav
          aria-label="Profile sections"
          className="flex items-center gap-6 sm:gap-8 border-b border-white/[0.08] overflow-x-auto scrollbar-hide mb-10"
        >
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id
            return (
              <button
                key={tab.id}
                onClick={() => {
                  setActiveTab(tab.id)
                  if (tab.id === 'playlists') {
                    getUserPlaylists().then((lists) => {
                      if (lists) setPlaylists(lists)
                    })
                  }
                }}
                className={`relative pb-3.5 pt-1 text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  isActive ? 'text-white' : 'text-neutral-400 hover:text-neutral-200'
                }`}
              >
                <span>{tab.label}</span>
                {tab.count !== undefined && tab.count > 0 && (
                  <span className="ml-1.5 text-xs tabular-nums text-neutral-500">
                    {tab.count}
                  </span>
                )}
                {isActive && (
                  <span
                    className="absolute inset-x-0 bottom-0 h-[2px] bg-[#E50914]"
                    aria-hidden="true"
                  />
                )}
              </button>
            )
          })}
        </nav>

        {/* ─── Overview Tab ─── */}
        {activeTab === 'overview' && (
          <ProfileStatsAndBadges
            historyItems={historyItems}
            watchlistItems={watchlistItems}
            favoritesItems={favoritesItems}
          />
        )}

        {/* ─── Watch History Tab ─── */}
        {activeTab === 'history' && (
          <section className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <h2 className="text-lg font-[family-name:var(--font-display)] font-semibold text-white">
                  Watch history
                </h2>
                <p className="text-sm text-neutral-400 mt-0.5">
                  Movies and episodes logged as you stream.
                </p>
              </div>

              {historyItems.length > 0 && (
                <div className="flex items-center gap-4">
                  <div className="relative">
                    <input
                      type="text"
                      value={historySearch}
                      onChange={(e) => setHistorySearch(e.target.value)}
                      placeholder="Filter history"
                      className="h-9 pl-8 pr-3 bg-transparent border-b border-white/15 text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-white w-44 sm:w-56 transition-colors"
                    />
                    <Search className="w-3.5 h-3.5 text-neutral-500 absolute left-1.5 top-1/2 -translate-y-1/2" />
                  </div>

                  <button
                    onClick={handleClearHistory}
                    className="h-9 text-sm text-neutral-400 hover:text-red-400 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Clear history
                  </button>
                </div>
              )}
            </div>

            {historyItems.length === 0 ? (
              <div className="py-20 text-center">
                <h3 className="text-base font-medium text-white">No watch history yet</h3>
                <p className="text-sm text-neutral-400 max-w-sm mx-auto mt-1.5 mb-6">
                  Start watching any movie or series and it will appear here so you can pick up right where you left off.
                </p>
                <Link
                  to="/trending"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-[#E50914] hover:bg-[#c80812] text-sm font-medium text-white transition-colors"
                >
                  <Play className="w-3.5 h-3.5 fill-white" />
                  <span>Browse trending</span>
                </Link>
              </div>
            ) : filteredHistory.length === 0 ? (
              <p className="text-sm text-neutral-500 py-14 text-center">
                No titles matching &ldquo;{historySearch}&rdquo;.
              </p>
            ) : (
              <ul className="divide-y divide-white/[0.07]">
                {filteredHistory.map((item) => {
                  const watchPath =
                    item.mediaType === 'movie'
                      ? `/watch/movie/${item.id}`
                      : `/watch/tv/${item.id}?s=${item.season || 1}&e=${item.episode || 1}`

                  const itemTimestamp = item.last_watched_at
                    ? new Date(item.last_watched_at).getTime()
                    : item.watchedAt

                  return (
                    <li
                      key={item.history_key || `${item.mediaType}-${item.id}-${item.season || 0}-${item.episode || 0}`}
                      className="group py-4 flex items-center gap-4 sm:gap-5"
                    >
                      <Link
                        to={watchPath}
                        className="relative w-14 sm:w-16 aspect-[2/3] rounded overflow-hidden bg-[#222] shrink-0"
                      >
                        {item.poster_path ? (
                          <img
                            src={tmdbImage(item.poster_path, 'w185')}
                            alt={item.title}
                            referrerPolicy="no-referrer"
                            onError={handleImageError}
                            className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-105"
                            loading="lazy"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center p-1 text-center text-[10px] text-neutral-500">
                            {item.title}
                          </div>
                        )}
                        <div className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                          <Play className="w-4 h-4 text-white fill-white" />
                        </div>
                        {item.progress_percentage !== undefined && item.progress_percentage > 0 && (
                          <div className="absolute inset-x-0 bottom-0 h-[3px] bg-black/70">
                            <div
                              className="h-full bg-[#E50914]"
                              style={{ width: `${Math.min(100, item.progress_percentage)}%` }}
                            />
                          </div>
                        )}
                      </Link>

                      <div className="flex-1 min-w-0">
                        <Link
                          to={watchPath}
                          className="text-sm sm:text-base font-medium text-white hover:text-neutral-200 transition-colors line-clamp-1"
                        >
                          {item.title}
                        </Link>
                        <p className="mt-1 text-xs text-neutral-400 flex flex-wrap items-center gap-x-2 gap-y-0.5 tabular-nums">
                          <span>{item.mediaType === 'movie' ? 'Movie' : 'Series'}</span>
                          {item.mediaType === 'tv' && (
                            <>
                              <span className="text-neutral-600" aria-hidden="true">·</span>
                              <span className="truncate max-w-[260px]">
                                S{item.season || 1} E{item.episode || 1}
                                {item.episodeTitle ? ` — ${item.episodeTitle}` : ''}
                              </span>
                            </>
                          )}
                          <span className="text-neutral-600" aria-hidden="true">·</span>
                          <span>{formatTimeAgo(itemTimestamp)}</span>
                          {item.progress !== undefined && item.progress > 0 && (
                            <>
                              <span className="text-neutral-600" aria-hidden="true">·</span>
                              <span>
                                {Math.floor(item.progress / 60)}m watched
                                {item.progress_percentage ? ` (${item.progress_percentage}%)` : ''}
                              </span>
                            </>
                          )}
                        </p>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <Link
                          to={watchPath}
                          className="hidden sm:inline-flex items-center gap-1.5 text-xs font-medium text-neutral-200 hover:text-white transition-colors whitespace-nowrap"
                        >
                          <Play className="w-3 h-3 fill-current" />
                          <span>Resume</span>
                        </Link>

                        <button
                          onClick={() => removeFromHistory(item.id, item.mediaType, item.season, item.episode)}
                          className="p-2 text-neutral-500 hover:text-red-400 transition-colors cursor-pointer"
                          aria-label="Remove from history"
                          title="Remove from history"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
          </section>
        )}

        {/* ─── Watchlist Tab ─── */}
        {activeTab === 'watchlist' && (
          <section className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <h2 className="text-lg font-[family-name:var(--font-display)] font-semibold text-white">
                  Watchlist
                </h2>
                <p className="text-sm text-neutral-400 mt-0.5">
                  Titles saved to watch later.
                </p>
              </div>

              {watchlistItems.length > 0 && (
                <button
                  onClick={handleClearWatchlist}
                  className="text-sm text-neutral-400 hover:text-red-400 transition-colors cursor-pointer self-start sm:self-auto"
                >
                  Clear watchlist
                </button>
              )}
            </div>

            {watchlistItems.length === 0 ? (
              <div className="py-20 text-center">
                <h3 className="text-base font-medium text-white">Your watchlist is empty</h3>
                <p className="text-sm text-neutral-400 max-w-sm mx-auto mt-1.5 mb-6">
                  Save any movie or series from its detail page and it will show up here.
                </p>
                <Link
                  to="/movies"
                  className="inline-flex items-center px-5 py-2.5 rounded-md bg-[#E50914] hover:bg-[#c80812] text-sm font-medium text-white transition-colors"
                >
                  Browse movies
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-x-4 sm:gap-x-5 gap-y-8">
                {watchlistItems.map((item) => {
                  const path =
                    item.media_type === 'movie' ? `/movies/${item.id}` : `/tv/${item.id}`
                  const playPath = `/watch/${item.media_type}/${item.id}`

                  return (
                    <article key={`${item.media_type}-${item.id}`} className="group">
                      <div className="relative aspect-[2/3] w-full rounded-md overflow-hidden bg-[#222]">
                        <Link to={path} className="block w-full h-full">
                          {item.poster_path ? (
                            <img
                              src={tmdbImage(item.poster_path, 'w342')}
                              alt={item.title}
                              referrerPolicy="no-referrer"
                              onError={handleImageError}
                              className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                              loading="lazy"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center p-3 text-center text-xs text-neutral-500">
                              {item.title}
                            </div>
                          )}
                        </Link>

                        <Link
                          to={playPath}
                          className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity"
                          aria-label={`Watch ${item.title}`}
                        >
                          <span className="w-11 h-11 rounded-full bg-white text-[#141414] flex items-center justify-center shadow-lg">
                            <Play className="w-4 h-4 fill-[#141414] ml-0.5" />
                          </span>
                        </Link>

                        <button
                          onClick={() => removeFromWatchlist(item.id, item.media_type)}
                          className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/70 hover:bg-[#E50914] text-white opacity-0 group-hover:opacity-100 focus-visible:opacity-100 flex items-center justify-center transition-opacity cursor-pointer"
                          aria-label="Remove from watchlist"
                          title="Remove from watchlist"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="mt-2.5">
                        <Link
                          to={path}
                          className="text-sm font-medium text-white hover:text-neutral-200 truncate block transition-colors"
                        >
                          {item.title}
                        </Link>
                        <p className="mt-0.5 text-xs text-neutral-400 tabular-nums">
                          {item.media_type === 'movie' ? 'Movie' : 'Series'}
                          <span className="mx-1.5 text-neutral-600" aria-hidden="true">·</span>
                          {item.vote_average ? item.vote_average.toFixed(1) : '—'}
                        </p>
                      </div>
                    </article>
                  )
                })}
              </div>
            )}
          </section>
        )}

        {/* ─── Favorites Tab ─── */}
        {activeTab === 'favorites' && (
          <section className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <h2 className="text-lg font-[family-name:var(--font-display)] font-semibold text-white">
                  Favorites
                </h2>
                <p className="text-sm text-neutral-400 mt-0.5">
                  Movies and series you&apos;ve marked as favorites.
                </p>
              </div>

              {favoritesItems.length > 0 && (
                <button
                  onClick={handleClearFavorites}
                  className="text-sm text-neutral-400 hover:text-red-400 transition-colors cursor-pointer self-start sm:self-auto"
                >
                  Clear favorites
                </button>
              )}
            </div>

            {favoritesItems.length === 0 ? (
              <div className="py-20 text-center">
                <h3 className="text-base font-medium text-white">No favorites yet</h3>
                <p className="text-sm text-neutral-400 max-w-sm mx-auto mt-1.5 mb-6">
                  Tap the heart on any movie or series detail page to keep your all-time favorites here.
                </p>
                <Link
                  to="/trending"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-[#E50914] hover:bg-[#c80812] text-sm font-medium text-white transition-colors"
                >
                  <Play className="w-3.5 h-3.5 fill-white" />
                  <span>Browse trending</span>
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-x-4 sm:gap-x-5 gap-y-8">
                {favoritesItems.map((item) => {
                  const path =
                    item.media_type === 'movie' ? `/movies/${item.id}` : `/tv/${item.id}`
                  const playPath = `/watch/${item.media_type}/${item.id}`

                  return (
                    <article key={`${item.media_type}-${item.id}`} className="group">
                      <div className="relative aspect-[2/3] w-full rounded-md overflow-hidden bg-[#222]">
                        <Link to={path} className="block w-full h-full">
                          {item.poster_path ? (
                            <img
                              src={tmdbImage(item.poster_path, 'w342')}
                              alt={item.title}
                              referrerPolicy="no-referrer"
                              onError={handleImageError}
                              className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                              loading="lazy"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center p-3 text-center text-xs text-neutral-500">
                              {item.title}
                            </div>
                          )}
                        </Link>

                        <Link
                          to={playPath}
                          className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity"
                          aria-label={`Watch ${item.title}`}
                        >
                          <span className="w-11 h-11 rounded-full bg-white text-[#141414] flex items-center justify-center shadow-lg">
                            <Play className="w-4 h-4 fill-[#141414] ml-0.5" />
                          </span>
                        </Link>

                        <button
                          onClick={() => removeFromFavorites(item.id, item.media_type)}
                          className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/70 hover:bg-[#E50914] text-white opacity-0 group-hover:opacity-100 focus-visible:opacity-100 flex items-center justify-center transition-opacity cursor-pointer"
                          aria-label="Remove from favorites"
                          title="Remove from favorites"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="mt-2.5">
                        <Link
                          to={path}
                          className="text-sm font-medium text-white hover:text-neutral-200 truncate block transition-colors"
                        >
                          {item.title}
                        </Link>
                        <p className="mt-0.5 text-xs text-neutral-400 tabular-nums">
                          {item.media_type === 'movie' ? 'Movie' : 'Series'}
                          <span className="mx-1.5 text-neutral-600" aria-hidden="true">·</span>
                          {item.vote_average ? item.vote_average.toFixed(1) : '—'}
                        </p>
                      </div>
                    </article>
                  )
                })}
              </div>
            )}
          </section>
        )}

        {/* ─── Playlists Tab ─── */}
        {activeTab === 'playlists' && (
          <section className="space-y-8">
            <div>
              <h2 className="text-lg font-[family-name:var(--font-display)] font-semibold text-white">
                Playlists
              </h2>
              <p className="text-sm text-neutral-400 mt-0.5">
                Custom collections you&apos;ve put together.
              </p>
            </div>

            {playlists.length === 0 ? (
              <div className="py-20 text-center">
                <h3 className="text-base font-medium text-white">No playlists yet</h3>
                <p className="text-sm text-neutral-400 max-w-sm mx-auto mt-1.5 mb-6">
                  While watching any title, add it to a new playlist like &ldquo;Weekend Rewatches&rdquo; or &ldquo;Anime Classics&rdquo;.
                </p>
                <Link
                  to="/trending"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-[#E50914] hover:bg-[#c80812] text-sm font-medium text-white transition-colors"
                >
                  <Play className="w-3.5 h-3.5 fill-white" />
                  <span>Browse trending</span>
                </Link>
              </div>
            ) : (
              <div className="divide-y divide-white/[0.08]">
                {playlists.map((pl) => (
                  <div key={pl.id} className="py-8 first:pt-0 space-y-5">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <h3 className="text-base font-[family-name:var(--font-display)] font-semibold text-white">
                          {pl.title}
                          <span className="ml-2 text-xs font-normal text-neutral-500 tabular-nums">
                            {pl.items?.length || 0} {pl.items?.length === 1 ? 'title' : 'titles'}
                          </span>
                        </h3>
                        {pl.description && (
                          <p className="text-sm text-neutral-400 mt-1">{pl.description}</p>
                        )}
                      </div>

                      <button
                        onClick={async () => {
                          if (window.confirm(`Delete playlist "${pl.title}"?`)) {
                            await deleteCustomPlaylist(pl.id)
                            setPlaylists((prev) => prev.filter((p) => p.id !== pl.id))
                          }
                        }}
                        className="text-xs text-neutral-400 hover:text-red-400 inline-flex items-center gap-1.5 py-1 transition-colors cursor-pointer shrink-0"
                        title="Delete playlist"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </button>
                    </div>

                    {!pl.items || pl.items.length === 0 ? (
                      <p className="text-sm text-neutral-500">
                        This playlist is empty. Add titles while watching.
                      </p>
                    ) : (
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6 gap-4">
                        {pl.items.map((item) => (
                          <div
                            key={`${item.media_type}-${item.media_id}`}
                            className="group relative rounded-md overflow-hidden bg-[#222] aspect-[2/3]"
                          >
                            <Link to={`/watch/${item.media_type}/${item.media_id}`} className="block w-full h-full">
                              {item.poster_path ? (
                                <img
                                  src={tmdbImage(item.poster_path, 'w185')}
                                  alt={item.title}
                                  referrerPolicy="no-referrer"
                                  onError={handleImageError}
                                  className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                                  loading="lazy"
                                />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center p-2 text-center text-xs text-neutral-500">
                                  {item.title}
                                </div>
                              )}
                              <div className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                                <Play className="w-5 h-5 text-white fill-white" />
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
                              className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-black/70 hover:bg-[#E50914] text-white opacity-0 group-hover:opacity-100 focus-visible:opacity-100 flex items-center justify-center transition-opacity cursor-pointer"
                              title="Remove from playlist"
                              aria-label="Remove from playlist"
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

      {/* ─── Edit Profile / Banner Modal ─── */}
      {editModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-profile-modal-title"
            className="w-full max-w-md rounded-xl bg-[#1c1c1c] border border-white/10 shadow-2xl p-6 space-y-5"
          >
            <div className="flex items-center justify-between">
              <h3
                id="edit-profile-modal-title"
                className="text-lg font-[family-name:var(--font-display)] font-semibold text-white"
              >
                {modalMode === 'avatar' ? 'Edit profile' : 'Change banner'}
              </h3>
              <button
                onClick={() => setEditModalOpen(false)}
                className="text-neutral-400 hover:text-white p-1 transition-colors cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {modalMode === 'avatar' && (
              <div>
                <label className="block text-xs font-medium text-neutral-300 mb-1.5">
                  Display name
                </label>
                <input
                  type="text"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  placeholder="Your display name"
                  className="w-full h-10 px-3.5 rounded-md bg-[#262626] border border-white/10 text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-white/40 transition-colors"
                />
              </div>
            )}

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-medium text-neutral-300">
                  Upload image or video
                </label>
                <span className="text-xs text-neutral-500">Up to 50 MB</span>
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
                className="w-full h-10 px-4 rounded-md bg-[#262626] hover:bg-[#303030] border border-white/10 text-sm text-white flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Camera className="w-4 h-4 text-neutral-400" />
                <span>Choose file</span>
              </button>
              <p className="text-xs text-neutral-500 mt-1.5">
                JPG, PNG, GIF, WebP, AVIF, MP4, WebM, MOV, or OGG. If backup storage is used: images/GIFs up to 10 MB, videos up to 25 MB.
              </p>
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-300 mb-1.5">
                Or paste a direct URL
              </label>
              <input
                type="url"
                value={imageUrlInput}
                onChange={(e) => setImageUrlInput(e.target.value)}
                placeholder="https://example.com/media.png"
                className="w-full h-10 px-3.5 rounded-md bg-[#262626] border border-white/10 text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-white/40 transition-colors"
              />
            </div>

            {imageUrlInput && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-neutral-400">
                  <span>Preview</span>
                  {(isVideoMedia(imageUrlInput) || selectedFile?.type.startsWith('video/')) && (
                    <span>Looping video</span>
                  )}
                </div>
                <div
                  className={`overflow-hidden bg-black/50 flex items-center justify-center ${
                    modalMode === 'avatar'
                      ? 'w-20 h-20 rounded-full mx-auto'
                      : 'w-full h-28 rounded-md'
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
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        ;(e.target as HTMLImageElement).src = '/images/cineverse-icon.png'
                      }}
                    />
                  )}
                </div>
              </div>
            )}

            <div className="flex items-center justify-between gap-3 pt-4 border-t border-white/[0.08]">
              <button
                type="button"
                disabled={isSaving}
                onClick={handleRemoveCustomImage}
                className="text-sm text-neutral-400 hover:text-red-400 transition-colors disabled:opacity-50 cursor-pointer"
              >
                Reset to default
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => setEditModalOpen(false)}
                  className="h-9 px-4 rounded-md bg-white/[0.06] hover:bg-white/[0.12] text-sm text-neutral-200 font-medium transition-colors disabled:opacity-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={handleSaveProfileChanges}
                  className="h-9 px-4 rounded-md bg-[#E50914] hover:bg-[#c80812] text-sm text-white font-medium inline-flex items-center gap-1.5 transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {isSaving ? (
                    <>
                      <span className="w-3.5 h-3.5 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                      <span>Saving</span>
                    </>
                  ) : (
                    <span>Save changes</span>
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
