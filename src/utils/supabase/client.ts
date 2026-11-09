import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const globalProc = (globalThis as unknown as { process?: { env?: Record<string, string | undefined> } }).process
const env = (typeof import.meta !== 'undefined' && import.meta.env) || globalProc?.env || {}

const supabaseUrl: string =
  (env.VITE_SUPABASE_URL as string) ||
  (env.NEXT_PUBLIC_SUPABASE_URL as string) ||
  'https://hreiomdmiqqazuxlvyep.supabase.co'

const supabaseKey: string =
  (env.VITE_SUPABASE_ANON_KEY as string) ||
  (env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY as string) ||
  'sb_publishable_vSrK8NCXT8tt2JSvcOTfyQ_Yqkb_RD2'

const DIRECT_HOST = 'https://hreiomdmiqqazuxlvyep.supabase.co'
const PROXY_FLAG = 'cineverse_use_supabase_proxy'

// Some networks block *.supabase.co. After one direct failure we route through
// our own domain (/api/supabase, a Cloudflare Pages Function) for the session.
let useProxy = false
try {
  useProxy = sessionStorage.getItem(PROXY_FLAG) === '1'
} catch {
  /* storage unavailable */
}

const toProxy = (url: string) => url.replace(DIRECT_HOST, '/api/supabase')

const resilientFetch: typeof fetch = async (input, init) => {
  const url =
    typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url
  const isSupabase = url.startsWith(DIRECT_HOST)
  const backup = input instanceof Request ? input.clone() : null

  if (isSupabase && useProxy && typeof window !== 'undefined') {
    return input instanceof Request
      ? fetch(new Request(toProxy(url), input))
      : fetch(toProxy(url), init)
  }

  try {
    return await fetch(input, init)
  } catch (err) {
    if (!isSupabase || typeof window === 'undefined') throw err
    useProxy = true
    try {
      sessionStorage.setItem(PROXY_FLAG, '1')
    } catch {
      /* ignore */
    }
    const res = backup
      ? await fetch(new Request(toProxy(url), backup))
      : await fetch(toProxy(url), init)
    if (res.status === 413) throw new Error('Attachment is too large. Please use a smaller image.')
    return res
  }
}

export const supabase: SupabaseClient = createClient(supabaseUrl, supabaseKey, {
  auth: {
    flowType: 'pkce',
    detectSessionInUrl: true,
    persistSession: true,
    autoRefreshToken: true,
  },
  global: {
    fetch: resilientFetch,
  },
})

export const getSupabaseClient = (): SupabaseClient => supabase

export default supabase