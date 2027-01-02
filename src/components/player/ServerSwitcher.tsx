import { motion } from 'framer-motion'
import {
  Server,
  RotateCw,
  PlayCircle,
  MonitorPlay,
  Flame,
  PlaySquare,
  Tv,
  Zap,
  Captions,
  Subtitles,
  Mic,
  FastForward,
  SkipForward,
  SunDim,
  type LucideIcon,
} from 'lucide-react'
import type {
  ActiveWatchProviderId,
  AniPmTrack,
  AniSnatchTrack,
  ProviderAvailability,
  StreamProvider,
  StrmTrack,
  ZokoTrack,
} from '@/services/providers/providerRegistry'

export type ZokoResolveStatus = 'idle' | 'resolving' | 'ready' | 'unavailable'

interface ServerSwitcherProps {
  providers: StreamProvider[]
  activeProviderId: ActiveWatchProviderId
  vidlyAvailability: ProviderAvailability
  zokoStatus?: ZokoResolveStatus
  zokoTrack?: ZokoTrack
  zokoAutoSkip?: boolean
  zokoAutoNext?: boolean
  aniPmTrack?: AniPmTrack
  aniPmAmbient?: boolean
  strmTrack?: StrmTrack
  aniSnatchTrack?: AniSnatchTrack
  aniSnatchSkipIntro?: boolean
  aniSnatchSkipOutro?: boolean
  onSelectProvider: (providerId: ActiveWatchProviderId) => void
  onSelectZokoTrack?: (track: ZokoTrack) => void
  onToggleZokoAutoSkip?: () => void
  onToggleZokoAutoNext?: () => void
  onSelectAniPmTrack?: (track: AniPmTrack) => void
  onToggleAniPmAmbient?: () => void
  onSelectStrmTrack?: (track: StrmTrack) => void
  onSelectAniSnatchTrack?: (track: AniSnatchTrack) => void
  onToggleAniSnatchSkipIntro?: () => void
  onToggleAniSnatchSkipOutro?: () => void
  onReload: () => void
}

const PROVIDER_ICONS: Record<ActiveWatchProviderId, LucideIcon> = {
  vidrift: PlayCircle,
  vidly: MonitorPlay,
  zokoanime: Flame,
  anipm: PlaySquare,
  strm: Tv,
  anisnatch: Zap,
}

const ZOKO_TRACKS: Array<{ id: ZokoTrack; label: string; icon: LucideIcon }> = [
  { id: 'sub', label: 'Sub', icon: Captions },
  { id: 'hsub', label: 'HSub', icon: Subtitles },
  { id: 'dub', label: 'Dub', icon: Mic },
]

const ANIPM_TRACKS: Array<{ id: AniPmTrack; label: string; icon: LucideIcon }> = [
  { id: 'sub', label: 'Sub', icon: Captions },
  { id: 'dub', label: 'Dub', icon: Mic },
  { id: 'vostfr', label: 'VOSTFR', icon: Subtitles },
]

const STRM_TRACKS: Array<{ id: StrmTrack; label: string; icon: LucideIcon }> = [
  { id: 'sub', label: 'Sub', icon: Captions },
  { id: 'ssub', label: 'SSub', icon: Subtitles },
  { id: 'hsub', label: 'HSub', icon: Subtitles },
  { id: 'dub', label: 'Dub', icon: Mic },
]

const ANISNATCH_TRACKS: Array<{ id: AniSnatchTrack; label: string; icon: LucideIcon }> = [
  { id: 'sub', label: 'Sub', icon: Captions },
  { id: 'dub', label: 'Dub', icon: Mic },
]

const INDICATOR_SPRING = {
  type: 'spring' as const,
  stiffness: 420,
  damping: 34,
  mass: 0.7,
}

/**
 * Clean, flat server switcher displayed directly below the player.
 * Uses crisp Lucide icons, simple text tabs, neutral white active states
 * (no red pills or heavy boxes), and zero overlays over the video.
 */
