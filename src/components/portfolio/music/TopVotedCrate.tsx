import { useRef } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'
import { ArrowBigUp, Disc3, Play, Trophy } from 'lucide-react'
import { getTrackThumbnail, parseTrackDisplay, safeHexAccent } from '@/lib/musicMeta'
import type { MusicTrack } from '@/types/portfolio'
import { cn } from '@/lib/utils'

gsap.registerPlugin(ScrollTrigger, useGSAP)

interface TopVotedCrateProps {
  tracks: MusicTrack[]
  activeTrackId: string
  votedTrackIds: string[]
  totalVotes: number
  onSelect: (track: MusicTrack) => void
  onUpvote: (track: MusicTrack, e: React.MouseEvent<HTMLButtonElement>) => void
}

const PODIUM_ACCENTS = [
  {
    label: '01',
    ring: 'border-amber-500/50 dark:border-amber-400/50',
    badge: 'text-amber-900 dark:text-amber-300 bg-amber-500/18 border-amber-600/40 dark:border-amber-400/45',
  },
  {
    label: '02',
    ring: 'border-slate-400/50 dark:border-slate-300/40',
    badge: 'text-slate-900 dark:text-slate-200 bg-slate-500/15 border-slate-500/40 dark:border-slate-300/40',
  },
  {
    label: '03',
    ring: 'border-orange-500/45 dark:border-orange-400/40',
    badge: 'text-orange-900 dark:text-orange-300 bg-orange-500/18 border-orange-600/40 dark:border-orange-400/40',
  },
]

