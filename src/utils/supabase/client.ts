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

const resilientFetch: typeof fetch = async (input, init) => {
  try {
    return await fetch(input, init)
  } catch (err) {
    if (typeof window !== 'undefined') {
      try {
        let targetUrl: string | null = null
        if (typeof input === 'string') {
          targetUrl = input
        } else if (input instanceof URL) {
          targetUrl = input.toString()
        } else if (input instanceof Request) {
          targetUrl = input.url
        }

        if (targetUrl && targetUrl.includes('hreiomdmiqqazuxlvyep.supabase.co')) {
          const proxiedUrl = targetUrl.replace('https://hreiomdmiqqazuxlvyep.supabase.co', '/api/supabase')
          let res: Response
          if (input instanceof Request) {
            res = await fetch(new Request(proxiedUrl, input))
          } else {
            res = await fetch(proxiedUrl, init)
          }
          if (res.status === 413) {
            throw new Error('Attachment is too large. Please use a smaller image.')
          }
          return res
        }
      } catch {
        // Fall through to throw err
      }
    }
    throw err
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