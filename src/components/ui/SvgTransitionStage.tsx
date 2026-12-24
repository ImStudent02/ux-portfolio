import { forwardRef, useImperativeHandle, useRef } from 'react'
import { gsap } from 'gsap'
import { synthFx } from '@/audio/synthFx'
import { pickNonRepeating, prefersReducedMotion } from '@/motion/surpriseEngine'

export type SvgTransitionKind = 'ink-iris' | 'tactical-grid' | 'portal-gate' | 'monolith-split'

export interface SvgTransitionHandle {
  play: (
    label: string,
    onMidpoint: () => void,
    accentColor?: string,
    origin?: { x: number; y: number },
  ) => SvgTransitionKind
}

const SVG_KINDS: SvgTransitionKind[] = ['ink-iris', 'tactical-grid', 'portal-gate', 'monolith-split']

// Precomputed 6x4 precision tile grid (24 rectangles covering 1440x900 cleanly)
const GRID_COLS = 6
const GRID_ROWS = 4
const TILE_W = 1440 / GRID_COLS
const TILE_H = 900 / GRID_ROWS
const GRID_TILES = Array.from({ length: GRID_COLS * GRID_ROWS }, (_, idx) => ({
  idx,
  col: idx % GRID_COLS,
  row: Math.floor(idx / GRID_COLS),
  x: (idx % GRID_COLS) * TILE_W,
  y: Math.floor(idx / GRID_COLS) * TILE_H,
}))

