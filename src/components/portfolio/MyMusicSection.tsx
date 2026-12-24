import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowBigUp,
  Disc3,
  ExternalLink,
  HardDrive,
  Link2,
  Music2,
  Pause,
  Play,
  PlayCircle,
  Search,
  Settings2,
  SkipBack,
  SkipForward,
  Trophy,
  Upload,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { synthFx } from '@/audio/synthFx'
import { GlassCard, SectionHeader, SurpriseReveal } from '@/components/ui/MotionPrimitives'
import { getAudioBlob } from '@/lib/audioDb'
import { formatBytes, formatTime, resolveMusicEmbed } from '@/lib/musicEmbed'
import { useSurprise } from '@/motion/SurpriseProvider'
import { usePortfolio } from '@/store/portfolioStore'
import type { MusicSourceType, MusicTrack } from '@/types/portfolio'
import { cn } from '@/lib/utils'

interface MyMusicSectionProps {
  onOpenAdmin: () => void
}

const SOURCE_META: Record<MusicSourceType, { label: string; icon: typeof Music2 }> = {
  upload: { label: 'Uploaded File', icon: Upload },
  youtube: { label: 'YouTube', icon: PlayCircle },
  drive: { label: 'Google Drive', icon: HardDrive },
  url: { label: 'Audio URL', icon: Link2 },
}

