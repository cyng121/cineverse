import { useEffect } from 'react'
import { Outlet, useNavigate, useLocation } from 'react-router-dom'
import Navbar from '@/components/navigation/Navbar'
import Dock from '@/components/navigation/Dock'
import Footer from '@/components/layout/Footer'
import SnowfallCanvas from '@/components/common/SnowfallCanvas'
import NewYearCanvas from '@/components/common/NewYearCanvas'
import FloatingSocialButtons from '@/components/common/FloatingSocialButtons'
import PresenceTracker from '@/components/common/PresenceTracker'

/**
 * Root layout shell shared by all routes.
 * Standard top header navbar with full-width content.
 * Mobile/tablet bottom dock for quick navigation.
 */
export default function RootLayout() {
  const navigate = useNavigate()
  const location = useLocation()

  // Catch any auth error or token callbacks that land on the root or other pages
  useEffect(() => {
    if (typeof window === 'undefined') return

    // If redirected to home or another page with an OAuth callback (code, tokens, or error), forward cleanly to /auth
    if (
      location.pathname !== '/auth' &&
      (location.search.includes('code=') ||
        location.search.includes('error=') ||
        location.search.includes('error_description=') ||
        location.search.includes('error_code=') ||
        location.hash.includes('access_token=') ||
        location.hash.includes('error='))
    ) {
      navigate(`/auth${location.search}${location.hash}`, { replace: true })
    }
  }, [location, navigate])
  return (
    <div className="min-h-screen bg-[#141414] text-white flex flex-col relative">
      {/* Ambient Seasonal Layers (Active during Christmas or New Year Mode) */}
      <SnowfallCanvas />
      <NewYearCanvas />

      {/* Fixed Top Header Navbar */}
      <Navbar />

      {/* Main Content Area */}
      <main className="flex-1 w-full min-w-0 relative z-10">
        <Outlet />
      </main>

      {/* Footer */}
      <Footer />

      {/* Floating Telegram + Discord Action Buttons */}
      <FloatingSocialButtons />

      {/* Mobile/Tablet Bottom Dock */}
      <Dock />

      {/* Invisible anonymous heartbeat for the bot's private live count */}
      <PresenceTracker />
    </div>
  )
}
