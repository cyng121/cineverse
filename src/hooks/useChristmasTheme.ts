import { useSyncExternalStore, useEffect } from 'react'

const STORAGE_KEY = 'cineverse_christmas_mode'
const THEME_EVENT = 'cineverse:christmas-mode-updated'

let isChristmasState: boolean = (() => {
  if (typeof window === 'undefined') return true
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved !== null) {
      return saved === '1'
    }
    // Default to enabled
    return true
  } catch {
    return true
  }
})()

const listeners = new Set<() => void>()

function subscribe(callback: () => void) {
  listeners.add(callback)
  const handleStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) {
      isChristmasState = e.newValue === '1'
      listeners.forEach((l) => l())
    }
  }
  const handleCustom = () => {
    listeners.forEach((l) => l())
  }
  window.addEventListener('storage', handleStorage)
  window.addEventListener(THEME_EVENT, handleCustom)

  return () => {
    listeners.delete(callback)
    window.removeEventListener('storage', handleStorage)
    window.removeEventListener(THEME_EVENT, handleCustom)
  }
}

function getSnapshot() {
  return isChristmasState
}

function getServerSnapshot() {
  return true
}

export function toggleChristmasTheme() {
  isChristmasState = !isChristmasState
  try {
    localStorage.setItem(STORAGE_KEY, isChristmasState ? '1' : '0')
  } catch {
    // Ignore storage errors
  }
  window.dispatchEvent(new CustomEvent(THEME_EVENT))
  listeners.forEach((l) => l())
}

export function triggerNewYearFireworkBurst() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('cineverse:firework-burst'))
  }
}

export function useChristmasTheme() {
  const isChristmas = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.body.classList.toggle('christmas-theme-active', isChristmas)
    }
  }, [isChristmas])

  return {
    isChristmas,
    toggleChristmas: toggleChristmasTheme,
    triggerFireworkBurst: triggerNewYearFireworkBurst,
  }
}

export default useChristmasTheme
