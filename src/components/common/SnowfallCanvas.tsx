import { useEffect, useRef } from 'react'
import useChristmasTheme from '@/hooks/useChristmasTheme'

interface Snowflake {
  x: number
  y: number
  radius: number
  speedY: number
  speedX: number
  swaySpeed: number
  swayOffset: number
  opacity: number
}

/**
 * Lightweight, high-performance HTML5 Canvas Snowfall.
 * Renders delicate, floating snowflakes with subtle lateral sway.
 * Completely passive and non-blocking (`pointer-events-none`).
 */
export default function SnowfallCanvas() {
  const { isChristmas } = useChristmasTheme()
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    if (!isChristmas) return

    // Check prefers-reduced-motion
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return
    }

    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d', { alpha: true })
    if (!ctx) return

    let animationFrameId: number
    let width = (canvas.width = window.innerWidth)
    let height = (canvas.height = window.innerHeight)

    const handleResize = () => {
      if (!canvas) return
      width = canvas.width = window.innerWidth
      height = canvas.height = window.innerHeight
    }

    window.addEventListener('resize', handleResize, { passive: true })

    // Generate balanced number of snowflakes
    const flakeCount = Math.min(50, Math.floor(width / 30))
    const flakes: Snowflake[] = Array.from({ length: flakeCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      radius: Math.random() * 2 + 1, // 1px to 3px
      speedY: Math.random() * 0.7 + 0.35, // Soft floating downward speed
      speedX: (Math.random() - 0.5) * 0.3,
      swaySpeed: Math.random() * 0.02 + 0.005,
      swayOffset: Math.random() * Math.PI * 2,
      opacity: Math.random() * 0.45 + 0.25, // Soft translucent white
    }))

    const mousePos = { x: width / 2 }
    const handleMouseMove = (e: MouseEvent) => {
      mousePos.x = e.clientX
    }
    window.addEventListener('mousemove', handleMouseMove, { passive: true })

    let isVisible = !document.hidden
    const handleVisibilityChange = () => {
      isVisible = !document.hidden
      if (isVisible) {
        animationFrameId = requestAnimationFrame(render)
      } else {
        cancelAnimationFrame(animationFrameId)
      }
    }
    document.addEventListener('visibilitychange', handleVisibilityChange)

    const render = () => {
      if (!isVisible) return

      ctx.clearRect(0, 0, width, height)

      // Slight breeze influenced by mouse position relative to center
      const breeze = (mousePos.x - width / 2) * 0.0003

      ctx.shadowColor = 'rgba(255, 255, 255, 0.35)'

      for (let i = 0; i < flakes.length; i++) {
        const flake = flakes[i]
        flake.swayOffset += flake.swaySpeed
        flake.y += flake.speedY
        flake.x += Math.sin(flake.swayOffset) * 0.4 + breeze + flake.speedX

        // Reset if drifted past bottom or sides
        if (flake.y > height + 5) {
          flake.y = -5
          flake.x = Math.random() * width
        }
        if (flake.x > width + 5) {
          flake.x = -5
        } else if (flake.x < -5) {
          flake.x = width + 5
        }

        ctx.beginPath()
        ctx.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2)
        ctx.fillStyle = `rgba(255, 255, 255, ${flake.opacity})`
        ctx.shadowBlur = flake.radius > 2 ? 2 : 0
        ctx.fill()
      }

      animationFrameId = requestAnimationFrame(render)
    }

    animationFrameId = requestAnimationFrame(render)

    return () => {
      cancelAnimationFrame(animationFrameId)
      window.removeEventListener('resize', handleResize)
      window.removeEventListener('mousemove', handleMouseMove)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [isChristmas])

  if (!isChristmas) return null

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 pointer-events-none z-0 w-full h-full"
      aria-hidden="true"
    />
  )
}
