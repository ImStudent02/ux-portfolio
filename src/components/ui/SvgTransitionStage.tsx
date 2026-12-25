import { forwardRef, useImperativeHandle, useRef } from 'react'
import { gsap } from 'gsap'
import { synthFx } from '@/audio/synthFx'
import { pickNonRepeating, prefersReducedMotion } from '@/motion/surpriseEngine'

export type SvgTransitionKind =
  | 'hex-honeycomb'
  | 'origami-prism'
  | 'cyber-compass'
  | 'blade-aperture'
  | 'vinyl-soundwave'
  | 'gallery-louvers'
  | 'circuit-grid'
  | 'folio-fold'
  | 'sonar-signal'
  | 'console-shutter'
  | 'chroma-iris'

export type TransitionContext =
  | 'home'
  | 'work'
  | 'case-study'
  | 'lab'
  | 'music'
  | 'about'
  | 'contact'
  | 'admin'
  | 'theme'

export interface SvgTransitionHandle {
  play: (
    label: string,
    onMidpoint: () => void,
    accentColor?: string,
    origin?: { x: number; y: number },
    forcedKind?: SvgTransitionKind,
    context?: TransitionContext,
  ) => SvgTransitionKind
}

const ALL_SVG_KINDS: SvgTransitionKind[] = [
  'hex-honeycomb',
  'origami-prism',
  'cyber-compass',
  'blade-aperture',
  'vinyl-soundwave',
  'gallery-louvers',
  'circuit-grid',
  'folio-fold',
  'sonar-signal',
  'console-shutter',
  'chroma-iris',
]

// Contextual choreography pools: every click plays a refined, relevant transition
// with non-repeating variety inside its category.
const CONTEXT_POOLS: Record<TransitionContext, SvgTransitionKind[]> = {
  home: ['origami-prism', 'cyber-compass', 'hex-honeycomb'],
  work: ['gallery-louvers', 'origami-prism'],
  'case-study': ['blade-aperture', 'gallery-louvers'],
  lab: ['circuit-grid', 'hex-honeycomb'],
  music: ['vinyl-soundwave'],
  about: ['folio-fold', 'cyber-compass'],
  contact: ['sonar-signal'],
  admin: ['console-shutter'],
  theme: ['chroma-iris', 'blade-aperture'],
}

// Symmetric 16-bar soundwave spectrum for the dedicated Music page warp
const SOUND_BARS = Array.from({ length: 16 }, (_, i) => {
  const distFromCenter = Math.abs(i - 7.5)
  const height = Math.round(290 - distFromCenter * 26)
  return { i, x: 420 + i * 38, y: 450 - height / 2, height }
})

// Architectural vertical gallery louver slats (6 clean panels, 2 GPU transform groups)
const LOUVER_EVEN = [0, 2, 4].map((i) => ({ i, x: i * 240 }))
const LOUVER_ODD = [1, 3, 5].map((i) => ({ i, x: i * 240 }))

// Modular engineering matrix nodes for Surprise Lab (only 2 animated GPU groups!)
const CIRCUIT_TILES = Array.from({ length: 12 }, (_, idx) => {
  const col = idx % 4
  const row = Math.floor(idx / 4)
  return { id: idx, x: 240 + col * 245, y: 120 + row * 225 }
})

function hexPoints(cx: number, cy: number, r: number): string {
  return Array.from({ length: 6 }, (_, i) => {
    const angle = (Math.PI / 180) * (60 * i - 30)
    return `${(cx + r * Math.cos(angle)).toFixed(1)},${(cy + r * Math.sin(angle)).toFixed(1)}`
  }).join(' ')
}

const HEX_R = 165
const HEX_STEP = HEX_R * Math.sqrt(3)
const HEX_RING_0 = [{ id: 'c', cx: 720, cy: 450 }]
const HEX_RING_1 = Array.from({ length: 6 }, (_, i) => {
  const a = (Math.PI / 180) * (60 * i)
  return { id: `r1-${i}`, cx: 720 + HEX_STEP * Math.cos(a), cy: 450 + HEX_STEP * Math.sin(a) }
})
const HEX_RING_2 = Array.from({ length: 12 }, (_, i) => {
  const a = (Math.PI / 180) * (30 * i)
  const dist = i % 2 === 0 ? HEX_STEP * 2 : HEX_STEP * Math.sqrt(3)
  return { id: `r2-${i}`, cx: 720 + dist * Math.cos(a), cy: 450 + dist * Math.sin(a) }
})

const COMPASS_TICKS = Array.from({ length: 24 }, (_, i) => {
  const angle = (i * 15 * Math.PI) / 180
  const major = i % 2 === 0
  const r1 = major ? 284 : 296
  const r2 = 312
  return {
    i,
    x1: (720 + r1 * Math.cos(angle)).toFixed(1),
    y1: (450 + r1 * Math.sin(angle)).toFixed(1),
    x2: (720 + r2 * Math.cos(angle)).toFixed(1),
    y2: (450 + r2 * Math.sin(angle)).toFixed(1),
    major,
  }
})

const IRIS_BLADES = Array.from({ length: 8 }, (_, i) => i * 45)

