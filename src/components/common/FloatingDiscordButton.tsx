import { useState } from 'react'
import { motion } from 'framer-motion'
import DiscordIcon from '@/components/common/DiscordIcon'

const DISCORD_INVITE_URL = 'https://discord.gg/NpPEmdKpaB'

/**
 * Floating Discord button pinned to the bottom-right corner.
 * Designed with smooth spring physics, subtle ambient glow, and no popup hover text.
 * Positioned to accommodate mobile bottom navigation dock.
 */
export default function FloatingDiscordButton() {
  const [isHovered, setIsHovered] = useState(false)

  return (
    <div className="fixed bottom-20 lg:bottom-6 right-4 sm:right-6 z-40 select-none">
      <motion.a
        href={DISCORD_INVITE_URL}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Discord"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        whileHover={{ scale: 1.12, y: -2 }}
        whileTap={{ scale: 0.92 }}
        transition={{ type: 'spring', stiffness: 400, damping: 22 }}
        className="group relative flex items-center justify-center w-12 h-12 rounded-full bg-[#5865F2] hover:bg-[#4752C4] text-white shadow-[0_6px_20px_rgba(88,101,242,0.45)] hover:shadow-[0_10px_28px_rgba(88,101,242,0.65)] ring-1 ring-white/20 transition-colors focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-[#141414] cursor-pointer"
      >
        {/* Ambient gentle breathing glow behind the button */}
        <span className="absolute -inset-0.5 rounded-full bg-gradient-to-r from-[#5865F2] to-[#7289DA] opacity-35 blur-sm group-hover:opacity-75 transition duration-300" />

        {/* Discord Icon with subtle rotational wiggle on hover */}
        <motion.div
          animate={{
            rotate: isHovered ? [0, -8, 8, 0] : 0,
          }}
          transition={{ duration: 0.45, ease: 'easeInOut' }}
          className="relative z-10"
        >
          <DiscordIcon className="w-6 h-6 text-white drop-shadow-sm" />
        </motion.div>

        {/* Small online indicator badge on the button rim */}
        <span className="absolute bottom-0 right-0 w-3 h-3 bg-emerald-500 border-2 border-[#141414] rounded-full z-20 shadow-sm" />
      </motion.a>
    </div>
  )
}
