import { useSEO } from '@/hooks/useSEO'
import { supabase } from '@/utils/supabase/client'
import ModerationPanel from '@/components/moderation/ModerationPanel'

/** Moderator dashboard. Renders nothing for non-moderators (the database enforces access). */
export default function ModerationPage() {
  useSEO({
    title: 'Moderation — Cineverse',
    description: 'Cineverse community moderation.',
  })

  return (
    <div className="w-full pt-16 md:pt-[70px] min-h-[calc(100vh-4rem)]">
      <ModerationPanel supabase={supabase} />
    </div>
  )
}