// Public "My Music" showcase section on the Home page.
// Plays uploaded IndexedDB files & direct audio URLs in a custom player,
// and cleanly embeds YouTube or Google Drive audio links.
export function MyMusicSection({ onOpenAdmin }: MyMusicSectionProps) {
  const { data, votedTrackIds, upvoteMusicTrack } = usePortfolio()
  const { fireBurstAt, notify } = useSurprise()
  const tracks = data.music

  const [selectedId, setSelectedId] = useState<string>('')
  const [query, setQuery] = useState('')
  const [moodFilter, setMoodFilter] = useState('All')
  const [sortMode, setSortMode] = useState<'top' | 'order'>('top')
  const [uploadSrc, setUploadSrc] = useState<string | null>(null)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [muted, setMuted] = useState(false)
  const [volume, setVolume] = useState(0.85)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)

  const audioRef = useRef<HTMLAudioElement>(null)

  const activeTrack: MusicTrack | null = useMemo(
    () => tracks.find((t) => t.id === selectedId) ?? tracks[0] ?? null,
    [selectedId, tracks],
  )

  const activeIndex = activeTrack ? tracks.findIndex((t) => t.id === activeTrack.id) : -1
  const isNativeAudio = activeTrack?.sourceType === 'upload' || activeTrack?.sourceType === 'url'

  const moods = useMemo(() => {
    const unique = Array.from(new Set(tracks.map((t) => t.mood).filter(Boolean)))
    return ['All', ...unique]
  }, [tracks])

  const filteredTracks = useMemo(() => {
    const q = query.trim().toLowerCase()
    const matched = tracks.filter((t) => {
      const moodOk = moodFilter === 'All' || t.mood === moodFilter
      const queryOk =
        !q ||
        t.title.toLowerCase().includes(q) ||
        t.artist.toLowerCase().includes(q) ||
        t.mood.toLowerCase().includes(q)
      return moodOk && queryOk
    })
    if (sortMode === 'order') return matched
    // Sort highest upvotes first (keep original playlist order as tiebreaker)
    const indexMap = new Map(tracks.map((t, i) => [t.id, i]))
    return [...matched].sort((a, b) => {
      const diff = (b.votes ?? 0) - (a.votes ?? 0)
      if (diff !== 0) return diff
      return (indexMap.get(a.id) ?? 0) - (indexMap.get(b.id) ?? 0)
    })
  }, [moodFilter, query, sortMode, tracks])

  // Top 3 leaderboard podium ordered strictly by upvotes
  const topTracks = useMemo(() => {
    const indexMap = new Map(tracks.map((t, i) => [t.id, i]))
    return [...tracks]
      .sort((a, b) => {
        const diff = (b.votes ?? 0) - (a.votes ?? 0)
        if (diff !== 0) return diff
        return (indexMap.get(a.id) ?? 0) - (indexMap.get(b.id) ?? 0)
      })
      .slice(0, 3)
  }, [tracks])

  const totalVotes = useMemo(() => tracks.reduce((sum, t) => sum + (t.votes ?? 0), 0), [tracks])

  // Handle upvote-only click with spark burst + chime feedback
  const handleUpvote = (track: MusicTrack, e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation()
    const added = upvoteMusicTrack(track.id)
    if (added) {
      synthFx.collect(2)
      fireBurstAt(e.clientX, e.clientY, 'soundwave-bars')
      notify('Upvoted!', track.title)
    }
  }

  const embedInfo = useMemo(() => {
    if (!activeTrack || activeTrack.sourceType === 'upload') return null
    return resolveMusicEmbed(activeTrack.sourceUrl, activeTrack.sourceType)
  }, [activeTrack])

  // Load IndexedDB audio blob into a revocable Object URL whenever an uploaded track is selected
  useEffect(() => {
    if (!activeTrack || activeTrack.sourceType !== 'upload') {
      return
    }
    let cancelled = false
    let objectUrl: string | null = null

    getAudioBlob(activeTrack.id)
      .then((blob) => {
        if (cancelled) return
        if (!blob) {
          setUploadSrc(null)
          setUploadError('Audio file not found in this browser. Re-upload it in Admin Studio or use a YouTube / Drive link.')
          return
        }
        objectUrl = URL.createObjectURL(blob)
        setUploadError(null)
        setUploadSrc(objectUrl)
      })
      .catch(() => {
        if (!cancelled) {
          setUploadSrc(null)
          setUploadError('Could not load local audio from browser storage.')
        }
      })

    return () => {
      cancelled = true
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [activeTrack])

  // Keep native audio element volume & mute synced
  useEffect(() => {
    const el = audioRef.current
    if (!el) return
    el.volume = volume
    el.muted = muted
  }, [muted, volume, activeTrack?.id, uploadSrc])

  const audioSrc =
    activeTrack?.sourceType === 'upload'
      ? uploadSrc
      : activeTrack?.sourceType === 'url'
        ? activeTrack.sourceUrl || null
        : null

  const selectTrack = (track: MusicTrack) => {
    synthFx.hover()
    setSelectedId(track.id)
    setUploadSrc(null)
    setCurrentTime(0)
    setDuration(0)
    setUploadError(null)
    setIsPlaying(false)
  }

  const stepTrack = (delta: -1 | 1) => {
    if (tracks.length < 2) return
    const nextIdx = (activeIndex + delta + tracks.length) % tracks.length
    selectTrack(tracks[nextIdx])
  }

  const togglePlay = async () => {
    const el = audioRef.current
    if (!el || !audioSrc) return
    if (el.paused) {
      try {
        await el.play()
        setIsPlaying(true)
      } catch {
        setUploadError('Playback was blocked or the audio source could not be decoded.')
      }
    } else {
      el.pause()
      setIsPlaying(false)
    }
  }

  const handleSeek = (nextTime: number) => {
    const el = audioRef.current
    if (!el) return
    el.currentTime = nextTime
    setCurrentTime(nextTime)
  }

  const activeAccent = activeTrack?.coverColor || 'var(--brand)'
  const activeMeta = activeTrack ? SOURCE_META[activeTrack.sourceType] : null
  const ActiveSourceIcon = activeMeta?.icon ?? Music2

  return (
    <section id="music" className="relative px-4 py-16 sm:px-8 sm:py-24">
      <div className="mx-auto max-w-6xl">
        <SectionHeader
          index="SOUND"
          eyebrow="Now Spinning"
          title="My"
          accent="Music."
          description="Curated studio tracks, YouTube embeds, Google Drive audio, and local uploads — fully managed from Admin Studio."
          action={
            <button
              type="button"
              onClick={onOpenAdmin}
              className="press-feedback inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full border border-border bg-secondary/70 px-4 text-xs font-medium text-foreground hover:border-[var(--brand)]"
            >
              <Settings2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Manage Playlist</span>
            </button>
          }
        />

        {/* Empty state: invites admin to add their first upload, Drive, or YouTube track */}
        {tracks.length === 0 || !activeTrack ? (
          <SurpriseReveal>
            <GlassCard className="card-luxury flex flex-col items-center justify-between gap-6 p-8 text-center sm:flex-row sm:p-10 sm:text-left">
              <div className="flex flex-col items-center gap-5 sm:flex-row">
                <div
                  className="relative flex h-24 w-24 shrink-0 items-center justify-center rounded-full border border-white/15 shadow-2xl"
                  style={{
                    background:
                      'radial-gradient(circle at center, var(--brand) 0 18%, #0c0f18 19% 65%, #1e2436 66% 100%)',
                  }}
                >
                  <Disc3 className="h-9 w-9 text-white/80" aria-hidden="true" />
                </div>
                <div className="max-w-lg space-y-1.5">
                  <p className="font-mono text-[11px] uppercase tracking-[0.2em]" style={{ color: 'var(--brand)' }}>
                    // Deck Ready
                  </p>
                  <h3 className="font-heading text-2xl font-bold text-foreground">Your soundtrack goes here.</h3>
                  <p className="text-sm text-muted-foreground">
                    Upload an MP3/WAV file directly, or paste a <strong>YouTube</strong>, <strong>Google Drive</strong>, or{' '}
                    <strong>direct audio URL</strong> inside Admin Studio → <strong>My Music</strong>.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onOpenAdmin}
                className="press-feedback inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-2 rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground"
              >
                <Music2 className="h-4 w-4" aria-hidden="true" />
                <span>Add First Track</span>
              </button>
            </GlassCard>
          </SurpriseReveal>
        ) : (
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Main Player Stage */}
            <SurpriseReveal className="lg:col-span-7">
              <GlassCard tilt={false} className="card-luxury relative h-full overflow-hidden p-6 sm:p-8">
                {/* Ambient zero-blur glow behind player */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-20 -right-20 h-64 w-64 rounded-full opacity-35"
                  style={{ background: `radial-gradient(circle, ${activeAccent} 0%, transparent 70%)` }}
                />

                <div className="relative z-10 flex h-full flex-col justify-between gap-6">
                  {/* Track Header + Spinning Vinyl */}
                  <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
                    <div
                      className={cn(
                        'relative flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-white/20 shadow-xl',
                        isPlaying && isNativeAudio && 'vinyl-spin',
                      )}
                      style={{
                        background: `radial-gradient(circle at center, ${activeAccent} 0 22%, #0b0e16 23% 56%, #1c2233 58% 60%, #0b0e16 62% 100%)`,
                      }}
                    >
                      {embedInfo?.thumbnailUrl ? (
                        <img
                          src={embedInfo.thumbnailUrl}
                          alt={activeTrack.title}
                          loading="lazy"
                          className="h-full w-full object-cover opacity-85"
                        />
                      ) : (
                        <Disc3 className="h-7 w-7 text-white/90" aria-hidden="true" />
                      )}
                      <span
                        aria-hidden="true"
                        className="absolute h-4 w-4 rounded-full border border-white/50 bg-background"
                      />
                    </div>

                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-background/60 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-foreground"
                        >
                          <ActiveSourceIcon className="h-3 w-3" style={{ color: activeAccent }} aria-hidden="true" />
                          <span>{activeMeta?.label}</span>
                        </span>
                        {activeTrack.mood && (
                          <span className="rounded-full bg-secondary px-2.5 py-0.5 text-[10px] font-medium text-secondary-foreground">
                            {activeTrack.mood}
                          </span>
                        )}
                      </div>
                      <h3 className="truncate font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                        {activeTrack.title}
                      </h3>
                      <p className="truncate text-sm text-muted-foreground">
                        {activeTrack.artist}
                        {activeTrack.sizeBytes ? ` · ${formatBytes(activeTrack.sizeBytes)}` : ''}
                      </p>
                    </div>

                    {/* Active track Upvote pill + GPU-only animated equalizer bars */}
                    <div className="flex shrink-0 items-center gap-3">
                      <button
                        type="button"
                        onClick={(e) => handleUpvote(activeTrack, e)}
                        disabled={votedTrackIds.includes(activeTrack.id)}
                        aria-label={
                          votedTrackIds.includes(activeTrack.id)
                            ? `Upvoted ${activeTrack.title} (${activeTrack.votes ?? 0} votes)`
                            : `Upvote ${activeTrack.title} (${activeTrack.votes ?? 0} votes)`
                        }
                        className={cn(
                          'press-feedback inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition-all',
                          votedTrackIds.includes(activeTrack.id)
                            ? 'cursor-default border-[var(--brand)] bg-[var(--brand)]/20 text-foreground'
                            : 'border-white/20 bg-background/60 text-foreground hover:border-[var(--brand)] hover:bg-secondary',
                        )}
                      >
                        <ArrowBigUp
                          className={cn('h-4 w-4', votedTrackIds.includes(activeTrack.id) && 'fill-current')}
                          style={{ color: activeAccent }}
                          aria-hidden="true"
                        />
                        <span className="font-mono">{activeTrack.votes ?? 0}</span>
                        <span className="hidden sm:inline">
                          {votedTrackIds.includes(activeTrack.id) ? 'Voted' : 'Upvote'}
                        </span>
                      </button>

                      <div aria-hidden="true" className="hidden h-9 items-end gap-1 sm:flex">
                        {[0, 1, 2, 3].map((bar) => (
                          <span
                            key={bar}
                            className={cn(
                              'w-1.5 origin-bottom rounded-full transition-opacity',
                              isPlaying && isNativeAudio ? 'eq-bar opacity-100' : 'opacity-35',
                            )}
                            style={{
                              height: '100%',
                              background: activeAccent,
                              animationDelay: `${bar * 0.14}s`,
                              transform: isPlaying && isNativeAudio ? undefined : `scaleY(${0.28 + bar * 0.12})`,
                            }}
                          />
                        ))}
                      </div>
                    </div>
                  </div>

                  {activeTrack.note && (
                    <p className="rounded-2xl border border-border/80 bg-background/40 px-4 py-2.5 text-xs leading-relaxed text-muted-foreground">
                      {activeTrack.note}
                    </p>
                  )}

                  {/* Player body: native <audio> for uploads / direct URLs, responsive iframe for YouTube / Drive */}
                  {isNativeAudio ? (
                    <div className="space-y-4 rounded-2xl border border-border bg-background/55 p-4 sm:p-5">
                      <audio
                        ref={audioRef}
                        src={audioSrc ?? undefined}
                        preload="metadata"
                        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
                        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime || 0)}
                        onPlay={() => setIsPlaying(true)}
                        onPause={() => setIsPlaying(false)}
                        onEnded={() => {
                          setIsPlaying(false)
                          if (tracks.length > 1) stepTrack(1)
                        }}
                        onError={() => {
                          setIsPlaying(false)
                          if (audioSrc) setUploadError('Unable to play this audio source. Check the file or URL.')
                        }}
                      />

                      {uploadError && (
                        <p role="alert" className="rounded-xl border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                          {uploadError}
                        </p>
                      )}

                      {/* Progress scrubber */}
                      <div className="space-y-1.5">
                        <input
                          type="range"
                          aria-label="Seek track progress"
                          min={0}
                          max={duration || 100}
                          step={0.1}
                          value={Math.min(currentTime, duration || 100)}
                          onChange={(e) => handleSeek(Number(e.target.value))}
                          disabled={!audioSrc || !duration}
                          className="h-1.5 w-full cursor-pointer accent-[var(--brand)] disabled:opacity-40"
                        />
                        <div className="flex justify-between font-mono text-[11px] text-muted-foreground">
                          <span>{formatTime(currentTime)}</span>
                          <span>{duration ? formatTime(duration) : '--:--'}</span>
                        </div>
                      </div>

                      {/* Playback + volume controls */}
                      <div className="flex flex-wrap items-center justify-between gap-4">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            aria-label="Previous track"
                            disabled={tracks.length < 2}
                            onClick={() => stepTrack(-1)}
                            className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-border bg-secondary/70 text-foreground disabled:opacity-35"
                          >
                            <SkipBack className="h-4 w-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            aria-label={isPlaying ? 'Pause track' : 'Play track'}
                            disabled={!audioSrc}
                            onClick={() => void togglePlay()}
                            className="press-feedback flex h-12 w-12 cursor-pointer items-center justify-center rounded-full text-white shadow-lg disabled:opacity-40"
                            style={{ background: activeAccent }}
                          >
                            {isPlaying ? (
                              <Pause className="h-5 w-5" aria-hidden="true" />
                            ) : (
                              <Play className="ml-0.5 h-5 w-5" aria-hidden="true" />
                            )}
                          </button>
                          <button
                            type="button"
                            aria-label="Next track"
                            disabled={tracks.length < 2}
                            onClick={() => stepTrack(1)}
                            className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-border bg-secondary/70 text-foreground disabled:opacity-35"
                          >
                            <SkipForward className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
                            onClick={() => setMuted((m) => !m)}
                            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-border bg-secondary/60 text-foreground"
                          >
                            {muted || volume === 0 ? (
                              <VolumeX className="h-4 w-4" aria-hidden="true" />
                            ) : (
                              <Volume2 className="h-4 w-4" aria-hidden="true" />
                            )}
                          </button>
                          <input
                            type="range"
                            aria-label="Audio volume"
                            min={0}
                            max={1}
                            step={0.05}
                            value={muted ? 0 : volume}
                            onChange={(e) => {
                              const next = Number(e.target.value)
                              setVolume(next)
                              if (next > 0 && muted) setMuted(false)
                            }}
                            className="w-24 cursor-pointer accent-[var(--brand)]"
                          />
                        </div>
                      </div>
                    </div>
                  ) : (
                    /* YouTube or Google Drive embedded frame */
                    <div className="space-y-3">
                      {embedInfo?.embedUrl ? (
                        <div className="relative aspect-video w-full overflow-hidden rounded-2xl border border-white/15 bg-black shadow-xl">
                          <iframe
                            key={embedInfo.embedUrl}
                            src={embedInfo.embedUrl}
                            title={activeTrack.title}
                            loading="lazy"
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                            allowFullScreen
                            className="h-full w-full border-0"
                          />
                        </div>
                      ) : (
                        <div role="alert" className="rounded-2xl border border-destructive/40 bg-destructive/10 p-4 text-xs text-destructive">
                          Could not parse a valid embed URL for this track. Edit it inside Admin Studio → My Music.
                        </div>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                        <span>{embedInfo?.hint ?? 'Embedded player ready — press play inside the frame.'}</span>
                        <div className="flex items-center gap-2">
                          {tracks.length > 1 && (
                            <>
                              <button
                                type="button"
                                aria-label="Previous track"
                                onClick={() => stepTrack(-1)}
                                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-border bg-secondary/70 text-foreground"
                              >
                                <SkipBack className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                aria-label="Next track"
                                onClick={() => stepTrack(1)}
                                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-border bg-secondary/70 text-foreground"
                              >
                                <SkipForward className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            </>
                          )}
                          {activeTrack.sourceUrl && (
                            <a
                              href={activeTrack.sourceUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 rounded-full border border-border bg-secondary/70 px-3 py-1.5 text-[11px] font-medium text-foreground hover:border-[var(--brand)]"
                            >
                              <span>Open source</span>
                              <ExternalLink className="h-3 w-3" aria-hidden="true" />
                            </a>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </GlassCard>
            </SurpriseReveal>

            {/* Right Playlist Queue */}
            <SurpriseReveal delay={0.08} className="lg:col-span-5">
              <GlassCard tilt={false} className="flex h-full flex-col gap-4 p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-mono text-xs uppercase tracking-[0.18em] text-muted-foreground">
                    {sortMode === 'top' ? 'Top Voted' : 'Queue'} ({filteredTracks.length}/{tracks.length})
                  </p>
                  <div className="flex items-center gap-1 rounded-full border border-border bg-background/60 p-0.5">
                    {(
                      [
                        { id: 'top', label: 'Top Voted' },
                        { id: 'order', label: 'Order' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setSortMode(opt.id)}
                        className={cn(
                          'cursor-pointer rounded-full px-2.5 py-1 text-[10px] font-medium transition-colors',
                          sortMode === opt.id ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground',
                        )}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Search + mood filter pills for quick browsing across larger playlists */}
                {tracks.length > 6 && (
                  <div className="space-y-2.5">
                    <div className="relative">
                      <Search
                        className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
                        aria-hidden="true"
                      />
                      <input
                        type="search"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Search tracks, artist, mood…"
                        aria-label="Search playlist tracks"
                        className="h-9 w-full rounded-xl border border-input bg-background/70 pr-3 pl-9 text-xs text-foreground placeholder:text-muted-foreground/60 focus:border-[var(--brand)] focus:outline-none"
                      />
                    </div>
                    {moods.length > 2 && (
                      <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5">
                        {moods.map((m) => (
                          <button
                            key={m}
                            type="button"
                            onClick={() => setMoodFilter(m)}
                            className={cn(
                              'shrink-0 cursor-pointer rounded-full border px-2.5 py-1 text-[10px] font-medium transition-colors',
                              moodFilter === m
                                ? 'border-transparent bg-primary text-primary-foreground'
                                : 'border-border bg-background/50 text-muted-foreground hover:text-foreground',
                            )}
                          >
                            {m}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                <div className="max-h-[420px] space-y-2 overflow-y-auto pr-1">
                  {filteredTracks.length === 0 ? (
                    <p className="py-8 text-center text-xs text-muted-foreground">No tracks match your filter.</p>
                  ) : (
                    filteredTracks.map((track, rankIdx) => {
                      const active = track.id === activeTrack.id
                      const hasVoted = votedTrackIds.includes(track.id)
                      const votes = track.votes ?? 0
                      const meta = SOURCE_META[track.sourceType]
                      const Icon = meta.icon
                      return (
                        <div
                          key={track.id}
                          onClick={() => selectTrack(track)}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault()
                              selectTrack(track)
                            }
                          }}
                          className={cn(
                            'press-feedback flex w-full cursor-pointer items-center gap-2.5 rounded-2xl border p-2.5 text-left transition-all',
                            active
                              ? 'border-[var(--brand)] bg-secondary/80 shadow-sm'
                              : 'border-border bg-background/40 hover:border-white/25 hover:bg-secondary/45',
                          )}
                        >
                          <span className="w-5 shrink-0 text-center font-mono text-[10px] text-muted-foreground">
                            {String(rankIdx + 1).padStart(2, '0')}
                          </span>
                          <span
                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white"
                            style={{ background: track.coverColor || 'var(--brand)' }}
                            aria-hidden="true"
                          >
                            <Icon className="h-4 w-4" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold text-foreground">{track.title}</p>
                            <p className="truncate text-[11px] text-muted-foreground">
                              {track.artist} · {track.mood}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={(e) => handleUpvote(track, e)}
                            disabled={hasVoted}
                            aria-label={hasVoted ? `Upvoted ${track.title} (${votes})` : `Upvote ${track.title} (${votes})`}
                            title={hasVoted ? 'Already upvoted' : 'Upvote this track'}
                            className={cn(
                              'press-feedback inline-flex h-8 shrink-0 items-center gap-0.5 rounded-full border px-2.5 font-mono text-[11px] font-semibold transition-colors',
                              hasVoted
                                ? 'cursor-default border-[var(--brand)]/60 bg-[var(--brand)]/20 text-foreground'
                                : 'cursor-pointer border-border bg-background/70 text-muted-foreground hover:border-[var(--brand)] hover:text-foreground',
                            )}
                          >
                            <ArrowBigUp
                              className={cn('h-3.5 w-3.5', hasVoted && 'fill-current')}
                              style={{ color: hasVoted ? track.coverColor || 'var(--brand)' : undefined }}
                              aria-hidden="true"
                            />
                            <span>{votes}</span>
                          </button>
                        </div>
                      )
                    })
                  )}
                </div>
              </GlassCard>
            </SurpriseReveal>
          </div>
        )}

        {/* Top 3 Community Upvote Leaderboard */}
        {topTracks.length > 0 && (
          <SurpriseReveal delay={0.12} className="mt-6">
            <GlassCard tilt={false} className="card-luxury p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Trophy className="h-4 w-4 text-amber-400" aria-hidden="true" />
                  <h3 className="font-heading text-base font-bold text-foreground">Top Voted Picks</h3>
                </div>
                <span className="font-mono text-[11px] text-muted-foreground">
                  {totalVotes > 0 ? `${totalVotes} total upvotes · Upvotes only` : 'Upvote your favorites — no downvotes'}
                </span>
              </div>

              <div className="grid gap-3 md:grid-cols-3">
                {topTracks.map((track, idx) => {
                  const hasVoted = votedTrackIds.includes(track.id)
                  const rankStyles = ['text-amber-400 border-amber-400/40', 'text-slate-300 border-slate-300/35', 'text-orange-400 border-orange-400/35']
                  return (
                    <div
                      key={`top-${track.id}`}
                      onClick={() => selectTrack(track)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault()
                          selectTrack(track)
                        }
                      }}
                      className="press-feedback flex cursor-pointer items-center gap-3 rounded-2xl border border-border bg-background/50 p-3.5 transition-colors hover:border-[var(--brand)]"
                    >
                      <span
                        className={cn(
                          'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border bg-background/70 font-heading text-sm font-bold',
                          rankStyles[idx] ?? 'text-muted-foreground border-border',
                        )}
                      >
                        #{idx + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-foreground">{track.title}</p>
                        <p className="truncate text-[11px] text-muted-foreground">{track.artist}</p>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => handleUpvote(track, e)}
                        disabled={hasVoted}
                        aria-label={hasVoted ? `Upvoted ${track.title}` : `Upvote ${track.title}`}
                        className={cn(
                          'inline-flex h-8 shrink-0 items-center gap-1 rounded-full border px-2.5 font-mono text-[11px] font-semibold',
                          hasVoted
                            ? 'cursor-default border-[var(--brand)]/60 bg-[var(--brand)]/20 text-foreground'
                            : 'cursor-pointer border-border bg-secondary/70 text-foreground hover:border-[var(--brand)]',
                        )}
                      >
                        <ArrowBigUp className={cn('h-3.5 w-3.5', hasVoted && 'fill-current')} aria-hidden="true" />
                        <span>{track.votes ?? 0}</span>
                      </button>
                    </div>
                  )
                })}
              </div>
            </GlassCard>
          </SurpriseReveal>
        )}
      </div>
    </section>
  )
}
