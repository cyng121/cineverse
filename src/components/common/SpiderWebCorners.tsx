import React, { useEffect, useRef } from 'react'
import useSpookyTheme from '@/hooks/useSpookyTheme'

export const SpiderWebCorners: React.FC = () => {
  const layerRef = useRef<HTMLDivElement>(null)
  const { isSpooky } = useSpookyTheme()

  useEffect(() => {
    function rng(a: number) {
      return function () {
        a |= 0
        a = (a + 0x6d2b79f5) | 0
        let t = Math.imul(a ^ (a >>> 15), 1 | a)
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296
      }
    }
    function f(n: number) {
      return Math.round(n * 10) / 10
    }

    // A corner web: uneven radial strands, a sagging spiral, a few broken threads and dew drops.
    function web(seed: number) {
      const r = rng(seed)
      const N = 10
      const gap = 28
      const ang: number[] = []
      const len: number[] = []
      let rad = ''
      let spi = ''
      let dew = ''

      for (let i = 0; i < N; i++) {
        let a = (i * 90) / (N - 1)
        if (i > 0 && i < N - 1) a += (r() - 0.5) * 5
        ang.push((a * Math.PI) / 180)
        len.push(300 + r() * 120)
        rad += 'M0 0L' + f(len[i] * Math.cos(ang[i])) + ' ' + f(len[i] * Math.sin(ang[i]))
      }

      for (let k = 1; 22 + k * gap < 400; k++) {
        const base = 22 + k * gap
        let d = ''
        let pen = false
        for (let i = 0; i < N - 1; i++) {
          const r1 = base + (i * gap) / (N - 1) + (r() - 0.5) * 3
          const r2 = base + ((i + 1) * gap) / (N - 1) + (r() - 0.5) * 3
          if (r1 > len[i] || r2 > len[i + 1] || r() < 0.07) {
            pen = false
            continue
          }
          const x1 = r1 * Math.cos(ang[i])
          const y1 = r1 * Math.sin(ang[i])
          const x2 = r2 * Math.cos(ang[i + 1])
          const y2 = r2 * Math.sin(ang[i + 1])
          const am = (ang[i] + ang[i + 1]) / 2
          const rc = ((r1 + r2) / 2) * (0.86 + r() * 0.06)
          if (!pen) {
            d += 'M' + f(x1) + ' ' + f(y1)
            pen = true
          }
          d += 'Q' + f(rc * Math.cos(am)) + ' ' + f(rc * Math.sin(am)) + ' ' + f(x2) + ' ' + f(y2)
          if (r() < 0.22) {
            dew +=
              '<circle cx="' +
              f(x2) +
              '" cy="' +
              f(y2) +
              '" r="' +
              f(1.2 + r() * 1.2) +
              '" fill="url(#hw-dew)" stroke="none"/>'
          }
        }
        spi += '<path d="' + d + '"/>'
      }

      for (let h = 1; h <= 3; h++) {
        spi += '<path d="M' + h * 7 + ' 0A' + h * 7 + ' ' + h * 7 + ' 0 0 1 0 ' + h * 7 + '"/>'
      }

      return (
        '<g stroke="url(#hw-silk)" fill="none" stroke-linecap="round">' +
        '<g stroke-width="1.1"><path d="' +
        rad +
        '"/></g><g stroke-width=".7" opacity=".8">' +
        spi +
        '</g></g>' +
        dew
      )
    }

    // A black-widow style spider on a silk thread: jointed legs, glossy body, red hourglass.
    function spider() {
      const legsL = [
        [
          [72, 230],
          [52, 206],
          [28, 214],
          [14, 244],
        ],
        [
          [71, 235],
          [46, 224],
          [20, 240],
          [8, 276],
        ],
        [
          [71, 240],
          [44, 246],
          [22, 272],
          [16, 306],
        ],
        [
          [73, 244],
          [52, 262],
          [38, 292],
          [36, 322],
        ],
      ]
      function leg(p: number[][]) {
        let s = ''
        const w = [3.4, 2.6, 1.8]
        for (let j = 0; j < 3; j++) {
          s +=
            '<path d="M' +
            p[j][0] +
            ' ' +
            p[j][1] +
            'L' +
            p[j + 1][0] +
            ' ' +
            p[j + 1][1] +
            '" stroke="#07040c" stroke-width="' +
            w[j] +
            '"/>'
        }
        s +=
          '<path d="M' +
          p[0][0] +
          ' ' +
          p[0][1] +
          'L' +
          p[1][0] +
          ' ' +
          p[1][1] +
          'L' +
          p[2][0] +
          ' ' +
          p[2][1] +
          '" stroke="#5a4b7c" stroke-width=".7" opacity=".55"/>'
        s +=
          '<circle cx="' +
          p[1][0] +
          '" cy="' +
          p[1][1] +
          '" r="2.3" fill="#120d1c" stroke="none"/><circle cx="' +
          p[2][0] +
          '" cy="' +
          p[2][1] +
          '" r="1.8" fill="#120d1c" stroke="none"/>'
        return s
      }
      let legs = ''
      legsL.forEach(function (p) {
        legs += leg(p)
        legs += leg(p.map(function (q) {
          return [160 - q[0], q[1]]
        }))
      })
      return (
        '<svg viewBox="0 0 160 340"><path d="M80 0V228" stroke="#e4dff5" stroke-opacity=".75" stroke-width="1.1" fill="none"/>' +
        '<g fill="none" stroke-linecap="round" stroke-linejoin="round">' +
        legs +
        '</g>' +
        '<ellipse cx="80" cy="268" rx="20" ry="26" fill="url(#hw-body)"/>' +
        '<path d="M74 262L86 262L80 270L86 280L74 280L80 270Z" fill="#d4202a" opacity=".92"/>' +
        '<ellipse cx="72" cy="256" rx="4" ry="8" fill="#fff" opacity=".22" transform="rotate(-18 72 256)"/>' +
        '<ellipse cx="80" cy="236" rx="12" ry="11" fill="url(#hw-body)"/>' +
        '<circle cx="76" cy="231" r="1" fill="#ff6a4a"/><circle cx="84" cy="231" r="1" fill="#ff6a4a"/>' +
        '<circle cx="78" cy="228.5" r=".8" fill="#ff6a4a"/><circle cx="82" cy="228.5" r=".8" fill="#ff6a4a"/></svg>'
      )
    }

    function bat() {
      return (
        '<svg class="hw-bat" viewBox="0 0 60 30">' +
        '<g class="hw-wl"><path d="M29 14C22 7 12 5 1 9C6 11 8 15 9 20C12 16 15 16 18 21C21 17 25 17 29 21Z"/></g>' +
        '<g class="hw-wr"><path d="M31 14C38 7 48 5 59 9C54 11 52 15 51 20C48 16 45 16 42 21C39 17 35 17 31 21Z"/></g>' +
        '<ellipse cx="30" cy="16" rx="3.2" ry="6.5"/><circle cx="30" cy="9" r="3"/><path d="M28 8L27 2L30 6ZM32 8L33 2L30 6Z"/></svg>'
      )
    }

    if (layerRef.current) {
      // ONLY TOP-LEFT (hw-tl) AND BOTTOM-RIGHT (hw-br) WEBS
      layerRef.current.innerHTML =
        '<svg class="hw-web hw-tl" viewBox="0 0 380 380">' +
        web(7) +
        '</svg>' +
        '<svg class="hw-web hw-br" viewBox="0 0 380 380">' +
        web(41) +
        '</svg>' +
        '<div class="hw-spider">' +
        spider() +
        '</div>' +
        '<div class="hw-dropper">' +
        spider() +
        '</div>' +
        bat() +
        bat() +
        bat() +
        '<div class="hw-fog"></div><div class="hw-glow"></div><div class="hw-vig"></div>'
    }
  }, [])

  return (
    <>
      <style>{`
        :root { --hw-accent: #ff7a1a; }

        #hw-layer {
          position: fixed;
          inset: 0;
          z-index: 9990;
          pointer-events: none;
          overflow: hidden;
        }
        body.hw-off #hw-layer {
          display: none !important;
        }

        /* webs: irregular, silk-like, with dew drops */
        .hw-web {
          position: absolute;
          width: min(320px, 42vw);
          height: auto;
          opacity: .92;
          filter: drop-shadow(0 0 2px rgba(190,180,240,.35));
        }
        /* Top Left Web */
        .hw-tl {
          top: 0;
          left: 0;
        }
        /* Bottom Right Web */
        .hw-br {
          bottom: 0;
          right: 0;
          width: min(260px, 36vw);
          transform: scale(-1, -1);
          opacity: .75;
        }

        /* spiders */
        .hw-spider {
          position: absolute;
          top: 0;
          right: 9%;
          width: 84px;
          transform-origin: 50% 0;
          animation: hw-sway 6s ease-in-out infinite;
        }
        .hw-spider svg {
          display: block;
          width: 100%;
          height: auto;
          transform-origin: 50% 0;
          animation: hw-turn 7s ease-in-out infinite alternate;
          filter: drop-shadow(0 6px 6px rgba(0,0,0,.5));
        }
        @keyframes hw-sway { 0%,100% { transform: rotate(-3.5deg); } 50% { transform: rotate(3.5deg); } }
        @keyframes hw-turn { 0% { transform: scaleX(1); } 100% { transform: scaleX(.78); } }

        .hw-dropper {
          position: absolute;
          top: 0;
          left: 13%;
          width: 60px;
          animation: hw-drop 11s cubic-bezier(.45,0,.3,1) infinite;
        }
        .hw-dropper svg {
          display: block;
          width: 100%;
          height: auto;
          filter: drop-shadow(0 6px 6px rgba(0,0,0,.5));
        }
        @keyframes hw-drop { 0%,100% { transform: translateY(-250px); } 40%,62% { transform: translateY(14vh); } }

        /* bats with flapping wings */
        .hw-bat {
          position: absolute;
          left: -90px;
          width: 58px;
          fill: #0d0914;
          animation: hw-fly 16s linear infinite;
        }
        .hw-bat:nth-of-type(1) { top: 12%; }
        .hw-bat:nth-of-type(2) { top: 26%; width: 44px; animation-duration: 21s; animation-delay: -7s; }
        .hw-bat:nth-of-type(3) { top: 44%; width: 68px; animation-duration: 25s; animation-delay: -13s; }
        .hw-wl { transform-box: view-box; transform-origin: 29px 14px; animation: hw-flapl .32s ease-in-out infinite alternate; }
        .hw-wr { transform-box: view-box; transform-origin: 31px 14px; animation: hw-flapr .32s ease-in-out infinite alternate; }
        @keyframes hw-flapl { from { transform: rotate(-30deg); } to { transform: rotate(24deg); } }
        @keyframes hw-flapr { from { transform: rotate(30deg); } to { transform: rotate(-24deg); } }
        @keyframes hw-fly {
          0%   { transform: translate(0, 0); }
          25%  { transform: translate(30vw, 50px); }
          50%  { transform: translate(60vw, -25px); }
          75%  { transform: translate(85vw, 40px); }
          100% { transform: translate(120vw, 0); }
        }

        /* atmosphere: drifting fog, candle-style flicker, dark vignette */
        .hw-fog {
          position: absolute;
          left: -20%;
          bottom: -30px;
          width: 140%;
          height: 240px;
          filter: blur(20px);
          background: radial-gradient(ellipse at 28% 60%, rgba(210,200,240,.18), transparent 60%),
                      radial-gradient(ellipse at 74% 70%, rgba(210,200,240,.14), transparent 55%);
          animation: hw-fog 46s ease-in-out infinite alternate;
        }
        @keyframes hw-fog { from { transform: translateX(-7%); } to { transform: translateX(7%); } }
        .hw-glow {
          position: absolute;
          left: 0;
          right: 0;
          bottom: 0;
          height: 180px;
          background: linear-gradient(to top, rgba(255,122,26,.22), rgba(255,122,26,0));
          animation: hw-flicker 3.2s steps(1) infinite;
        }
        @keyframes hw-flicker {
          0%{opacity:1} 8%{opacity:.78} 14%{opacity:.95} 30%{opacity:.7} 41%{opacity:1}
          58%{opacity:.82} 73%{opacity:.97} 88%{opacity:.74} 100%{opacity:1}
        }
        .hw-vig {
          position: absolute;
          inset: 0;
          background: radial-gradient(ellipse at center, transparent 58%, rgba(5,2,10,.38) 100%);
        }

        @media (prefers-reduced-motion: reduce) {
          .hw-spider, .hw-spider svg, .hw-dropper, .hw-bat, .hw-wl, .hw-wr, .hw-fog, .hw-glow { animation: none; }
        }
        @media (max-width: 640px) { .hw-dropper, .hw-bat { display: none; } }
      `}</style>

      {/* shared gradients */}
      <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
        <defs>
          <linearGradient id="hw-silk" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="380" y2="380">
            <stop offset="0" stopColor="#ece8fa" stopOpacity=".95" />
            <stop offset="1" stopColor="#9a8fc0" stopOpacity=".35" />
          </linearGradient>
          <radialGradient id="hw-dew">
            <stop offset="0" stopColor="#ffffff" stopOpacity=".95" />
            <stop offset=".5" stopColor="#cfe0ff" stopOpacity=".45" />
            <stop offset="1" stopColor="#cfe0ff" stopOpacity=".1" />
          </radialGradient>
          <radialGradient id="hw-body" cx=".35" cy=".3" r=".85">
            <stop offset="0" stopColor="#6a5a8c" />
            <stop offset=".4" stopColor="#1d1631" />
            <stop offset="1" stopColor="#06030b" />
          </radialGradient>
        </defs>
      </svg>

      {/* Halloween elements layer - Top Left & Bottom Right Webs only */}
      <div
        id="hw-layer"
        ref={layerRef}
        aria-hidden="true"
        style={{ display: isSpooky ? 'block' : 'none' }}
      />
    </>
  )
}

export default SpiderWebCorners
