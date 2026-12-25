import { Server, RotateCw } from 'lucide-react'
import type {
  ActiveWatchProviderId,
  ProviderAvailability,
  StreamProvider,
} from '@/services/providers/providerRegistry'

interface ServerSwitcherProps {
  providers: StreamProvider[]
  activeProviderId: ActiveWatchProviderId
  vidlyAvailability: ProviderAvailability
  onSelectProvider: (providerId: ActiveWatchProviderId) => void
  onReload: () => void
}

/**
 * Clean server switcher displayed directly below the player so there are
 * zero overlays on top of the video stream.
 */
export default function ServerSwitcher({
  providers,
  activeProviderId,
  vidlyAvailability,
  onSelectProvider,
  onReload,
}: ServerSwitcherProps) {
  return (
    <div className="flex items-center justify-between gap-3 py-1">
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5 min-w-0">
        <div className="flex items-center gap-1.5 text-white/50 text-xs font-semibold shrink-0 pr-1">
          <Server className="w-3.5 h-3.5" />
          <span>Server</span>
        </div>

        {providers.map((provider, index) => {
          const id = provider.id as ActiveWatchProviderId
          const isActive = id === activeProviderId
          const isUnavailable = id === 'vidly' && vidlyAvailability === 'unavailable'

          return (
            <button
              key={provider.id}
              type="button"
              disabled={isUnavailable}
              onClick={() => onSelectProvider(id)}
              title={
                isUnavailable
                  ? `${provider.name} does not have this title yet`
                  : provider.tagline
              }
              className={`flex items-center gap-2 px-3.5 py-2 rounded-full text-xs font-semibold border transition-all shrink-0 whitespace-nowrap active:scale-95 ${
                isUnavailable
                  ? 'bg-white/[0.03] border-white/5 text-white/30 cursor-not-allowed'
                  : isActive
                    ? 'bg-[#E50914] border-[#E50914] text-white shadow-lg shadow-[#E50914]/20 cursor-pointer'
                    : 'bg-white/10 hover:bg-white/20 border-white/10 text-white/85 hover:text-white cursor-pointer'
              }`}
            >
              <span className="opacity-70">{index + 1}</span>
              <span>{provider.name}</span>
              {isUnavailable && (
                <span className="text-[10px] font-medium text-white/30">
                  (Unavailable)
                </span>
              )}
            </button>
          )
        })}
      </div>

      <button
        type="button"
        onClick={onReload}
        title="Reload player"
        aria-label="Reload player"
        className="flex items-center gap-1.5 px-3 py-2 rounded-full bg-white/10 hover:bg-white/20 border border-white/10 text-white/80 hover:text-white text-xs font-semibold transition-all cursor-pointer active:scale-95 shrink-0 whitespace-nowrap"
      >
        <RotateCw className="w-3.5 h-3.5" />
        <span className="hidden sm:inline">Reload</span>
      </button>
    </div>
  )
}
