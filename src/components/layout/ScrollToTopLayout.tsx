import { useLayoutEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'

/**
 * Automatically scrolls the window back to the top whenever the route pathname changes.
 * Wraps every route (including /auth and /login) so navigating from scrolled pages always
 * starts cleanly at the top.
 */
export default function ScrollToTopLayout() {
  const { pathname, hash } = useLocation()

  useLayoutEffect(() => {
    if (hash) return
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior })
    document.documentElement.scrollTop = 0
    document.body.scrollTop = 0
  }, [pathname, hash])

  return <Outlet />
}
