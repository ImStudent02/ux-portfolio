import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import type { SplitTextEffect } from '@/components/SplitText'
import { getThemeMeta, THEMES } from '@/data/themes'
import {
  CLICK_EFFECTS,
  CLICK_EFFECT_LABELS,
  createBurstShapes,
  pickNonRepeating,
  prefersReducedMotion,
  SPLIT_EFFECTS,
  THEME_TRANSITIONS,
  THEME_TRANSITION_LABELS,
  type ClickEffectId,
  type SurpriseShape,
  type ThemeTransitionId,
} from '@/motion/surpriseEngine'
import {
  SvgTransitionStage,
  type SvgTransitionHandle,
  type SvgTransitionKind,
  type TransitionContext,
} from '@/components/ui/SvgTransitionStage'
import { synthFx } from '@/audio/synthFx'
import { usePortfolio } from '@/store/portfolioStore'
import type { ThemeId } from '@/types/portfolio'

interface ToastItem {
  id: number
  message: string
  detail?: string
}

export interface SurpriseContextValue {
  lastSurprise: string
  surpriseCount: number
  discoveredEffects: string[]
  heroEffect: SplitTextEffect
  heroShuffleKey: number
  sculptureForm: string
  setSculptureForm: (name: string) => void
  morphSignal: number
  triggerMorph: () => void
  shockwaveSignal: { id: number; x: number; y: number }
  fireBurstAt: (x: number, y: number, effect?: ClickEffectId) => ClickEffectId
  fireBurstRain: () => void
  shuffleHeroEffect: () => SplitTextEffect
  triggerShockwave: (nx?: number, ny?: number) => void
  switchThemeAnimated: (nextTheme: ThemeId, origin?: { x: number; y: number }) => void
  cycleThemeAnimated: (origin?: { x: number; y: number }) => void
  triggerPageCurtain: (
    label: string,
    applyRoute: () => void,
    accentColor?: string,
    origin?: { x: number; y: number },
    forcedKind?: SvgTransitionKind,
    context?: TransitionContext,
  ) => void
  notify: (message: string, detail?: string) => void
}

const SurpriseContext = createContext<SurpriseContextValue | null>(null)

// Pro live-pixel transition powered by the native View Transitions API.
// Morphs the real rendered old page directly into the new page (zero flat colored curtains!).
function runProViewTransition(
  transition: ThemeTransitionId,
  origin: { x: number; y: number },
  applyChange: () => void,
) {
  const doc = document as Document & {
    startViewTransition?: (cb: () => void) => { ready: Promise<void>; finished: Promise<void> }
  }

  if (prefersReducedMotion() || typeof doc.startViewTransition !== 'function') {
    applyChange()
    return
  }

  const vt = doc.startViewTransition(() => {
    applyChange()
  })

  vt.ready
    .then(() => {
      const w = window.innerWidth
      const h = window.innerHeight
      const maxRadius = Math.hypot(Math.max(origin.x, w - origin.x), Math.max(origin.y, h - origin.y))

      if (transition === 'iris-reveal') {
        document.documentElement.animate(
          {
            clipPath: [
              `circle(0px at ${origin.x}px ${origin.y}px)`,
              `circle(${Math.ceil(maxRadius)}px at ${origin.x}px ${origin.y}px)`,
            ],
          },
          {
            duration: 560,
            easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
            pseudoElement: '::view-transition-new(root)',
          },
        )
        return
      }

      if (transition === 'focus-pull') {
        document.documentElement.animate(
          {
            opacity: [0, 1],
            filter: ['blur(14px)', 'blur(0px)'],
            transform: ['scale(1.015)', 'scale(1)'],
          },
          {
            duration: 460,
            easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
            pseudoElement: '::view-transition-new(root)',
          },
        )
        return
      }

      if (transition === 'depth-morph') {
        document.documentElement.animate(
          {
            opacity: [0, 1],
            transform: ['scale(0.975)', 'scale(1)'],
          },
          {
            duration: 420,
            easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
            pseudoElement: '::view-transition-new(root)',
          },
        )
        return
      }

      if (transition === 'horizon-blend') {
        document.documentElement.animate(
          {
            opacity: [0, 1],
            transform: ['translate3d(0, 18px, 0)', 'translate3d(0, 0, 0)'],
          },
          {
            duration: 420,
            easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
            pseudoElement: '::view-transition-new(root)',
          },
        )
        return
      }

      // velvet-cross
      document.documentElement.animate(
        { opacity: [0, 1] },
        {
          duration: 360,
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
          pseudoElement: '::view-transition-new(root)',
        },
      )
    })
    .catch(() => {
      // Ignore interrupted transitions gracefully
    })
}

