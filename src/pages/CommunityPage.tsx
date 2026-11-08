import { useSEO } from '@/hooks/useSEO'
import CommunityChatView from '@/components/community/CommunityChatView'

export default function CommunityPage() {
  useSEO({
    title: 'Community — Cineverse',
    description: 'Cineverse community chat.',
  })

  return (
    <div className="w-full pt-16 md:pt-[70px]">
      <CommunityChatView />
    </div>
  )
}
