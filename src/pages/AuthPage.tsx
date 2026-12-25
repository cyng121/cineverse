import { useState, useEffect, useRef, useMemo, type FormEvent, type CSSProperties } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Eye, EyeOff, AlertCircle, CheckCircle2 } from 'lucide-react'
import { useSEO } from '@/hooks/useSEO'
import {
  signInWithEmailPassword,
  signUpWithEmailPassword,
  signInWithGoogle,
  signInAsGuest,
  getCurrentUser,
  onAuthStateChange,
  exchangeAuthCode,
} from '@/services/auth/authService'
import { supabase } from '@/utils/supabase/client'
import { tmdbBackdrop } from '@/services/api/client'
import { MOCK_MOVIES, MOCK_TV_SHOWS, MOCK_HOLIDAY_MOVIES } from '@/services/api/mockData'
import { getTrendingMovies } from '@/services/movies/movieService'
import { getTrendingTVShows } from '@/services/tv/tvService'
import SnowfallCanvas from '@/components/common/SnowfallCanvas'
import NewYearCanvas from '@/components/common/NewYearCanvas'
import SantaHat from '@/components/common/SantaHat'
import { LogoSnowCap } from '@/components/common/SnowDriftCap'
import { ChristmasTreeIcon } from '@/components/common/ChristmasIcons'
import { NewYearStarburstIcon } from '@/components/common/NewYearIcons'
import useChristmasTheme from '@/hooks/useChristmasTheme'

function getNewYearRemaining() {
  const diff = new Date(2027, 0, 1, 0, 0, 0).getTime() - Date.now()
  if (diff <= 0) return { days: 0, hours: 0, minutes: 0, seconds: 0, isPast: true }
  return {
    days: Math.floor(diff / 86400000),
    hours: Math.floor((diff / 3600000) % 24),
    minutes: Math.floor((diff / 60000) % 60),
    seconds: Math.floor((diff / 1000) % 60),
    isPast: false,
  }
}

function pad2(n: number) {
  return String(n).padStart(2, '0')
}

function buildFallbackCollage(): string[] {
  const paths = [
    ...MOCK_MOVIES.map((m) => m.backdrop_path),
    ...MOCK_TV_SHOWS.map((t) => t.backdrop_path),
    ...MOCK_HOLIDAY_MOVIES.map((m) => m.backdrop_path),
  ].filter((p): p is string => Boolean(p))

  const unique = Array.from(new Set(paths))
  if (unique.length === 0) return []
  const filled: string[] = []
  while (filled.length < 25) {
    filled.push(...unique)
  }
  return filled.slice(0, 25)
}