// Professional, context-aware GPU-composited SVG transitions.
// - Matches the transition choreography directly to what you clicked (images, music, work, lab, about, contact, admin, theme).
// - Uses only 2–4 transform/opacity groups per transition for locked 60/120fps and zero paint churn.
// - Completely hidden (display: none) when idle so zero runtime/Lighthouse impact.
export const SvgTransitionStage = forwardRef<SvgTransitionHandle>(function SvgTransitionStage(_, ref) {
  const rootRef = useRef<HTMLDivElement>(null)
  const labelRef = useRef<HTMLSpanElement>(null)
  const busyRef = useRef(false)

  useImperativeHandle(ref, () => ({
    play(label, onMidpoint, accentColor, origin, forcedKind, context) {
      const pool = context ? CONTEXT_POOLS[context] : CONTEXT_POOLS.home
      const nextKind =
        forcedKind ??
        (pool.length === 1 ? pool[0] : pickNonRepeating(`svg-ctx-${context ?? 'home'}`, pool))

      const root = rootRef.current
      if (!root || prefersReducedMotion()) {
        onMidpoint()
        return nextKind
      }

      if (busyRef.current) {
        gsap.killTweensOf(root.querySelectorAll('[data-anim]'))
      }

      busyRef.current = true
      const accent = accentColor ?? 'var(--brand)'
      const w = window.innerWidth
      const h = window.innerHeight
      const sx = ((origin?.x ?? w / 2) / Math.max(w, 1)) * 1440
      const sy = ((origin?.y ?? h / 2) / Math.max(h, 1)) * 900

      root.style.setProperty('--tx-accent', accent)
      root.style.display = 'flex'
      if (nextKind === 'vinyl-soundwave') {
        synthFx.musicDrop()
      } else {
        synthFx.warp()
      }

      if (labelRef.current) {
        labelRef.current.textContent = `// ${label.toUpperCase()}`
      }

      ALL_SVG_KINDS.forEach((k) => {
        const layer = root.querySelector<HTMLElement>(`[data-tx-layer="${k}"]`)
        if (layer) layer.style.display = k === nextKind ? 'block' : 'none'
      })

      const activeLayer = root.querySelector<HTMLElement>(`[data-tx-layer="${nextKind}"]`)
      const tl = gsap.timeline({
        onComplete: () => {
          root.style.display = 'none'
          busyRef.current = false
        },
      })

      // Crisp centered label badge
      tl.fromTo(
        labelRef.current,
        { opacity: 0, scale: 0.94, y: 6 },
        { opacity: 1, scale: 1, y: 0, duration: 0.2, ease: 'power3.out' },
        0.11,
      )
      tl.to(labelRef.current, { opacity: 0, scale: 1.03, y: -5, duration: 0.16, ease: 'power2.in' }, 0.44)

      if (nextKind === 'gallery-louvers' && activeLayer) {
        // Museum gallery vertical louver slats unfolding smoothly
        const bg = activeLayer.querySelector<SVGRectElement>('[data-bg]')
        const even = activeLayer.querySelector<SVGGElement>('[data-louver-even]')
        const odd = activeLayer.querySelector<SVGGElement>('[data-louver-odd]')
        tl.fromTo(bg, { opacity: 0 }, { opacity: 0.92, duration: 0.18, ease: 'power2.out' }, 0)
        tl.fromTo(even, { yPercent: -100, opacity: 0.4 }, { yPercent: 0, opacity: 1, duration: 0.3, ease: 'power3.out' }, 0)
        tl.fromTo(odd, { yPercent: 100, opacity: 0.4 }, { yPercent: 0, opacity: 1, duration: 0.3, ease: 'power3.out' }, 0.03)
        tl.add(onMidpoint, 0.32)
        tl.to(even, { yPercent: 100, opacity: 0, duration: 0.28, ease: 'power2.in' }, 0.36)
        tl.to(odd, { yPercent: -100, opacity: 0, duration: 0.28, ease: 'power2.in' }, 0.38)
        tl.to(bg, { opacity: 0, duration: 0.24, ease: 'power2.inOut' }, 0.4)
      } else if (nextKind === 'circuit-grid' && activeLayer) {
        // Modular Swiss grid matrix + crosshair lock-on for Surprise Lab
        const bg = activeLayer.querySelector<SVGRectElement>('[data-bg]')
        const tiles = activeLayer.querySelector<SVGGElement>('[data-circuit-tiles]')
        const cross = activeLayer.querySelector<SVGGElement>('[data-circuit-cross]')
        tl.fromTo(bg, { opacity: 0 }, { opacity: 0.96, duration: 0.18, ease: 'power2.out' }, 0)
        tl.fromTo(
          tiles,
          { scale: 0.72, opacity: 0, transformOrigin: '720px 450px' },
          { scale: 1, opacity: 1, duration: 0.28, ease: 'power3.out' },
          0,
        )
        tl.fromTo(
          cross,
          { scale: 1.6, rotation: -45, opacity: 0, transformOrigin: '720px 450px' },
          { scale: 1, rotation: 0, opacity: 1, duration: 0.3, ease: 'back.out(1.5)' },
          0.04,
        )
        tl.add(onMidpoint, 0.32)
        tl.to(cross, { scale: 0.3, rotation: 45, opacity: 0, duration: 0.24, ease: 'power2.in' }, 0.36)
        tl.to(tiles, { scale: 1.28, opacity: 0, duration: 0.26, ease: 'power2.in' }, 0.36)
        tl.to(bg, { opacity: 0, duration: 0.24, ease: 'power2.inOut' }, 0.4)
      } else if (nextKind === 'folio-fold' && activeLayer) {
        // Editorial monograph double-spread unfold for About / Codex
        const bg = activeLayer.querySelector<SVGRectElement>('[data-bg]')
        const leftPage = activeLayer.querySelector<SVGGElement>('[data-folio-left]')
        const rightPage = activeLayer.querySelector<SVGGElement>('[data-folio-right]')
        const spine = activeLayer.querySelector<SVGGElement>('[data-folio-spine]')
        tl.fromTo(bg, { opacity: 0 }, { opacity: 0.94, duration: 0.18, ease: 'power2.out' }, 0)
        tl.fromTo(leftPage, { xPercent: -100, opacity: 0.5 }, { xPercent: 0, opacity: 1, duration: 0.3, ease: 'power3.out' }, 0)
        tl.fromTo(rightPage, { xPercent: 100, opacity: 0.5 }, { xPercent: 0, opacity: 1, duration: 0.3, ease: 'power3.out' }, 0)
        tl.fromTo(spine, { scaleY: 0, opacity: 0, transformOrigin: '720px 450px' }, { scaleY: 1, opacity: 1, duration: 0.24, ease: 'power2.out' }, 0.08)
        tl.add(onMidpoint, 0.32)
        tl.to(spine, { scaleY: 0, opacity: 0, duration: 0.2, ease: 'power2.in' }, 0.36)
        tl.to(leftPage, { xPercent: -100, opacity: 0, duration: 0.28, ease: 'power2.in' }, 0.38)
        tl.to(rightPage, { xPercent: 100, opacity: 0, duration: 0.28, ease: 'power2.in' }, 0.38)
        tl.to(bg, { opacity: 0, duration: 0.24, ease: 'power2.inOut' }, 0.42)
      } else if (nextKind === 'sonar-signal' && activeLayer) {
        // Concentric radar / signal waves originating straight from click coordinate
        const bg = activeLayer.querySelector<SVGRectElement>('[data-bg]')
        const offset = activeLayer.querySelector<SVGGElement>('[data-sonar-offset]')
        const rings = activeLayer.querySelectorAll<SVGCircleElement>('[data-anim]')
        if (offset) offset.setAttribute('transform', `translate(${sx - 720} ${sy - 450})`)
        tl.fromTo(bg, { opacity: 0 }, { opacity: 0.94, duration: 0.18, ease: 'power2.out' }, 0)
        tl.fromTo(
          rings,
          { scale: 0.08, opacity: 0.95, transformOrigin: '720px 450px' },
          { scale: 2.3, opacity: 0.25, duration: 0.36, stagger: 0.055, ease: 'power2.out' },
          0,
        )
        tl.add(onMidpoint, 0.32)
        tl.to(rings, { scale: 3.1, opacity: 0, duration: 0.28, stagger: 0.03, ease: 'power2.in' }, 0.36)
        tl.to(bg, { opacity: 0, duration: 0.24, ease: 'power2.inOut' }, 0.4)
      } else if (nextKind === 'console-shutter' && activeLayer) {
        // Calibrated horizontal command-console shutter for Admin Studio
        const bg = activeLayer.querySelector<SVGRectElement>('[data-bg]')
        const topBar = activeLayer.querySelector<SVGGElement>('[data-shutter-top]')
        const bottomBar = activeLayer.querySelector<SVGGElement>('[data-shutter-bottom]')
        const seam = activeLayer.querySelector<SVGGElement>('[data-shutter-seam]')
        tl.fromTo(bg, { opacity: 0 }, { opacity: 0.96, duration: 0.16, ease: 'power2.out' }, 0)
        tl.fromTo(topBar, { yPercent: -100 }, { yPercent: 0, duration: 0.28, ease: 'power3.out' }, 0)
        tl.fromTo(bottomBar, { yPercent: 100 }, { yPercent: 0, duration: 0.28, ease: 'power3.out' }, 0)
        tl.fromTo(seam, { scaleX: 0, opacity: 0, transformOrigin: '720px 450px' }, { scaleX: 1, opacity: 1, duration: 0.22, ease: 'expo.out' }, 0.12)
        tl.add(onMidpoint, 0.32)
        tl.to(seam, { scaleX: 0, opacity: 0, duration: 0.18, ease: 'power2.in' }, 0.36)
        tl.to(topBar, { yPercent: -100, duration: 0.26, ease: 'power2.in' }, 0.38)
        tl.to(bottomBar, { yPercent: 100, duration: 0.26, ease: 'power2.in' }, 0.38)
        tl.to(bg, { opacity: 0, duration: 0.22, ease: 'power2.inOut' }, 0.42)
      } else if (nextKind === 'chroma-iris' && activeLayer) {
        // Expanding chromatic optical bloom anchored at the clicked theme swatch
        const bg = activeLayer.querySelector<SVGRectElement>('[data-bg]')
        const offset = activeLayer.querySelector<SVGGElement>('[data-chroma-offset]')
        const discs = activeLayer.querySelectorAll<SVGCircleElement>('[data-anim]')
        if (offset) offset.setAttribute('transform', `translate(${sx - 720} ${sy - 450})`)
        tl.fromTo(bg, { opacity: 0 }, { opacity: 0.85, duration: 0.18, ease: 'power2.out' }, 0)
        tl.fromTo(
          discs,
          { scale: 0.04, opacity: 0, transformOrigin: '720px 450px' },
          { scale: 1.5, opacity: 0.9, duration: 0.34, stagger: 0.045, ease: 'expo.out' },
          0,
        )
        tl.add(onMidpoint, 0.32)
        tl.to(discs, { scale: 2.35, opacity: 0, duration: 0.28, stagger: 0.03, ease: 'power2.in' }, 0.35)
        tl.to(bg, { opacity: 0, duration: 0.26, ease: 'power2.inOut' }, 0.38)
      } else if (nextKind === 'hex-honeycomb' && activeLayer) {
        const rings = activeLayer.querySelectorAll<SVGGElement>('[data-anim]')
        const bg = activeLayer.querySelector<SVGRectElement>('[data-bg]')
        tl.fromTo(bg, { opacity: 0 }, { opacity: 0.96, duration: 0.2, ease: 'power2.out' }, 0)
        tl.fromTo(
          rings,
          { scale: 0.15, opacity: 0, rotation: -18, transformOrigin: '720px 450px' },
          { scale: 1, opacity: 1, rotation: 0, duration: 0.28, stagger: 0.045, ease: 'power3.out' },
          0,
        )
        tl.add(onMidpoint, 0.3)
        tl.to(
          rings,
          { scale: 1.38, opacity: 0, rotation: 18, duration: 0.28, stagger: 0.035, ease: 'power2.in' },
          0.34,
        )
        tl.to(bg, { opacity: 0, duration: 0.26, ease: 'power2.inOut' }, 0.38)
      } else if (nextKind === 'origami-prism' && activeLayer) {
        const bg = activeLayer.querySelector<SVGRectElement>('[data-bg]')
        const facets = activeLayer.querySelectorAll<SVGGElement>('[data-anim]')
        tl.fromTo(bg, { opacity: 0 }, { opacity: 0.96, duration: 0.2, ease: 'power2.out' }, 0)
        tl.fromTo(
          facets,
          { scale: 0.2, rotation: 65, opacity: 0, transformOrigin: '720px 450px' },
          { scale: 1, rotation: 0, opacity: 1, duration: 0.28, stagger: 0.04, ease: 'power3.out' },
          0,
        )
        tl.add(onMidpoint, 0.3)
        tl.to(
          facets,
          { scale: 1.45, rotation: -50, opacity: 0, duration: 0.28, stagger: 0.03, ease: 'power2.in' },
          0.34,
        )
        tl.to(bg, { opacity: 0, duration: 0.26, ease: 'power2.inOut' }, 0.38)
      } else if (nextKind === 'cyber-compass' && activeLayer) {
        const bg = activeLayer.querySelector<SVGRectElement>('[data-bg]')
        const parts = activeLayer.querySelectorAll<SVGGElement>('[data-anim]')
        tl.fromTo(bg, { opacity: 0 }, { opacity: 0.96, duration: 0.2, ease: 'power2.out' }, 0)
        tl.fromTo(
          parts,
          { scale: 0.4, rotation: (i) => (i % 2 === 0 ? -70 : 85), opacity: 0, transformOrigin: '720px 450px' },
          { scale: 1, rotation: 0, opacity: 1, duration: 0.3, stagger: 0.04, ease: 'power3.out' },
          0,
        )
        tl.add(onMidpoint, 0.3)
        tl.to(
          parts,
          { scale: 1.38, rotation: (i) => (i % 2 === 0 ? 45 : -55), opacity: 0, duration: 0.28, ease: 'power2.in' },
          0.34,
        )
        tl.to(bg, { opacity: 0, duration: 0.26, ease: 'power2.inOut' }, 0.38)
      } else if (nextKind === 'vinyl-soundwave' && activeLayer) {
        const bg = activeLayer.querySelector<SVGRectElement>('[data-bg]')
        const disc = activeLayer.querySelector<SVGGElement>('[data-vinyl-disc]')
        const bars = activeLayer.querySelector<SVGGElement>('[data-sound-bars]')
        const core = activeLayer.querySelector<SVGGElement>('[data-vinyl-core]')

        tl.fromTo(bg, { opacity: 0 }, { opacity: 0.96, duration: 0.2, ease: 'power2.out' }, 0)
        tl.fromTo(
          disc,
          { scale: 0.22, rotation: -120, opacity: 0, transformOrigin: '720px 450px' },
          { scale: 1, rotation: 0, opacity: 1, duration: 0.34, ease: 'power3.out' },
          0,
        )
        tl.fromTo(
          bars,
          { scaleY: 0.08, scaleX: 0.75, opacity: 0, transformOrigin: '720px 450px' },
          { scaleY: 1, scaleX: 1, opacity: 0.9, duration: 0.3, ease: 'back.out(1.6)' },
          0.06,
        )
        tl.fromTo(
          core,
          { scale: 0.3, opacity: 0, transformOrigin: '720px 450px' },
          { scale: 1, opacity: 1, duration: 0.26, ease: 'back.out(1.8)' },
          0.1,
        )
        tl.add(onMidpoint, 0.34)
        tl.to(bars, { scaleY: 0.05, scaleX: 1.35, opacity: 0, duration: 0.26, ease: 'power2.in' }, 0.38)
        tl.to(disc, { scale: 1.55, rotation: 90, opacity: 0, duration: 0.32, ease: 'power2.in' }, 0.38)
        tl.to(core, { scale: 1.8, opacity: 0, duration: 0.26, ease: 'power2.in' }, 0.4)
        tl.to(bg, { opacity: 0, duration: 0.26, ease: 'power2.inOut' }, 0.42)
      } else if (activeLayer) {
        // blade-aperture: precision camera iris centered on clicked image/project card
        const bg = activeLayer.querySelector<SVGRectElement>('[data-bg]')
        const offset = activeLayer.querySelector<SVGGElement>('[data-iris-offset]')
        const irisWheel = activeLayer.querySelector<SVGGElement>('[data-anim]')
        if (offset) offset.setAttribute('transform', `translate(${sx - 720} ${sy - 450})`)
        tl.fromTo(bg, { opacity: 0 }, { opacity: 0.96, duration: 0.2, ease: 'power2.out' }, 0)
        tl.fromTo(
          irisWheel,
          { scale: 0.35, rotation: -55, opacity: 0, transformOrigin: '720px 450px' },
          { scale: 1, rotation: 0, opacity: 1, duration: 0.3, ease: 'power3.out' },
          0,
        )
        tl.add(onMidpoint, 0.3)
        tl.to(irisWheel, { scale: 1.75, rotation: 55, opacity: 0, duration: 0.3, ease: 'power2.in' }, 0.34)
        tl.to(bg, { opacity: 0, duration: 0.26, ease: 'power2.inOut' }, 0.38)
      }

      return nextKind
    },
  }))

  return (
    <div
      ref={rootRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[110] hidden items-center justify-center overflow-hidden will-change-transform"
      style={{ contain: 'strict', transform: 'translateZ(0)' }}
    >
      <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" className="h-full w-full">
        <defs>
          <radialGradient id="tx-bg-radial" cx="50%" cy="50%" r="65%">
            <stop offset="0%" stopColor="var(--tx-accent, var(--brand))" stopOpacity="0.22" />
            <stop offset="100%" stopColor="var(--background)" stopOpacity="0.98" />
          </radialGradient>
        </defs>

        {/* 1. 3-Ring Sculptural Honeycomb */}
        <g data-tx-layer="hex-honeycomb" style={{ display: 'none' }}>
          <rect data-bg x="0" y="0" width="1440" height="900" fill="var(--background)" fillOpacity="0.96" />
          <g data-anim style={{ willChange: 'transform, opacity' }}>
            {HEX_RING_2.map((c) => (
              <polygon
                key={c.id}
                points={hexPoints(c.cx, c.cy, HEX_R)}
                fill="var(--background)"
                fillOpacity="0.92"
                stroke="var(--brand-2)"
                strokeOpacity="0.45"
                strokeWidth="2"
              />
            ))}
          </g>
          <g data-anim style={{ willChange: 'transform, opacity' }}>
            {HEX_RING_1.map((c) => (
              <g key={c.id}>
                <polygon
                  points={hexPoints(c.cx, c.cy, HEX_R * 0.96)}
                  fill="var(--tx-accent, var(--brand))"
                  fillOpacity="0.12"
                  stroke="var(--tx-accent, var(--brand))"
                  strokeOpacity="0.7"
                  strokeWidth="2.2"
                />
                <polygon
                  points={hexPoints(c.cx, c.cy, HEX_R * 0.56)}
                  fill="none"
                  stroke="var(--brand-2)"
                  strokeOpacity="0.35"
                  strokeWidth="1.2"
                />
              </g>
            ))}
          </g>
          <g data-anim style={{ willChange: 'transform, opacity' }}>
            {HEX_RING_0.map((c) => (
              <polygon
                key={c.id}
                points={hexPoints(c.cx, c.cy, HEX_R * 0.94)}
                fill="var(--tx-accent, var(--brand))"
                fillOpacity="0.22"
                stroke="var(--tx-accent, var(--brand))"
                strokeWidth="2.8"
              />
            ))}
          </g>
        </g>

        {/* 2. Origami Diamond Kaleidoscope */}
        <g data-tx-layer="origami-prism" style={{ display: 'none' }}>
          <rect data-bg x="0" y="0" width="1440" height="900" fill="url(#tx-bg-radial)" />
          <g data-anim style={{ willChange: 'transform, opacity' }}>
            <polygon points="720,20 1150,450 720,880 290,450" fill="var(--background)" fillOpacity="0.82" stroke="var(--brand-2)" strokeWidth="2.6" />
          </g>
          <g data-anim style={{ willChange: 'transform, opacity' }}>
            <polygon points="720,115 1055,450 720,785 385,450" fill="var(--tx-accent, var(--brand))" fillOpacity="0.16" stroke="var(--tx-accent, var(--brand))" strokeWidth="2.4" />
          </g>
          <g data-anim style={{ willChange: 'transform, opacity' }}>
            <rect x="520" y="250" width="400" height="400" rx="16" transform="rotate(45 720 450)" fill="none" stroke="#ffffff" strokeOpacity="0.55" strokeWidth="1.6" />
            <polygon points="720,260 910,450 720,640 530,450" fill="none" stroke="var(--tx-accent, var(--brand))" strokeWidth="2" />
          </g>
        </g>

        {/* 3. Sacred-Geometry Cyber Astrolabe (About / Codex) */}
        <g data-tx-layer="cyber-compass" style={{ display: 'none' }}>
          <rect data-bg x="0" y="0" width="1440" height="900" fill="url(#tx-bg-radial)" />
          <g data-anim fill="none" stroke="var(--tx-accent, var(--brand))" style={{ willChange: 'transform, opacity' }}>
            <circle cx="720" cy="450" r="315" strokeWidth="2.4" strokeOpacity="0.8" />
            <circle cx="720" cy="450" r="278" strokeWidth="1.2" strokeOpacity="0.45" strokeDasharray="12 10" />
            {COMPASS_TICKS.map((tk) => (
              <line
                key={tk.i}
                x1={tk.x1}
                y1={tk.y1}
                x2={tk.x2}
                y2={tk.y2}
                strokeWidth={tk.major ? 2.4 : 1.2}
                strokeOpacity={tk.major ? 0.9 : 0.45}
              />
            ))}
          </g>
          <g data-anim fill="none" stroke="var(--brand-2)" style={{ willChange: 'transform, opacity' }}>
            <circle cx="720" cy="450" r="205" strokeWidth="3" strokeDasharray="64 20 14 20" />
            <polygon points={hexPoints(720, 450, 178)} strokeWidth="2" strokeOpacity="0.85" />
            <polygon points={hexPoints(720, 450, 178)} transform="rotate(30 720 450)" stroke="var(--tx-accent, var(--brand))" strokeWidth="1.6" />
          </g>
          <g data-anim fill="var(--tx-accent, var(--brand))" fillOpacity="0.9" style={{ willChange: 'transform, opacity' }}>
            <polygon points="720,305 742,428 865,450 742,472 720,595 698,472 575,450 698,428" />
            <circle cx="720" cy="450" r="22" fill="var(--background)" stroke="#ffffff" strokeWidth="2" />
          </g>
        </g>

        {/* 4. 8-Blade Camera Iris (Images & Case Study clicks — origin-anchored!) */}
        <g data-tx-layer="blade-aperture" style={{ display: 'none' }}>
          <rect data-bg x="0" y="0" width="1440" height="900" fill="url(#tx-bg-radial)" />
          <g data-iris-offset>
            <g data-anim style={{ willChange: 'transform, opacity' }}>
              {IRIS_BLADES.map((angle, i) => (
                <path
                  key={angle}
                  transform={`rotate(${angle} 720 450)`}
                  d="M720,450 L720,-220 L1280,-220 L920,360 Z"
                  fill={i % 2 === 0 ? 'var(--background)' : 'var(--tx-accent, var(--brand))'}
                  fillOpacity={i % 2 === 0 ? '0.94' : '0.2'}
                  stroke="var(--tx-accent, var(--brand))"
                  strokeOpacity="0.65"
                  strokeWidth="2"
                />
              ))}
              <circle cx="720" cy="450" r="145" fill="none" stroke="var(--tx-accent, var(--brand))" strokeWidth="2.4" />
            </g>
          </g>
        </g>

        {/* 5. Exclusive Vinyl & Soundwave Warp (Music / Sound Room) */}
        <g data-tx-layer="vinyl-soundwave" style={{ display: 'none' }}>
          <rect data-bg x="0" y="0" width="1440" height="900" fill="url(#tx-bg-radial)" />
          <g data-anim data-sound-bars style={{ willChange: 'transform, opacity' }}>
            {SOUND_BARS.map((bar) => (
              <rect
                key={bar.i}
                x={bar.x}
                y={bar.y}
                width="18"
                height={bar.height}
                rx="9"
                fill={bar.i % 2 === 0 ? 'var(--tx-accent, var(--brand))' : 'var(--brand-2)'}
                fillOpacity={bar.i % 2 === 0 ? '0.45' : '0.32'}
              />
            ))}
          </g>
          <g data-anim data-vinyl-disc style={{ willChange: 'transform, opacity' }}>
            <circle cx="720" cy="450" r="290" fill="var(--background)" fillOpacity="0.92" stroke="var(--tx-accent, var(--brand))" strokeWidth="2.8" />
            <circle cx="720" cy="450" r="252" fill="none" stroke="var(--brand-2)" strokeOpacity="0.38" strokeWidth="1.6" />
            <circle cx="720" cy="450" r="214" fill="none" stroke="#ffffff" strokeOpacity="0.22" strokeWidth="1.2" strokeDasharray="36 14" />
            <circle cx="720" cy="450" r="176" fill="none" stroke="var(--tx-accent, var(--brand))" strokeOpacity="0.55" strokeWidth="1.8" />
            <circle cx="720" cy="450" r="138" fill="none" stroke="#ffffff" strokeOpacity="0.18" strokeWidth="1.2" />
            <path d="M 720 175 A 275 275 0 0 1 970 330 L 875 375 A 170 170 0 0 0 720 280 Z" fill="#ffffff" fillOpacity="0.09" />
            <path d="M 720 725 A 275 275 0 0 1 470 570 L 565 525 A 170 170 0 0 0 720 620 Z" fill="var(--tx-accent, var(--brand))" fillOpacity="0.14" />
          </g>
          <g data-anim data-vinyl-core style={{ willChange: 'transform, opacity' }}>
            <circle cx="720" cy="450" r="84" fill="var(--tx-accent, var(--brand))" fillOpacity="0.92" />
            <circle cx="720" cy="450" r="68" fill="var(--background)" fillOpacity="0.9" stroke="#ffffff" strokeOpacity="0.4" strokeWidth="1.8" />
            <polygon points="706,422 752,450 706,478" fill="#ffffff" />
          </g>
        </g>

        {/* 6. Architectural Gallery Louvers (Work Exhibition & Case Studies) */}
        <g data-tx-layer="gallery-louvers" style={{ display: 'none' }}>
          <rect data-bg x="0" y="0" width="1440" height="900" fill="var(--background)" fillOpacity="0.94" />
          <g data-anim data-louver-even style={{ willChange: 'transform, opacity' }}>
            {LOUVER_EVEN.map((s) => (
              <g key={s.i}>
                <rect x={s.x} y="0" width="242" height="900" fill="var(--background)" />
                <line x1={s.x} y1="0" x2={s.x} y2="900" stroke="var(--tx-accent, var(--brand))" strokeOpacity="0.55" strokeWidth="1.5" />
                <rect x={s.x + 28} y="448" width="184" height="3" fill="var(--tx-accent, var(--brand))" fillOpacity="0.35" />
              </g>
            ))}
          </g>
          <g data-anim data-louver-odd style={{ willChange: 'transform, opacity' }}>
            {LOUVER_ODD.map((s) => (
              <g key={s.i}>
                <rect x={s.x} y="0" width="242" height="900" fill="var(--card)" />
                <line x1={s.x} y1="0" x2={s.x} y2="900" stroke="var(--brand-2)" strokeOpacity="0.45" strokeWidth="1.5" />
                <rect x={s.x + 28} y="448" width="184" height="3" fill="var(--brand-2)" fillOpacity="0.32" />
              </g>
            ))}
          </g>
        </g>

        {/* 7. Modular Circuit Grid (Surprise Lab / Arcade) */}
        <g data-tx-layer="circuit-grid" style={{ display: 'none' }}>
          <rect data-bg x="0" y="0" width="1440" height="900" fill="url(#tx-bg-radial)" />
          <g data-anim data-circuit-tiles fill="none" style={{ willChange: 'transform, opacity' }}>
            {CIRCUIT_TILES.map((t) => (
              <rect
                key={t.id}
                x={t.x}
                y={t.y}
                width="215"
                height="195"
                rx="22"
                fill="var(--tx-accent, var(--brand))"
                fillOpacity={t.id % 3 === 0 ? '0.12' : '0.05'}
                stroke={t.id % 2 === 0 ? 'var(--tx-accent, var(--brand))' : 'var(--brand-2)'}
                strokeOpacity="0.55"
                strokeWidth="1.6"
              />
            ))}
          </g>
          <g data-anim data-circuit-cross stroke="var(--tx-accent, var(--brand))" fill="none" style={{ willChange: 'transform, opacity' }}>
            <line x1="720" y1="210" x2="720" y2="690" strokeWidth="2" strokeDasharray="10 10" />
            <line x1="480" y1="450" x2="960" y2="450" strokeWidth="2" strokeDasharray="10 10" />
            <rect x="650" y="380" width="140" height="140" rx="28" strokeWidth="2.8" fill="var(--background)" fillOpacity="0.88" />
          </g>
        </g>

        {/* 8. Editorial Folio Spread Fold (About / Codex) */}
        <g data-tx-layer="folio-fold" style={{ display: 'none' }}>
          <rect data-bg x="0" y="0" width="1440" height="900" fill="url(#tx-bg-radial)" />
          <g data-anim data-folio-left style={{ willChange: 'transform, opacity' }}>
            <rect x="0" y="0" width="721" height="900" fill="var(--background)" />
            <rect x="120" y="130" width="520" height="640" fill="none" stroke="var(--tx-accent, var(--brand))" strokeOpacity="0.28" strokeWidth="1.5" />
            <line x1="180" y1="260" x2="580" y2="260" stroke="var(--foreground)" strokeOpacity="0.14" strokeWidth="1.2" />
            <line x1="180" y1="320" x2="520" y2="320" stroke="var(--foreground)" strokeOpacity="0.1" strokeWidth="1.2" />
          </g>
          <g data-anim data-folio-right style={{ willChange: 'transform, opacity' }}>
            <rect x="719" y="0" width="721" height="900" fill="var(--card)" />
            <rect x="800" y="130" width="520" height="640" fill="none" stroke="var(--brand-2)" strokeOpacity="0.28" strokeWidth="1.5" />
            <circle cx="1060" cy="450" r="110" fill="none" stroke="var(--tx-accent, var(--brand))" strokeOpacity="0.32" strokeWidth="1.4" />
          </g>
          <g data-anim data-folio-spine style={{ willChange: 'transform, opacity' }}>
            <line x1="720" y1="60" x2="720" y2="840" stroke="var(--tx-accent, var(--brand))" strokeWidth="3" />
          </g>
        </g>

        {/* 9. Radar Sonar Signal (Contact / Comms — origin-anchored!) */}
        <g data-tx-layer="sonar-signal" style={{ display: 'none' }}>
          <rect data-bg x="0" y="0" width="1440" height="900" fill="url(#tx-bg-radial)" />
          <g data-sonar-offset fill="none">
            <circle data-anim cx="720" cy="450" r="240" stroke="var(--tx-accent, var(--brand))" strokeWidth="3" style={{ willChange: 'transform, opacity' }} />
            <circle data-anim cx="720" cy="450" r="185" stroke="var(--brand-2)" strokeWidth="2.2" strokeDasharray="24 14" style={{ willChange: 'transform, opacity' }} />
            <circle data-anim cx="720" cy="450" r="130" stroke="var(--tx-accent, var(--brand))" strokeWidth="2" style={{ willChange: 'transform, opacity' }} />
            <circle data-anim cx="720" cy="450" r="72" fill="var(--tx-accent, var(--brand))" fillOpacity="0.22" stroke="#ffffff" strokeOpacity="0.7" strokeWidth="1.8" style={{ willChange: 'transform, opacity' }} />
          </g>
        </g>

        {/* 10. Precision Console Shutter (Admin Studio) */}
        <g data-tx-layer="console-shutter" style={{ display: 'none' }}>
          <rect data-bg x="0" y="0" width="1440" height="900" fill="var(--background)" fillOpacity="0.96" />
          <g data-anim data-shutter-top style={{ willChange: 'transform' }}>
            <rect x="0" y="0" width="1440" height="451" fill="var(--background)" />
            <path d="M 80 120 V 80 H 120 M 1360 120 V 80 H 1320" fill="none" stroke="var(--tx-accent, var(--brand))" strokeWidth="2.4" />
          </g>
          <g data-anim data-shutter-bottom style={{ willChange: 'transform' }}>
            <rect x="0" y="449" width="1440" height="451" fill="var(--card)" />
            <path d="M 80 780 V 820 H 120 M 1360 780 V 820 H 1320" fill="none" stroke="var(--brand-2)" strokeWidth="2.4" />
          </g>
          <g data-anim data-shutter-seam style={{ willChange: 'transform, opacity' }}>
            <line x1="120" y1="450" x2="1320" y2="450" stroke="var(--tx-accent, var(--brand))" strokeWidth="3" />
          </g>
        </g>

        {/* 11. Chromatic Optical Iris (Theme Switches — origin-anchored!) */}
        <g data-tx-layer="chroma-iris" style={{ display: 'none' }}>
          <rect data-bg x="0" y="0" width="1440" height="900" fill="var(--background)" fillOpacity="0.72" />
          <g data-chroma-offset>
            <circle data-anim cx="720" cy="450" r="360" fill="var(--brand-2)" fillOpacity="0.28" stroke="var(--brand-2)" strokeWidth="2" style={{ willChange: 'transform, opacity' }} />
            <circle data-anim cx="720" cy="450" r="280" fill="var(--tx-accent, var(--brand))" fillOpacity="0.34" stroke="var(--tx-accent, var(--brand))" strokeWidth="2.5" style={{ willChange: 'transform, opacity' }} />
            <circle data-anim cx="720" cy="450" r="190" fill="var(--background)" fillOpacity="0.88" stroke="#ffffff" strokeOpacity="0.55" strokeWidth="1.8" style={{ willChange: 'transform, opacity' }} />
          </g>
        </g>
      </svg>

      {/* Crisp fast label badge */}
      <span
        ref={labelRef}
        className="absolute z-20 rounded-full border border-[var(--tx-accent,var(--brand))]/65 bg-card/95 px-7 py-2.5 font-mono text-xs font-semibold tracking-[0.26em] text-foreground opacity-0 shadow-2xl sm:text-sm"
      >
        // WARPING
      </span>
    </div>
  )
})
