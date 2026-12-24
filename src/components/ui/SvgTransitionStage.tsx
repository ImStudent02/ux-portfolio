import { forwardRef, useImperativeHandle, useRef } from 'react'
import { gsap } from 'gsap'
import { synthFx } from '@/audio/synthFx'
import { pickNonRepeating, prefersReducedMotion } from '@/motion/surpriseEngine'

export type SvgTransitionKind = 'hex-honeycomb' | 'origami-prism' | 'cyber-compass' | 'blade-aperture'

export interface SvgTransitionHandle {
  play: (
    label: string,
    onMidpoint: () => void,
    accentColor?: string,
    origin?: { x: number; y: number },
  ) => SvgTransitionKind
}

const SVG_KINDS: SvgTransitionKind[] = ['hex-honeycomb', 'origami-prism', 'cyber-compass', 'blade-aperture']

// Precompute pointy-top SVG polygon points for a hexagon centered at (cx, cy)
function hexPoints(cx: number, cy: number, r: number): string {
  return Array.from({ length: 6 }, (_, i) => {
    const angle = (Math.PI / 180) * (60 * i - 30)
    return `${(cx + r * Math.cos(angle)).toFixed(1)},${(cy + r * Math.sin(angle)).toFixed(1)}`
  }).join(' ')
}

// Build a staggered honeycomb covering the full 1440x900 viewBox cleanly
const HEX_R = 112
const HEX_DX = HEX_R * Math.sqrt(3)
const HEX_DY = HEX_R * 1.5
const HEX_CELLS: { id: number; cx: number; cy: number; outer: string; inner: string; core: string; alt: boolean }[] = []
for (let row = 0; row < 7; row++) {
  for (let col = 0; col < 9; col++) {
    const cx = col * HEX_DX + (row % 2 === 1 ? HEX_DX / 2 : 0) - 40
    const cy = row * HEX_DY - 40
    HEX_CELLS.push({
      id: row * 9 + col,
      cx,
      cy,
      outer: hexPoints(cx, cy, HEX_R + 2),
      inner: hexPoints(cx, cy, HEX_R * 0.72),
      core: hexPoints(cx, cy, HEX_R * 0.28),
      alt: (row + col) % 2 === 0,
    })
  }
}