export default function AuthPage() {
  const navigate = useNavigate()
  const { isChristmas, triggerFireworkBurst } = useChristmasTheme()

  useSEO({
    title: 'Sign In | AnixTV',
    noindex: true,
  })

  // Strict Security: Form inputs always initialize completely empty
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [santaFailed, setSantaFailed] = useState(false)
  const [nyCountdown, setNyCountdown] = useState(() => getNewYearRemaining())
  const activePopupRef = useRef<Window | null>(null)

  const initialBackdrops = useMemo(() => buildFallbackCollage(), [])
  const [collageBackdrops, setCollageBackdrops] = useState<string[]>(initialBackdrops)

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNyCountdown(getNewYearRemaining())
    }, 1000)
    return () => window.clearInterval(timer)
  }, [])

  // Optionally enrich the diagonal collage wall with live trending TMDB backdrops
  useEffect(() => {
    let cancelled = false

    async function loadCollage() {
      try {
        const [moviesRes, tvRes] = await Promise.all([
          getTrendingMovies('week'),
          getTrendingTVShows('week'),
        ])
        if (cancelled) return

        const livePaths = [
          ...moviesRes.results.map((m) => m.backdrop_path),
          ...tvRes.results.map((t) => t.backdrop_path),
        ].filter((p): p is string => Boolean(p))

        const merged = Array.from(new Set([...livePaths, ...initialBackdrops]))
        if (merged.length > 0) {
          const filled: string[] = []
          while (filled.length < 25) {
            filled.push(...merged)
          }
          setCollageBackdrops(filled.slice(0, 25))
        }
      } catch {
        // Silently keep bundled fallback backdrops
      }
    }

    loadCollage()
    return () => {
      cancelled = true
    }
  }, [initialBackdrops])

  // Handle OAuth callback, URL error parameters, and popup communication
  useEffect(() => {
    let isCancelled = false

    // 0. Parse error parameters from URL (e.g., redirect_uri_not_allowed or rejected OAuth from Supabase)
    if (typeof window !== 'undefined') {
      const searchParams = new URLSearchParams(window.location.search)
      const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''))
      const errorParam =
        searchParams.get('error_description') ||
        searchParams.get('error') ||
        hashParams.get('error_description') ||
        hashParams.get('error')

      if (errorParam) {
        let decoded = decodeURIComponent(errorParam.replace(/\+/g, ' '))
        const errorCode = searchParams.get('error_code') || hashParams.get('error_code')
        if (errorCode === 'bad_oauth_state' || decoded.toLowerCase().includes('state not found')) {
          decoded = 'Your login attempt timed out or was interrupted. Tap "Continue with Google" below to sign in freshly.'
        }
        setError(decoded)

        // If this window is a popup that received an OAuth error, notify opener and close
        if (window.opener) {
          try {
            window.opener.postMessage({ type: 'CINEVERSE_GOOGLE_AUTH_ERROR', error: decoded }, '*')
          } catch {}
          window.close()
          return
        }
      }
    }

    // 1. Check if URL contains authorization code (?code=...) from Google/Supabase redirect
    if (typeof window !== 'undefined') {
      const searchParams = new URLSearchParams(window.location.search)
      const authCode = searchParams.get('code')

      if (authCode) {
        setIsLoading(true)

        // If running inside a popup callback window:
        if (window.opener) {
          try {
            window.opener.postMessage({ type: 'CINEVERSE_GOOGLE_AUTH_CODE', code: authCode }, '*')
          } catch {}

          exchangeAuthCode(authCode).then((res) => {
            if (res.success) {
              try {
                window.opener?.postMessage({ type: 'CINEVERSE_GOOGLE_AUTH_SUCCESS' }, '*')
              } catch {}
              window.close()
            } else if (supabase) {
              supabase.auth.getSession().then(({ data: { session } }) => {
                if (session?.user) {
                  try {
                    window.opener?.postMessage({ type: 'CINEVERSE_GOOGLE_AUTH_SUCCESS' }, '*')
                  } catch {}
                  window.close()
                }
              })
            }
          })
        } else {
          // Top-level / full-page redirect flow
          exchangeAuthCode(authCode).then((res) => {
            if (isCancelled) return
            if (res.success) {
              setSuccess('Signed in successfully! Redirecting...')
              setIsLoading(false)
              navigate('/profile', { replace: true })
            } else if (supabase) {
              supabase.auth.getSession().then(({ data: { session } }) => {
                if (session?.user) {
                  setSuccess('Signed in successfully! Redirecting...')
                  setIsLoading(false)
                  navigate('/profile', { replace: true })
                } else {
                  setError(res.error || 'Unable to complete sign-in. Please try again.')
                  setIsLoading(false)
                }
              })
            } else {
              setError(res.error || 'Unable to complete sign-in.')
              setIsLoading(false)
            }
          })
        }
      } else if (window.opener && supabase) {
        supabase.auth.getSession().then(({ data: { session } }) => {
          if (session?.user) {
            try {
              window.opener.postMessage({ type: 'CINEVERSE_GOOGLE_AUTH_SUCCESS' }, '*')
            } catch {}
            window.close()
          }
        })
      }
    }

    // 2. If already signed in, redirect to profile
    const existing = getCurrentUser()
    if (existing && !window.opener) {
      setSuccess('Welcome back! Redirecting...')
      const timer = setTimeout(() => navigate('/profile', { replace: true }), 200)
      return () => clearTimeout(timer)
    }

    // 3. Listen for popup postMessage events in opener window
    const handleMessage = async (e: MessageEvent) => {
      if (e.data?.type === 'CINEVERSE_GOOGLE_AUTH_CODE' && typeof e.data.code === 'string') {
        setIsLoading(true)
        const res = await exchangeAuthCode(e.data.code)
        if (res.success) {
          setSuccess('Signed in successfully! Redirecting...')
          setIsLoading(false)
          navigate('/profile', { replace: true })
        }
      } else if (e.data?.type === 'CINEVERSE_GOOGLE_AUTH_SUCCESS') {
        setSuccess('Signed in successfully! Redirecting...')
        setIsLoading(false)
        navigate('/profile', { replace: true })
      } else if (e.data?.type === 'CINEVERSE_GOOGLE_AUTH_ERROR') {
        setError(e.data.error || 'Google sign-in was not completed.')
        setIsLoading(false)
      }
    }
    window.addEventListener('message', handleMessage)

    // 4. Listen for auth state changes
    const unsub = onAuthStateChange((user) => {
      if (user && !window.opener) {
        setSuccess('Signed in successfully! Redirecting...')
        setIsLoading(false)
        navigate('/profile', { replace: true })
      }
    })

    return () => {
      isCancelled = true
      window.removeEventListener('message', handleMessage)
      unsub()
    }
  }, [navigate])

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setSuccess(null)
    setIsLoading(true)

    try {
      if (authMode === 'signin') {
        const res = await signInWithEmailPassword(email, password)
        if (res.success) {
          setSuccess('Signed in successfully! Redirecting to profile...')
          setTimeout(() => {
            navigate('/profile')
          }, 600)
        } else {
          setError(res.error || 'Invalid email or password. Please try again.')
        }
      } else {
        const res = await signUpWithEmailPassword(email, password)
        if (res.success) {
          if (res.confirmationRequired) {
            setSuccess('Account created! Please check your email inbox to confirm registration.')
          } else {
            setSuccess('Account created successfully! Redirecting...')
            setTimeout(() => {
              navigate('/profile')
            }, 600)
          }
        } else {
          setError(res.error || 'Could not create account. Please check your details.')
        }
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'An unexpected error occurred.'
      setError(message)
    } finally {
      setIsLoading(false)
    }
  }

  const handleGuestAccess = () => {
    setIsLoading(true)
    setError(null)
    const guest = signInAsGuest()
    setSuccess(`Welcome, ${guest.name}! Entering AnixTV...`)
    setTimeout(() => {
      navigate('/profile')
    }, 400)
  }

  const handleContinueWithGoogle = async () => {
    setError(null)
    setSuccess(null)
    setIsLoading(true)

    try {
      const res = await signInWithGoogle()
      if (!res.success) {
        setError(res.error || 'Google sign-in could not be completed.')
        setIsLoading(false)
        return
      }

      if (res.popup) {
        activePopupRef.current = res.popup
        const pollTimer = setInterval(() => {
          if (res.popup?.closed) {
            clearInterval(pollTimer)
            setTimeout(() => {
              const current = getCurrentUser()
              if (current) {
                setSuccess('Signed in successfully! Redirecting...')
                navigate('/profile', { replace: true })
              } else if (supabase) {
                supabase.auth.getSession().then(({ data: { session } }) => {
                  if (session?.user) {
                    setSuccess('Signed in successfully! Redirecting...')
                    navigate('/profile', { replace: true })
                  } else {
                    setIsLoading(false)
                  }
                })
              } else {
                setIsLoading(false)
              }
            }, 300)
          }
        }, 600)
      } else {
        setTimeout(() => setIsLoading(false), 5000)
      }
    } catch {
      setError('Unable to authenticate with Google. Please try again.')
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen w-full bg-[#111] text-white relative overflow-hidden flex flex-col selection:bg-[#E50914] selection:text-white">
      {/* Ambient Christmas Snowfall & On-Demand Fireworks */}
      <SnowfallCanvas />
      <NewYearCanvas />

      {/* ─── Brighter Tilted Moving Movie & Series Marquee Background ─── */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden bg-[#111]"
      >
        <div className="absolute -inset-x-[25%] -inset-y-[22%] flex flex-col justify-center gap-3.5 sm:gap-4 -rotate-6 scale-110 opacity-95 brightness-110 saturate-110">
          {[0, 1, 2, 3, 4].map((rowIndex) => {
            const perRow = 6
            const offset = (rowIndex * 4) % Math.max(1, collageBackdrops.length)
            const rowItems = Array.from(
              { length: perRow },
              (_, i) => collageBackdrops[(offset + i) % collageBackdrops.length],
            ).filter(Boolean)
            const loopItems = [...rowItems, ...rowItems]
            const isReverse = rowIndex % 2 === 1
            const duration = 38 + rowIndex * 5

            return (
              <div key={rowIndex} className="overflow-hidden w-full">
                <div
                  className={`flex w-max gap-3.5 sm:gap-4 ${
                    isReverse ? 'animate-marquee-right' : 'animate-marquee-left'
                  }`}
                  style={{ '--marquee-duration': `${duration}s` } as CSSProperties}
                >
                  {loopItems.map((path, idx) => (
                    <div
                      key={`${rowIndex}-${idx}-${path}`}
                      className="relative w-[220px] sm:w-[270px] lg:w-[320px] aspect-[16/10] shrink-0 overflow-hidden rounded-lg bg-[#1c1c1c] shadow-2xl"
                    >
                      <img
                        src={tmdbBackdrop(path, 'w780')}
                        alt=""
                        loading={rowIndex < 2 && idx < 4 ? 'eager' : 'lazy'}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )
          })}
        </div>

        {/* Lighter balanced scrim so the moving posters shine vividly while text stays crisp */}
        <div className="absolute inset-0 bg-black/28" />
        <div className="absolute inset-0 bg-gradient-to-b from-black/45 via-black/15 to-black/55" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(0,0,0,0.58)_0%,rgba(0,0,0,0.34)_48%,rgba(0,0,0,0.62)_100%)]" />
      </div>

      {/* ─── Top-Left Wordmark Header with Festive Santa Hat & Snow Cap ─── */}
      <header className="relative z-20 w-full px-6 sm:px-10 md:px-16 lg:px-24 pt-6 sm:pt-8 flex items-center justify-between gap-4">
        <Link
          to="/"
          className="inline-flex items-center shrink-0 relative group"
          aria-label="AnixTV Home"
        >
          {isChristmas && (
            <>
              <span className="absolute -top-3.5 -left-2.5 z-20 transition-transform group-hover:rotate-6 pointer-events-none">
                <SantaHat className="w-6 h-6 sm:w-7 sm:h-7" />
              </span>
              <LogoSnowCap className="absolute -top-2.5 -left-0.5 w-[108%] h-5 sm:h-6 z-10" />
            </>
          )}
          <span className="font-[family-name:var(--font-logo)] text-3xl sm:text-4xl md:text-[42px] tracking-wider text-[#E50914] leading-none select-none drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)]">
            ANIXTV
          </span>
        </Link>

        {/* Quiet New Year 2027 countdown + fireworks trigger in top-right */}
        <button
          type="button"
          onClick={triggerFireworkBurst}
          className="inline-flex items-center gap-2 text-xs sm:text-sm text-[#FEF3C7] hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0 drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]"
          title="Launch New Year fireworks"
        >
          <NewYearStarburstIcon className="w-4 h-4 sm:w-5 sm:h-5" />
          <span className="tabular-nums font-medium">
            {nyCountdown.isPast
              ? 'Happy New Year 2027'
              : `2027 in ${pad2(nyCountdown.days)}d · ${pad2(nyCountdown.hours)}h · ${pad2(nyCountdown.minutes)}m · ${pad2(nyCountdown.seconds)}s`}
          </span>
        </button>
      </header>

      {/* ─── Centered Santa Portrait + Boxless Sign In Form ─── */}
      <main className="relative z-20 flex-1 flex items-center justify-center px-5 py-8 sm:py-10">
        <div className="w-full max-w-4xl flex flex-col md:flex-row items-center justify-center gap-8 md:gap-12 lg:gap-16">
          {/* Festive Holiday Character Portrait */}
          <div className="flex flex-col items-center shrink-0">
            {!santaFailed ? (
              <div className="relative w-48 h-48 sm:w-60 sm:h-60 md:w-72 md:h-72 lg:w-80 lg:h-80 rounded-2xl overflow-hidden border border-white/25 shadow-[0_20px_50px_rgba(0,0,0,0.65)]">
                <img
                  src="/assets/aistudio/image_f52502a6.png"
                  alt="Holiday anime character holding a Merry Christmas book"
                  onError={() => setSantaFailed(true)}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-center"
                />
                <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/75 via-black/30 to-transparent pointer-events-none" />
                <div className="absolute inset-x-3 bottom-3 flex items-center justify-center gap-1.5 text-center">
                  <NewYearStarburstIcon className="w-4 h-4 shrink-0" />
                  <span className="text-[11px] sm:text-xs font-semibold text-[#FEF3C7] drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)]">
                    Happy Holidays &amp; 2027
                  </span>
                </div>
              </div>
            ) : (
              <div className="w-60 h-60 rounded-2xl bg-[#1b1512]/80 border border-[#F5C451]/30 flex flex-col items-center justify-center gap-2 p-6 text-center shadow-2xl">
                <NewYearStarburstIcon className="w-10 h-10" />
                <p className="text-sm font-semibold text-[#FEF3C7]">Merry Christmas &amp; Happy 2027</p>
              </div>
            )}
          </div>

          {/* Boxless Sign In Form */}
          <div className="w-full max-w-[380px]">
            <div className="mb-5 sm:mb-6">
              <div className="flex items-center gap-2.5">
                <h1 className="text-[32px] sm:text-[36px] font-bold tracking-tight text-white drop-shadow-[0_2px_12px_rgba(0,0,0,0.95)]">
                  {authMode === 'signin' ? 'Sign In' : 'Sign Up'}
                </h1>
                <ChristmasTreeIcon className="w-6 h-6 sm:w-7 sm:h-7" />
              </div>
              <p className="text-xs sm:text-sm text-[#FEF3C7]/85 mt-1 drop-shadow-[0_1px_6px_rgba(0,0,0,0.95)]">
                Merry Christmas &amp; welcome to the 2027 season on AnixTV.
              </p>
            </div>

            {/* Success Message */}
            {success && (
              <div
                role="status"
                className="mb-4 px-3.5 py-3 rounded bg-emerald-950/85 border border-emerald-500/50 text-emerald-100 text-xs sm:text-sm flex items-center gap-2.5 shadow-lg"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>{success}</span>
              </div>
            )}

            {/* Error Message */}
            {error && (
              <div
                role="alert"
                className="mb-4 px-3.5 py-3 rounded bg-[#3a1f04]/90 border border-[#e87c03]/60 text-[#fde6c4] text-xs sm:text-sm flex items-start gap-2.5 shadow-lg"
              >
                <AlertCircle className="w-4 h-4 text-[#e87c03] shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {/* Email & Password Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="email-input" className="sr-only">
                  Email address
                </label>
                <input
                  id="email-input"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email address"
                  className="w-full h-12 sm:h-[52px] px-4 rounded bg-black/55 backdrop-blur-sm text-white placeholder-white/70 border border-white/40 focus:border-white focus:outline-none transition-colors text-sm sm:text-base shadow-md"
                />
              </div>

              <div className="relative">
                <label htmlFor="password-input" className="sr-only">
                  Password
                </label>
                <input
                  id="password-input"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={authMode === 'signin' ? 'current-password' : 'new-password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={authMode === 'signin' ? 'Password' : 'Create password (min. 6 chars)'}
                  className="w-full h-12 sm:h-[52px] px-4 pr-11 rounded bg-black/55 backdrop-blur-sm text-white placeholder-white/70 border border-white/40 focus:border-white focus:outline-none transition-colors text-sm sm:text-base shadow-md"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 w-9 h-9 flex items-center justify-center text-white/75 hover:text-white transition-colors cursor-pointer"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full h-10 sm:h-11 rounded bg-[#E50914] hover:bg-[#c11119] active:bg-[#a60e15] text-white font-semibold text-sm sm:text-[15px] transition-colors flex items-center justify-center cursor-pointer disabled:opacity-60 shadow-lg"
              >
                {isLoading ? (
                  <div className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                ) : (
                  <span>{authMode === 'signin' ? 'Sign In' : 'Sign Up'}</span>
                )}
              </button>
            </form>

            {/* Centered OR Separator */}
            <p className="my-3.5 text-center text-sm font-medium text-white/85 drop-shadow-[0_1px_6px_rgba(0,0,0,0.95)] select-none">
              OR
            </p>

            {/* Secondary Translucent Button: Continue with Google */}
            <button
              type="button"
              onClick={handleContinueWithGoogle}
              disabled={isLoading}
              className="w-full h-10 sm:h-11 rounded bg-white/25 hover:bg-white/35 active:bg-white/20 backdrop-blur-sm text-white font-semibold text-sm sm:text-[15px] flex items-center justify-center gap-2.5 transition-colors cursor-pointer disabled:opacity-60 shadow-lg"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.33 24 12 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 9.99 0 12s.45 3.82 1.25 5.42l4.03-3.15z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
                />
              </svg>
              <span>{authMode === 'signin' ? 'Continue with Google' : 'Sign up with Google'}</span>
            </button>

            {/* Centered Guest Access Link */}
            <div className="mt-4 text-center">
              <button
                type="button"
                onClick={handleGuestAccess}
                disabled={isLoading}
                className="text-sm font-medium text-white hover:text-[#FEF3C7] underline underline-offset-4 transition-colors cursor-pointer disabled:opacity-60 drop-shadow-[0_1px_6px_rgba(0,0,0,0.95)]"
              >
                Continue as Guest
              </button>
            </div>

            {/* Switch Mode Row */}
            <p className="mt-6 text-sm text-white/85 drop-shadow-[0_1px_6px_rgba(0,0,0,0.95)]">
              {authMode === 'signin' ? (
                <>
                  New to AnixTV?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('signup')
                      setError(null)
                      setSuccess(null)
                    }}
                    className="text-white font-semibold hover:underline cursor-pointer"
                  >
                    Sign up now.
                  </button>
                </>
              ) : (
                <>
                  Already have an account?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('signin')
                      setError(null)
                      setSuccess(null)
                    }}
                    className="text-white font-semibold hover:underline cursor-pointer"
                  >
                    Sign in now.
                  </button>
                </>
              )}
            </p>

            {/* Quiet Footer Note */}
            <p className="mt-3 text-xs leading-relaxed text-white/75 drop-shadow-[0_1px_6px_rgba(0,0,0,0.95)]">
              Sign in to sync your watchlist, ratings, and viewing progress across devices on AnixTV.
            </p>
          </div>
        </div>
      </main>
    </div>
  )
}
