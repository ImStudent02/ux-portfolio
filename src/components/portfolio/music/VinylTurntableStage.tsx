import { useRef, useState } from 'react'
import { gsap } from 'gsap'
import { useGSAP } from '@gsap/react'
import { Disc3, ExternalLink, Headphones, Pause, Play } from 'lucide-react'
import { MusicAudioStage } from '@/components/three/MusicAudioStage'
import { getContrastInk, getTrackThumbnail, safeHexAccent } from '@/lib/musicMeta'
import { prefersReducedMotion } from '@/motion/surpriseEngine'
import type { MusicTrack } from '@/types/portfolio'
import { cn } from '@/lib/utils'

gsap.registerPlugin(useGSAP)

interface VinylTurntableStageProps {
  track: MusicTrack
  driveEmbedUrl: string | null
  driveOpen: boolean
  isNativeAudio: boolean
  isYouTube: boolean
  isPlaying: boolean
  isBuffering?: boolean
  visualizerEnabled: boolean
  isDarkTheme: boolean
  secondaryHex: string
  audioElement: HTMLAudioElement | null
  canAnalyseAudio: boolean
  canStep: boolean
  onPrimaryAction: () => void
  onStep: (delta: -1 | 1) => void
  onToggleDrive?: (open: boolean) => void
}

// Apple-design exponential momentum projection for swipe/flick gestures
function projectMomentum(velocityPxPerSec: number, decelerationRate = 0.996): number {
  return ((velocityPxPerSec / 1000) * decelerationRate) / (1 - decelerationRate)
}

