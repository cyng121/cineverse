import { useState, useEffect, useRef, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Mail, Lock, Eye, EyeOff, AlertCircle, ArrowLeft, CheckCircle2, UserPlus, LogIn, Compass, HelpCircle } from 'lucide-react'
import SpiderWebBackground from '@/components/auth/SpiderWebBackground'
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

export default function AuthPage() {
  const navigate = useNavigate()

  useSEO({
    title: 'Account Authentication | Cineverse',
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
  const activePopupRef = useRef<Window | null>(null)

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
          // Immediately post the authorization code to opener in case opener holds PKCE verifier
          try {
            window.opener.postMessage({ type: 'CINEVERSE_GOOGLE_AUTH_CODE', code: authCode }, '*')
          } catch {}

          // Also attempt to exchange code directly in this window
          exchangeAuthCode(authCode).then((res) => {
            if (res.success) {
              try {
                window.opener?.postMessage({ type: 'CINEVERSE_GOOGLE_AUTH_SUCCESS' }, '*')
              } catch {}
              window.close()
            } else if (supabase) {
              // Check if session is already active via detectSessionInUrl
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
            } else {
              // Check fallback session
              if (supabase) {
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
            }
          })
        }
      } else if (window.opener && supabase) {
        // In popup with session but no code in URL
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

  const [showConfigHelp, setShowConfigHelp] = useState(false)

  const handleGuestAccess = () => {
    setIsLoading(true)
    setError(null)
    const guest = signInAsGuest()
    setSuccess(`Welcome, ${guest.name}! Entering Cineverse...`)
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
        // Poll popup closure: if closed by user or after redirect, check if session was established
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
    <div className="min-h-screen w-full bg-[#111215] text-white relative overflow-x-hidden selection:bg-[#E50914] selection:text-white flex flex-col justify-center">
      {/* ─── Back to Browse Link ─── */}
      <div className="absolute top-4 left-4 sm:top-5 sm:left-6 md:top-6 md:left-8 lg:top-7 lg:left-12 z-40">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-white/80 hover:text-white transition-all px-3.5 py-1.5 rounded-full bg-white/10 hover:bg-white/15 backdrop-blur-md border border-white/10 shadow-lg active:scale-95 cursor-pointer"
          aria-label="Back to browse"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Browse</span>
        </Link>
      </div>

      {/* ─── Main Shell: Centered with Generous Spacing ─── */}
      <main className="w-full max-w-7xl mx-auto min-h-screen flex flex-col md:flex-row items-center justify-between px-6 sm:px-8 md:px-12 lg:px-16 xl:px-20 py-16 md:py-8 gap-8 md:gap-10 lg:gap-16">
        {/* ─── Left Column: Vivid White Spider Web + Spider-Man Hero ─── */}
        <div className="relative flex-1 w-full md:w-1/2 flex items-center justify-center min-h-[260px] xs:min-h-[300px] sm:min-h-[360px] md:min-h-[460px] lg:min-h-[560px]">
          {/* Prominent White Spider Web Centered Behind Spider-Man */}
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none overflow-visible">
            <SpiderWebBackground
              centerX={500}
              centerY={500}
              className="w-[165%] h-[165%] sm:w-[155%] sm:h-[155%] md:w-[170%] md:h-[170%] max-w-none opacity-100 drop-shadow-[0_0_20px_rgba(255,255,255,0.22)]"
            />
          </div>

          {/* Ambient Web Corner Glow Accents */}
          <div className="absolute top-0 left-0 w-48 h-48 sm:w-72 sm:h-72 bg-radial from-red-600/15 via-transparent to-transparent pointer-events-none" />
          <div className="absolute bottom-0 left-1/4 w-64 h-64 sm:w-96 sm:h-96 bg-radial from-blue-900/15 via-transparent to-transparent pointer-events-none" />

          {/* Spider-Man Foreground Hero Image */}
          <div className="relative z-10 w-full flex items-center justify-center">
            <img
              src="/images/spiderman.png"
              alt="Spider-Man"
              className="w-full max-w-[260px] xs:max-w-[300px] sm:max-w-[360px] md:max-w-[380px] lg:max-w-[460px] xl:max-w-[540px] object-contain drop-shadow-[0_25px_50px_rgba(0,0,0,0.95)] select-none pointer-events-none transition-transform duration-500 ease-out hover:scale-[1.02]"
              loading="eager"
              decoding="async"
            />
          </div>
        </div>

        {/* ─── Right Column: Welcome & Independent Authentication Form ─── */}
        <div className="w-full md:w-[360px] lg:w-[420px] xl:w-[460px] shrink-0 relative z-20">
          <div className="w-full">
            {/* Header */}
            <div className="mb-5 sm:mb-6 text-left">
              <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight text-white mb-1.5 sm:mb-2">
                {authMode === 'signin' ? 'Welcome back' : 'Create an account'}
              </h1>
              <p className="text-xs sm:text-sm text-neutral-400">
                {authMode === 'signin'
                  ? 'Sign in to access your synchronized profile, watchlist, and ratings'
                  : 'Register your independent account for cross-device profile synchronization'}
              </p>
            </div>

            {/* Auth Mode Toggle Tabs (Sign In vs Sign Up) */}
            <div className="grid grid-cols-2 p-1 mb-5 rounded-lg bg-white/5 border border-white/10">
              <button
                type="button"
                onClick={() => {
                  setAuthMode('signin')
                  setError(null)
                  setSuccess(null)
                }}
                className={`py-2 text-xs sm:text-sm font-semibold rounded-md transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                  authMode === 'signin'
                    ? 'bg-[#E50914] text-white shadow-md'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Sign In</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMode('signup')
                  setError(null)
                  setSuccess(null)
                }}
                className={`py-2 text-xs sm:text-sm font-semibold rounded-md transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                  authMode === 'signup'
                    ? 'bg-[#E50914] text-white shadow-md'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Register</span>
              </button>
            </div>

            {/* Success Banner */}
            {success && (
              <div className="mb-5 p-3 sm:p-3.5 rounded-lg bg-emerald-950/40 border border-emerald-500/40 text-emerald-200 text-xs sm:text-sm flex items-center gap-2.5 animate-fade-in">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>{success}</span>
              </div>
            )}

            {/* Error Banner */}
            {error && (
              <div className="mb-5 p-3 sm:p-3.5 rounded-lg bg-[#2a1215] border border-red-500/40 text-red-200 text-xs sm:text-sm space-y-1.5 animate-shake">
                <div className="flex items-center gap-2.5">
                  <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
                  <span className="font-medium">{error}</span>
                </div>
                {(error.toLowerCase().includes('redirect') ||
                  error.toLowerCase().includes('uri') ||
                  error.toLowerCase().includes('url')) && (
                  <p className="text-[11px] text-red-300/80 pl-6.5">
                    Tip: In your Supabase Dashboard under <strong>Authentication &gt; URL Configuration</strong>, ensure your current app domain is added to <strong>Redirect URLs</strong>.
                  </p>
                )}
              </div>
            )}

            {/* Google Sign In Button (Independent Individual OAuth) */}
            <button
              type="button"
              onClick={handleContinueWithGoogle}
              disabled={isLoading}
              className="w-full h-11 sm:h-12 min-h-[44px] rounded-lg bg-white hover:bg-neutral-100 active:bg-neutral-200 text-neutral-800 font-semibold text-xs sm:text-sm flex items-center justify-center gap-3 transition-all cursor-pointer shadow-md mb-4 sm:mb-5 active:scale-[0.99] disabled:opacity-60"
            >
              <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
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

            {/* OR Divider */}
            <div className="relative my-4 sm:my-6 flex items-center justify-center">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-white/10" />
              </div>
              <span className="relative px-3 bg-[#111215] text-[11px] font-semibold text-neutral-500 tracking-wider">
                OR WITH EMAIL
              </span>
            </div>

            {/* Standard Email & Password Form */}
            <form onSubmit={handleSubmit} className="space-y-3.5 sm:space-y-4">
              {/* Email Address - Starts completely empty */}
              <div>
                <label
                  htmlFor="email-input"
                  className="block text-xs sm:text-sm font-medium text-neutral-300 mb-1 sm:mb-1.5"
                >
                  Email Address
                </label>
                <div className="relative">
                  <input
                    id="email-input"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your email"
                    className="w-full h-11 sm:h-12 min-h-[44px] px-3.5 sm:px-4 pr-11 rounded-lg bg-[#1a1a1a] focus:bg-[#202020] text-white placeholder-neutral-500 border border-white/10 focus:border-red-500 focus:ring-1 focus:ring-red-500 focus:outline-none transition-colors text-base sm:text-sm"
                  />
                  <Mail className="w-4 h-4 text-neutral-500 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>

              {/* Password - Starts completely empty */}
              <div>
                <label
                  htmlFor="password-input"
                  className="block text-xs sm:text-sm font-medium text-neutral-300 mb-1 sm:mb-1.5"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="password-input"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={authMode === 'signin' ? 'current-password' : 'new-password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={authMode === 'signin' ? 'Enter your password' : 'Create a secure password (min. 6 chars)'}
                    className="w-full h-11 sm:h-12 min-h-[44px] px-3.5 sm:px-4 pr-11 rounded-lg bg-[#1a1a1a] focus:bg-[#202020] text-white placeholder-neutral-500 border border-white/10 focus:border-red-500 focus:ring-1 focus:ring-red-500 focus:outline-none transition-colors text-base sm:text-sm"
                  />
                  <div className="absolute right-1 top-1/2 -translate-y-1/2 flex items-center">
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="w-9 h-9 flex items-center justify-center text-neutral-500 hover:text-neutral-300 transition-colors cursor-pointer"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                    <Lock className="w-4 h-4 text-neutral-500 mr-2 pointer-events-none" />
                  </div>
                </div>

                {authMode === 'signin' && (
                  <div className="flex justify-end mt-1.5 sm:mt-2">
                    <a
                      href="https://accounts.google.com/signin/recovery"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-neutral-400 hover:text-white transition-colors py-0.5"
                    >
                      Forgot password?
                    </a>
                  </div>
                )}
              </div>

              {/* Action Button */}
              <button
                type="submit"
                disabled={isLoading}
                className="w-full h-11 sm:h-12 min-h-[44px] rounded-lg bg-[#E50914] hover:bg-[#d00812] active:bg-[#b80710] text-white font-semibold text-xs sm:text-sm transition-all shadow-lg shadow-red-950/40 flex items-center justify-center gap-2 cursor-pointer active:scale-[0.99] disabled:opacity-60"
              >
                {isLoading ? (
                  <div className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                ) : (
                  <span>{authMode === 'signin' ? 'Sign In to Cineverse' : 'Create Your Account'}</span>
                )}
              </button>
            </form>

            {/* Switch Mode Footer */}
            <div className="mt-6 sm:mt-8 text-center text-xs sm:text-sm text-neutral-400">
              {authMode === 'signin' ? (
                <span>
                  Don't have an account?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('signup')
                      setError(null)
                      setSuccess(null)
                    }}
                    className="text-[#E50914] hover:underline font-semibold transition-colors cursor-pointer"
                  >
                    Register now
                  </button>
                </span>
              ) : (
                <span>
                  Already have an account?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('signin')
                      setError(null)
                      setSuccess(null)
                    }}
                    className="text-[#E50914] hover:underline font-semibold transition-colors cursor-pointer"
                  >
                    Sign in here
                  </button>
                </span>
              )}
            </div>

            {/* Quick Guest Explorer Option */}
            <div className="mt-5 pt-4 border-t border-white/10 text-center">
              <button
                type="button"
                onClick={handleGuestAccess}
                disabled={isLoading}
                className="w-full h-11 min-h-[44px] rounded-lg bg-white/5 hover:bg-white/10 active:bg-white/15 border border-white/15 text-neutral-200 hover:text-white font-medium text-xs sm:text-sm flex items-center justify-center gap-2 transition-all cursor-pointer shadow-sm"
              >
                <Compass className="w-4 h-4 text-red-500" />
                <span>Explore as Guest (Instant Access)</span>
              </button>
              <p className="text-[11px] text-neutral-400 mt-2">
                Browse movies, TV shows, anime, watch trailers, and rate titles without signing in.
              </p>
            </div>

            {/* Supabase URL Configuration Help for Mobile/Custom Domains */}
            <div className="mt-4 text-center">
              <button
                type="button"
                onClick={() => setShowConfigHelp(!showConfigHelp)}
                className="inline-flex items-center gap-1.5 text-[11px] text-neutral-400 hover:text-neutral-200 transition-colors cursor-pointer py-1"
              >
                <HelpCircle className="w-3.5 h-3.5 text-neutral-500" />
                <span>Redirecting to localhost:3000 on mobile? Quick fix</span>
              </button>

              {showConfigHelp && (
                <div className="mt-2.5 p-3.5 rounded-lg bg-neutral-900/95 border border-white/15 text-left text-xs text-neutral-300 space-y-2 animate-fade-in shadow-2xl">
                  <p className="font-semibold text-white text-[12px] flex items-center gap-1.5">
                    <span>Why did localhost:3000 refuse to connect?</span>
                  </p>
                  <p className="text-[11px] text-neutral-400 leading-relaxed">
                    By default, new Supabase projects set their redirect callback to <code className="text-red-400 bg-black/60 px-1 py-0.5 rounded">http://localhost:3000</code>. On a mobile phone or live deployment, <code className="text-red-400 bg-black/60 px-1 py-0.5 rounded">localhost</code> does not exist, causing <strong className="text-white">ERR_CONNECTION_REFUSED</strong>.
                  </p>
                  <div className="pt-1 border-t border-white/10 text-[11px] space-y-1.5">
                    <p className="font-medium text-white">How to fix in your Supabase Dashboard:</p>
                    <ol className="list-decimal list-inside space-y-1 text-neutral-300 pl-1">
                      <li>Open <span className="text-white font-medium">Supabase Dashboard &gt; Authentication &gt; URL Configuration</span>.</li>
                      <li>
                        Set <span className="text-white font-medium">Site URL</span> to your live app URL:
                        <div className="mt-1 p-1.5 bg-black/60 rounded text-[10px] font-mono text-emerald-400 break-all select-all">
                          {typeof window !== 'undefined' ? window.location.origin : 'https://...'}
                        </div>
                      </li>
                      <li>
                        Under <span className="text-white font-medium">Redirect URLs</span>, add wildcard:
                        <div className="mt-1 p-1.5 bg-black/60 rounded text-[10px] font-mono text-emerald-400 break-all select-all">
                          {typeof window !== 'undefined' ? `${window.location.origin}/**` : 'https://.../**'}
                        </div>
                      </li>
                      <li>Click <span className="text-white font-medium">Save</span>. Google OAuth & Email verification will now redirect back to your live app!</li>
                    </ol>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
