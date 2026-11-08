// ──────────────────────────────────────────────────────────────
// Media Storage Helper (IndexedDB for High-Quality Animated Media)
// Stores high-resolution banners, live video loops (MP4/WebM),
// and heavy animated GIFs (>5MB up to 50MB) safely in client storage.
// ──────────────────────────────────────────────────────────────

const DB_NAME = 'cineverse_media_store'
const DB_VERSION = 1
const STORE_NAME = 'media_blobs'

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      reject(new Error('IndexedDB not supported'))
      return
    }

    const request = window.indexedDB.open(DB_NAME, DB_VERSION)

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME)
      }
    }

    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

/** Save a high-quality media string (data URL or blob) by key. */
export async function saveMediaItem(key: string, dataUrl: string): Promise<void> {
  try {
    const db = await openDB()
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite')
      const store = tx.objectStore(STORE_NAME)
      const req = store.put(dataUrl, key)
      req.onsuccess = () => resolve()
      req.onerror = () => reject(req.error)
    })
  } catch (err) {
    console.warn('IndexedDB save failed, falling back:', err)
  }
}

/** Retrieve a high-quality media string by key. */
export async function getMediaItem(key: string): Promise<string | null> {
  try {
    const db = await openDB()
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly')
      const store = tx.objectStore(STORE_NAME)
      const req = store.get(key)
      req.onsuccess = () => resolve(req.result || null)
      req.onerror = () => reject(req.error)
    })
  } catch {
    return null
  }
}

/** Delete a high-quality media item by key. */
export async function deleteMediaItem(key: string): Promise<void> {
  try {
    const db = await openDB()
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite')
      const store = tx.objectStore(STORE_NAME)
      const req = store.delete(key)
      req.onsuccess = () => resolve()
      req.onerror = () => reject(req.error)
    })
  } catch {
    // Ignore error
  }
}

/** Helper to check whether a media URL or data string represents a video format */
export function isVideoMedia(url?: string | null): boolean {
  if (!url) return false
  const lower = url.trim().toLowerCase()
  return (
    lower.startsWith('data:video/') ||
    (lower.startsWith('blob:') && (lower.includes('video') || lower.includes('.mp4') || lower.includes('.webm'))) ||
    /\.(mp4|webm|mov|ogg|m4v)(\?.*)?$/i.test(lower) ||
    lower.includes('.mp4') ||
    lower.includes('.webm') ||
    lower.includes('.mov') ||
    lower.includes('.ogg') ||
    lower.includes('.m4v') ||
    lower.includes('video/mp4') ||
    lower.includes('video/webm')
  )
}

/** Helper to check whether a media URL or data string represents an animated image (GIF, animated WebP) or video */
export function isAnimatedMedia(url?: string | null): boolean {
  if (!url) return false
  const lower = url.trim().toLowerCase()
  return (
    lower.startsWith('data:image/gif') ||
    lower.startsWith('data:image/webp') ||
    /\.(gif|webp)(\?.*)?$/i.test(lower) ||
    lower.includes('.gif') ||
    lower.includes('.webp') ||
    isVideoMedia(url)
  )
}