// Music-first spatial Turntable Deck.
// - Always keeps the vinyl platter, Three.js GLSL reactive halo, and animated tonearm front & center.
// - Smoothly pauses vinyl rotation in place via animation-play-state (zero angular jump).
// - Supports 1:1 Pointer-Event horizontal swipe with velocity handoff & momentum projection to switch tracks.
// - Only Google Drive tracks (no JS audio API) toggle a compact preview embed on click.
export function VinylTurntableStage({
  track,
  driveEmbedUrl,
  driveOpen,
  isNativeAudio,
  isYouTube,
  isPlaying,
  isBuffering = false,
  visualizerEnabled,
  isDarkTheme,
  secondaryHex,
  audioElement,
  canAnalyseAudio,
  canStep,
  onPrimaryAction,
  onStep,
  onToggleDrive,
}: VinylTurntableStageProps) {
  const stageRef = useRef<HTMLDivElement>(null)
  const deckSwipeRef = useRef<HTMLDivElement>(null)
  const tonearmRef = useRef<SVGGElement>(null)
  const discSwapRef = useRef<HTMLDivElement>(null)

  const [dragOffset, setDragOffset] = useState(0)
  const [dragging, setDragging] = useState(false)
  const suppressClickRef = useRef(false)
  const dragStateRef = useRef<{
    active: boolean
    pointerId: number
    startX: number
    startY: number
    committed: boolean
    history: Array<{ x: number; t: number }>
  }>({
    active: false,
    pointerId: -1,
    startX: 0,
    startY: 0,
    committed: false,
    history: [],
  })

  const accent = safeHexAccent(track.coverColor, '#6366f1')
  const ink = getContrastInk(accent)
  const thumb = getTrackThumbnail(track)
  const isDrive = track.sourceType === 'drive'
  const showDriveIframe = isDrive && driveOpen

  // Animate tonearm smoothly onto the spinning vinyl groove when playing
  useGSAP(
    () => {
      if (!tonearmRef.current) return
      if (prefersReducedMotion()) {
        gsap.set(tonearmRef.current, { rotation: isPlaying ? 0 : -26, svgOrigin: '240 46' })
        return
      }
      gsap.to(tonearmRef.current, {
        rotation: isPlaying ? 0 : -26,
        svgOrigin: '240 46',
        duration: 0.72,
        ease: isPlaying ? 'power3.out' : 'power2.inOut',
        overwrite: 'auto',
      })
    },
    { scope: stageRef, dependencies: [isPlaying, showDriveIframe] },
  )

  // Subtle physical drop settle when switching tracks
  useGSAP(
    () => {
      if (!discSwapRef.current || prefersReducedMotion()) return
      gsap.fromTo(
        discSwapRef.current,
        { scale: 0.94, opacity: 0.72 },
        { scale: 1, opacity: 1, duration: 0.45, ease: 'power3.out', overwrite: 'auto' },
      )
    },
    { scope: stageRef, dependencies: [track.id, showDriveIframe] },
  )

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!canStep || showDriveIframe || e.button > 0) return
    if ((e.target as HTMLElement).closest('button, a')) return
    dragStateRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      committed: false,
      history: [{ x: e.clientX, t: performance.now() }],
    }
    setDragging(true)
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragStateRef.current
    if (!d.active || d.pointerId !== e.pointerId) return
    const dx = e.clientX - d.startX
    const dy = e.clientY - d.startY

    if (!d.committed) {
      if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) {
        d.active = false
        setDragging(false)
        setDragOffset(0)
        return
      }
      if (Math.abs(dx) > 10) {
        d.committed = true
        e.currentTarget.setPointerCapture(e.pointerId)
      } else {
        return
      }
    }

    const now = performance.now()
    d.history.push({ x: e.clientX, t: now })
    if (d.history.length > 5) d.history.shift()

    const maxPull = 140
    const clamped = Math.sign(dx) * ((Math.abs(dx) * maxPull * 0.65) / (maxPull + 0.65 * Math.abs(dx)))
    setDragOffset(clamped)
  }

  const finishDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragStateRef.current
    if (!d.active || d.pointerId !== e.pointerId) return
    d.active = false
    setDragging(false)

    if (d.committed) {
      suppressClickRef.current = true
      window.setTimeout(() => {
        suppressClickRef.current = false
      }, 60)
      try {
        e.currentTarget.releasePointerCapture(e.pointerId)
      } catch {
        // Ignore if capture was already released
      }

      const dx = e.clientX - d.startX
      const first = d.history[0]
      const last = d.history[d.history.length - 1]
      const dt = Math.max(16, (last?.t ?? 16) - (first?.t ?? 0))
      const velocity = (((last?.x ?? e.clientX) - (first?.x ?? e.clientX)) / dt) * 1000
      const projected = dx + projectMomentum(velocity, 0.996)

      if (projected < -110) {
        onStep(1)
      } else if (projected > 110) {
        onStep(-1)
      }
    }
    setDragOffset(0)
  }

  return (
    <div ref={stageRef} className="relative flex flex-col justify-between gap-3.5">
      {/* Main Visual Turntable Well */}
      <div
        ref={deckSwipeRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        className={cn(
          'relative flex min-h-[300px] w-full items-center justify-center overflow-hidden rounded-[26px] border select-none sm:min-h-[350px] lg:min-h-[390px]',
          isDarkTheme ? 'border-white/12 bg-black/35' : 'border-black/10 bg-black/[0.04]',
          !showDriveIframe && canStep && 'touch-pan-y cursor-grab active:cursor-grabbing',
        )}
      >
        {showDriveIframe ? (
          /* Google Drive fallback preview frame (Drive does not expose an audio JS API) */
          <div ref={discSwapRef} className="relative flex h-full w-full flex-col justify-center bg-black/80 p-4">
            {driveEmbedUrl ? (
              <iframe
                key={driveEmbedUrl}
                src={driveEmbedUrl}
                title={track.title}
                loading="lazy"
                allow="autoplay"
                className="h-44 w-full rounded-xl border-0 bg-black"
              />
            ) : (
              <div role="alert" className="rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-center text-xs text-destructive">
                Could not parse a valid Google Drive embed URL. Check it in Admin Studio → My Music.
              </div>
            )}
          </div>
        ) : (
          /* Pure Music Turntable: Three.js GLSL reactive aura + opaque obsidian vinyl + animated tonearm */
          <div className="relative flex h-full w-full flex-col items-center justify-center gap-4 pt-6 pb-4">
            <MusicAudioStage
              accentHex={accent}
              secondaryHex={secondaryHex}
              isDarkTheme={isDarkTheme}
              isPlaying={isPlaying}
              enabled={visualizerEnabled}
              trackId={track.id}
              audioElement={audioElement}
              canAnalyseAudio={canAnalyseAudio}
            />

            {!visualizerEnabled && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 transition-opacity duration-500"
                style={{
                  background: `radial-gradient(circle at 50% 50%, color-mix(in srgb, ${accent} ${isPlaying ? '36%' : '18%'}, transparent) 0%, transparent 66%)`,
                }}
              />
            )}

            {/* Physical Platter + Swipe Offset Wrapper */}
            <div
              ref={discSwapRef}
              className={cn(
                'relative z-10 flex items-center justify-center',
                !dragging && 'transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]',
              )}
              style={{
                transform: `translate3d(${dragOffset.toFixed(1)}px, 0, 0) rotate(${(dragOffset * 0.08).toFixed(2)}deg)`,
              }}
            >
              {/* Soft ground contact shadow under platter */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-2 translate-y-4 rounded-full bg-black/45 opacity-60"
                style={{ boxShadow: `0 24px 60px -12px ${accent}55` }}
              />

              {/* Spinning Vinyl Disc (opaque dark obsidian grooves so light themes never show white rings) */}
              <button
                type="button"
                onClick={() => {
                  if (suppressClickRef.current) return
                  onPrimaryAction()
                }}
                aria-label={isPlaying ? `Pause ${track.title}` : `Play ${track.title}`}
                className="press-feedback group relative flex h-56 w-56 cursor-pointer items-center justify-center rounded-full border border-white/15 shadow-2xl focus-visible:outline-offset-4 sm:h-64 sm:w-64 lg:h-72 lg:w-72"
                style={{
                  backgroundColor: '#0a0d14',
                  backgroundImage: `
                    repeating-radial-gradient(
                      circle at center,
                      #141925 0px,
                      #141925 1px,
                      #0a0d14 2px,
                      #0a0d14 5px
                    )
                  `,
                }}
              >
                <span
                  aria-hidden="true"
                  className="music-vinyl-rotor absolute inset-0 flex items-center justify-center rounded-full"
                  style={{ animationPlayState: isPlaying ? 'running' : 'paused' }}
                >
                  {/* Conic anisotropic sheen */}
                  <span
                    className="pointer-events-none absolute inset-0 rounded-full opacity-45"
                    style={{
                      background:
                        'conic-gradient(from 15deg, transparent 0deg, rgba(255,255,255,0.22) 32deg, transparent 68deg, transparent 180deg, rgba(255,255,255,0.16) 215deg, transparent 254deg)',
                    }}
                  />

                  {/* Edge-to-edge album artwork center label */}
                  <span
                    className="relative flex h-[52%] w-[52%] items-center justify-center overflow-hidden rounded-full border-2 shadow-inner"
                    style={{
                      borderColor: `color-mix(in srgb, ${accent} 75%, white 20%)`,
                      background: `radial-gradient(circle at 32% 30%, ${accent}, #0c101a 90%)`,
                    }}
                  >
                    {thumb.url ? (
                      <img
                        src={thumb.url}
                        alt=""
                        width={240}
                        height={240}
                        decoding="async"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none'
                        }}
                        className={cn('h-full w-full object-cover', thumb.cropLetterbox && 'scale-[1.42]')}
                      />
                    ) : (
                      <Disc3 className="h-10 w-10 text-white/85" aria-hidden="true" />
                    )}
                    <span
                      className="pointer-events-none absolute inset-0 rounded-full"
                      style={{
                        background:
                          'radial-gradient(circle at center, transparent 12%, rgba(0,0,0,0.08) 70%, rgba(0,0,0,0.35) 100%)',
                      }}
                    />
                  </span>

                  {/* Metallic spindle center */}
                  <span className="absolute h-5 w-5 rounded-full border border-white/55 bg-background shadow-md" />
                  <span className="absolute h-1.5 w-1.5 rounded-full" style={{ background: accent }} />
                </span>

                {/* Floating center play/pause medallion */}
                <span
                  aria-hidden="true"
                  className={cn(
                    'relative z-20 flex h-13 w-13 items-center justify-center rounded-full border border-white/35 shadow-xl backdrop-blur-md transition-all duration-200',
                    isPlaying
                      ? 'scale-90 opacity-0 group-hover:scale-100 group-hover:opacity-100'
                      : 'scale-100 opacity-100 group-hover:scale-108',
                    isBuffering && 'animate-pulse',
                  )}
                  style={{
                    background: isPlaying ? 'rgba(7,9,14,0.72)' : accent,
                    color: isPlaying ? '#ffffff' : ink,
                  }}
                >
                  {isPlaying ? (
                    <Pause className="h-5 w-5" />
                  ) : (
                    <Play className="ml-0.5 h-5 w-5 fill-current" />
                  )}
                </span>
              </button>
            </div>

            {/* Precision SVG Tonearm */}
            <svg
              aria-hidden="true"
              viewBox="0 0 280 280"
              className="pointer-events-none absolute inset-0 z-20 m-auto h-full max-h-[340px] w-full max-w-[340px]"
            >
              <defs>
                <linearGradient id="tonearm-metal" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor={isDarkTheme ? '#e2e8f0' : '#334155'} />
                  <stop offset="100%" stopColor={isDarkTheme ? '#64748b' : '#0f172a'} />
                </linearGradient>
              </defs>
              <circle
                cx="240"
                cy="46"
                r="18"
                fill={isDarkTheme ? 'rgba(15,20,32,0.86)' : 'rgba(255,255,255,0.9)'}
                stroke="url(#tonearm-metal)"
                strokeWidth="2"
              />
              <circle cx="240" cy="46" r="8" fill={accent} />

              <g ref={tonearmRef}>
                <rect x="234" y="20" width="12" height="16" rx="4" fill="url(#tonearm-metal)" />
                <path
                  d="M240 46 L232 108 Q226 146 206 168 L186 190"
                  fill="none"
                  stroke="url(#tonearm-metal)"
                  strokeWidth="4.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <rect
                  x="173"
                  y="185"
                  width="18"
                  height="26"
                  rx="3.5"
                  transform="rotate(42 182 198)"
                  fill={isDarkTheme ? '#1e293b' : '#0f172a'}
                  stroke={accent}
                  strokeWidth="1.5"
                />
                <circle cx="174" cy="206" r="2.4" fill={isPlaying ? accent : '#94a3b8'} />
              </g>
            </svg>

            {/* Swipe affordance positioned cleanly BELOW the platter (never overlapped!) */}
            {canStep && (
              <span
                aria-hidden="true"
                className={cn(
                  'pointer-events-none relative z-20 inline-flex whitespace-nowrap rounded-full px-3.5 py-1 font-mono text-[10px] tracking-[0.16em] uppercase',
                  isDarkTheme ? 'bg-black/45 text-white/65' : 'bg-white/85 text-slate-700 border border-black/8',
                )}
              >
                Swipe disc to skip
              </span>
            )}
          </div>
        )}
      </div>

      {/* Music-first deck footer strip */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background/60 px-3 py-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.15em] text-muted-foreground">
          <Headphones className="h-3.5 w-3.5" style={{ color: accent }} aria-hidden="true" />
          <span>
            {isNativeAudio
              ? 'Native Audio Deck'
              : isYouTube
                ? 'Audio Deck · YouTube Stream'
                : 'Audio Deck · Google Drive'}
          </span>
        </span>

        <div className="flex items-center gap-2">
          {isDrive && onToggleDrive && (
            <button
              type="button"
              onClick={() => onToggleDrive(!driveOpen)}
              className="press-feedback inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-full border border-border bg-secondary/70 px-3 text-xs font-medium text-foreground hover:border-[var(--brand)]"
            >
              <span>{driveOpen ? 'Turntable' : 'Open Drive Player'}</span>
            </button>
          )}
          {track.sourceUrl && (
            <a
              href={track.sourceUrl}
              target="_blank"
              rel="noreferrer"
              className="press-feedback inline-flex min-h-8 items-center gap-1.5 rounded-full border border-border bg-secondary/60 px-3 text-xs font-medium text-foreground transition-colors hover:border-[var(--brand)]"
            >
              <span>Open source</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          )}
        </div>
      </div>
    </div>
  )
}
