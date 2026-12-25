import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { gsap } from 'gsap'
import { useGSAP } from '@gsap/react'
import {
  ArrowBigUp,
  AudioLines,
  ChevronRight,
  Disc3,
  HardDrive,
  LayoutGrid,
  LayoutList,
  Link2,
  Music2,
  Pause,
  Play,
  PlayCircle,
  Power,
  Repeat,
  Repeat1,
  Search,
  Settings2,
  Shuffle,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  Upload,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react'
import {
  applyEqToAudioElement,
  getOrCreateAudioGraph,
  getPresetLabel,
  loadEqSettings,
  saveEqSettings,
  type EqSettings,
} from '@/audio/audioEngine'
import { synthFx } from '@/audio/synthFx'
import { EqualizerSheet } from '@/components/portfolio/music/EqualizerSheet'
import { TopVotedCrate } from '@/components/portfolio/music/TopVotedCrate'
import { VinylTurntableStage } from '@/components/portfolio/music/VinylTurntableStage'
import { EditorialRule } from '@/components/ui/EditorialChoreography'
import { GlassCard, SurpriseReveal } from '@/components/ui/MotionPrimitives'
import { getThemeMeta } from '@/data/themes'
import { getAudioBlob } from '@/lib/audioDb'
import { formatBytes, formatTime, resolveMusicEmbed } from '@/lib/musicEmbed'
import {
  formatSpokenTime,
  generateWaveformBars,
  getContrastInk,
  getTrackThumbnail,
  parseTrackDisplay,
  safeHexAccent,
} from '@/lib/musicMeta'
import {
  extractYouTubeVideoId,
  loadYouTubeIframeApi,
  YT_STATE,
  type YTPlayerInstance,
} from '@/lib/youtubePlayer'
import { useSurprise } from '@/motion/SurpriseProvider'
import { prefersReducedMotion } from '@/motion/surpriseEngine'
import { usePortfolio } from '@/store/portfolioStore'
import type { MusicSourceType, MusicTrack } from '@/types/portfolio'
import { cn } from '@/lib/utils'

gsap.registerPlugin(useGSAP)

interface MyMusicSectionProps {
  onOpenAdmin: () => void
  headingTag?: 'h1' | 'h2'
}

const SOURCE_META: Record<MusicSourceType, { label: string; icon: typeof Music2 }> = {
  upload: { label: 'Uploaded File', icon: Upload },
  youtube: { label: 'YouTube Audio', icon: PlayCircle },
  drive: { label: 'Google Drive', icon: HardDrive },
  url: { label: 'Audio URL', icon: Link2 },
}

type RepeatMode = 'off' | 'all' | 'one'
type LibraryView = 'list' | 'grid'

// Redesigned music-first "My Music" Listening Room.
// - No big video player mode: Turntable + Three.js GLSL halo + 44-bar interactive waveform drive everything.
// - Native <audio> for uploads & direct URLs (real Web Audio FFT analysis for uploads!).
// - Official YouTube IFrame Player API lazily mounted on first Play click inside a compact compliant 200x200 deck,
//   wiring Play/Pause/Seek/Volume/Mute/Repeat/Shuffle/Auto-Next straight to the vinyl controls!
// - Zero-overhead 63+ track library with precomputed metadata, content-visibility: auto & zero per-card blur.
export function MyMusicSection({ onOpenAdmin, headingTag = 'h2' }: MyMusicSectionProps) {
  const { data, votedTrackIds, upvoteMusicTrack } = usePortfolio()
  const { fireBurstAt, notify } = useSurprise()
  const tracks = data.music

  const activeTheme = getThemeMeta(data.motion.theme)
  const isDarkTheme = activeTheme.mode === 'dark'

  const [selectedId, setSelectedId] = useState<string>('')
  const [query, setQuery] = useState('')
  const [moodFilter, setMoodFilter] = useState('All')
  const [sortMode, setSortMode] = useState<'top' | 'order'>('top')
  const [libraryView, setLibraryView] = useState<LibraryView>('list')
  const [shuffleOn, setShuffleOn] = useState(false)
  const [repeatMode, setRepeatMode] = useState<RepeatMode>('all')
  const [visualizerOn, setVisualizerOn] = useState(true)
  const [eqOpen, setEqOpen] = useState(false)
  const [eqSettings, setEqSettings] = useState<EqSettings>(() => loadEqSettings())
  const eqFeatureEnabled = data.motion.equalizerEnabled === true

  // Track playback states shared seamlessly across native <audio> & YouTube IFrame API
  const [uploadSrc, setUploadSrc] = useState<string | null>(null)
  const [playbackError, setPlaybackError] = useState<string | null>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [isBuffering, setIsBuffering] = useState(false)
  const [muted, setMuted] = useState(false)
  const [volume, setVolume] = useState(0.85)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [hoverProgress, setHoverProgress] = useState<number | null>(null)
  const [audioElement, setAudioElement] = useState<HTMLAudioElement | null>(null)
  const [liveMessage, setLiveMessage] = useState('')
  const [upvotePulse, setUpvotePulse] = useState(0)

  // YouTube IFrame Player API session (stays unmounted — 0 bytes — until user clicks Play!)
  const [ytActive, setYtActive] = useState(false)
  const [ytReady, setYtReady] = useState(false)
  const [driveOpen, setDriveOpen] = useState(false)

  const sectionRef = useRef<HTMLElement>(null)
  const heroDeckRef = useRef<HTMLDivElement>(null)
  const sheenRef = useRef<HTMLDivElement>(null)
  const metaBlockRef = useRef<HTMLDivElement>(null)
  const upvoteBtnRef = useRef<HTMLButtonElement>(null)
  const waveformRef = useRef<HTMLDivElement>(null)
  const ytMountRef = useRef<HTMLDivElement>(null)
  const ytPlayerRef = useRef<YTPlayerInstance | null>(null)
  const loadedYtVideoIdRef = useRef<string | null>(null)
  const sheenQuickRef = useRef<{ x: gsap.QuickToFunc; y: gsap.QuickToFunc } | null>(null)
  const scrubbingRef = useRef(false)
  const audioRef = useRef<HTMLAudioElement | null>(null)

  const setAudioNode = useCallback((el: HTMLAudioElement | null) => {
    audioRef.current = el
    setAudioElement(el)
  }, [])

  // Precompute parsed display titles, YouTube IDs & thumbnail URLs once per playlist change
  const trackMetaMap = useMemo(() => {
    const map = new Map<
      string,
      {
        display: ReturnType<typeof parseTrackDisplay>
        thumb: ReturnType<typeof getTrackThumbnail>
        ytId: string | null
      }
    >()
    for (const t of tracks) {
      map.set(t.id, {
        display: parseTrackDisplay(t),
        thumb: getTrackThumbnail(t),
        ytId: t.sourceType === 'youtube' ? extractYouTubeVideoId(t.sourceUrl) : null,
      })
    }
    return map
  }, [tracks])

  const activeTrack: MusicTrack | null = useMemo(
    () => tracks.find((t) => t.id === selectedId) ?? tracks[0] ?? null,
    [selectedId, tracks],
  )

  const activeIndex = activeTrack ? tracks.findIndex((t) => t.id === activeTrack.id) : -1
  const isNativeAudio = activeTrack?.sourceType === 'upload' || activeTrack?.sourceType === 'url'
  const isYouTube = activeTrack?.sourceType === 'youtube'
  const isDrive = activeTrack?.sourceType === 'drive'
  const activeYtId = activeTrack ? trackMetaMap.get(activeTrack.id)?.ytId ?? null : null
  const canAnalyseAudio = activeTrack?.sourceType === 'upload' && Boolean(uploadSrc)
  const canControlPlayback = isNativeAudio || (isYouTube && Boolean(activeYtId))

  const activeDisplay = activeTrack
    ? trackMetaMap.get(activeTrack.id)?.display ?? parseTrackDisplay(activeTrack)
    : null

  const activeAccent = safeHexAccent(activeTrack?.coverColor, activeTheme.brand)
  const activeInk = getContrastInk(activeAccent)
  const activeMeta = activeTrack ? SOURCE_META[activeTrack.sourceType] : null
  const ActiveSourceIcon = activeMeta?.icon ?? Music2
  const hasUpvotedActive = activeTrack ? votedTrackIds.includes(activeTrack.id) : false

  const waveformBars = useMemo(
    () => (activeTrack ? generateWaveformBars(activeTrack.id, 44) : []),
    [activeTrack],
  )

  const moodStats = useMemo(() => {
    const counts = new Map<string, number>()
    tracks.forEach((t) => {
      if (t.mood) counts.set(t.mood, (counts.get(t.mood) ?? 0) + 1)
    })
    return [
      { name: 'All', count: tracks.length },
      ...Array.from(counts.entries()).map(([name, count]) => ({ name, count })),
    ]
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
    const indexMap = new Map(tracks.map((t, i) => [t.id, i]))
    return [...matched].sort((a, b) => {
      const diff = (b.votes ?? 0) - (a.votes ?? 0)
      if (diff !== 0) return diff
      return (indexMap.get(a.id) ?? 0) - (indexMap.get(b.id) ?? 0)
    })
  }, [moodFilter, query, sortMode, tracks])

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

  const upNextTrack = useMemo(() => {
    if (!activeTrack || tracks.length < 2) return null
    const list = filteredTracks.length > 1 ? filteredTracks : tracks
    const idx = list.findIndex((t) => t.id === activeTrack.id)
    if (idx === -1) return list[0] ?? null
    return list[(idx + 1) % list.length] ?? null
  }, [activeTrack, filteredTracks, tracks])

  const driveEmbedInfo = useMemo(() => {
    if (!activeTrack || activeTrack.sourceType !== 'drive') return null
    return resolveMusicEmbed(activeTrack.sourceUrl, 'drive')
  }, [activeTrack])

  // Load IndexedDB audio blob for uploaded tracks
  useEffect(() => {
    if (!activeTrack || activeTrack.sourceType !== 'upload') return
    let cancelled = false
    let objectUrl: string | null = null

    getAudioBlob(activeTrack.id)
      .then((blob) => {
        if (cancelled) return
        if (!blob) {
          setUploadSrc(null)
          setPlaybackError('Audio file not found in this browser. Re-upload it in Admin Studio or use a YouTube / Drive link.')
          return
        }
        objectUrl = URL.createObjectURL(blob)
        setPlaybackError(null)
        setUploadSrc(objectUrl)
      })
      .catch(() => {
        if (!cancelled) {
          setUploadSrc(null)
          setPlaybackError('Could not load local audio from browser storage.')
        }
      })

    return () => {
      cancelled = true
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [activeTrack])

  const handleCloseEq = () => setEqOpen(false)

  // Persist EQ curve & apply smoothly to same-origin uploaded audio DSP graph.
  // When Admin disables the EQ feature, force-bypass the filters so playback stays pure flat.
  useEffect(() => {
    saveEqSettings(eqSettings)
    if (canAnalyseAudio && audioElement) {
      const graph = getOrCreateAudioGraph(audioElement)
      if (graph && isPlaying && graph.ctx.state === 'suspended') {
        graph.ctx.resume().catch(() => {})
      }
      applyEqToAudioElement(audioElement, eqFeatureEnabled ? eqSettings : { ...eqSettings, enabled: false })
    }
  }, [audioElement, canAnalyseAudio, eqFeatureEnabled, eqSettings, isPlaying])

  // Sync volume & mute to both native <audio> and active YouTube player
  useEffect(() => {
    const el = audioRef.current
    if (el) {
      el.volume = volume
      el.muted = muted
    }
    const yt = ytPlayerRef.current
    if (yt && ytReady) {
      try {
        yt.setVolume(Math.round(volume * 100))
        if (muted || volume === 0) yt.mute()
        else yt.unMute()
      } catch {
        // Ignore transient YouTube API readiness errors
      }
    }
  }, [muted, volume, activeTrack?.id, uploadSrc, ytReady])

  const audioSrc =
    activeTrack?.sourceType === 'upload'
      ? uploadSrc
      : activeTrack?.sourceType === 'url'
        ? activeTrack.sourceUrl || null
        : null

  // Latest-callback ref so YouTube events and keyboard shortcuts never hold stale closures
  const latestRef = useRef({
    repeatMode,
    tracksCount: tracks.length,
    activeIndex,
    muted,
    volume,
    activeTitle: activeTrack?.title ?? '',
    stepTrack: (_delta: -1 | 1) => {},
    togglePlay: async () => {},
  })

  // Lazily mount the official YouTube IFrame Player API only after the user presses Play
  useEffect(() => {
    if (!ytActive || !activeYtId || !ytMountRef.current) return
    if (ytPlayerRef.current) return

    let cancelled = false
    setIsBuffering(true)
    setPlaybackError(null)

    const targetHost = document.createElement('div')
    ytMountRef.current.replaceChildren(targetHost)
    loadedYtVideoIdRef.current = activeYtId

    loadYouTubeIframeApi()
      .then((YT) => {
        if (cancelled) return
        const player = new YT.Player(targetHost, {
          width: 200,
          height: 200,
          videoId: activeYtId,
          host: 'https://www.youtube-nocookie.com',
          playerVars: {
            autoplay: 1,
            controls: 0,
            modestbranding: 1,
            rel: 0,
            playsinline: 1,
            iv_load_policy: 3,
            fs: 0,
            disablekb: 1,
            origin: window.location.origin,
          },
          events: {
            onReady: (e) => {
              if (cancelled) return
              ytPlayerRef.current = e.target
              setYtReady(true)
              try {
                e.target.setVolume(Math.round(latestRef.current.volume * 100))
                if (latestRef.current.muted || latestRef.current.volume === 0) e.target.mute()
                else e.target.unMute()
                const d = e.target.getDuration()
                if (Number.isFinite(d) && d > 0) setDuration(d)
                e.target.playVideo()
              } catch {
                // Ignore blocked autoplay warnings
              }
            },
            onStateChange: (e) => {
              if (cancelled) return
              const state = e.data
              if (state === YT_STATE.PLAYING) {
                setIsPlaying(true)
                setIsBuffering(false)
                setPlaybackError(null)
                const d = e.target.getDuration()
                if (Number.isFinite(d) && d > 0) setDuration(d)
                setLiveMessage(`Playing ${latestRef.current.activeTitle}`)
              } else if (state === YT_STATE.BUFFERING) {
                setIsBuffering(true)
              } else if (state === YT_STATE.PAUSED) {
                setIsPlaying(false)
                setIsBuffering(false)
              } else if (state === YT_STATE.ENDED) {
                setIsPlaying(false)
                setIsBuffering(false)
                const { repeatMode: rm, tracksCount, activeIndex: idx, stepTrack: step } = latestRef.current
                if (rm === 'one') {
                  e.target.seekTo(0, true)
                  e.target.playVideo()
                } else if (rm === 'all' && tracksCount > 1) {
                  step(1)
                } else if (rm === 'off' && idx < tracksCount - 1) {
                  step(1)
                }
              }
            },
            onError: (e) => {
              if (cancelled) return
              setIsPlaying(false)
              setIsBuffering(false)
              const code = e.data
              setPlaybackError(
                code === 101 || code === 150
                  ? 'The owner disabled embedded playback for this track. Use "Open source" to listen on YouTube.'
                  : 'Could not play this YouTube track. Try skipping to the next song or open source.',
              )
            },
          },
        })
        ytPlayerRef.current = player
      })
      .catch((err) => {
        if (cancelled) return
        setIsBuffering(false)
        setPlaybackError(err instanceof Error ? err.message : 'Unable to load YouTube audio player.')
      })

    return () => {
      cancelled = true
    }
    // Intentionally only creates the player once per active session
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ytActive])

  // Cleanly destroy YouTube player whenever ytActive is turned off or component unmounts
  useEffect(() => {
    if (ytActive) return
    if (ytPlayerRef.current) {
      try {
        ytPlayerRef.current.destroy()
      } catch {
        // Ignore teardown errors
      }
      ytPlayerRef.current = null
      loadedYtVideoIdRef.current = null
      setYtReady(false)
    }
  }, [ytActive])

  useEffect(() => {
    return () => {
      if (ytPlayerRef.current) {
        try {
          ytPlayerRef.current.destroy()
        } catch {
          // Ignore teardown errors
        }
        ytPlayerRef.current = null
      }
    }
  }, [])

  // Swap videoId in place on the existing YT.Player (instant track change, zero iframe reload!)
  useEffect(() => {
    if (!ytActive || !ytReady || !ytPlayerRef.current) return
    if (!isYouTube) {
      try {
        ytPlayerRef.current.pauseVideo()
      } catch {
        // Ignore
      }
      return
    }
    if (activeYtId && loadedYtVideoIdRef.current !== activeYtId) {
      loadedYtVideoIdRef.current = activeYtId
      try {
        ytPlayerRef.current.loadVideoById(activeYtId)
      } catch {
        // Errors are surfaced via the player's onError event
      }
    }
  }, [activeYtId, isYouTube, ytActive, ytReady])

  // Lightweight 250ms progress polling ONLY while YouTube audio is actively playing (0 CPU when paused!)
  useEffect(() => {
    if (!ytActive || !ytReady || !isYouTube || !isPlaying) return
    const timer = window.setInterval(() => {
      const yt = ytPlayerRef.current
      if (!yt || scrubbingRef.current) return
      try {
        const cur = yt.getCurrentTime()
        const dur = yt.getDuration()
        if (Number.isFinite(cur)) setCurrentTime(cur)
        if (Number.isFinite(dur) && dur > 0) setDuration(dur)
      } catch {
        // Ignore polling errors
      }
    }, 250)
    return () => window.clearInterval(timer)
  }, [isPlaying, isYouTube, ytActive, ytReady])

  // Smooth spring settle on Now Playing metadata when switching tracks
  useGSAP(
    () => {
      if (!metaBlockRef.current || prefersReducedMotion()) return
      gsap.fromTo(
        metaBlockRef.current,
        { opacity: 0.35, y: 10 },
        { opacity: 1, y: 0, duration: 0.42, ease: 'power3.out', overwrite: 'auto', clearProps: 'transform' },
      )
    },
    { scope: sectionRef, dependencies: [activeTrack?.id] },
  )

  useGSAP(
    () => {
      if (upvotePulse === 0 || !upvoteBtnRef.current || prefersReducedMotion()) return
      gsap.fromTo(
        upvoteBtnRef.current,
        { scale: 1.18 },
        { scale: 1, duration: 0.48, ease: 'elastic.out(1, 0.45)', overwrite: 'auto', clearProps: 'transform' },
      )
    },
    { scope: sectionRef, dependencies: [upvotePulse] },
  )

  const handleDeckPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (prefersReducedMotion() || e.pointerType === 'touch' || !heroDeckRef.current || !sheenRef.current) return
    if (!sheenQuickRef.current) {
      sheenQuickRef.current = {
        x: gsap.quickTo(sheenRef.current, 'x', { duration: 0.45, ease: 'power3.out' }),
        y: gsap.quickTo(sheenRef.current, 'y', { duration: 0.45, ease: 'power3.out' }),
      }
    }
    const rect = heroDeckRef.current.getBoundingClientRect()
    sheenRef.current.style.opacity = '1'
    sheenQuickRef.current.x(e.clientX - rect.left - 180)
    sheenQuickRef.current.y(e.clientY - rect.top - 180)
  }

  const handleDeckPointerLeave = () => {
    if (sheenRef.current) sheenRef.current.style.opacity = '0'
  }

  const selectTrack = (track: MusicTrack, scrollDeck = false, autoStartYt = false) => {
    synthFx.hover()
    setSelectedId(track.id)
    setUploadSrc(null)
    setCurrentTime(0)
    setDuration(0)
    setPlaybackError(null)
    setIsPlaying(false)
    setIsBuffering(track.sourceType === 'youtube' && ytActive && ytReady)
    setDriveOpen(false)
    if (track.sourceType === 'youtube' && autoStartYt) {
      setYtActive(true)
    }
    setLiveMessage(`Selected ${track.title} by ${track.artist}`)
    if (scrollDeck && heroDeckRef.current) {
      const rect = heroDeckRef.current.getBoundingClientRect()
      if (rect.top < 40 || rect.top > window.innerHeight * 0.65) {
        heroDeckRef.current.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'center' })
      }
    }
  }

  const stepTrack = (delta: -1 | 1) => {
    const list = filteredTracks.length > 1 ? filteredTracks : tracks
    if (list.length < 2) return
    if (shuffleOn && delta === 1) {
      const pool = list.filter((t) => t.id !== activeTrack?.id)
      const pick = pool[Math.floor(Math.random() * pool.length)]
      if (pick) selectTrack(pick)
      return
    }
    const currentIdx = activeTrack ? list.findIndex((t) => t.id === activeTrack.id) : -1
    const baseIdx = currentIdx === -1 ? 0 : currentIdx
    const nextIdx = (baseIdx + delta + list.length) % list.length
    selectTrack(list[nextIdx])
  }

  const togglePlay = async () => {
    if (!activeTrack) return

    if (isDrive) {
      setDriveOpen((v) => !v)
      return
    }

    if (isYouTube) {
      if (!activeYtId) {
        setPlaybackError('Invalid YouTube link. Edit this track in Admin Studio → My Music.')
        return
      }
      if (!ytActive) {
        setYtActive(true)
        setLiveMessage(`Loading ${activeTrack.title}`)
        return
      }
      const yt = ytPlayerRef.current
      if (!yt || !ytReady) return
      try {
        if (yt.getPlayerState() === YT_STATE.PLAYING) {
          yt.pauseVideo()
          setIsPlaying(false)
          setLiveMessage(`Paused ${activeTrack.title}`)
        } else {
          yt.playVideo()
        }
      } catch {
        setPlaybackError('Could not toggle YouTube playback.')
      }
      return
    }

    // Native <audio> playback
    const el = audioRef.current
    if (!el || !audioSrc) return
    if (el.paused) {
      try {
        // Resume Web Audio DSP graph right inside the user gesture (even if visualizer is OFF)
        if (canAnalyseAudio) {
          const graph = getOrCreateAudioGraph(el)
          if (graph && graph.ctx.state === 'suspended') {
            await graph.ctx.resume()
          }
          applyEqToAudioElement(el, eqFeatureEnabled ? eqSettings : { ...eqSettings, enabled: false })
        }
        await el.play()
        setIsPlaying(true)
        setLiveMessage(`Playing ${activeTrack.title}`)
      } catch {
        setPlaybackError('Playback was blocked or the audio source could not be decoded.')
      }
    } else {
      el.pause()
      setIsPlaying(false)
      setLiveMessage(`Paused ${activeTrack.title}`)
    }
  }

  const handleSeek = (nextTime: number) => {
    if (!Number.isFinite(nextTime) || duration <= 0) return
    const clamped = Math.max(0, Math.min(duration, nextTime))
    setCurrentTime(clamped)

    if (isNativeAudio && audioRef.current) {
      audioRef.current.currentTime = clamped
    } else if (isYouTube && ytPlayerRef.current && ytReady) {
      try {
        ytPlayerRef.current.seekTo(clamped, true)
      } catch {
        // Ignore seek error
      }
    }
  }

  const unloadYouTubeSession = () => {
    setYtActive(false)
    setIsPlaying(false)
    setIsBuffering(false)
    setCurrentTime(0)
    setLiveMessage('Stopped YouTube audio stream')
  }

  useEffect(() => {
    latestRef.current = {
      repeatMode,
      tracksCount: tracks.length,
      activeIndex,
      muted,
      volume,
      activeTitle: activeTrack?.title ?? '',
      stepTrack,
      togglePlay,
    }
  })

  // Keyboard shortcuts scoped safely away from form inputs, links & buttons
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      if (target && target.closest('input, textarea, select, [contenteditable="true"], iframe')) return

      if (e.code === 'Space' && !e.altKey && !e.ctrlKey && !e.metaKey) {
        if (target && target.closest('button, a, [role="tab"]')) return
        e.preventDefault()
        void latestRef.current.togglePlay()
      } else if (e.altKey && e.key === 'ArrowRight') {
        e.preventDefault()
        latestRef.current.stepTrack(1)
      } else if (e.altKey && e.key === 'ArrowLeft') {
        e.preventDefault()
        latestRef.current.stepTrack(-1)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const handleUpvote = (track: MusicTrack, e: React.MouseEvent<HTMLButtonElement>, isActiveBtn = false) => {
    e.stopPropagation()
    const added = upvoteMusicTrack(track.id)
    if (added) {
      const nextVotes = (track.votes ?? 0) + 1
      synthFx.collect(2)
      fireBurstAt(e.clientX, e.clientY, 'soundwave-bars')
      if (isActiveBtn) setUpvotePulse((p) => p + 1)
      setLiveMessage(`Upvoted ${track.title}. Total: ${nextVotes} vote${nextVotes === 1 ? '' : 's'}`)
      notify('Upvoted!', track.title)
    }
  }

  const cycleRepeat = () => {
    setRepeatMode((prev) => (prev === 'off' ? 'all' : prev === 'all' ? 'one' : 'off'))
  }

  const handleClearFilters = () => {
    setQuery('')
    setMoodFilter('All')
  }

  // Continuous 1:1 Pointer-Event waveform scrubbing helpers
  const getRatioFromClientX = (clientX: number): number => {
    const box = waveformRef.current?.getBoundingClientRect()
    if (!box || box.width <= 0) return 0
    return Math.min(1, Math.max(0, (clientX - box.left) / box.width))
  }

  const canScrubNow = (isNativeAudio && Boolean(audioSrc) && duration > 0) || (isYouTube && ytReady && duration > 0)

  const handleWavePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const ratio = getRatioFromClientX(e.clientX)
    setHoverProgress(ratio)
    if (scrubbingRef.current && canScrubNow) {
      handleSeek(ratio * duration)
    }
  }

  const handleWavePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!scrubbingRef.current) return
    scrubbingRef.current = false
    try {
      e.currentTarget.releasePointerCapture(e.pointerId)
    } catch {
      // Ignore release errors
    }
  }

  const playbackRatio = duration > 0 ? Math.min(1, currentTime / duration) : 0
  const HeadingTag = headingTag

  return (
    <section ref={sectionRef} id="music" className="relative overflow-x-clip px-4 pt-6 pb-20 sm:px-8 sm:pt-8 sm:pb-28">
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {liveMessage}
      </div>

      {/* Subtle room-wide atmospheric glow tinted to active track */}
      {activeTrack && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[620px] transition-opacity duration-700"
          style={{
            background: `radial-gradient(62% 55% at 32% 30%, color-mix(in srgb, ${activeAccent} ${isDarkTheme ? '22%' : '12%'}, transparent), transparent 72%), radial-gradient(50% 45% at 80% 24%, color-mix(in srgb, ${activeTheme.brand2} ${isDarkTheme ? '14%' : '8%'}, transparent), transparent 70%)`,
          }}
        />
      )}

      <div className="mx-auto max-w-6xl space-y-12 sm:space-y-16">
        {/* Editorial Sound Room Header */}
        <SurpriseReveal className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl space-y-3">
            <div className="flex items-center gap-3 font-mono text-xs tracking-[0.18em] uppercase text-muted-foreground">
              <span
                className="rounded-full px-2.5 py-0.5 text-[10px] font-semibold tracking-widest"
                style={{
                  background: `linear-gradient(135deg, color-mix(in srgb, ${activeAccent} 24%, transparent), color-mix(in srgb, var(--brand-2) 22%, transparent))`,
                  border: `1px solid color-mix(in srgb, ${activeAccent} 48%, transparent)`,
                  color: isDarkTheme ? '#f8fafc' : '#0f172a',
                }}
              >
                SOUND
              </span>
              <span className="h-px w-8 bg-border" aria-hidden="true" />
              <span>Listening Room</span>
            </div>

            <HeadingTag className="display-lg font-semibold text-foreground">
              My{' '}
              <span className="font-editorial text-gradient-brand font-normal italic">
                Music.
              </span>
            </HeadingTag>
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              Pure music-first listening deck — spin the vinyl, scrub the live waveform, swipe to skip, and upvote favorites from your curated playlist.
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenAdmin}
            className="press-feedback inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full border border-border bg-secondary/70 px-4 text-xs font-medium text-foreground transition-colors hover:border-[var(--brand)]"
          >
            <Settings2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Manage Playlist</span>
          </button>
        </SurpriseReveal>

        {tracks.length === 0 || !activeTrack || !activeDisplay ? (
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
                  <h2 className="font-heading text-2xl font-bold text-foreground">Your soundtrack goes here.</h2>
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
          <>
            {/* 1. HERO SPATIAL LISTENING DECK */}
            <div
              ref={heroDeckRef}
              onPointerMove={handleDeckPointerMove}
              onPointerLeave={handleDeckPointerLeave}
              className="glass-surface card-luxury liquid-rim relative overflow-hidden rounded-[32px] p-5 sm:p-7 lg:p-9"
            >
              <div
                ref={sheenRef}
                aria-hidden="true"
                className="pointer-events-none absolute top-0 left-0 h-[360px] w-[360px] rounded-full opacity-0 transition-opacity duration-300"
                style={{
                  background: `radial-gradient(circle, color-mix(in srgb, ${activeAccent} 18%, transparent) 0%, transparent 65%)`,
                }}
              />

              {/* Native hidden audio element isolated by sourceType so upload Web Audio never taints external URLs */}
              {isNativeAudio && (
                <audio
                  key={activeTrack.sourceType === 'upload' ? 'audio-upload' : 'audio-url'}
                  ref={setAudioNode}
                  src={audioSrc ?? undefined}
                  loop={repeatMode === 'one'}
                  preload="metadata"
                  onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
                  onTimeUpdate={(e) => {
                    if (!scrubbingRef.current) setCurrentTime(e.currentTarget.currentTime || 0)
                  }}
                  onPlay={() => {
                    setIsPlaying(true)
                    setIsBuffering(false)
                  }}
                  onPause={() => setIsPlaying(false)}
                  onWaiting={() => setIsBuffering(true)}
                  onPlaying={() => setIsBuffering(false)}
                  onEnded={() => {
                    setIsPlaying(false)
                    if (repeatMode === 'one') return
                    if (repeatMode === 'all' && tracks.length > 1) {
                      stepTrack(1)
                    } else if (repeatMode === 'off' && activeIndex < tracks.length - 1) {
                      stepTrack(1)
                    }
                  }}
                  onError={() => {
                    setIsPlaying(false)
                    setIsBuffering(false)
                    if (audioSrc) setPlaybackError('Unable to play this audio source. Check the file or URL.')
                  }}
                />
              )}

              <div className="relative z-10 grid items-center gap-7 lg:grid-cols-12 lg:gap-10">
                {/* Left Column: Vinyl Turntable Deck (Always primary!) */}
                <div className="lg:col-span-6">
                  <VinylTurntableStage
                    track={activeTrack}
                    driveEmbedUrl={driveEmbedInfo?.embedUrl ?? null}
                    driveOpen={driveOpen}
                    isNativeAudio={isNativeAudio}
                    isYouTube={isYouTube}
                    isPlaying={isPlaying}
                    isBuffering={isBuffering}
                    visualizerEnabled={visualizerOn}
                    isDarkTheme={isDarkTheme}
                    secondaryHex={activeTheme.threeSecondary}
                    audioElement={audioElement}
                    canAnalyseAudio={canAnalyseAudio}
                    canStep={tracks.length > 1}
                    onPrimaryAction={() => void togglePlay()}
                    onStep={stepTrack}
                    onToggleDrive={setDriveOpen}
                  />
                </div>

                {/* Right Column: Pure Audio Controls & Live Waveform */}
                <div className="flex flex-col justify-between gap-5 lg:col-span-6">
                  <div ref={metaBlockRef} className="space-y-3.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded-full border border-border bg-background/70 px-2.5 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-foreground tabular-nums">
                        #{String(activeIndex + 1).padStart(2, '0')}
                      </span>
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background/70 px-2.5 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-foreground">
                        <ActiveSourceIcon className="h-3 w-3" style={{ color: activeAccent }} aria-hidden="true" />
                        <span>{activeMeta?.label}</span>
                      </span>
                      {activeTrack.mood && (
                        <span className="rounded-full bg-secondary px-2.5 py-1 text-[11px] font-medium text-secondary-foreground">
                          {activeTrack.mood}
                        </span>
                      )}
                      {activeDisplay.durationLabel && (
                        <span className="rounded-full bg-secondary/70 px-2.5 py-1 font-mono text-[11px] text-muted-foreground tabular-nums">
                          {activeDisplay.durationLabel}
                        </span>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <h2
                        className={cn(
                          'font-heading text-2xl font-bold tracking-[-0.03em] text-foreground sm:text-3xl lg:text-[2.15rem]',
                          activeDisplay.hasNonLatin ? 'leading-[1.35]' : 'leading-[1.1]',
                        )}
                      >
                        {activeDisplay.title}
                      </h2>
                      <p className="text-sm font-medium text-muted-foreground sm:text-base">
                        {activeTrack.artist}
                        {activeTrack.sizeBytes ? ` · ${formatBytes(activeTrack.sizeBytes)}` : ''}
                      </p>
                    </div>

                    {activeDisplay.customNote && (
                      <p className="rounded-2xl border border-border/80 bg-background/45 px-4 py-2.5 text-xs leading-relaxed text-muted-foreground">
                        {activeDisplay.customNote}
                      </p>
                    )}

                    {driveEmbedInfo?.hint && isDrive && (
                      <p className="text-[11px] leading-relaxed text-muted-foreground">{driveEmbedInfo.hint}</p>
                    )}

                    {playbackError && (
                      <p role="alert" className="rounded-xl border border-destructive/40 bg-destructive/10 px-3.5 py-2.5 text-xs text-destructive">
                        {playbackError}
                      </p>
                    )}
                  </div>

                  {/* Interactive 44-Bar Waveform Scrubber (works for BOTH Native Audio AND YouTube IFrame API!) */}
                  <div className="space-y-2 rounded-2xl border border-border bg-background/55 p-4">
                    <div
                      ref={waveformRef}
                      onPointerMove={handleWavePointerMove}
                      onPointerUp={handleWavePointerUp}
                      onPointerCancel={handleWavePointerUp}
                      onPointerLeave={() => setHoverProgress(null)}
                      onPointerDown={(e) => {
                        if (isYouTube && !ytActive) {
                          void togglePlay()
                          return
                        }
                        if (!canScrubNow) return
                        scrubbingRef.current = true
                        e.currentTarget.setPointerCapture(e.pointerId)
                        const ratio = getRatioFromClientX(e.clientX)
                        setHoverProgress(ratio)
                        handleSeek(ratio * duration)
                      }}
                      className={cn(
                        'relative flex h-14 items-center gap-[3px] rounded-xl select-none has-[input:focus-visible]:ring-2 has-[input:focus-visible]:ring-[var(--brand)] has-[input:focus-visible]:ring-offset-2 has-[input:focus-visible]:ring-offset-background',
                        canScrubNow || isYouTube ? 'cursor-pointer' : 'opacity-55',
                      )}
                    >
                      {canControlPlayback && (
                        <input
                          type="range"
                          aria-label="Seek track progress"
                          aria-valuetext={`${formatSpokenTime(currentTime)} of ${formatSpokenTime(duration)}`}
                          min={0}
                          max={duration || 100}
                          step={0.5}
                          value={Math.min(currentTime, duration || 100)}
                          onChange={(e) => handleSeek(Number(e.target.value))}
                          disabled={!canScrubNow}
                          className="absolute inset-0 z-20 h-full w-full cursor-pointer opacity-0"
                        />
                      )}

                      {waveformBars.map((height, idx) => {
                        const pos = idx / Math.max(1, waveformBars.length - 1)
                        const isFilled = duration > 0 && pos <= playbackRatio
                        const isPreviewed = hoverProgress !== null && pos <= hoverProgress
                        return (
                          <span
                            key={`${activeTrack.id}-bar-${idx}`}
                            aria-hidden="true"
                            className="flex-1 rounded-full transition-opacity duration-150"
                            style={{
                              height: `${Math.round(height * 100)}%`,
                              background: isFilled
                                ? activeAccent
                                : isPreviewed
                                  ? `color-mix(in srgb, ${activeAccent} 58%, var(--foreground))`
                                  : isDarkTheme
                                    ? 'rgba(255,255,255,0.2)'
                                    : 'rgba(15,23,42,0.18)',
                              opacity: isFilled ? 1 : isPreviewed ? 0.85 : isPlaying ? 0.7 : 0.78,
                            }}
                          />
                        )
                      })}

                      {duration > 0 && hoverProgress !== null && (
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute -top-7 z-30 -translate-x-1/2 rounded-full bg-foreground px-2 py-0.5 font-mono text-[10px] font-semibold text-background shadow-md tabular-nums"
                          style={{ left: `${Math.min(94, Math.max(6, hoverProgress * 100))}%` }}
                        >
                          {formatTime(hoverProgress * duration)}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center justify-between font-mono text-[11px] text-muted-foreground tabular-nums">
                      <span>
                        {isBuffering
                          ? 'Buffering…'
                          : isPlaying || currentTime > 0
                            ? formatTime(currentTime)
                            : isYouTube
                              ? 'Ready to Stream'
                              : '0:00'}
                      </span>
                      <span>
                        {duration > 0 ? formatTime(duration) : activeDisplay.durationLabel ?? '--:--'}
                      </span>
                    </div>
                  </div>

                  {/* Hardware Transport Console */}
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setShuffleOn((s) => !s)}
                        aria-pressed={shuffleOn}
                        aria-label={shuffleOn ? 'Disable shuffle' : 'Enable shuffle'}
                        title={shuffleOn ? 'Shuffle ON' : 'Shuffle OFF'}
                        className={cn(
                          'press-feedback flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border transition-colors',
                          shuffleOn
                            ? 'border-[var(--brand)] bg-[var(--brand)]/18 text-foreground'
                            : 'border-border bg-secondary/60 text-muted-foreground hover:text-foreground',
                        )}
                      >
                        <Shuffle className="h-4 w-4" aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        onClick={() => stepTrack(-1)}
                        disabled={tracks.length < 2}
                        aria-label="Previous track"
                        className="press-feedback flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-border bg-secondary/70 text-foreground transition-colors hover:border-[var(--brand)] disabled:opacity-35"
                      >
                        <SkipBack className="h-4 w-4" aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        onClick={() => void togglePlay()}
                        disabled={isNativeAudio && !audioSrc}
                        aria-label={isPlaying ? `Pause ${activeDisplay.title}` : `Play ${activeDisplay.title}`}
                        className="press-feedback inline-flex h-12 cursor-pointer items-center justify-center gap-2 rounded-full px-6 text-sm font-semibold shadow-xl transition-transform hover:brightness-105 disabled:opacity-40"
                        style={{ background: activeAccent, color: activeInk }}
                      >
                        {isPlaying ? (
                          <>
                            <Pause className="h-4.5 w-4.5 fill-current" aria-hidden="true" />
                            <span>Pause</span>
                          </>
                        ) : (
                          <>
                            <Play className="h-4.5 w-4.5 fill-current" aria-hidden="true" />
                            <span>{isBuffering ? 'Loading…' : 'Play'}</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => stepTrack(1)}
                        disabled={tracks.length < 2}
                        aria-label="Next track"
                        className="press-feedback flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-border bg-secondary/70 text-foreground transition-colors hover:border-[var(--brand)] disabled:opacity-35"
                      >
                        <SkipForward className="h-4 w-4" aria-hidden="true" />
                      </button>

                      {canControlPlayback && (
                        <button
                          type="button"
                          onClick={cycleRepeat}
                          aria-label={`Repeat mode: ${repeatMode}`}
                          title={`Repeat: ${repeatMode}`}
                          className={cn(
                            'press-feedback flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border transition-colors',
                            repeatMode !== 'off'
                              ? 'border-[var(--brand)] bg-[var(--brand)]/18 text-foreground'
                              : 'border-border bg-secondary/60 text-muted-foreground hover:text-foreground',
                          )}
                        >
                          {repeatMode === 'one' ? (
                            <Repeat1 className="h-4 w-4" aria-hidden="true" />
                          ) : (
                            <Repeat className="h-4 w-4" aria-hidden="true" />
                          )}
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        ref={upvoteBtnRef}
                        type="button"
                        onClick={(e) => handleUpvote(activeTrack, e, true)}
                        disabled={hasUpvotedActive}
                        aria-label={
                          hasUpvotedActive
                            ? `Upvoted ${activeDisplay.title} (${activeTrack.votes ?? 0} vote${(activeTrack.votes ?? 0) === 1 ? '' : 's'})`
                            : `Upvote ${activeDisplay.title} (${activeTrack.votes ?? 0} vote${(activeTrack.votes ?? 0) === 1 ? '' : 's'})`
                        }
                        className={cn(
                          'press-feedback inline-flex min-h-10 items-center gap-1.5 rounded-full border px-4 text-xs font-semibold tabular-nums transition-colors',
                          hasUpvotedActive
                            ? 'cursor-default border-[var(--brand)] bg-[var(--brand)]/20 text-foreground'
                            : 'cursor-pointer border-border bg-background/70 text-foreground hover:border-[var(--brand)] hover:bg-secondary',
                        )}
                      >
                        <ArrowBigUp
                          className={cn('h-4 w-4', hasUpvotedActive && 'fill-current')}
                          style={{ color: activeAccent }}
                          aria-hidden="true"
                        />
                        <span>{activeTrack.votes ?? 0}</span>
                        <span className="hidden sm:inline">{hasUpvotedActive ? 'Voted' : 'Upvote'}</span>
                      </button>

                      {eqFeatureEnabled && (
                        <button
                          type="button"
                          onClick={() => setEqOpen(true)}
                          aria-haspopup="dialog"
                          aria-expanded={eqOpen}
                          aria-label={`Open equalizer (${eqSettings.enabled ? getPresetLabel(eqSettings.presetId) : 'Bypassed'})`}
                          title="Open 8-Band Water-Glass Equalizer"
                          className={cn(
                            'press-feedback inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors',
                            eqSettings.enabled && eqSettings.presetId !== 'flat'
                              ? 'border-[var(--brand)]/65 bg-[var(--brand)]/16 text-foreground'
                              : 'border-border bg-secondary/55 text-foreground hover:border-[var(--brand)]',
                          )}
                        >
                          <SlidersHorizontal
                            className="h-3.5 w-3.5"
                            style={{ color: eqSettings.enabled && eqSettings.presetId !== 'flat' ? activeAccent : undefined }}
                            aria-hidden="true"
                          />
                          <span>EQ</span>
                          {eqSettings.enabled && eqSettings.presetId !== 'flat' && (
                            <span className="hidden font-mono text-[10px] text-muted-foreground sm:inline">
                              · {getPresetLabel(eqSettings.presetId)}
                            </span>
                          )}
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => setVisualizerOn((v) => !v)}
                        aria-pressed={visualizerOn}
                        aria-label={visualizerOn ? 'Turn off reactive visualizer' : 'Turn on reactive visualizer'}
                        title={visualizerOn ? '3D Visualizer ON' : '3D Visualizer OFF'}
                        className={cn(
                          'press-feedback flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border transition-colors',
                          visualizerOn
                            ? 'border-[var(--brand)]/65 bg-[var(--brand)]/16 text-foreground'
                            : 'border-border bg-secondary/50 text-muted-foreground hover:text-foreground',
                        )}
                      >
                        <AudioLines className="h-4 w-4" style={{ color: visualizerOn ? activeAccent : undefined }} aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  {/* Unified Volume Fader (works for BOTH Native Audio AND YouTube IFrame API!) */}
                  {canControlPlayback && (
                    <div className="flex items-center gap-3 rounded-2xl border border-border/70 bg-background/40 px-4 py-2.5">
                      <button
                        type="button"
                        onClick={() => setMuted((m) => !m)}
                        aria-label={muted ? 'Unmute audio' : 'Mute audio'}
                        className="press-feedback flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-foreground hover:bg-secondary"
                      >
                        {muted || volume === 0 ? (
                          <VolumeX className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <Volume2 className="h-4 w-4" aria-hidden="true" />
                        )}
                      </button>
                      <input
                        id="music-volume"
                        name="music-volume"
                        type="range"
                        aria-label="Audio volume"
                        min={0}
                        max={1}
                        step={0.02}
                        value={muted ? 0 : volume}
                        onChange={(e) => {
                          const next = Number(e.target.value)
                          setVolume(next)
                          if (next > 0 && muted) setMuted(false)
                        }}
                        className="h-1.5 flex-1 cursor-pointer accent-[var(--brand)]"
                      />
                      <span className="w-9 text-right font-mono text-[11px] text-muted-foreground tabular-nums">
                        {Math.round((muted ? 0 : volume) * 100)}%
                      </span>
                    </div>
                  )}

                  {/* Footer Strip: Up Next quick jump + Keyboard Hints */}
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/75 pt-4">
                    {upNextTrack ? (
                      <button
                        type="button"
                        onClick={() => selectTrack(upNextTrack)}
                        className="press-feedback group flex min-w-0 max-w-full cursor-pointer items-center gap-2 rounded-full border border-border/70 bg-background/50 py-1 pr-3 pl-2 text-left transition-colors hover:border-[var(--brand)]"
                      >
                        <span className="shrink-0 rounded-full bg-secondary px-2 py-0.5 font-mono text-[9px] font-semibold tracking-wider uppercase text-muted-foreground">
                          Next
                        </span>
                        <span className="truncate text-xs font-medium text-foreground">
                          {trackMetaMap.get(upNextTrack.id)?.display.title ?? parseTrackDisplay(upNextTrack).title}
                        </span>
                        <ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                      </button>
                    ) : (
                      <span />
                    )}

                    <span className="hidden items-center gap-2 font-mono text-[10px] tracking-wider uppercase text-muted-foreground xl:inline-flex">
                      <kbd className="rounded border border-border bg-secondary/70 px-1.5 py-0.5 text-[9px] text-foreground">
                        Space
                      </kbd>
                      <span>Play</span>
                      <kbd className="ml-1 rounded border border-border bg-secondary/70 px-1.5 py-0.5 text-[9px] text-foreground">
                        Alt+←/→
                      </kbd>
                      <span>Skip</span>
                    </span>
                  </div>
                </div>
              </div>

              {/* Compliant 200x200 YouTube Audio Source Dock (ONLY mounted after user clicks Play!) */}
              {ytActive && (
                <div className="relative z-10 mt-6 flex flex-col items-center justify-between gap-4 rounded-2xl border border-border/80 bg-background/55 p-4 sm:flex-row">
                  <div className="flex flex-col items-center gap-4 sm:flex-row">
                    {/* Visible 200x200 YouTube IFrame container — required by YouTube API terms */}
                    <div
                      ref={ytMountRef}
                      className="h-[200px] w-[200px] shrink-0 overflow-hidden rounded-xl border border-border bg-black shadow-md"
                    />
                    <div className="space-y-1.5 text-center sm:text-left">
                      <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em]" style={{ color: activeAccent }}>
                        Powered by YouTube IFrame API
                      </p>
                      <p className="max-w-md text-xs leading-relaxed text-muted-foreground">
                        Compact audio-first dock keeps the spinning turntable front &amp; center while staying compliant with YouTube&apos;s embed policy (minimum visible 200×200 frame). For zero-iframe pure MP3 streaming, upload audio files or link direct MP3 URLs in Admin Studio.
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={unloadYouTubeSession}
                    className="press-feedback inline-flex min-h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-border bg-secondary/70 px-3.5 text-xs font-medium text-foreground hover:border-destructive/60 hover:text-destructive"
                  >
                    <Power className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Stop &amp; Unload</span>
                  </button>
                </div>
              )}
            </div>

            <EditorialRule index="CRATE 01" label="Community Leaderboard" caption={`${totalVotes} Upvote${totalVotes === 1 ? '' : 's'}`} />

            {/* 2. TOP VOTED VINYL CRATE PODIUM */}
            <TopVotedCrate
              tracks={topTracks}
              activeTrackId={activeTrack.id}
              votedTrackIds={votedTrackIds}
              totalVotes={totalVotes}
              onSelect={(track) => selectTrack(track, true)}
              onUpvote={(track, e) => handleUpvote(track, e, track.id === activeTrack.id)}
            />

            <EditorialRule index="CRATE 02" label="Full Playlist Catalog" caption={`${tracks.length} Track${tracks.length === 1 ? '' : 's'}`} />

            {/* 3. FULL CRATE & QUEUE BROWSER */}
            <div className="space-y-5">
              <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div>
                  <h2 className="font-heading text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                    Playlist Crate
                  </h2>
                  <p className="font-mono text-xs text-muted-foreground tabular-nums">
                    Showing {filteredTracks.length} of {tracks.length} tracks · {sortMode === 'top' ? 'Ranked by upvotes' : 'Original order'}
                  </p>
                </div>

                <div className="flex w-full flex-col gap-2 sm:flex-row sm:items-center md:w-auto">
                  <div className="relative w-full sm:w-64">
                    <Search
                      className="pointer-events-none absolute top-1/2 left-3.5 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
                      aria-hidden="true"
                    />
                    <input
                      id="music-crate-search"
                      name="music-crate-search"
                      type="search"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Escape' && query) {
                          e.stopPropagation()
                          setQuery('')
                        }
                      }}
                      placeholder="Search title, artist, mood…"
                      aria-label="Search playlist tracks"
                      className="h-10 w-full rounded-full border border-input bg-background/70 pr-8 pl-9 text-xs text-foreground placeholder:text-muted-foreground/70 focus:border-[var(--brand)] focus:outline-none [&::-webkit-search-cancel-button]:hidden [&::-webkit-search-decoration]:hidden"
                    />
                    {query && (
                      <button
                        type="button"
                        onClick={() => setQuery('')}
                        aria-label="Clear search query"
                        className="absolute top-1/2 right-2 flex h-6 w-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-muted-foreground hover:bg-secondary hover:text-foreground"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>

                  <div className="flex w-full items-center justify-between gap-2 sm:w-auto">
                    <div
                      role="group"
                      aria-label="Sort playlist"
                      className="inline-flex items-center gap-0.5 rounded-full border border-border bg-background/60 p-1"
                    >
                      {(
                        [
                          { id: 'top', label: 'Top' },
                          { id: 'order', label: 'Order' },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          aria-pressed={sortMode === opt.id}
                          onClick={() => setSortMode(opt.id)}
                          className={cn(
                            'press-feedback min-h-8 cursor-pointer rounded-full px-3 text-xs font-medium transition-colors',
                            sortMode === opt.id ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground',
                          )}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>

                    <div
                      role="group"
                      aria-label="Library view mode"
                      className="inline-flex items-center gap-0.5 rounded-full border border-border bg-background/60 p-1"
                    >
                      <button
                        type="button"
                        aria-pressed={libraryView === 'list'}
                        aria-label="List view"
                        title="List view"
                        onClick={() => setLibraryView('list')}
                        className={cn(
                          'press-feedback flex h-8 w-8 cursor-pointer items-center justify-center rounded-full transition-colors',
                          libraryView === 'list' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground',
                        )}
                      >
                        <LayoutList className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        aria-pressed={libraryView === 'grid'}
                        aria-label="Album grid view"
                        title="Album grid view"
                        onClick={() => setLibraryView('grid')}
                        className={cn(
                          'press-feedback flex h-8 w-8 cursor-pointer items-center justify-center rounded-full transition-colors',
                          libraryView === 'grid' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground',
                        )}
                      >
                        <LayoutGrid className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Scrollable Mood Filter Rail */}
              {moodStats.length > 2 && (
                <div
                  role="tablist"
                  aria-label="Filter playlist by mood"
                  className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0"
                >
                  {moodStats.map((m) => {
                    const active = moodFilter === m.name
                    return (
                      <button
                        key={m.name}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setMoodFilter(m.name)}
                        className={cn(
                          'press-feedback inline-flex min-h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium transition-colors',
                          active
                            ? 'pill-gradient-active border-transparent'
                            : 'border-border bg-card/60 text-muted-foreground hover:border-foreground/30 hover:text-foreground',
                        )}
                      >
                        <span>{m.name}</span>
                        <span className={cn('font-mono text-[10px] tabular-nums', active ? 'opacity-85' : 'text-muted-foreground/80')}>
                          {m.count}
                        </span>
                      </button>
                    )
                  })}
                </div>
              )}

              {filteredTracks.length === 0 ? (
                <div className="glass-surface flex flex-col items-center justify-center gap-3 rounded-3xl px-6 py-14 text-center">
                  <Music2 className="h-8 w-8 text-muted-foreground/60" aria-hidden="true" />
                  <p className="text-sm font-medium text-foreground">No tracks match your current filter.</p>
                  <button
                    type="button"
                    onClick={handleClearFilters}
                    className="press-feedback inline-flex min-h-9 cursor-pointer items-center rounded-full border border-border bg-secondary px-4 text-xs font-semibold text-foreground hover:border-[var(--brand)]"
                  >
                    Clear filters
                  </button>
                </div>
              ) : libraryView === 'list' ? (
                <div className="glass-surface overflow-hidden rounded-3xl p-2 sm:p-3">
                  <ul className="space-y-1">
                    {filteredTracks.map((track, rankIdx) => {
                      const active = track.id === activeTrack.id
                      const hasVoted = votedTrackIds.includes(track.id)
                      const votes = track.votes ?? 0
                      const accent = safeHexAccent(track.coverColor, '#6366f1')
                      const cached = trackMetaMap.get(track.id)
                      const meta = cached?.display ?? parseTrackDisplay(track)
                      const thumb = cached?.thumb ?? getTrackThumbnail(track)
                      const SourceIcon = SOURCE_META[track.sourceType].icon

                      return (
                        <li
                          key={track.id}
                          className={cn(
                            'music-row-cv group flex items-center gap-2 rounded-2xl border px-2 py-2 transition-colors sm:gap-3 sm:px-3',
                            active
                              ? 'border-[var(--brand)]/55 bg-secondary/85'
                              : 'border-transparent hover:border-border hover:bg-secondary/45',
                          )}
                        >
                          <button
                            type="button"
                            onClick={() => selectTrack(track, true)}
                            aria-current={active ? 'true' : undefined}
                            className="press-feedback flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-left focus-visible:outline-offset-2"
                          >
                            <span className="flex w-6 shrink-0 items-center justify-center font-mono text-[11px] text-muted-foreground tabular-nums">
                              {active && isPlaying ? (
                                <span aria-hidden="true" className="flex h-4 items-end gap-[2px]">
                                  {[0, 1, 2].map((b) => (
                                    <span
                                      key={b}
                                      className="eq-bar w-[2.5px] origin-bottom rounded-full"
                                      style={{ height: '100%', background: accent, animationDelay: `${b * 0.14}s` }}
                                    />
                                  ))}
                                </span>
                              ) : (
                                String(rankIdx + 1).padStart(2, '0')
                              )}
                            </span>

                            <span
                              className="relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/12 shadow-sm"
                              style={{ background: `linear-gradient(135deg, ${accent}, #0f172a)` }}
                              aria-hidden="true"
                            >
                              {thumb.url ? (
                                <img
                                  src={thumb.url}
                                  alt=""
                                  width={48}
                                  height={48}
                                  loading="lazy"
                                  decoding="async"
                                  onError={(e) => {
                                    e.currentTarget.style.display = 'none'
                                  }}
                                  className={cn('h-full w-full object-cover', thumb.cropLetterbox && 'scale-[1.4]')}
                                />
                              ) : (
                                <SourceIcon className="h-4.5 w-4.5 text-white" />
                              )}
                            </span>

                            <div className="min-w-0 flex-1">
                              <p
                                className={cn(
                                  'truncate text-sm font-semibold',
                                  active ? 'text-[var(--brand)]' : 'text-foreground',
                                  meta.hasNonLatin && 'leading-[1.45]',
                                )}
                              >
                                {meta.title}
                              </p>
                              <p className="truncate text-xs text-muted-foreground">{track.artist}</p>
                            </div>

                            <span className="hidden rounded-full bg-background/65 px-2.5 py-0.5 text-[10px] font-medium text-muted-foreground md:inline-flex">
                              {track.mood}
                            </span>
                            {meta.durationLabel && (
                              <span className="hidden w-11 text-right font-mono text-[11px] text-muted-foreground tabular-nums sm:inline">
                                {meta.durationLabel}
                              </span>
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={(e) => handleUpvote(track, e, track.id === activeTrack.id)}
                            disabled={hasVoted}
                            aria-label={
                              hasVoted
                                ? `Upvoted ${meta.title} (${votes} vote${votes === 1 ? '' : 's'})`
                                : `Upvote ${meta.title} (${votes} vote${votes === 1 ? '' : 's'})`
                            }
                            title={hasVoted ? 'Already upvoted' : 'Upvote this track'}
                            className={cn(
                              'press-feedback inline-flex min-h-9 min-w-12 shrink-0 items-center justify-center gap-1 rounded-full border px-2.5 font-mono text-[11px] font-semibold tabular-nums transition-colors',
                              hasVoted
                                ? 'cursor-default border-[var(--brand)]/60 bg-[var(--brand)]/18 text-foreground'
                                : 'cursor-pointer border-border bg-background/70 text-muted-foreground hover:border-[var(--brand)] hover:text-foreground',
                            )}
                          >
                            <ArrowBigUp
                              className={cn('h-3.5 w-3.5', hasVoted && 'fill-current')}
                              style={{ color: hasVoted ? accent : undefined }}
                              aria-hidden="true"
                            />
                            <span>{votes}</span>
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                </div>
              ) : (
                <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {filteredTracks.map((track, rankIdx) => {
                    const active = track.id === activeTrack.id
                    const hasVoted = votedTrackIds.includes(track.id)
                    const votes = track.votes ?? 0
                    const accent = safeHexAccent(track.coverColor, '#6366f1')
                    const cached = trackMetaMap.get(track.id)
                    const meta = cached?.display ?? parseTrackDisplay(track)
                    const thumb = cached?.thumb ?? getTrackThumbnail(track)
                    const SourceIcon = SOURCE_META[track.sourceType].icon

                    return (
                      <li
                        key={track.id}
                        className={cn(
                          'music-card-cv group flex flex-col overflow-hidden rounded-3xl border bg-card/85 shadow-sm transition-colors',
                          active ? 'border-[var(--brand)]/70' : 'border-border hover:border-[color-mix(in_srgb,var(--brand)_45%,transparent)]',
                        )}
                      >
                        <button
                          type="button"
                          onClick={() => selectTrack(track, true)}
                          aria-current={active ? 'true' : undefined}
                          className="press-feedback flex flex-1 cursor-pointer flex-col text-left focus-visible:outline-offset-[-2px]"
                        >
                          <div
                            className="relative aspect-video w-full overflow-hidden"
                            style={{ background: `linear-gradient(135deg, ${accent}, #0b1020)` }}
                          >
                            {thumb.url ? (
                              <img
                                src={thumb.url}
                                alt=""
                                width={384}
                                height={216}
                                loading="lazy"
                                decoding="async"
                                onError={(e) => {
                                  e.currentTarget.style.display = 'none'
                                }}
                                className={cn(
                                  'h-full w-full object-cover transition-transform duration-500 ease-out',
                                  thumb.cropLetterbox ? 'scale-[1.36] group-hover:scale-[1.42]' : 'group-hover:scale-105',
                                )}
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center">
                                <SourceIcon className="h-10 w-10 text-white/80" aria-hidden="true" />
                              </div>
                            )}

                            <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />

                            <span className="absolute top-3 left-3 rounded-full bg-black/55 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-white backdrop-blur-sm tabular-nums">
                              #{String(rankIdx + 1).padStart(2, '0')}
                            </span>

                            {meta.durationLabel && (
                              <span className="absolute right-3 bottom-3 rounded-full bg-black/60 px-2 py-0.5 font-mono text-[10px] text-white backdrop-blur-sm tabular-nums">
                                {meta.durationLabel}
                              </span>
                            )}

                            <span
                              aria-hidden="true"
                              className={cn(
                                'absolute inset-0 m-auto flex h-12 w-12 items-center justify-center rounded-full border border-white/40 bg-black/55 text-white backdrop-blur-md transition-all duration-200',
                                active ? 'scale-100 opacity-100' : 'scale-90 opacity-0 group-hover:scale-100 group-hover:opacity-100',
                              )}
                            >
                              <Play className="ml-0.5 h-5 w-5 fill-current" />
                            </span>
                          </div>

                          <div className="space-y-1 p-4 pb-2">
                            <h3
                              className={cn(
                                'line-clamp-2 font-heading text-sm font-bold',
                                active ? 'text-[var(--brand)]' : 'text-foreground',
                                meta.hasNonLatin ? 'leading-[1.45]' : 'leading-snug',
                              )}
                            >
                              {meta.title}
                            </h3>
                            <p className="truncate text-xs text-muted-foreground">{track.artist}</p>
                          </div>
                        </button>

                        <div className="flex items-center justify-between gap-2 px-4 pt-1 pb-3.5">
                          <span className="truncate rounded-full bg-secondary/80 px-2.5 py-0.5 text-[10px] font-medium text-secondary-foreground">
                            {track.mood}
                          </span>
                          <button
                            type="button"
                            onClick={(e) => handleUpvote(track, e, track.id === activeTrack.id)}
                            disabled={hasVoted}
                            aria-label={
                              hasVoted
                                ? `Upvoted ${meta.title} (${votes} vote${votes === 1 ? '' : 's'})`
                                : `Upvote ${meta.title} (${votes} vote${votes === 1 ? '' : 's'})`
                            }
                            className={cn(
                              'press-feedback inline-flex min-h-8 items-center gap-1 rounded-full border px-2.5 font-mono text-[11px] font-semibold tabular-nums transition-colors',
                              hasVoted
                                ? 'cursor-default border-[var(--brand)]/60 bg-[var(--brand)]/18 text-foreground'
                                : 'cursor-pointer border-border bg-background/70 text-muted-foreground hover:border-[var(--brand)] hover:text-foreground',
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
                </ul>
              )}
            </div>
          </>
        )}
      </div>

      {/* Water-Glass 8-Band Equalizer Sheet (mounted lazily when Admin enables EQ & user opens it) */}
      {eqFeatureEnabled && (
        <EqualizerSheet
          open={eqOpen}
          onClose={handleCloseEq}
          settings={eqSettings}
          onChange={setEqSettings}
          accentHex={activeAccent}
          isDarkTheme={isDarkTheme}
          liveDspActive={canAnalyseAudio}
          trackTitle={activeDisplay?.title}
        />
      )}
    </section>
  )
}
