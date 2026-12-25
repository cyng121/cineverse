import { useEffect, useRef } from 'react'

interface FireworkSpark {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  maxLife: number
  size: number
  color: string
  trail: Array<{ x: number; y: number }>
}

interface Rocket {
  x: number
  y: number
  vy: number
  targetY: number
  color: string
  trail: Array<{ x: number; y: number }>
}

const PALETTE = ['#FDE68A', '#F5C451', '#FEF3C7', '#FBBF24', '#F8FAFC', '#F87171']

/**
 * On-demand HTML5 Canvas firework burst overlay.
 * Leaves the original Christmas snowfall completely untouched and only animates
 * when the user triggers a New Year burst from the footer countdown.
 */
export default function NewYearCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d', { alpha: true })
    if (!ctx) return

    let animationFrameId = 0
    let isAnimating = false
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

    const sparks: FireworkSpark[] = []
    const rockets: Rocket[] = []

    const explode = (x: number, y: number, primaryColor: string) => {
      const count = 34 + Math.floor(Math.random() * 16)
      const secondaryColor = Math.random() > 0.4 ? '#FEF3C7' : PALETTE[Math.floor(Math.random() * PALETTE.length)]

      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.16
        const speed = 1.2 + Math.random() * 2.6
        sparks.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0,
          maxLife: 56 + Math.random() * 34,
          size: Math.random() * 1.5 + 0.9,
          color: i % 3 === 0 ? secondaryColor : primaryColor,
          trail: [],
        })
      }
    }

    const launchRocket = (customX: number, customTargetY: number) => {
      rockets.push({
        x: customX,
        y: height * 0.88,
        vy: -(6.2 + Math.random() * 2.2),
        targetY: customTargetY,
        color: PALETTE[Math.floor(Math.random() * PALETTE.length)],
        trail: [],
      })
    }

    const render = () => {
      ctx.clearRect(0, 0, width, height)

      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i]
        r.trail.push({ x: r.x, y: r.y })
        if (r.trail.length > 8) r.trail.shift()

        r.y += r.vy
        r.vy *= 0.985

        for (let t = 0; t < r.trail.length; t++) {
          const point = r.trail[t]
          ctx.globalAlpha = (t / r.trail.length) * 0.5
          ctx.fillStyle = '#FDE68A'
          ctx.beginPath()
          ctx.arc(point.x, point.y, 1.3, 0, Math.PI * 2)
          ctx.fill()
        }

        ctx.globalAlpha = 0.9
        ctx.fillStyle = '#FEF3C7'
        ctx.beginPath()
        ctx.arc(r.x, r.y, 2, 0, Math.PI * 2)
        ctx.fill()

        if (r.y <= r.targetY || r.vy > -1.2) {
          explode(r.x, r.y, r.color)
          rockets.splice(i, 1)
        }
      }

      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i]
        s.trail.push({ x: s.x, y: s.y })
        if (s.trail.length > 5) s.trail.shift()

        s.x += s.vx
        s.y += s.vy
        s.vx *= 0.968
        s.vy = s.vy * 0.968 + 0.032
        s.life += 1

        const progress = s.life / s.maxLife
        if (progress >= 1) {
          sparks.splice(i, 1)
          continue
        }

        const alpha = (1 - progress) * (1 - progress) * 0.85
        if (s.trail.length > 1) {
          ctx.strokeStyle = s.color
          ctx.lineWidth = s.size * 0.75
          ctx.lineCap = 'round'
          ctx.globalAlpha = alpha * 0.65
          ctx.beginPath()
          ctx.moveTo(s.trail[0].x, s.trail[0].y)
          for (let t = 1; t < s.trail.length; t++) {
            ctx.lineTo(s.trail[t].x, s.trail[t].y)
          }
          ctx.stroke()
        }

        ctx.globalAlpha = alpha
        ctx.fillStyle = s.color
        ctx.beginPath()
        ctx.arc(s.x, s.y, s.size * (1 - progress * 0.35), 0, Math.PI * 2)
        ctx.fill()
      }

      ctx.globalAlpha = 1

      if (rockets.length > 0 || sparks.length > 0) {
        animationFrameId = requestAnimationFrame(render)
      } else {
        isAnimating = false
        ctx.clearRect(0, 0, width, height)
      }
    }

    const startLoop = () => {
      if (!isAnimating) {
        isAnimating = true
        animationFrameId = requestAnimationFrame(render)
      }
    }

    const pendingTimeouts: number[] = []
    const handleBurst = () => {
      const positions = [0.22, 0.5, 0.78]
      positions.forEach((ratio, idx) => {
        const timeoutId = window.setTimeout(() => {
          launchRocket(width * (ratio + (Math.random() - 0.5) * 0.08), height * (0.16 + Math.random() * 0.22))
          startLoop()
        }, idx * 220)
        pendingTimeouts.push(timeoutId)
      })
    }

    window.addEventListener('cineverse:firework-burst', handleBurst)

    return () => {
      cancelAnimationFrame(animationFrameId)
      pendingTimeouts.forEach((id) => window.clearTimeout(id))
      window.removeEventListener('resize', resize)
      window.removeEventListener('cineverse:firework-burst', handleBurst)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 pointer-events-none z-[61] w-full h-full"
      aria-hidden="true"
    />
  )
}
