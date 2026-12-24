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
import { gsap } from 'gsap'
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
  triggerPageCurtain: (label: string, applyRoute: () => void, accentColor?: string, origin?: { x: number; y: number }) => void
  notify: (message: string, detail?: string) => void
}

const SurpriseContext = createContext<SurpriseContextValue | null>(null)

// Runs one of 10 randomized cinematic wipes when changing themes or switching pages
function runThemeCurtain(
  curtainEl: HTMLDivElement | null,
  transition: ThemeTransitionId,
  origin: { x: number; y: number },
  overlayColor: string,
  applyChange: () => void,
) {
  if (!curtainEl || prefersReducedMotion()) {
    applyChange()
    return
  }

  gsap.killTweensOf(curtainEl)
  const w = window.innerWidth
  const h = window.innerHeight
  const rx = `${((origin.x / Math.max(w, 1)) * 100).toFixed(1)}%`
  const ry = `${((origin.y / Math.max(h, 1)) * 100).toFixed(1)}%`

  curtainEl.style.display = 'block'
  curtainEl.style.background = overlayColor

  const tl = gsap.timeline({
    onComplete: () => {
      curtainEl.style.display = 'none'
      gsap.set(curtainEl, { clearProps: 'clipPath,opacity,transform' })
    },
  })

  switch (transition) {
    case 'iris-expand':
      tl.fromTo(
        curtainEl,
        { clipPath: `circle(0% at ${rx} ${ry})`, opacity: 0.96 },
        { clipPath: `circle(150% at ${rx} ${ry})`, opacity: 1, duration: 0.4, ease: 'power3.inOut' },
      )
        .add(applyChange)
        .to(curtainEl, { opacity: 0, duration: 0.4, ease: 'power2.out' })
      return
    case 'diagonal-slice':
      tl.fromTo(
        curtainEl,
        { clipPath: 'polygon(0 0, 0 0, 0 100%, 0 100%)', opacity: 0.98 },
        { clipPath: 'polygon(0 0, 140% 0, 100% 100%, 0 100%)', duration: 0.34, ease: 'expo.inOut' },
      )
        .add(applyChange)
        .to(curtainEl, { clipPath: 'polygon(100% 0, 140% 0, 140% 100%, 100% 100%)', duration: 0.42, ease: 'expo.inOut' })
      return
    case 'shutter-blinds':
      tl.fromTo(
        curtainEl,
        { clipPath: 'inset(50% 0% 50% 0%)', opacity: 0.98 },
        { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.32, ease: 'power3.inOut' },
      )
        .add(applyChange)
        .to(curtainEl, { clipPath: 'inset(0% 0% 100% 0%)', duration: 0.4, ease: 'power3.inOut' })
      return
    case 'curtain-sweep':
      tl.fromTo(
        curtainEl,
        { clipPath: 'inset(0% 100% 0% 0%)', opacity: 0.98 },
        { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.34, ease: 'power3.inOut' },
      )
        .add(applyChange)
        .to(curtainEl, { clipPath: 'inset(0% 0% 0% 100%)', duration: 0.4, ease: 'power3.inOut' })
      return
    case 'diamond-open':
      tl.fromTo(
        curtainEl,
        { clipPath: 'polygon(50% 50%, 50% 50%, 50% 50%, 50% 50%)', opacity: 0.98 },
        { clipPath: 'polygon(50% -40%, 140% 50%, 50% 140%, -40% 50%)', duration: 0.4, ease: 'power3.inOut' },
      )
        .add(applyChange)
        .to(curtainEl, { opacity: 0, duration: 0.38, ease: 'power2.out' })
      return
    case 'split-doors':
      tl.fromTo(
        curtainEl,
        { clipPath: 'inset(0% 50% 0% 50%)', opacity: 0.98 },
        { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.32, ease: 'power3.inOut' },
      )
        .add(applyChange)
        .to(curtainEl, { clipPath: 'inset(0% 50% 0% 50%)', duration: 0.38, ease: 'power3.inOut' })
      return
    case 'corner-wipe':
      tl.fromTo(
        curtainEl,
        { clipPath: 'polygon(100% 0, 100% 0, 100% 0)', opacity: 0.98 },
        { clipPath: 'polygon(100% -60%, 160% 140%, -80% 100%)', duration: 0.42, ease: 'expo.inOut' },
      )
        .add(applyChange)
        .to(curtainEl, { opacity: 0, duration: 0.38, ease: 'power2.out' })
      return
    case 'oval-cinema':
      tl.fromTo(
        curtainEl,
        { clipPath: 'ellipse(0% 0% at 50% 50%)', opacity: 0.98 },
        { clipPath: 'ellipse(130% 110% at 50% 50%)', duration: 0.4, ease: 'power3.inOut' },
      )
        .add(applyChange)
        .to(curtainEl, { clipPath: 'ellipse(0% 110% at 50% 50%)', duration: 0.4, ease: 'power3.inOut' })
      return
    case 'zigzag-slice':
      tl.fromTo(
        curtainEl,
        { clipPath: 'polygon(0 0, 0 0, 0 50%, 0 100%, 0 100%)', opacity: 0.98 },
        { clipPath: 'polygon(0 0, 120% 0, 100% 50%, 120% 100%, 0 100%)', duration: 0.38, ease: 'expo.inOut' },
      )
        .add(applyChange)
        .to(curtainEl, { clipPath: 'polygon(100% 0, 120% 0, 100% 50%, 120% 100%, 100% 100%)', duration: 0.4, ease: 'expo.inOut' })
      return
    default:
      tl.fromTo(curtainEl, { opacity: 0 }, { opacity: 0.92, duration: 0.28, ease: 'power2.in' })
        .add(applyChange)
        .to(curtainEl, { opacity: 0, duration: 0.42, ease: 'power2.out' })
  }
}

export function SurpriseProvider({ children }: { children: ReactNode }) {
  const { data, updateMotion } = usePortfolio()
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const curtainRef = useRef<HTMLDivElement>(null)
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
      const curtainBg = `linear-gradient(135deg, ${targetMeta.brand} 0%, ${targetMeta.brand2} 100%)`
      runThemeCurtain(curtainRef.current, transition, point, curtainBg, () => {
        updateMotion({ theme: nextTheme })
      })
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
    (label: string, applyRoute: () => void, accentColor?: string, origin?: { x: number; y: number }) => {
      const current = motionRef.current
      if (!current.surpriseEnabled || prefersReducedMotion()) {
        applyRoute()
        return
      }
      const theme = getThemeMeta(current.theme)
      const transition = pickNonRepeating('page-curtain', THEME_TRANSITIONS)
      const point = origin ?? { x: window.innerWidth * 0.5, y: window.innerHeight * 0.08 }
      const bg = accentColor
        ? `linear-gradient(135deg, ${accentColor} 0%, ${theme.brand2} 100%)`
        : `linear-gradient(135deg, ${theme.brand} 0%, ${theme.brand2} 100%)`

      runThemeCurtain(curtainRef.current, transition, point, bg, applyRoute)
      const tLabel = THEME_TRANSITION_LABELS[transition]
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
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return
      }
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

      {/* Full-viewport randomized curtain layer for theme & page wipes */}
      <div
        ref={curtainRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[95] hidden"
      />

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
