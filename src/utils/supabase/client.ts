import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const supabaseUrl: string =
  (import.meta.env.VITE_SUPABASE_URL as string) ||
  (import.meta.env.NEXT_PUBLIC_SUPABASE_URL as string) ||
  'https://hreiomdmiqqazuxlvyep.supabase.co'

const supabaseKey: string =
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string) ||
  (import.meta.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY as string) ||
  'sb_publishable_vSrK8NCXT8tt2JSvcOTfyQ_Yqkb_RD2'

export const supabase: SupabaseClient = createClient(supabaseUrl, supabaseKey)

export const getSupabaseClient = (): SupabaseClient => supabase

export default supabase
