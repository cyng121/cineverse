import { useState, useEffect, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { User, Eye, EyeOff, AlertCircle, ArrowLeft, CheckCircle2 } from 'lucide-react'
import SpiderWebBackground from '@/components/auth/SpiderWebBackground'
import {
  signInWithCredentials,
  signInWithGoogle,
  getCurrentUser,
  onAuthStateChange,
} from '@/services/auth/authService'
import { supabase } from '@/utils/supabase/client'

export default function AuthPage() {
  const navigate = useNavigate()

  // Pre-filled with user email for smooth experience
  const [username, setUsername] = useState('Cyngcreator1234@gmail.com')
  const [password, setPassword] = useState('••••••••••••')
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  // Handle OAuth callback (both redirect return and popup communication)
  useEffect(() => {
    // 1. If this window was opened as a popup callback
    if (typeof window !== 'undefined' && window.opener && supabase) {
      supabase.auth.getSession().then(({ data: { session } }) => {
        if (session?.user) {
          try {
            window.opener.postMessage({ type: 'CINEVERSE_GOOGLE_AUTH_SUCCESS' }, '*')
          } catch {}
          window.close()
        }
      })
    }

    // 2. Check if URL has hash (#access_token=) or code (?code=) from OAuth redirect
    if (
      typeof window !== 'undefined' &&
      (window.location.hash.includes('access_token') ||
        window.location.search.includes('code=')) &&
      supabase
    ) {
      setIsLoading(true)
      supabase.auth.getSession().then(({ data: { session } }) => {
        if (session?.user) {
          setSuccess(true)
          setIsLoading(false)
          navigate('/profile', { replace: true })
        }
      })
    }

    // 3. If already signed in, immediately redirect to profile
    const existing = getCurrentUser()
    if (existing) {
      setSuccess(true)
      const timer = setTimeout(() => navigate('/profile', { replace: true }), 150)
      return () => clearTimeout(timer)
    }

    // 4. Listen for popup postMessage
    const handleMessage = (e: MessageEvent) => {
      if (e.data?.type === 'CINEVERSE_GOOGLE_AUTH_SUCCESS') {
        setSuccess(true)
        setIsLoading(false)
        navigate('/profile', { replace: true })
      }
    }
    window.addEventListener('message', handleMessage)

    // 5. Listen for top-level redirect state change
    const unsub = onAuthStateChange((user) => {
      if (user) {
        setSuccess(true)
        setIsLoading(false)
        navigate('/profile', { replace: true })
      }
    })

    return () => {
      window.removeEventListener('message', handleMessage)
      unsub()
    }
  }, [navigate])

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setIsLoading(true)

    try {
      const res = await signInWithCredentials(username, password)
      if (res.success) {
        setSuccess(true)
        setTimeout(() => {
          navigate('/profile')
        }, 700)
      } else {
        setError(res.error || 'The resource you requested could not be found.')
      }
    } catch {
      setError('The resource you requested could not be found.')
    } finally {
      setIsLoading(false)
    }
  }

  const handleContinueWithGoogle = async () => {
    setError(null)
    setIsLoading(true)
    try {
      const res = await signInWithGoogle()
      if (!res.success) {
        setError(res.error || 'Google sign in could not be completed.')
        setIsLoading(false)
      }
    } catch {
      setError('Unable to authenticate with Google. Please try again.')
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen w-full bg-[#111215] text-white relative overflow-x-hidden selection:bg-[#E50914] selection:text-white flex flex-col justify-center">
      {/* ─── Back to Browse Link (Accessible on Mobile, Tablet & Desktop) ─── */}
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

      {/* ─── Main Shell: Centered with Generous Tablet & Desktop Left/Right Spacing ─── */}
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

        {/* ─── Right Column: Welcome Back & Google Login Form ─── */}
        <div className="w-full md:w-[360px] lg:w-[420px] xl:w-[460px] shrink-0 relative z-20">
          <div className="w-full">
            {/* Header */}
            <div className="mb-5 sm:mb-7 text-left">
              <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight text-white mb-1.5 sm:mb-2">
                Welcome back
              </h1>
              <p className="text-xs sm:text-sm text-neutral-400">
                Sign in with your Google account or email to continue
              </p>
            </div>

            {/* Success Banner */}
            {success && (
              <div className="mb-5 p-3 sm:p-3.5 rounded-lg bg-emerald-950/40 border border-emerald-500/40 text-emerald-200 text-xs sm:text-sm flex items-center gap-2.5 animate-fade-in">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Signed in successfully! Redirecting...</span>
              </div>
            )}

            {/* Error Banner */}
            {error && (
              <div className="mb-5 p-3 sm:p-3.5 rounded-lg bg-[#2a1215] border border-red-500/40 text-red-200 text-xs sm:text-sm flex items-center gap-2.5 animate-shake">
                <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Google Sign In Button (Prominent) */}
            <button
              type="button"
              onClick={handleContinueWithGoogle}
              disabled={isLoading}
              className="w-full h-11 sm:h-12 min-h-[44px] rounded-lg bg-white hover:bg-neutral-100 active:bg-neutral-200 text-neutral-800 font-semibold text-xs sm:text-sm flex items-center justify-center gap-3 transition-all cursor-pointer shadow-md mb-4 sm:mb-5 active:scale-[0.99] disabled:opacity-60"
            >
              {/* Official Multi-Color Google G SVG Icon */}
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
              <span>Continue with Google</span>
            </button>

            {/* OR Divider */}
            <div className="relative my-4 sm:my-6 flex items-center justify-center">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-white/10" />
              </div>
              <span className="relative px-3 bg-[#111215] text-[11px] font-semibold text-neutral-500 tracking-wider">
                OR
              </span>
            </div>

            {/* Standard Email / Username Form */}
            <form onSubmit={handleSubmit} className="space-y-3.5 sm:space-y-4">
              {/* Email or Username */}
              <div>
                <label
                  htmlFor="username"
                  className="block text-xs sm:text-sm font-medium text-neutral-300 mb-1 sm:mb-1.5"
                >
                  Email or Username
                </label>
                <div className="relative">
                  <input
                    id="username"
                    name="username"
                    type="text"
                    autoComplete="username"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Username or email"
                    className="w-full h-11 sm:h-12 min-h-[44px] px-3.5 sm:px-4 pr-11 rounded-lg bg-[#1a1a1a] focus:bg-[#202020] text-white placeholder-neutral-500 border border-white/10 focus:border-red-500 focus:ring-1 focus:ring-red-500 focus:outline-none transition-colors text-base sm:text-sm"
                  />
                  <User className="w-4 h-4 text-neutral-500 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>

              {/* Password */}
              <div>
                <label
                  htmlFor="password"
                  className="block text-xs sm:text-sm font-medium text-neutral-300 mb-1 sm:mb-1.5"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="w-full h-11 sm:h-12 min-h-[44px] px-3.5 sm:px-4 pr-11 rounded-lg bg-[#1a1a1a] focus:bg-[#202020] text-white placeholder-neutral-500 border border-white/10 focus:border-red-500 focus:ring-1 focus:ring-red-500 focus:outline-none transition-colors text-base sm:text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-1 top-1/2 -translate-y-1/2 w-10 h-10 flex items-center justify-center text-neutral-500 hover:text-neutral-300 transition-colors cursor-pointer"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                {/* Forgot Password Link */}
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
              </div>

              {/* Red Sign In Button */}
              <button
                type="submit"
                disabled={isLoading}
                className="w-full h-11 sm:h-12 min-h-[44px] rounded-lg bg-[#E50914] hover:bg-[#d00812] active:bg-[#b80710] text-white font-semibold text-xs sm:text-sm transition-all shadow-lg shadow-red-950/40 flex items-center justify-center gap-2 cursor-pointer active:scale-[0.99] disabled:opacity-60"
              >
                {isLoading ? (
                  <div className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                ) : (
                  <span>Sign In</span>
                )}
              </button>
            </form>

            {/* Sign Up Footer Link */}
            <div className="mt-6 sm:mt-8 text-center text-xs sm:text-sm text-neutral-400">
              <span>Don't have an account?</span>{' '}
              <button
                type="button"
                onClick={handleContinueWithGoogle}
                className="text-[#E50914] hover:underline font-semibold transition-colors cursor-pointer"
              >
                Sign up with Google
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
