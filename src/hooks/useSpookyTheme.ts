import { useSyncExternalStore, useEffect } from 'react'

let spookyState: boolean = (() => {
  try {
    return localStorage.getItem('hw-on') !== '0'
  } catch {
    return true
  }
})()

// Ensure initial body class reflects stored state
if (typeof document !== 'undefined') {
  document.body.classList.toggle('hw-off', !spookyState)
}

const listeners = new Set<() => void>()

function subscribe(callback: () => void) {
  listeners.add(callback)
  return () => {
    listeners.delete(callback)
  }
}

function getSnapshot() {
  return spookyState
}

function getServerSnapshot() {
  return true
}

export function toggleSpookyTheme() {
  spookyState = !spookyState
  try {
    localStorage.setItem('hw-on', spookyState ? '1' : '0')
  } catch {}
  if (typeof document !== 'undefined') {
    document.body.classList.toggle('hw-off', !spookyState)
  }
  listeners.forEach((listener) => listener())
}

export function useSpookyTheme() {
  const isSpooky = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)

  useEffect(() => {
    document.body.classList.toggle('hw-off', !isSpooky)
  }, [isSpooky])

  return { isSpooky, toggleSpooky: toggleSpookyTheme }
}

export default useSpookyTheme
