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

export const supabase: SupabaseClient = createClient(supabaseUrl, supabaseKey, {
  auth: {
    flowType: 'pkce',
    detectSessionInUrl: true,
    persistSession: true,
    autoRefreshToken: true,
  },
})

export const getSupabaseClient = (): SupabaseClient => supabase

export default supabase