export default function ServerSwitcher({
  providers,
  activeProviderId,
  vidlyAvailability,
  zokoStatus = 'idle',
  zokoTrack = 'sub',
  zokoAutoSkip = true,
  zokoAutoNext = true,
  aniPmTrack = 'sub',
  aniPmAmbient = false,
  strmTrack = 'sub',
  aniSnatchTrack = 'sub',
  aniSnatchSkipIntro = true,
  aniSnatchSkipOutro = true,
  onSelectProvider,
  onSelectZokoTrack,
  onToggleZokoAutoSkip,
  onToggleZokoAutoNext,
  onSelectAniPmTrack,
  onToggleAniPmAmbient,
  onSelectStrmTrack,
  onSelectAniSnatchTrack,
  onToggleAniSnatchSkipIntro,
  onToggleAniSnatchSkipOutro,
  onReload,
}: ServerSwitcherProps) {
  return (
    <div className="space-y-2.5 pt-1">
      {/* Row 1: Flat Server Tabs + Minimal Reload */}
      <div className="flex items-center justify-between gap-3 border-b border-white/[0.08]">
        <div className="flex items-center gap-4 sm:gap-6 overflow-x-auto no-scrollbar min-w-0">
          <div className="hidden sm:flex items-center gap-1.5 pb-2.5 text-white/40 text-xs font-medium shrink-0">
            <Server className="w-3.5 h-3.5" />
            <span>Server</span>
          </div>

          {providers.map((provider) => {
            const id = provider.id as ActiveWatchProviderId
            const Icon = PROVIDER_ICONS[id] || PlayCircle
            const isActive = id === activeProviderId
            const isVidlyUnavailable = id === 'vidly' && vidlyAvailability === 'unavailable'
            const isAnimeMappedProvider =
              id === 'zokoanime' || id === 'anipm' || id === 'strm' || id === 'anisnatch'
            const isAnimeUnavailable = isAnimeMappedProvider && zokoStatus === 'unavailable'
            const isAnimeResolving = isAnimeMappedProvider && zokoStatus === 'resolving'
            const isUnavailable = isVidlyUnavailable || isAnimeUnavailable

            return (
              <button
                key={provider.id}
                type="button"
                disabled={isUnavailable}
                onClick={() => onSelectProvider(id)}
                title={
                  isVidlyUnavailable
                    ? `${provider.name} does not have this title yet`
                    : isAnimeUnavailable
                      ? 'Could not match this anime on AniList / MyAnimeList'
                      : provider.tagline
                }
                className={`group relative pb-2.5 inline-flex items-center gap-1.5 sm:gap-2 text-xs sm:text-[13px] whitespace-nowrap shrink-0 transition-colors duration-200 ${
                  isUnavailable
                    ? 'text-white/25 cursor-not-allowed'
                    : isActive
                      ? 'text-white font-semibold cursor-pointer'
                      : 'text-white/55 hover:text-white font-normal cursor-pointer'
                }`}
              >
                <Icon
                  className={`w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 transition-colors duration-200 ${
                    isUnavailable
                      ? 'text-white/20'
                      : isActive
                        ? 'text-white'
                        : 'text-white/45 group-hover:text-white'
                  }`}
                />
                <span>{provider.name}</span>
                {isAnimeResolving && (
                  <span className="text-[10px] font-normal text-white/45">(Matching…)</span>
                )}
                {isUnavailable && (
                  <span className="text-[10px] font-normal text-white/25">(N/A)</span>
                )}
                {isActive && (
                  <motion.span
                    layoutId="server-active-indicator"
                    transition={INDICATOR_SPRING}
                    className="absolute left-0 right-0 bottom-0 h-[2px] rounded-full bg-white"
                  />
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
          className="group pb-2.5 inline-flex items-center gap-1.5 text-xs text-white/55 hover:text-white transition-colors duration-200 cursor-pointer shrink-0 whitespace-nowrap"
        >
          <RotateCw className="w-3.5 h-3.5 transition-transform duration-300 group-hover:rotate-180" />
          <span className="hidden sm:inline">Reload</span>
        </button>
      </div>

      {/* Row 2: Flat ZokoAnime Controls — grouped cleanly on the right side */}
      {activeProviderId === 'zokoanime' && (
        <div className="flex flex-wrap items-center justify-between sm:justify-end gap-x-4 gap-y-2 py-0.5 text-xs">
          {/* Audio / Subtitle Track: Sub / HSub / Dub */}
          <div className="flex items-center gap-4">
            {ZOKO_TRACKS.map(({ id, label, icon: Icon }) => {
              const active = zokoTrack === id
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onSelectZokoTrack?.(id)}
                  className={`group relative pb-1 inline-flex items-center gap-1.5 whitespace-nowrap transition-colors duration-200 cursor-pointer ${
                    active ? 'text-white font-semibold' : 'text-white/50 hover:text-white font-normal'
                  }`}
                >
                  <Icon
                    className={`w-3.5 h-3.5 shrink-0 transition-colors ${
                      active ? 'text-white' : 'text-white/40 group-hover:text-white'
                    }`}
                  />
                  <span>{label}</span>
                  {active && (
                    <motion.span
                      layoutId="zoko-track-indicator"
                      transition={INDICATOR_SPRING}
                      className="absolute left-0 right-0 bottom-0 h-[1.5px] rounded-full bg-white/90"
                    />
                  )}
                </button>
              )
            })}
          </div>

          <span
            className="hidden sm:inline-block h-3.5 w-px bg-white/15 shrink-0 mb-0.5"
            aria-hidden="true"
          />

          {/* Playback Toggles: Auto-Skip & Auto-Next */}
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={onToggleZokoAutoSkip}
              title="Automatically skip intros and outros"
              aria-pressed={zokoAutoSkip}
              className={`group pb-1 inline-flex items-center gap-1.5 whitespace-nowrap transition-colors duration-200 cursor-pointer ${
                zokoAutoSkip
                  ? 'text-white font-medium'
                  : 'text-white/45 hover:text-white/80 font-normal'
              }`}
            >
              <FastForward
                className={`w-3.5 h-3.5 shrink-0 ${
                  zokoAutoSkip ? 'text-white' : 'text-white/40 group-hover:text-white/75'
                }`}
              />
              <span>Auto-Skip</span>
              <span
                className={`relative inline-flex h-3.5 w-6 items-center rounded-full transition-colors duration-200 ${
                  zokoAutoSkip ? 'bg-white/90' : 'bg-white/15'
                }`}
              >
                <span
                  className={`inline-block h-2.5 w-2.5 rounded-full transition-transform duration-200 ${
                    zokoAutoSkip
                      ? 'translate-x-3 bg-[#141414]'
                      : 'translate-x-0.5 bg-white/60'
                  }`}
                />
              </span>
            </button>

            <button
              type="button"
              onClick={onToggleZokoAutoNext}
              title="Automatically play next episode when finished"
              aria-pressed={zokoAutoNext}
              className={`group pb-1 inline-flex items-center gap-1.5 whitespace-nowrap transition-colors duration-200 cursor-pointer ${
                zokoAutoNext
                  ? 'text-white font-medium'
                  : 'text-white/45 hover:text-white/80 font-normal'
              }`}
            >
              <SkipForward
                className={`w-3.5 h-3.5 shrink-0 ${
                  zokoAutoNext ? 'text-white' : 'text-white/40 group-hover:text-white/75'
                }`}
              />
              <span>Auto-Next</span>
              <span
                className={`relative inline-flex h-3.5 w-6 items-center rounded-full transition-colors duration-200 ${
                  zokoAutoNext ? 'bg-white/90' : 'bg-white/15'
                }`}
              >
                <span
                  className={`inline-block h-2.5 w-2.5 rounded-full transition-transform duration-200 ${
                    zokoAutoNext
                      ? 'translate-x-3 bg-[#141414]'
                      : 'translate-x-0.5 bg-white/60'
                  }`}
                />
              </span>
            </button>
          </div>
        </div>
      )}

      {/* Row 2: Flat AniPM Controls — grouped cleanly on the right side */}
      {activeProviderId === 'anipm' && (
        <div className="flex flex-wrap items-center justify-between sm:justify-end gap-x-4 gap-y-2 py-0.5 text-xs">
          {/* Audio / Subtitle Track: Sub / Dub / VOSTFR */}
          <div className="flex items-center gap-4">
            {ANIPM_TRACKS.map(({ id, label, icon: Icon }) => {
              const active = aniPmTrack === id
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onSelectAniPmTrack?.(id)}
                  className={`group relative pb-1 inline-flex items-center gap-1.5 whitespace-nowrap transition-colors duration-200 cursor-pointer ${
                    active ? 'text-white font-semibold' : 'text-white/50 hover:text-white font-normal'
                  }`}
                >
                  <Icon
                    className={`w-3.5 h-3.5 shrink-0 transition-colors ${
                      active ? 'text-white' : 'text-white/40 group-hover:text-white'
                    }`}
                  />
                  <span>{label}</span>
                  {active && (
                    <motion.span
                      layoutId="anipm-track-indicator"
                      transition={INDICATOR_SPRING}
                      className="absolute left-0 right-0 bottom-0 h-[1.5px] rounded-full bg-white/90"
                    />
                  )}
                </button>
              )
            })}
          </div>

          <span
            className="hidden sm:inline-block h-3.5 w-px bg-white/15 shrink-0 mb-0.5"
            aria-hidden="true"
          />

          {/* Ambient Mode Toggle (setAmbient) */}
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={onToggleAniPmAmbient}
              title="Toggle AniPM ambient glow mode"
              aria-pressed={aniPmAmbient}
              className={`group pb-1 inline-flex items-center gap-1.5 whitespace-nowrap transition-colors duration-200 cursor-pointer ${
                aniPmAmbient
                  ? 'text-white font-medium'
                  : 'text-white/45 hover:text-white/80 font-normal'
              }`}
            >
              <SunDim
                className={`w-3.5 h-3.5 shrink-0 ${
                  aniPmAmbient ? 'text-white' : 'text-white/40 group-hover:text-white/75'
                }`}
              />
              <span>Ambient</span>
              <span
                className={`relative inline-flex h-3.5 w-6 items-center rounded-full transition-colors duration-200 ${
                  aniPmAmbient ? 'bg-white/90' : 'bg-white/15'
                }`}
              >
                <span
                  className={`inline-block h-2.5 w-2.5 rounded-full transition-transform duration-200 ${
                    aniPmAmbient
                      ? 'translate-x-3 bg-[#141414]'
                      : 'translate-x-0.5 bg-white/60'
                  }`}
                />
              </span>
            </button>
          </div>
        </div>
      )}

      {/* Row 2: Flat STRM Controls — grouped cleanly on the right side */}
      {activeProviderId === 'strm' && (
        <div className="flex flex-wrap items-center justify-between sm:justify-end gap-x-4 gap-y-2 py-0.5 text-xs">
          <div className="flex items-center gap-4">
            {STRM_TRACKS.map(({ id, label, icon: Icon }) => {
              const active = strmTrack === id
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onSelectStrmTrack?.(id)}
                  className={`group relative pb-1 inline-flex items-center gap-1.5 whitespace-nowrap transition-colors duration-200 cursor-pointer ${
                    active ? 'text-white font-semibold' : 'text-white/50 hover:text-white font-normal'
                  }`}
                >
                  <Icon
                    className={`w-3.5 h-3.5 shrink-0 transition-colors ${
                      active ? 'text-white' : 'text-white/40 group-hover:text-white'
                    }`}
                  />
                  <span>{label}</span>
                  {active && (
                    <motion.span
                      layoutId="strm-track-indicator"
                      transition={INDICATOR_SPRING}
                      className="absolute left-0 right-0 bottom-0 h-[1.5px] rounded-full bg-white/90"
                    />
                  )}
                </button>
              )
            })}
          </div>
        </div>
      )}

      {/* Row 2: Flat AniSnatch Controls — grouped cleanly on the right side */}
      {activeProviderId === 'anisnatch' && (
        <div className="flex flex-wrap items-center justify-between sm:justify-end gap-x-4 gap-y-2 py-0.5 text-xs">
          <div className="flex items-center gap-4">
            {ANISNATCH_TRACKS.map(({ id, label, icon: Icon }) => {
              const active = aniSnatchTrack === id
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onSelectAniSnatchTrack?.(id)}
                  className={`group relative pb-1 inline-flex items-center gap-1.5 whitespace-nowrap transition-colors duration-200 cursor-pointer ${
                    active ? 'text-white font-semibold' : 'text-white/50 hover:text-white font-normal'
                  }`}
                >
                  <Icon
                    className={`w-3.5 h-3.5 shrink-0 transition-colors ${
                      active ? 'text-white' : 'text-white/40 group-hover:text-white'
                    }`}
                  />
                  <span>{label}</span>
                  {active && (
                    <motion.span
                      layoutId="anisnatch-track-indicator"
                      transition={INDICATOR_SPRING}
                      className="absolute left-0 right-0 bottom-0 h-[1.5px] rounded-full bg-white/90"
                    />
                  )}
                </button>
              )
            })}
          </div>

          <span
            className="hidden sm:inline-block h-3.5 w-px bg-white/15 shrink-0 mb-0.5"
            aria-hidden="true"
          />

          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={onToggleAniSnatchSkipIntro}
              title="Automatically skip intros"
              aria-pressed={aniSnatchSkipIntro}
              className={`group pb-1 inline-flex items-center gap-1.5 whitespace-nowrap transition-colors duration-200 cursor-pointer ${
                aniSnatchSkipIntro
                  ? 'text-white font-medium'
                  : 'text-white/45 hover:text-white/80 font-normal'
              }`}
            >
              <FastForward
                className={`w-3.5 h-3.5 shrink-0 ${
                  aniSnatchSkipIntro ? 'text-white' : 'text-white/40 group-hover:text-white/75'
                }`}
              />
              <span>Skip Intro</span>
              <span
                className={`relative inline-flex h-3.5 w-6 items-center rounded-full transition-colors duration-200 ${
                  aniSnatchSkipIntro ? 'bg-white/90' : 'bg-white/15'
                }`}
              >
                <span
                  className={`inline-block h-2.5 w-2.5 rounded-full transition-transform duration-200 ${
                    aniSnatchSkipIntro
                      ? 'translate-x-3 bg-[#141414]'
                      : 'translate-x-0.5 bg-white/60'
                  }`}
                />
              </span>
            </button>

            <button
              type="button"
              onClick={onToggleAniSnatchSkipOutro}
              title="Automatically skip outros"
              aria-pressed={aniSnatchSkipOutro}
              className={`group pb-1 inline-flex items-center gap-1.5 whitespace-nowrap transition-colors duration-200 cursor-pointer ${
                aniSnatchSkipOutro
                  ? 'text-white font-medium'
                  : 'text-white/45 hover:text-white/80 font-normal'
              }`}
            >
              <SkipForward
                className={`w-3.5 h-3.5 shrink-0 ${
                  aniSnatchSkipOutro ? 'text-white' : 'text-white/40 group-hover:text-white/75'
                }`}
              />
              <span>Skip Outro</span>
              <span
                className={`relative inline-flex h-3.5 w-6 items-center rounded-full transition-colors duration-200 ${
                  aniSnatchSkipOutro ? 'bg-white/90' : 'bg-white/15'
                }`}
              >
                <span
                  className={`inline-block h-2.5 w-2.5 rounded-full transition-transform duration-200 ${
                    aniSnatchSkipOutro
                      ? 'translate-x-3 bg-[#141414]'
                      : 'translate-x-0.5 bg-white/60'
                  }`}
                />
              </span>
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