// Astrolabe degree tick marks around the outer compass bezel
const COMPASS_TICKS = Array.from({ length: 36 }, (_, i) => {
  const angle = (i * 10 * Math.PI) / 180
  const major = i % 3 === 0
  const r1 = major ? 286 : 296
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

// 8-blade precision camera iris petals
const IRIS_BLADES = Array.from({ length: 8 }, (_, i) => ({
  i,
  angle: i * 45,
}))

// Creative, art-directed SVG transition stage — zero plain squares and zero wobbly waves.
// All 4 bespoke SVG artworks stay pre-mounted for instant frame-0 GSAP playback.
export const SvgTransitionStage = forwardRef<SvgTransitionHandle>(function SvgTransitionStage(_, ref) {
  const rootRef = useRef<HTMLDivElement>(null)
  const labelRef = useRef<HTMLSpanElement>(null)
  const busyRef = useRef(false)

  useImperativeHandle(ref, () => ({
    play(label, onMidpoint, accentColor, origin) {
      const nextKind = pickNonRepeating('svg-trans-v4', SVG_KINDS)
      const root = rootRef.current
      if (!root || prefersReducedMotion()) {
        onMidpoint()
        return nextKind
      }

      if (busyRef.current) {
        gsap.killTweensOf(root.querySelectorAll('*'))
      }

      busyRef.current = true
      const accent = accentColor ?? 'var(--brand)'
      const w = window.innerWidth
      const h = window.innerHeight
      const sx = ((origin?.x ?? w / 2) / Math.max(w, 1)) * 1440
      const sy = ((origin?.y ?? h / 2) / Math.max(h, 1)) * 900

      root.style.setProperty('--tx-accent', accent)
      root.style.display = 'flex'
      synthFx.warp()

      if (labelRef.current) {
        labelRef.current.textContent = `// ${label.toUpperCase()}`
      }

      SVG_KINDS.forEach((k) => {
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

      // Crisp HUD label lock-in
      tl.fromTo(
        labelRef.current,
        { opacity: 0, scale: 0.9, y: 8 },
        { opacity: 1, scale: 1, y: 0, duration: 0.24, ease: 'power3.out' },
        0.18,
      )
      tl.to(labelRef.current, { opacity: 0, scale: 1.05, y: -8, duration: 0.2, ease: 'power2.in' }, 0.56)

      if (nextKind === 'hex-honeycomb' && activeLayer) {
        const cells = activeLayer.querySelectorAll<SVGGElement>('[data-hex]')
        tl.fromTo(
          cells,
          { scale: 0, rotation: -30, opacity: 0, transformOrigin: '50% 50%' },
          {
            scale: 1,
            rotation: 0,
            opacity: 1,
            duration: 0.34,
            ease: 'back.out(1.2)',
            stagger: { amount: 0.2, from: 'center' },
          },
          0,
        )
        tl.add(onMidpoint, 0.42)
        tl.to(
          cells,
          {
            scale: 0,
            rotation: 30,
            opacity: 0,
            duration: 0.32,
            ease: 'power3.in',
            stagger: { amount: 0.18, from: 'edges' },
          },
          0.46,
        )
      } else if (nextKind === 'origami-prism' && activeLayer) {
        const backdrop = activeLayer.querySelector<SVGRectElement>('[data-origami-bg]')
        const diamonds = activeLayer.querySelectorAll<SVGElement>('[data-origami-facet]')
        const lines = activeLayer.querySelectorAll<SVGGeometryElement>('[data-origami-draw]')
        lines.forEach((el) => {
          const len = el.getTotalLength ? el.getTotalLength() : 900
          gsap.set(el, { strokeDasharray: len, strokeDashoffset: len })
        })
        tl.fromTo(backdrop, { opacity: 0 }, { opacity: 0.96, duration: 0.24, ease: 'power2.out' }, 0)
        tl.fromTo(
          diamonds,
          { scale: 0.15, rotation: 90, opacity: 0, transformOrigin: '50% 50%' },
          { scale: 1, rotation: 0, opacity: 1, duration: 0.38, stagger: 0.055, ease: 'expo.out' },
          0,
        )
        tl.to(lines, { strokeDashoffset: 0, duration: 0.34, stagger: 0.03, ease: 'power3.out' }, 0.06)
        tl.add(onMidpoint, 0.4)
        tl.to(
          diamonds,
          { scale: 1.55, rotation: -60, opacity: 0, duration: 0.36, stagger: 0.04, ease: 'power2.in' },
          0.46,
        )
        tl.to(backdrop, { opacity: 0, duration: 0.32, ease: 'power2.inOut' }, 0.5)
      } else if (nextKind === 'cyber-compass' && activeLayer) {
        const bg = activeLayer.querySelector<SVGRectElement>('[data-compass-bg]')
        const bezel = activeLayer.querySelector<SVGGElement>('[data-compass-bezel]')
        const innerGear = activeLayer.querySelector<SVGGElement>('[data-compass-inner]')
        const star = activeLayer.querySelector<SVGElement>('[data-compass-star]')
        tl.fromTo(bg, { opacity: 0 }, { opacity: 0.96, duration: 0.24, ease: 'power2.out' }, 0)
        tl.fromTo(
          bezel,
          { scale: 0.5, rotation: -90, opacity: 0, transformOrigin: '50% 50%' },
          { scale: 1, rotation: 0, opacity: 1, duration: 0.4, ease: 'expo.out' },
          0,
        )
        tl.fromTo(
          innerGear,
          { scale: 0.3, rotation: 110, opacity: 0, transformOrigin: '50% 50%' },
          { scale: 1, rotation: 0, opacity: 1, duration: 0.38, ease: 'back.out(1.25)' },
          0.04,
        )
        tl.fromTo(
          star,
          { scale: 0, rotation: -45, opacity: 0, transformOrigin: '50% 50%' },
          { scale: 1, rotation: 0, opacity: 1, duration: 0.3, ease: 'back.out(1.6)' },
          0.12,
        )
        tl.add(onMidpoint, 0.42)
        tl.to([bezel, innerGear, star], { scale: 1.4, opacity: 0, duration: 0.34, ease: 'power2.in' }, 0.46)
        tl.to(bg, { opacity: 0, duration: 0.32, ease: 'power2.inOut' }, 0.48)
      } else if (activeLayer) {
        // blade-aperture: mechanical 8-blade camera iris opening around click origin
        const bg = activeLayer.querySelector<SVGRectElement>('[data-iris-bg]')
        const irisGroup = activeLayer.querySelector<SVGGElement>('[data-iris-group]')
        const blades = activeLayer.querySelectorAll<SVGElement>('[data-iris-blade]')
        const flare = activeLayer.querySelector<SVGCircleElement>('[data-iris-flare]')
        if (irisGroup) irisGroup.setAttribute('transform', `translate(${sx - 720} ${sy - 450})`)
        tl.fromTo(bg, { opacity: 0 }, { opacity: 0.96, duration: 0.24, ease: 'power2.out' }, 0)
        tl.fromTo(
          blades,
          { rotation: -55, scale: 1.35, opacity: 0, transformOrigin: '720px 450px' },
          { rotation: 0, scale: 1, opacity: 1, duration: 0.34, stagger: 0.02, ease: 'power4.out' },
          0,
        )
        tl.fromTo(flare, { attr: { r: 24 }, opacity: 0.9 }, { attr: { r: 340 }, opacity: 0, duration: 0.5, ease: 'power2.out' }, 0.08)
        tl.add(onMidpoint, 0.38)
        tl.to(blades, { rotation: 60, scale: 1.65, opacity: 0, duration: 0.36, ease: 'power3.in' }, 0.46)
        tl.to(bg, { opacity: 0, duration: 0.34, ease: 'power2.inOut' }, 0.48)
      }

      return nextKind
    },
  }))

  return (
    <div
      ref={rootRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[110] hidden items-center justify-center overflow-hidden"
    >
      <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" className="h-full w-full">
        <defs>
          <linearGradient id="tx-grad-dark" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="var(--background)" />
            <stop offset="100%" stopColor="color-mix(in srgb, var(--tx-accent, var(--brand)) 32%, var(--background))" />
          </linearGradient>
          <linearGradient id="tx-hex-a" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="color-mix(in srgb, var(--tx-accent, var(--brand)) 24%, var(--background))" />
            <stop offset="100%" stopColor="var(--background)" />
          </linearGradient>
          <linearGradient id="tx-hex-b" x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="color-mix(in srgb, var(--brand-2) 22%, var(--background))" />
            <stop offset="100%" stopColor="var(--background)" />
          </linearGradient>
          <radialGradient id="tx-glow-core" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="var(--tx-accent, var(--brand))" stopOpacity="0.65" />
            <stop offset="60%" stopColor="var(--brand-2)" stopOpacity="0.18" />
            <stop offset="100%" stopColor="var(--background)" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* 1. Faceted SVG Honeycomb Matrix */}
        <g data-tx-layer="hex-honeycomb" style={{ display: 'none' }}>
          {HEX_CELLS.map((cell) => (
            <g key={cell.id} data-hex>
              <polygon
                points={cell.outer}
                fill={cell.alt ? 'url(#tx-hex-a)' : 'url(#tx-hex-b)'}
                stroke="var(--tx-accent, var(--brand))"
                strokeOpacity="0.55"
                strokeWidth="1.6"
              />
              <polygon
                points={cell.inner}
                fill="none"
                stroke="var(--brand-2)"
                strokeOpacity="0.32"
                strokeWidth="1"
              />
              <polygon
                points={cell.core}
                fill="var(--tx-accent, var(--brand))"
                fillOpacity={cell.alt ? '0.28' : '0.14'}
              />
            </g>
          ))}
        </g>

        {/* 2. Origami Diamond Kaleidoscope */}
        <g data-tx-layer="origami-prism" style={{ display: 'none' }}>
          <rect data-origami-bg x="0" y="0" width="1440" height="900" fill="url(#tx-grad-dark)" />
          <circle cx="720" cy="450" r="420" fill="url(#tx-glow-core)" />
          <g data-origami-facet>
            <polygon points="720,10 1160,450 720,890 280,450" fill="url(#tx-hex-b)" fillOpacity="0.88" stroke="var(--brand-2)" strokeWidth="2.4" />
          </g>
          <g data-origami-facet>
            <polygon points="720,90 1080,450 720,810 360,450" fill="url(#tx-hex-a)" fillOpacity="0.92" stroke="var(--tx-accent, var(--brand))" strokeWidth="2.2" />
          </g>
          <g data-origami-facet>
            <rect x="495" y="225" width="450" height="450" rx="14" transform="rotate(45 720 450)" fill="none" stroke="var(--tx-accent, var(--brand))" strokeOpacity="0.7" strokeWidth="1.6" />
          </g>
          <g data-origami-facet>
            <polygon points="720,230 940,450 720,670 500,450" fill="none" stroke="#ffffff" strokeOpacity="0.45" strokeWidth="1.5" />
          </g>
          <path data-origami-draw d="M120 450 L720 80 L1320 450 L720 820 Z" fill="none" stroke="var(--tx-accent, var(--brand))" strokeWidth="1.4" strokeOpacity="0.65" />
          <path data-origami-draw d="M0 120 L1440 780 M1440 120 L0 780" fill="none" stroke="var(--brand-2)" strokeWidth="1.2" strokeOpacity="0.45" />
        </g>

        {/* 3. Sacred-Geometry Cyber Astrolabe Compass */}
        <g data-tx-layer="cyber-compass" style={{ display: 'none' }}>
          <rect data-compass-bg x="0" y="0" width="1440" height="900" fill="url(#tx-grad-dark)" />
          <circle cx="720" cy="450" r="360" fill="url(#tx-glow-core)" />

          <g data-compass-bezel fill="none" stroke="var(--tx-accent, var(--brand))">
            <circle cx="720" cy="450" r="315" strokeWidth="2.2" strokeOpacity="0.75" />
            <circle cx="720" cy="450" r="278" strokeWidth="1.2" strokeOpacity="0.45" strokeDasharray="10 8" />
            {COMPASS_TICKS.map((tk) => (
              <line
                key={tk.i}
                x1={tk.x1}
                y1={tk.y1}
                x2={tk.x2}
                y2={tk.y2}
                strokeWidth={tk.major ? 2.4 : 1.1}
                strokeOpacity={tk.major ? 0.9 : 0.45}
              />
            ))}
          </g>

          <g data-compass-inner fill="none" stroke="var(--brand-2)">
            <circle cx="720" cy="450" r="205" strokeWidth="3" strokeDasharray="64 20 14 20" />
            <polygon points={hexPoints(720, 450, 178)} strokeWidth="2" strokeOpacity="0.85" />
            <polygon points={hexPoints(720, 450, 178)} transform="rotate(30 720 450)" stroke="var(--tx-accent, var(--brand))" strokeWidth="1.6" strokeOpacity="0.7" />
          </g>

          {/* 4-point cardinal needle star */}
          <g data-compass-star fill="var(--tx-accent, var(--brand))" fillOpacity="0.9">
            <polygon points="720,305 742,428 865,450 742,472 720,595 698,472 575,450 698,428" />
            <circle cx="720" cy="450" r="22" fill="var(--background)" stroke="#ffffff" strokeWidth="2" />
          </g>
        </g>

        {/* 4. 8-Blade Precision Camera Iris Shutter */}
        <g data-tx-layer="blade-aperture" style={{ display: 'none' }}>
          <rect data-iris-bg x="0" y="0" width="1440" height="900" fill="url(#tx-grad-dark)" />
          <g data-iris-group>
            <circle data-iris-flare cx="720" cy="450" r="40" fill="url(#tx-glow-core)" />
            {IRIS_BLADES.map((b) => (
              <path
                key={b.i}
                data-iris-blade
                transform={`rotate(${b.angle} 720 450)`}
                d="M720,450 L720,-220 L1280,-220 L920,360 Z"
                fill={b.i % 2 === 0 ? 'url(#tx-hex-a)' : 'url(#tx-hex-b)'}
                fillOpacity="0.92"
                stroke="var(--tx-accent, var(--brand))"
                strokeOpacity="0.65"
                strokeWidth="2"
              />
            ))}
            <circle cx="720" cy="450" r="145" fill="none" stroke="var(--tx-accent, var(--brand))" strokeWidth="2" strokeOpacity="0.6" />
          </g>
        </g>
      </svg>

      {/* Center locked-on emblem badge */}
      <span
        ref={labelRef}
        className="glass-surface absolute z-20 rounded-full border border-[var(--tx-accent,var(--brand))]/60 px-7 py-2.5 font-mono text-xs font-semibold tracking-[0.26em] text-foreground opacity-0 shadow-2xl sm:text-sm"
      >
        // WARPING
      </span>
    </div>
  )
})
