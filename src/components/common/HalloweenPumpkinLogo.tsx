import React from 'react'
import useSpookyTheme from '@/hooks/useSpookyTheme'

interface HalloweenPumpkinLogoProps {
  className?: string
  /** Enables a gentle Halloween candle-glow aura */
  glowing?: boolean
}

export const HalloweenPumpkinLogo: React.FC<HalloweenPumpkinLogoProps> = ({
  className = 'w-6 h-6 sm:w-7 sm:h-7 md:w-8 md:h-8',
  glowing = false,
}) => {
  const { isSpooky } = useSpookyTheme()

  if (!isSpooky) return null

  return (
    <span
      className={`relative inline-flex items-center justify-center shrink-0 select-none ${className}`}
      aria-hidden="true"
    >
      <style>{`
        .hw-pk-bob { animation: hw-pk-bob 3.2s ease-in-out infinite; transform-origin: 200px 350px; }
        .hw-pk-hat { animation: hw-pk-tilt 4s ease-in-out infinite; transform-origin: 200px 190px; }
        .hw-pk-face { animation: hw-pk-flicker 2.4s linear infinite; }
        .hw-pk-halo { animation: hw-pk-flicker 2.4s linear infinite; animation-delay: -0.3s; }
        .hw-pk-glow-soft { animation: hw-pk-pulse-soft 3.2s ease-in-out infinite alternate; }
        @keyframes hw-pk-bob { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-4px)} }
        @keyframes hw-pk-tilt { 0%,100%{transform:rotate(-1.2deg)} 50%{transform:rotate(1.2deg)} }
        @keyframes hw-pk-flicker {
          0%{opacity:1} 6%{opacity:.85} 9%{opacity:1} 22%{opacity:.92} 25%{opacity:.75}
          28%{opacity:.96} 46%{opacity:1} 52%{opacity:.88} 55%{opacity:1} 74%{opacity:.92}
          78%{opacity:.82} 82%{opacity:1} 100%{opacity:1}
        }
        @keyframes hw-pk-pulse-soft {
          0% { filter: drop-shadow(0 0 6px rgba(255,138,31,0.45)); }
          50% { filter: drop-shadow(0 0 10px rgba(255,150,40,0.6)); }
          100% { filter: drop-shadow(0 0 6px rgba(255,138,31,0.45)); }
        }
        @media (prefers-reduced-motion: reduce) {
          .hw-pk-bob, .hw-pk-hat, .hw-pk-face, .hw-pk-halo, .hw-pk-glow-soft { animation: none; }
        }
      `}</style>

      <svg
        viewBox="0 0 400 380"
        className={`w-full h-full ${
          glowing
            ? 'hw-pk-glow-soft'
            : 'drop-shadow-[0_2px_4px_rgba(0,0,0,0.4)]'
        }`}
        role="img"
        aria-label="Glowing jack-o'-lantern"
      >
        <defs>
          <radialGradient id="hw-inner-pk" cx="50%" cy="60%" r="60%">
            <stop offset="0%" stopColor="#FFF0A8" />
            <stop offset="100%" stopColor="#FFA21F" />
          </radialGradient>
          <radialGradient id="hw-halo-pk" cx="50%" cy="55%" r="50%">
            <stop offset="0%" stopColor="#FF8A1F" stopOpacity={glowing ? '.25' : '.15'} />
            <stop offset="100%" stopColor="#FF8A1F" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="hw-felt-pk" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2b2b2b" />
            <stop offset="100%" stopColor="#101010" />
          </linearGradient>
        </defs>

        {/* Subtle, contained ambient halo glow */}
        <ellipse className="hw-pk-halo" cx="200" cy="270" rx="140" ry="75" fill="url(#hw-halo-pk)" />

        <g className="hw-pk-bob">
          {/* Pumpkin body */}
          <ellipse cx="120" cy="262" rx="78" ry="98" fill="#B8470C" />
          <ellipse cx="280" cy="262" rx="78" ry="98" fill="#B8470C" />
          <ellipse cx="148" cy="262" rx="72" ry="102" fill="#D9560F" />
          <ellipse cx="252" cy="262" rx="72" ry="102" fill="#D9560F" />
          <ellipse cx="200" cy="262" rx="62" ry="104" fill="#F26A12" />

          {/* Carved glowing face */}
          <g className="hw-pk-face" fill="url(#hw-inner-pk)">
            <path d="M126 272 L176 272 L151 226 Z" />
            <path d="M224 272 L274 272 L249 226 Z" />
            <path d="M200 284 L215 307 L185 307 Z" />
            <path d="M108 294 L128 322 L152 314 L168 336 L186 324 L200 338 L214 324 L232 336 L248 314 L272 322 L292 294 Q200 356 108 294 Z" />
          </g>

          {/* Witch hat */}
          <g className="hw-pk-hat">
            <path
              d="M128 168 Q150 70 205 44 Q252 22 300 32 Q340 42 362 70 Q322 54 292 76 Q268 112 284 172 Z"
              fill="url(#hw-felt-pk)"
            />
            <path d="M126 150 Q205 178 284 150 L286 172 Q205 200 124 172 Z" fill="#0b0b0b" />
            <path d="M184 160 h36 v30 h-36 z" fill="none" stroke="#D4A017" strokeWidth="8" />
            <ellipse cx="200" cy="190" rx="196" ry="46" transform="rotate(6 200 190)" fill="url(#hw-felt-pk)" />
            <ellipse
              cx="200"
              cy="190"
              rx="196"
              ry="46"
              transform="rotate(6 200 190)"
              fill="none"
              stroke="#3a3a3a"
              strokeWidth="2"
            />
          </g>
        </g>
      </svg>
    </span>
  )
}

export default HalloweenPumpkinLogo
