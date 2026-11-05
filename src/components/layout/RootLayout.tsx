import { Outlet } from 'react-router-dom'
import Navbar from '@/components/navigation/Navbar'
import Dock from '@/components/navigation/Dock'
import Footer from '@/components/layout/Footer'
import SnowfallCanvas from '@/components/common/SnowfallCanvas'

/**
 * Root layout shell shared by all routes.
 * Standard top header navbar with full-width content.
 * Mobile/tablet bottom dock for quick navigation.
 */
export default function RootLayout() {
  return (
    <div className="min-h-screen bg-[#141414] text-white flex flex-col relative">
      {/* Ambient Snowfall Layer (Active during Christmas Mode) */}
      <SnowfallCanvas />

      {/* Fixed Top Header Navbar */}
      <Navbar />

      {/* Main Content Area */}
      <main className="flex-1 w-full min-w-0 relative z-10">
        <Outlet />
      </main>

      {/* Footer */}
      <Footer />

      {/* Mobile/Tablet Bottom Dock */}
      <Dock />
    </div>
  )
}