// Robust, engineered SVG page & theme transition stage.
// No wobbly waves or slideshow stripes — only crisp architectural shutters,
// isometric precision tiles, optical aperture rings, and concentric reticles.
export const SvgTransitionStage = forwardRef<SvgTransitionHandle>(function SvgTransitionStage(_, ref) {
  const rootRef = useRef<HTMLDivElement>(null)
  const labelRef = useRef<HTMLSpanElement>(null)
  const busyRef = useRef(false)

  useImperativeHandle(ref, () => ({
    play(label, onMidpoint, accentColor, origin) {
      const nextKind = pickNonRepeating('svg-trans-v3', SVG_KINDS)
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

      // Crisp mechanical HUD badge lock-in
      tl.fromTo(
        labelRef.current,
        { opacity: 0, scale: 0.94, y: 6 },
        { opacity: 1, scale: 1, y: 0, duration: 0.22, ease: 'power3.out' },
        0.16,
      )
      tl.to(labelRef.current, { opacity: 0, scale: 1.04, y: -6, duration: 0.18, ease: 'power2.in' }, 0.54)

      if (nextKind === 'ink-iris' && activeLayer) {
        const outer = activeLayer.querySelector<SVGCircleElement>('[data-iris-outer]')
        const ring = activeLayer.querySelector<SVGCircleElement>('[data-iris-ring]')
        const ringInner = activeLayer.querySelector<SVGCircleElement>('[data-iris-inner]')
        ;[outer, ring, ringInner].forEach((c) => {
          if (c) {
            c.setAttribute('cx', String(sx))
            c.setAttribute('cy', String(sy))
          }
        })
        tl.fromTo(outer, { attr: { r: 0 }, opacity: 0.98 }, { attr: { r: 1750 }, duration: 0.36, ease: 'power4.inOut' }, 0)
        tl.fromTo(ring, { attr: { r: 0 }, opacity: 1 }, { attr: { r: 1750 }, opacity: 0, duration: 0.52, ease: 'power3.out' }, 0.02)
        tl.fromTo(ringInner, { attr: { r: 0 }, opacity: 0.8 }, { attr: { r: 1400 }, opacity: 0, duration: 0.48, ease: 'power3.out' }, 0.06)
        tl.add(onMidpoint, 0.34)
        tl.to(outer, { opacity: 0, duration: 0.34, ease: 'power2.out' }, 0.42)
      } else if (nextKind === 'tactical-grid' && activeLayer) {
        const tiles = activeLayer.querySelectorAll<SVGRectElement>('[data-grid-tile]')
        tl.fromTo(
          tiles,
          { scale: 0, opacity: 0, transformOrigin: '50% 50%' },
          {
            scale: 1.02,
            opacity: 1,
            duration: 0.28,
            ease: 'power4.out',
            stagger: { amount: 0.16, grid: [GRID_ROWS, GRID_COLS], from: 'start' },
          },
          0,
        )
        tl.add(onMidpoint, 0.4)
        tl.to(
          tiles,
          {
            scale: 0,
            opacity: 0,
            duration: 0.28,
            ease: 'power3.in',
            stagger: { amount: 0.16, grid: [GRID_ROWS, GRID_COLS], from: 'end' },
          },
          0.44,
        )
      } else if (nextKind === 'monolith-split' && activeLayer) {
        const leftDoor = activeLayer.querySelector<SVGRectElement>('[data-door-left]')
        const rightDoor = activeLayer.querySelector<SVGRectElement>('[data-door-right]')
        const seam = activeLayer.querySelector<SVGLineElement>('[data-door-seam]')
        tl.fromTo(leftDoor, { x: -730 }, { x: 0, duration: 0.32, ease: 'power4.inOut' }, 0)
        tl.fromTo(rightDoor, { x: 730 }, { x: 0, duration: 0.32, ease: 'power4.inOut' }, 0)
        if (seam) {
          gsap.set(seam, { strokeDasharray: 900, strokeDashoffset: 900, opacity: 1 })
          tl.to(seam, { strokeDashoffset: 0, duration: 0.24, ease: 'power3.out' }, 0.2)
          tl.to(seam, { opacity: 0, duration: 0.14 }, 0.42)
        }
        tl.add(onMidpoint, 0.36)
        tl.to(leftDoor, { x: -730, duration: 0.34, ease: 'power4.inOut' }, 0.44)
        tl.to(rightDoor, { x: 730, duration: 0.34, ease: 'power4.inOut' }, 0.44)
      } else if (activeLayer) {
        // portal-gate: crisp architectural reticle lock-on
        const bg = activeLayer.querySelector<SVGRectElement>('[data-gate-bg]')
        const rings = activeLayer.querySelectorAll<SVGGElement>('[data-gate-ring]')
        const lines = activeLayer.querySelectorAll<SVGGeometryElement>('[data-gate-draw]')
        lines.forEach((el) => {
          const len = el.getTotalLength ? el.getTotalLength() : 900
          gsap.set(el, { strokeDasharray: len, strokeDashoffset: len })
        })
        tl.fromTo(bg, { opacity: 0 }, { opacity: 0.96, duration: 0.24, ease: 'power2.out' }, 0)
        tl.fromTo(
          rings,
          { scale: 0.45, opacity: 0, rotation: -35, transformOrigin: '50% 50%' },
          { scale: 1, opacity: 1, rotation: 0, duration: 0.34, stagger: 0.04, ease: 'power3.out' },
          0,
        )
        tl.to(lines, { strokeDashoffset: 0, duration: 0.3, stagger: 0.025, ease: 'power3.out' }, 0.03)
        tl.add(onMidpoint, 0.36)
        tl.to(rings, { scale: 1.45, opacity: 0, rotation: 28, duration: 0.3, ease: 'power2.in' }, 0.44)
        tl.to(bg, { opacity: 0, duration: 0.3, ease: 'power2.inOut' }, 0.46)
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
            <stop offset="100%" stopColor="color-mix(in srgb, var(--tx-accent, var(--brand)) 28%, var(--background))" />
          </linearGradient>
        </defs>

        {/* 1. Optical Aperture Iris */}
        <g data-tx-layer="ink-iris" style={{ display: 'none' }}>
          <circle data-iris-outer cx="720" cy="450" r="0" fill="url(#tx-grad-dark)" />
          <circle data-iris-ring cx="720" cy="450" r="0" fill="none" stroke="var(--tx-accent, var(--brand))" strokeWidth="8" />
          <circle data-iris-inner cx="720" cy="450" r="0" fill="none" stroke="var(--brand-2)" strokeWidth="2.5" />
        </g>

        {/* 2. Tactical 6x4 Precision Tile Shutter */}
        <g data-tx-layer="tactical-grid" style={{ display: 'none' }}>
          {GRID_TILES.map((t) => (
            <rect
              key={t.idx}
              data-grid-tile
              x={t.x}
              y={t.y}
              width={TILE_W + 1}
              height={TILE_H + 1}
              fill="url(#tx-grad-dark)"
              stroke="color-mix(in srgb, var(--tx-accent, var(--brand)) 35%, transparent)"
              strokeWidth="1.2"
            />
          ))}
        </g>

        {/* 3. Heavy Twin Monolith Shutters with Glowing Center Laser Seam */}
        <g data-tx-layer="monolith-split" style={{ display: 'none' }}>
          <rect data-door-left x="0" y="0" width="722" height="900" fill="url(#tx-grad-dark)" />
          <rect data-door-right x="718" y="0" width="722" height="900" fill="url(#tx-grad-dark)" />
          <line
            data-door-seam
            x1="720"
            y1="0"
            x2="720"
            y2="900"
            stroke="var(--tx-accent, var(--brand))"
            strokeWidth="3.5"
          />
        </g>

        {/* 4. Architectural Portal Gate Reticle */}
        <g data-tx-layer="portal-gate" style={{ display: 'none' }}>
          <rect data-gate-bg x="0" y="0" width="1440" height="900" fill="url(#tx-grad-dark)" />
          <g fill="none" stroke="var(--tx-accent, var(--brand))">
            <g data-gate-ring>
              <circle cx="720" cy="450" r="145" strokeWidth="3.5" strokeDasharray="24 14" />
            </g>
            <g data-gate-ring>
              <circle cx="720" cy="450" r="240" strokeWidth="2.2" strokeDasharray="80 22 18 22" stroke="var(--brand-2)" />
            </g>
            <g data-gate-ring>
              <circle cx="720" cy="450" r="335" strokeWidth="1.5" strokeOpacity="0.55" />
            </g>
            <path data-gate-draw d="M120 450 H520 M920 450 H1320" strokeWidth="2" strokeOpacity="0.7" />
            <path data-gate-draw d="M720 40 V240 M720 660 V860" strokeWidth="2" strokeOpacity="0.7" />
            <polygon data-gate-draw points="720,310 860,450 720,590 580,450" strokeWidth="2.6" />
          </g>
        </g>
      </svg>

      {/* Center locked-on HUD badge */}
      <span
        ref={labelRef}
        className="glass-surface absolute z-20 rounded-sm border border-[var(--tx-accent,var(--brand))]/50 px-7 py-2.5 font-mono text-xs font-semibold tracking-[0.26em] text-foreground opacity-0 shadow-2xl sm:text-sm"
      >
        // WARPING
      </span>
    </div>
  )
})
