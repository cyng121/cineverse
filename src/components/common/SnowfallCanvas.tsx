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
  swayAmp: number
  opacity: number
  rotation: number
  rotationSpeed: number
  layer: 0 | 1 | 2 // 0: distant dust, 1: mid glowing flake, 2: foreground crystal star
}

function drawCrystal(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  rotation: number,
  opacity: number,
) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(rotation)
  ctx.strokeStyle = `rgba(240, 249, 255, ${opacity})`
  ctx.lineWidth = Math.max(0.9, r * 0.22)
  ctx.lineCap = 'round'

  for (let arm = 0; arm < 6; arm++) {
    ctx.rotate(Math.PI / 3)
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.lineTo(0, -r)
    // Tiny side barbs
    const barbY = -r * 0.62
    const barbLen = r * 0.34
    ctx.moveTo(0, barbY)
    ctx.lineTo(-barbLen, barbY - barbLen * 0.65)
    ctx.moveTo(0, barbY)
    ctx.lineTo(barbLen, barbY - barbLen * 0.65)
    ctx.stroke()
  }

  ctx.restore()
}

/**
 * Crisp, layered HTML5 Canvas Snowfall overlaid gently above the viewport.
 * Renders distant snow dust, soft glowing mid flakes, and occasional rotating
 * 6-point crystalline snowflakes. Completely passive (`pointer-events-none`).
 */
export default function SnowfallCanvas() {
  const { isChristmas } = useChristmasTheme()
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    if (!isChristmas) return

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return
    }

    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d', { alpha: true })
    if (!ctx) return

    let animationFrameId = 0
    let width = window.innerWidth
    let height = window.innerHeight
    let dpr = Math.min(window.devicePixelRatio || 1, 2)

    const resize = () => {
      width = window.innerWidth
      height = window.innerHeight
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    resize()
    window.addEventListener('resize', resize, { passive: true })

    // Minimal, calm snowfall density across desktop & mobile
    const flakeCount = Math.min(28, Math.max(14, Math.floor(width / 55)))
    const flakes: Snowflake[] = Array.from({ length: flakeCount }, (_, idx) => {
      const roll = idx / flakeCount
      const layer: 0 | 1 | 2 = roll < 0.62 ? 0 : roll < 0.9 ? 1 : 2

      if (layer === 0) {
        return {
          x: Math.random() * width,
          y: Math.random() * height,
          radius: Math.random() * 0.9 + 0.6,
          speedY: Math.random() * 0.35 + 0.2,
          speedX: (Math.random() - 0.5) * 0.16,
          swaySpeed: Math.random() * 0.012 + 0.004,
          swayOffset: Math.random() * Math.PI * 2,
          swayAmp: Math.random() * 0.2 + 0.1,
          opacity: Math.random() * 0.22 + 0.16,
          rotation: 0,
          rotationSpeed: 0,
          layer,
        }
      }

      if (layer === 1) {
        return {
          x: Math.random() * width,
          y: Math.random() * height,
          radius: Math.random() * 1.2 + 1.3,
          speedY: Math.random() * 0.55 + 0.32,
          speedX: (Math.random() - 0.5) * 0.22,
          swaySpeed: Math.random() * 0.016 + 0.006,
          swayOffset: Math.random() * Math.PI * 2,
          swayAmp: Math.random() * 0.32 + 0.16,
          opacity: Math.random() * 0.25 + 0.26,
          rotation: 0,
          rotationSpeed: 0,
          layer,
        }
      }

      return {
        x: Math.random() * width,
        y: Math.random() * height,
        radius: Math.random() * 1.6 + 3.2,
        speedY: Math.random() * 0.65 + 0.42,
        speedX: (Math.random() - 0.5) * 0.25,
        swaySpeed: Math.random() * 0.014 + 0.006,
        swayOffset: Math.random() * Math.PI * 2,
        swayAmp: Math.random() * 0.42 + 0.25,
        opacity: Math.random() * 0.22 + 0.3,
        rotation: Math.random() * Math.PI * 2,
        rotationSpeed: (Math.random() - 0.5) * 0.018,
        layer,
      }
    })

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

      // Gentle breeze influenced by cursor offset from center
      const breeze = (mousePos.x - width / 2) * 0.00055

      for (let i = 0; i < flakes.length; i++) {
        const flake = flakes[i]
        flake.swayOffset += flake.swaySpeed
        flake.y += flake.speedY
        flake.x += Math.sin(flake.swayOffset) * flake.swayAmp + breeze * (flake.layer + 1) + flake.speedX
        flake.rotation += flake.rotationSpeed

        if (flake.y > height + 10) {
          flake.y = -10
          flake.x = Math.random() * width
        }
        if (flake.x > width + 12) {
          flake.x = -12
        } else if (flake.x < -12) {
          flake.x = width + 12
        }

        if (flake.layer === 2) {
          ctx.shadowBlur = 4
          ctx.shadowColor = 'rgba(186, 230, 253, 0.55)'
          drawCrystal(ctx, flake.x, flake.y, flake.radius, flake.rotation, flake.opacity)
        } else {
          ctx.shadowBlur = flake.layer === 1 ? 5 : 0
          ctx.shadowColor = 'rgba(224, 242, 254, 0.55)'
          ctx.beginPath()
          ctx.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2)
          ctx.fillStyle = `rgba(248, 250, 252, ${flake.opacity})`
          ctx.fill()
        }
      }

      ctx.shadowBlur = 0
      animationFrameId = requestAnimationFrame(render)
    }

    animationFrameId = requestAnimationFrame(render)

    return () => {
      cancelAnimationFrame(animationFrameId)
      window.removeEventListener('resize', resize)
      window.removeEventListener('mousemove', handleMouseMove)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [isChristmas])

  if (!isChristmas) return null

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 pointer-events-none z-[60] w-full h-full"
      aria-hidden="true"
    />
  )
}
