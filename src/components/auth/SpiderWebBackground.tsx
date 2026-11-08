import { useMemo } from 'react'

interface SpiderWebBackgroundProps {
  className?: string
  centerX?: number
  centerY?: number
}

/**
 * Realistic procedural Spider Web SVG background matching reference design.
 * Features 20 radial spokes and 14 concentric catenary-curved web rings with smooth edge fade.
 */
export default function SpiderWebBackground({
  className = '',
  centerX = 500,
  centerY = 460,
}: SpiderWebBackgroundProps) {
  const { spokes, webPaths } = useMemo(() => {
    const numSpokes = 22
    const numRings = 14
    const maxRadius = 780
    const spokeAngles: number[] = []

    // Radial spokes
    const spokeLines: { x1: number; y1: number; x2: number; y2: number }[] = []
    for (let i = 0; i < numSpokes; i++) {
      // Add slight organic asymmetry to spoke angles
      const jitter = ((i * 7) % 5 - 2) * 0.015
      const angle = (i / numSpokes) * Math.PI * 2 + jitter
      spokeAngles.push(angle)

      const x2 = centerX + Math.cos(angle) * maxRadius
      const y2 = centerY + Math.sin(angle) * maxRadius
      spokeLines.push({ x1: centerX, y1: centerY, x2, y2 })
    }

    // Concentric web spiral / rings with catenary sag
    const rings: string[] = []
    for (let r = 1; r <= numRings; r++) {
      const radius = (Math.pow(r / numRings, 1.25)) * maxRadius
      let pathData = ''

      for (let s = 0; s < numSpokes; s++) {
        const nextS = (s + 1) % numSpokes
        const a1 = spokeAngles[s]
        const a2 = spokeAngles[nextS]

        const p1x = centerX + Math.cos(a1) * radius
        const p1y = centerY + Math.sin(a1) * radius

        const p2x = centerX + Math.cos(a2) * radius
        const p2y = centerY + Math.sin(a2) * radius

        // Control point: mid-angle, pulled slightly inward for natural thread sag
        const midAngle = (a1 + a2) / 2 + (a2 < a1 ? Math.PI : 0)
        const sagFactor = 0.93 // 7% sag toward the center
        const cpx = centerX + Math.cos(midAngle) * radius * sagFactor
        const cpy = centerY + Math.sin(midAngle) * radius * sagFactor

        if (s === 0) {
          pathData += `M ${p1x.toFixed(1)} ${p1y.toFixed(1)} `
        }
        pathData += `Q ${cpx.toFixed(1)} ${cpy.toFixed(1)} ${p2x.toFixed(1)} ${p2y.toFixed(1)} `
      }

      rings.push(pathData)
    }

    return { spokes: spokeLines, webPaths: rings }
  }, [centerX, centerY])

  return (
    <svg
      viewBox="0 0 1000 1000"
      preserveAspectRatio="xMidYMid meet"
      className={`pointer-events-none select-none ${className}`}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        {/* Soft edge fade only at the outer boundary */}
        <radialGradient id="webRadialFade" cx="50%" cy="46%" r="65%" fx="50%" fy="46%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
          <stop offset="60%" stopColor="#ffffff" stopOpacity="0.9" />
          <stop offset="85%" stopColor="#ffffff" stopOpacity="0.6" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>

        <mask id="webMask">
          <rect width="1000" height="1000" fill="url(#webRadialFade)" />
        </mask>
      </defs>

      <g mask="url(#webMask)">
        {/* Radial Spokes — Bright Solid White */}
        {spokes.map((spoke, idx) => (
          <line
            key={`spoke-${idx}`}
            x1={spoke.x1}
            y1={spoke.y1}
            x2={spoke.x2}
            y2={spoke.y2}
            stroke="#ffffff"
            strokeWidth="1.8"
            strokeOpacity="0.85"
          />
        ))}

        {/* Concentric Connecting Web Rings — Bright Solid White */}
        {webPaths.map((d, idx) => (
          <path
            key={`ring-${idx}`}
            d={d}
            stroke="#ffffff"
            strokeWidth={idx < 4 ? '2.0' : '1.6'}
            strokeOpacity="0.8"
          />
        ))}
      </g>
    </svg>
  )
}