export function SurpriseProvider({ children }: { children: ReactNode }) {
  const { data, updateMotion } = usePortfolio()
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const svgTransRef = useRef<SvgTransitionHandle>(null)
  const shapesRef = useRef<SurpriseShape[]>([])
  const rafRef = useRef<number>(0)
  const lastFrameRef = useRef<number>(0)

  const [lastSurprise, setLastSurprise] = useState('Click anywhere')
  const [surpriseCount, setSurpriseCount] = useState(0)
  const [discoveredEffects, setDiscoveredEffects] = useState<string[]>([])
  const [heroEffect, setHeroEffect] = useState<SplitTextEffect>(() => pickNonRepeating('split', SPLIT_EFFECTS))
  const [heroShuffleKey, setHeroShuffleKey] = useState(0)
  const [sculptureForm, setSculptureForm] = useState('Torus Knot')
  const [morphSignal, setMorphSignal] = useState(0)
  const [shockwaveSignal, setShockwaveSignal] = useState({ id: 0, x: 0, y: 0 })
  const [toast, setToast] = useState<ToastItem | null>(null)
  const toastTimerRef = useRef<number>(0)

  const motionRef = useRef(data.motion)
  useEffect(() => {
    motionRef.current = data.motion
  }, [data.motion])

  const notify = useCallback((message: string, detail?: string) => {
    setToast({ id: Date.now(), message, detail })
    window.clearTimeout(toastTimerRef.current)
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null)
    }, 2200)
  }, [])

  // Resize helper keeping the fixed surprise canvas crisp (DPR capped at 2)
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.floor(window.innerWidth * dpr)
      canvas.height = Math.floor(window.innerHeight * dpr)
      const ctx = canvas.getContext('2d')
      if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    window.addEventListener('resize', resize)
    return () => window.removeEventListener('resize', resize)
  }, [])

  // Starts the canvas animation loop only while shapes exist (0 idle CPU cost)
  const startLoop = useCallback(() => {
    if (rafRef.current) return
    lastFrameRef.current = performance.now()

    const step = (now: number) => {
      const canvas = canvasRef.current
      const ctx = canvas?.getContext('2d')
      if (!canvas || !ctx) {
        rafRef.current = 0
        return
      }

      const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameRef.current) / 1000))
      lastFrameRef.current = now

      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight)

      const alive: SurpriseShape[] = []
      for (const s of shapesRef.current) {
        s.life += dt
        if (s.life >= s.maxLife) continue
        if (s.life < 0) {
          alive.push(s)
          continue
        }

        const t = s.life / s.maxLife
        const easeOut = 1 - Math.pow(1 - t, 3)
        const alpha = Math.max(0, 1 - Math.pow(t, 1.7))

        s.vy += (s.gravity ?? 0) * dt
        s.x += s.vx * dt
        s.y += s.vy * dt
        const drag = s.gravity ? 0.45 : 0.09
        s.vx *= Math.pow(drag, dt)
        s.vy *= Math.pow(drag, dt)
        s.rotation += s.vr * dt

        const currentRadius = s.radius + (s.targetRadius - s.radius) * easeOut

        ctx.save()
        ctx.globalAlpha = alpha * 0.82
        ctx.strokeStyle = s.color
        ctx.fillStyle = s.color
        ctx.shadowColor = s.color
        ctx.shadowBlur = 5
        ctx.lineWidth = s.lineWidth * 0.85

        if (s.kind === 'ring') {
          ctx.beginPath()
          ctx.arc(s.x, s.y, Math.max(1, currentRadius), 0, Math.PI * 2)
          ctx.stroke()
        } else if (s.kind === 'arc') {
          ctx.beginPath()
          ctx.arc(s.x, s.y, Math.max(1, currentRadius), s.rotation, s.rotation + (s.angleSpan ?? Math.PI * 0.8))
          ctx.stroke()
        } else if (s.kind === 'circle') {
          ctx.beginPath()
          ctx.arc(s.x, s.y, Math.max(0.6, currentRadius), 0, Math.PI * 2)
          ctx.fill()
        } else if (s.kind === 'shard') {
          ctx.translate(s.x, s.y)
          ctx.rotate(s.rotation)
          ctx.beginPath()
          ctx.moveTo(-currentRadius, 0)
          ctx.lineTo(currentRadius, 0)
          ctx.stroke()
        } else if (s.kind === 'rect') {
          ctx.translate(s.x, s.y)
          ctx.rotate(s.rotation)
          const r = Math.max(1.5, currentRadius)
          ctx.fillRect(-r, -r * 0.42, r * 2, r * 0.84)
        } else if (s.kind === 'hex') {
          ctx.translate(s.x, s.y)
          ctx.rotate(s.rotation)
          const r = Math.max(2, currentRadius)
          ctx.beginPath()
          for (let i = 0; i < 6; i++) {
            const a = (Math.PI / 3) * i
            const px = Math.cos(a) * r
            const py = Math.sin(a) * r
            if (i === 0) ctx.moveTo(px, py)
            else ctx.lineTo(px, py)
          }
          ctx.closePath()
          ctx.stroke()
        } else if (s.kind === 'star') {
          ctx.translate(s.x, s.y)
          ctx.rotate(s.rotation)
          const r = Math.max(1, currentRadius)
          ctx.beginPath()
          ctx.moveTo(0, -r)
          ctx.lineTo(r * 0.35, -r * 0.35)
          ctx.lineTo(r, 0)
          ctx.lineTo(r * 0.35, r * 0.35)
          ctx.lineTo(0, r)
          ctx.lineTo(-r * 0.35, r * 0.35)
          ctx.lineTo(-r, 0)
          ctx.lineTo(-r * 0.35, -r * 0.35)
          ctx.closePath()
          ctx.fill()
        }

        ctx.restore()
        alive.push(s)
      }

      shapesRef.current = alive
      if (alive.length > 0) {
        rafRef.current = window.requestAnimationFrame(step)
      } else {
        ctx.clearRect(0, 0, window.innerWidth, window.innerHeight)
        rafRef.current = 0
      }
    }

    rafRef.current = window.requestAnimationFrame(step)
  }, [])

  useEffect(() => {
    return () => {
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current)
      window.clearTimeout(toastTimerRef.current)
    }
  }, [])

  const triggerShockwave = useCallback((nx = 0, ny = 0) => {
    setShockwaveSignal((prev) => ({ id: prev.id + 1, x: nx, y: ny }))
  }, [])

  const triggerMorph = useCallback(() => {
    setMorphSignal((m) => m + 1)
  }, [])

  const fireBurstAt = useCallback(
    (x: number, y: number, forced?: ClickEffectId): ClickEffectId => {
      const effect = forced ?? pickNonRepeating('click', CLICK_EFFECTS)
      const current = motionRef.current
      if (!current.surpriseEnabled || !current.clickSparks || prefersReducedMotion()) {
        return effect
      }

      const theme = getThemeMeta(current.theme)
      const palette = [theme.brand, theme.brand2, theme.fg]
      const burst = createBurstShapes(effect, x, y, palette, current.intensity)
      shapesRef.current = [...shapesRef.current.slice(-160), ...burst]
      startLoop()

      const label = CLICK_EFFECT_LABELS[effect]
      setLastSurprise(label)
      setSurpriseCount((c) => c + 1)
      setDiscoveredEffects((prev) => (prev.includes(label) ? prev : [...prev, label]))
      return effect
    },
    [startLoop],
  )

  const fireBurstRain = useCallback(() => {
    const w = window.innerWidth
    const h = window.innerHeight
    for (let i = 0; i < 6; i++) {
      window.setTimeout(() => {
        const rx = w * (0.14 + Math.random() * 0.72)
        const ry = h * (0.18 + Math.random() * 0.62)
        fireBurstAt(rx, ry)
      }, i * 125)
    }
    triggerMorph()
    notify('Surprise Chaos Rain', '6 random bursts + 3D morph triggered')
  }, [fireBurstAt, notify, triggerMorph])

  const shuffleHeroEffect = useCallback((): SplitTextEffect => {
    const next = pickNonRepeating('split', SPLIT_EFFECTS)
    setHeroEffect(next)
    setHeroShuffleKey((k) => k + 1)
    setLastSurprise(`Hero: ${next}`)
    setSurpriseCount((c) => c + 1)
    triggerMorph()
    return next
  }, [triggerMorph])

  const switchThemeAnimated = useCallback(
    (nextTheme: ThemeId, origin?: { x: number; y: number }) => {
      const current = motionRef.current
      if (nextTheme === current.theme) return
      const targetMeta = getThemeMeta(nextTheme)
      const point = origin ?? { x: window.innerWidth * 0.5, y: window.innerHeight * 0.1 }

      if (!current.animateThemeSwitch || !current.surpriseEnabled) {
        updateMotion({ theme: nextTheme })
        notify(`Theme: ${targetMeta.name}`)
        return
      }

      const transition = pickNonRepeating('theme', THEME_TRANSITIONS)
      if (svgTransRef.current) {
        svgTransRef.current.play(
          `THEME // ${targetMeta.name}`,
          () => {
            updateMotion({ theme: nextTheme })
          },
          targetMeta.brand,
          point,
          undefined,
          'theme',
        )
      } else {
        runProViewTransition(transition, point, () => {
          updateMotion({ theme: nextTheme })
        })
      }
      const tLabel = THEME_TRANSITION_LABELS[transition]
      setLastSurprise(tLabel)
      setSurpriseCount((c) => c + 1)
      setDiscoveredEffects((prev) => (prev.includes(tLabel) ? prev : [...prev, tLabel]))
      triggerMorph()
      notify(`Theme: ${targetMeta.name}`, `Transition: ${tLabel}`)
    },
    [notify, triggerMorph, updateMotion],
  )

  const cycleThemeAnimated = useCallback(
    (origin?: { x: number; y: number }) => {
      const idx = THEMES.findIndex((t) => t.id === motionRef.current.theme)
      const next = THEMES[(idx + 1) % THEMES.length]
      switchThemeAnimated(next.id, origin)
    },
    [switchThemeAnimated],
  )

  const triggerPageCurtain = useCallback(
    (
      label: string,
      applyRoute: () => void,
      accentColor?: string,
      origin?: { x: number; y: number },
      forcedKind?: SvgTransitionKind,
      context?: TransitionContext,
    ) => {
      const current = motionRef.current
      if (!current.surpriseEnabled || prefersReducedMotion()) {
        applyRoute()
        return
      }
      const transition = pickNonRepeating('page-curtain', THEME_TRANSITIONS)
      const point = origin ?? { x: window.innerWidth * 0.5, y: window.innerHeight * 0.5 }
      const playedKind = svgTransRef.current
        ? svgTransRef.current.play(label, applyRoute, accentColor, point, forcedKind, context)
        : undefined
      if (!svgTransRef.current) {
        runProViewTransition(transition, point, applyRoute)
      }
      const tLabel = playedKind
        ? playedKind
            .split('-')
            .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
            .join(' ')
        : THEME_TRANSITION_LABELS[transition]
      setLastSurprise(`${label} · ${tLabel}`)
      setSurpriseCount((c) => c + 1)
      setDiscoveredEffects((prev) => (prev.includes(tLabel) ? prev : [...prev, tLabel]))
    },
    [],
  )

  // Global pointer-down listener so every click/tap fires a unique surprise + 3D ripple
  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      const current = motionRef.current
      if (!current.surpriseEnabled) return
      const target = e.target as HTMLElement | null
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.closest('[data-no-surprise="true"]'))
      ) {
        return
      }
      synthFx.click()
      fireBurstAt(e.clientX, e.clientY)
      const nx = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1
      const ny = -(e.clientY / Math.max(window.innerHeight, 1)) * 2 + 1
      triggerShockwave(nx, ny)
    }

    window.addEventListener('pointerdown', onPointerDown, { passive: true })
    return () => window.removeEventListener('pointerdown', onPointerDown)
  }, [fireBurstAt, triggerShockwave])

  const value = useMemo<SurpriseContextValue>(
    () => ({
      lastSurprise,
      surpriseCount,
      discoveredEffects,
      heroEffect,
      heroShuffleKey,
      sculptureForm,
      setSculptureForm,
      morphSignal,
      triggerMorph,
      shockwaveSignal,
      fireBurstAt,
      fireBurstRain,
      shuffleHeroEffect,
      triggerShockwave,
      switchThemeAnimated,
      cycleThemeAnimated,
      triggerPageCurtain,
      notify,
    }),
    [
      lastSurprise,
      surpriseCount,
      discoveredEffects,
      heroEffect,
      heroShuffleKey,
      sculptureForm,
      morphSignal,
      triggerMorph,
      shockwaveSignal,
      fireBurstAt,
      fireBurstRain,
      shuffleHeroEffect,
      triggerShockwave,
      switchThemeAnimated,
      cycleThemeAnimated,
      triggerPageCurtain,
      notify,
    ],
  )

  return (
    <SurpriseContext.Provider value={value}>
      {children}

      {/* Global GPU-friendly click-surprise canvas (zero pointer blocking, idle when empty) */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[90]"
        style={{ width: '100vw', height: '100vh' }}
      />

      {/* Animated SVG route/theme portal transition overlay */}
      <SvgTransitionStage ref={svgTransRef} />

      {/* Accessible live-region toast (lifted above mobile bottom tab dock) */}
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-none fixed bottom-24 left-1/2 z-[100] -translate-x-1/2 px-4 md:bottom-6"
      >
        {toast && (
          <div
            key={toast.id}
            className="glass-surface animate-in fade-in slide-in-from-bottom-2 flex items-center gap-2.5 rounded-full px-4 py-2 text-xs font-medium whitespace-nowrap text-foreground shadow-lg duration-200 sm:text-sm"
          >
            <span
              className="h-2 w-2 shrink-0 rounded-full"
              style={{ background: 'var(--brand)' }}
              aria-hidden="true"
            />
            <span>{toast.message}</span>
            {toast.detail && <span className="hidden text-muted-foreground sm:inline">· {toast.detail}</span>}
          </div>
        )}
      </div>
    </SurpriseContext.Provider>
  )
}

export function useSurprise(): SurpriseContextValue {
  const ctx = useContext(SurpriseContext)
  if (!ctx) throw new Error('useSurprise must be used inside <SurpriseProvider>')
  return ctx
}