// Top 3 Community Upvoted Vinyl Sleeve Plinths.
// Features peeking vinyl discs that glide out smoothly on hover/focus (GPU transform only)
// and valid sibling buttons (zero nested interactive controls for WCAG 2.2 compliance).
export function TopVotedCrate({
  tracks,
  activeTrackId,
  votedTrackIds,
  totalVotes,
  onSelect,
  onUpvote,
}: TopVotedCrateProps) {
  const sectionRef = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const mm = gsap.matchMedia()
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const cards = sectionRef.current?.querySelectorAll('[data-crate-card]')
        if (!cards?.length) return
        gsap.fromTo(
          cards,
          { opacity: 0, y: 26, scale: 0.97 },
          {
            opacity: 1,
            y: 0,
            scale: 1,
            duration: 0.62,
            stagger: 0.08,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: sectionRef.current,
              start: 'top 90%',
              once: true,
            },
          },
        )
      })
      return () => mm.revert()
    },
    { scope: sectionRef, dependencies: [tracks.length] },
  )

  if (tracks.length === 0) return null

  return (
    <div ref={sectionRef} className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-amber-400/35 bg-amber-500/12">
            <Trophy className="h-4 w-4 text-amber-400" aria-hidden="true" />
          </span>
          <div>
            <h2 className="font-heading text-lg font-bold tracking-tight text-foreground sm:text-xl">
              Top Voted Crate
            </h2>
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground tabular-nums">
              {totalVotes > 0
                ? `${totalVotes} community upvote${totalVotes === 1 ? '' : 's'} · Upvotes only`
                : 'Tap upvote to rank your favorites'}
            </p>
          </div>
        </div>
      </div>

      {/* Horizontal scroll-snap reel on phones, 3-column architectural row on md+ */}
      <ol className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 md:mx-0 md:grid md:grid-cols-3 md:gap-5 md:overflow-visible md:px-0 md:pb-0">
        {tracks.map((track, idx) => {
          const accent = safeHexAccent(track.coverColor, '#6366f1')
          const styleMeta = PODIUM_ACCENTS[idx] ?? PODIUM_ACCENTS[2]
          const meta = parseTrackDisplay(track)
          const thumb = getTrackThumbnail(track)
          const isActive = track.id === activeTrackId
          const hasVoted = votedTrackIds.includes(track.id)
          const votes = track.votes ?? 0

          return (
            <li
              key={`podium-${track.id}`}
              data-crate-card
              className="group relative flex w-[84%] shrink-0 snap-center flex-col justify-between overflow-hidden rounded-3xl border border-border bg-card/65 p-4 transition-colors duration-300 hover:border-[color-mix(in_srgb,var(--brand)_48%,transparent)] md:w-auto"
            >
              {/* Soft zero-blur radial podium glow */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-12 -right-12 h-36 w-36 rounded-full opacity-25 transition-opacity duration-300 group-hover:opacity-45"
                style={{ background: `radial-gradient(circle, ${accent} 0%, transparent 72%)` }}
              />

              {/* Selectable vinyl sleeve button */}
              <button
                type="button"
                onClick={() => onSelect(track)}
                aria-label={`Select #${idx + 1} track: ${meta.title} by ${track.artist}`}
                className="press-feedback relative z-10 flex w-full cursor-pointer items-center gap-4 text-left focus-visible:outline-offset-2"
              >
                {/* Album sleeve with peeking spinning disc on hover */}
                <div className="relative h-20 w-24 shrink-0">
                  {/* Peeking vinyl disc behind right edge of sleeve */}
                  <span
                    aria-hidden="true"
                    className="absolute top-1 left-5 h-18 w-18 rounded-full border border-white/15 shadow-lg transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-3.5 group-hover:rotate-45"
                    style={{
                      background:
                        'repeating-radial-gradient(circle at center, rgba(255,255,255,0.06) 0 1px, #0b0e15 2px 4px)',
                    }}
                  >
                    <span
                      className="absolute inset-0 m-auto h-6 w-6 rounded-full border border-white/25"
                      style={{ background: accent }}
                    />
                  </span>

                  {/* Front square sleeve */}
                  <span
                    className={cn(
                      'relative z-10 flex h-20 w-20 items-center justify-center overflow-hidden rounded-2xl border shadow-xl',
                      styleMeta.ring,
                    )}
                    style={{ background: `linear-gradient(135deg, ${accent}, #0f172a)` }}
                  >
                    {thumb.url ? (
                      <img
                        src={thumb.url}
                        alt=""
                        width={96}
                        height={96}
                        loading="lazy"
                        decoding="async"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none'
                        }}
                        className={cn('h-full w-full object-cover', thumb.cropLetterbox && 'scale-[1.38]')}
                      />
                    ) : (
                      <Disc3 className="h-7 w-7 text-white/85" aria-hidden="true" />
                    )}
                    {/* Play overlay indicator */}
                    <span
                      aria-hidden="true"
                      className={cn(
                        'absolute inset-0 flex items-center justify-center bg-black/35 text-white transition-opacity duration-200',
                        isActive ? 'opacity-100' : 'opacity-0 group-hover:opacity-100',
                      )}
                    >
                      <Play className="ml-0.5 h-5 w-5 fill-current" />
                    </span>
                  </span>
                </div>

                {/* Sleeve text metadata */}
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={cn(
                        'inline-flex items-center rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold tracking-wider tabular-nums',
                        isActive ? 'border-[var(--brand)] bg-[var(--brand)]/20 text-foreground' : styleMeta.badge,
                      )}
                    >
                      #{styleMeta.label}
                    </span>
                    {meta.durationLabel && (
                      <span className="font-mono text-[10px] text-muted-foreground tabular-nums">
                        {meta.durationLabel}
                      </span>
                    )}
                  </div>
                  <p
                    className={cn(
                      'line-clamp-2 font-heading text-sm font-bold text-foreground sm:text-[15px]',
                      meta.hasNonLatin ? 'leading-[1.4]' : 'leading-snug',
                    )}
                  >
                    {meta.title}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">{track.artist}</p>
                </div>
              </button>

              {/* Sibling footer bar with upvote action (no nested buttons!) */}
              <div className="relative z-10 mt-3.5 flex items-center justify-between gap-2 border-t border-border/70 pt-3">
                <span className="truncate rounded-full bg-secondary/80 px-2.5 py-0.5 text-[11px] font-medium text-secondary-foreground">
                  {track.mood || 'Featured'}
                </span>

                <button
                  type="button"
                  onClick={(e) => onUpvote(track, e)}
                  disabled={hasVoted}
                  aria-label={
                    hasVoted
                      ? `Upvoted ${meta.title} (${votes} vote${votes === 1 ? '' : 's'})`
                      : `Upvote ${meta.title} (${votes} vote${votes === 1 ? '' : 's'})`
                  }
                  className={cn(
                    'press-feedback inline-flex min-h-8 shrink-0 items-center gap-1 rounded-full border px-3 font-mono text-xs font-semibold tabular-nums transition-colors',
                    hasVoted
                      ? 'cursor-default border-[var(--brand)]/60 bg-[var(--brand)]/18 text-foreground'
                      : 'cursor-pointer border-border bg-background/70 text-foreground hover:border-[var(--brand)] hover:bg-secondary',
                  )}
                >
                  <ArrowBigUp
                    className={cn('h-3.5 w-3.5', hasVoted && 'fill-current')}
                    style={{ color: hasVoted ? accent : undefined }}
                    aria-hidden="true"
                  />
                  <span>{votes}</span>
                </button>
              </div>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
