import { useState } from 'react'

interface EmbedVideoPlayerProps {
  embedUrl: string
  title: string
  onAutoFailover?: () => void
  reloadKey?: number
}

/**
 * Pure, single VidRift embed video player.
 * Contained in a standard 16:9 container with subtle bottom fade effect.
 * Strictly ZERO overlays over the video.
 */
export default function EmbedVideoPlayer({
  embedUrl,
  title,
  reloadKey = 0,
}: EmbedVideoPlayerProps) {
  const [isLoading, setIsLoading] = useState(true)

  return (
    <div className="relative z-20 w-full aspect-video rounded-2xl overflow-hidden bg-black border border-white/10 shadow-2xl">
      {/* Background loading spinner (only while iframe is connecting) */}
      {isLoading && (
        <div className="absolute inset-0 z-10 bg-black flex flex-col items-center justify-center gap-3 pointer-events-none">
          <div className="w-12 h-12 rounded-full border-3 border-white/10 border-t-[#E50914] animate-spin" />
          <p className="text-xs text-white/60 font-medium">Loading player...</p>
        </div>
      )}

      {/* Pure VidRift Embed Iframe — ZERO overlays on top */}
      <iframe
        key={`${embedUrl}-${reloadKey}`}
        src={embedUrl}
        title={title}
        className="w-full h-full border-0 absolute inset-0 bg-black"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
        allowFullScreen
        onLoad={() => setIsLoading(false)}
      />

      {/* Cinematic bottom fade effect softly dissolving player into page background */}
      <div className="absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-black/80 via-black/20 to-transparent pointer-events-none z-10" />
    </div>
  )
}
