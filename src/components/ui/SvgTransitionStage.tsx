import { forwardRef, useImperativeHandle, useRef } from 'react'
import { gsap } from 'gsap'
import { synthFx } from '@/audio/synthFx'
import { pickNonRepeating, prefersReducedMotion } from '@/motion/surpriseEngine'

export type SvgTransitionKind = 'ink-iris' | 'ribbon-weave' | 'portal-gate' | 'prism-wave'

export interface SvgTransitionHandle {
  play: (
    label: string,
    onMidpoint: () => void,
    accentColor?: string,
    origin?: { x: number; y: number },
  ) => SvgTransitionKind
}

const SVG_KINDS: SvgTransitionKind[] = ['ink-iris', 'ribbon-weave', 'portal-gate', 'prism-wave']

// Pro choreographed SVG page & theme transition stage.
// All 4 SVG layers stay pre-mounted so GSAP starts instantaneously on frame 0 (zero React rAF lag!).
export const SvgTransitionStage = forwardRef<SvgTransitionHandle>(function SvgTransitionStage(_, ref) {
  const rootRef = useRef<HTMLDivElement>(null)
  const labelRef = useRef<HTMLSpanElement>(null)
  const busyRef = useRef(false)

  useImperativeHandle(ref, () => ({
    play(label, onMidpoint, accentColor, origin) {
      const nextKind = pickNonRepeating('svg-trans-v2', SVG_KINDS)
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
      const ox = origin?.x ?? w / 2
      const oy = origin?.y ?? h / 2
      const vw = 1440
      const vh = 900
      const sx = (ox / Math.max(w, 1)) * vw
      const sy = (oy / Math.max(h, 1)) * vh

      root.style.setProperty('--tx-accent', accent)
      root.style.display = 'flex'
      synthFx.warp()

      if (labelRef.current) {
        labelRef.current.textContent = `// ${label.toUpperCase()}`
      }

      // Hide all layers except the chosen transition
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

      // Crisp frosted title badge lock-in
      tl.fromTo(
        labelRef.current,
        { opacity: 0, scale: 0.9, y: 12 },
        { opacity: 1, scale: 1, y: 0, duration: 0.28, ease: 'power3.out' },
        0.16,
      )
      tl.to(labelRef.current, { opacity: 0, scale: 1.06, y: -10, duration: 0.22, ease: 'power2.in' }, 0.56)

      if (nextKind === 'ink-iris' && activeLayer) {
        const outer = activeLayer.querySelector<SVGCircleElement>('[data-iris-outer]')
        const mid = activeLayer.querySelector<SVGCircleElement>('[data-iris-mid]')
        const ring = activeLayer.querySelector<SVGCircleElement>('[data-iris-ring]')
        ;[outer, mid, ring].forEach((c) => {
          if (c) {
            c.setAttribute('cx', String(sx))
            c.setAttribute('cy', String(sy))
          }
        })
        tl.fromTo(outer, { attr: { r: 0 }, opacity: 0.98 }, { attr: { r: 1750 }, duration: 0.4, ease: 'power3.inOut' }, 0)
        tl.fromTo(mid, { attr: { r: 0 }, opacity: 0.9 }, { attr: { r: 1450 }, duration: 0.42, ease: 'power3.inOut' }, 0.04)
        tl.fromTo(
          ring,
          { attr: { r: 0 }, opacity: 1 },
          { attr: { r: 1750 }, opacity: 0, duration: 0.58, ease: 'power2.out' },
          0.02,
        )
        tl.add(onMidpoint, 0.38)
        tl.to([outer, mid], { opacity: 0, duration: 0.36, ease: 'power2.out' }, 0.46)
      } else if (nextKind === 'ribbon-weave' && activeLayer) {
        const bands = activeLayer.querySelectorAll<SVGElement>('[data-ribbon]')
        tl.fromTo(
          bands,
          { xPercent: -115 },
          { xPercent: 0, duration: 0.36, stagger: 0.045, ease: 'expo.inOut' },
          0,
        )
        tl.add(onMidpoint, 0.42)
        tl.to(
          bands,
          { xPercent: 115, duration: 0.36, stagger: 0.04, ease: 'expo.inOut' },
          0.46,
        )
      } else if (nextKind === 'portal-gate' && activeLayer) {
        const bg = activeLayer.querySelector<SVGRectElement>('[data-gate-bg]')
        const rings = activeLayer.querySelectorAll<SVGGElement>('[data-gate-ring]')
        const lines = activeLayer.querySelectorAll<SVGGeometryElement>('[data-gate-draw]')
        lines.forEach((el) => {
          const len = el.getTotalLength ? el.getTotalLength() : 900
          gsap.set(el, { strokeDasharray: len, strokeDashoffset: len })
        })
        tl.fromTo(bg, { opacity: 0 }, { opacity: 0.95, duration: 0.28, ease: 'power2.out' }, 0)
        tl.fromTo(
          rings,
          { scale: 0.35, opacity: 0, rotation: -45, transformOrigin: '50% 50%' },
          { scale: 1, opacity: 1, rotation: 0, duration: 0.38, stagger: 0.05, ease: 'back.out(1.4)' },
          0,
        )
        tl.to(lines, { strokeDashoffset: 0, duration: 0.34, stagger: 0.03, ease: 'power3.out' }, 0.04)
        tl.add(onMidpoint, 0.4)
        tl.to(rings, { scale: 1.5, opacity: 0, rotation: 35, duration: 0.34, ease: 'power2.in' }, 0.46)
        tl.to(bg, { opacity: 0, duration: 0.34, ease: 'power2.inOut' }, 0.48)
      } else if (activeLayer) {
        // prism-wave: dual silky water-glass waves sweeping upward
        const wave1 = activeLayer.querySelector<SVGPathElement>('[data-wave-1]')
        const wave2 = activeLayer.querySelector<SVGPathElement>('[data-wave-2]')
        tl.fromTo(wave1, { yPercent: 105 }, { yPercent: -10, duration: 0.42, ease: 'power3.inOut' }, 0)
        tl.fromTo(wave2, { yPercent: 112 }, { yPercent: -6, duration: 0.44, ease: 'power3.inOut' }, 0.05)
        tl.add(onMidpoint, 0.42)
        tl.to([wave1, wave2], { yPercent: -118, duration: 0.42, stagger: 0.04, ease: 'power3.inOut' }, 0.46)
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
      <svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full"
      >
        <defs>
          <linearGradient id="tx-grad-main" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="var(--background)" />
            <stop offset="48%" stopColor="var(--tx-accent, var(--brand))" stopOpacity="0.92" />
            <stop offset="100%" stopColor="var(--brand-2)" />
          </linearGradient>
          <linearGradient id="tx-grad-dark" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="var(--background)" />
            <stop offset="100%" stopColor="color-mix(in srgb, var(--tx-accent, var(--brand)) 35%, var(--background))" />
          </linearGradient>
        </defs>

        {/* 1. Ink Iris — expanding liquid-glass circle from exact click coords */}
        <g data-tx-layer="ink-iris" style={{ display: 'none' }}>
          <circle data-iris-outer cx="720" cy="450" r="0" fill="url(#tx-grad-dark)" />
          <circle
            data-iris-mid
            cx="720"
            cy="450"
            r="0"
            fill="var(--tx-accent, var(--brand))"
            fillOpacity="0.28"
          />
          <circle
            data-iris-ring
            cx="720"
            cy="450"
            r="0"
            fill="none"
            stroke="var(--tx-accent, var(--brand))"
            strokeWidth="12"
          />
        </g>

        {/* 2. Ribbon Weave — 5 layered angled ribbons sweeping smoothly across */}
        <g data-tx-layer="ribbon-weave" style={{ display: 'none' }}>
          <rect data-ribbon x="-120" y="0" width="1680" height="190" fill="var(--background)" />
          <rect data-ribbon x="-120" y="180" width="1680" height="190" fill="color-mix(in srgb, var(--tx-accent, var(--brand)) 32%, var(--background))" />
          <rect data-ribbon x="-120" y="360" width="1680" height="190" fill="url(#tx-grad-main)" />
          <rect data-ribbon x="-120" y="540" width="1680" height="190" fill="color-mix(in srgb, var(--brand-2) 30%, var(--background))" />
          <rect data-ribbon x="-120" y="720" width="1680" height="190" fill="var(--background)" />
        </g>

        {/* 3. Portal Gate — rotating architectural SVG reticles over smoked glass */}
        <g data-tx-layer="portal-gate" style={{ display: 'none' }}>
          <rect data-gate-bg x="0" y="0" width="1440" height="900" fill="url(#tx-grad-dark)" />
          <g fill="none" stroke="var(--tx-accent, var(--brand))">
            <g data-gate-ring>
              <circle cx="720" cy="450" r="150" strokeWidth="4" strokeDasharray="24 14" />
            </g>
            <g data-gate-ring>
              <circle cx="720" cy="450" r="245" strokeWidth="2.5" strokeDasharray="80 22 18 22" stroke="var(--brand-2)" />
            </g>
            <g data-gate-ring>
              <circle cx="720" cy="450" r="340" strokeWidth="1.8" strokeOpacity="0.6" />
            </g>
            <path data-gate-draw d="M120 450 H520 M920 450 H1320" strokeWidth="2.2" strokeOpacity="0.7" />
            <path data-gate-draw d="M720 40 V240 M720 660 V860" strokeWidth="2.2" strokeOpacity="0.7" />
            <polygon data-gate-draw points="720,310 860,450 720,590 580,450" strokeWidth="3" />
          </g>
        </g>

        {/* 4. Prism Wave — dual water-glass Bézier crests sweeping cleanly upward */}
        <g data-tx-layer="prism-wave" style={{ display: 'none' }}>
          <path
            data-wave-2
            d="M-60 940 V220 Q 280 80 720 220 T 1500 200 V940 Z"
            fill="var(--tx-accent, var(--brand))"
            fillOpacity="0.78"
          />
          <path
            data-wave-1
            d="M-60 960 V260 Q 360 40 760 240 T 1500 210 V960 Z"
            fill="url(#tx-grad-dark)"
          />
        </g>
      </svg>

      {/* Center locked-on HUD badge */}
      <span
        ref={labelRef}
        className="glass-surface absolute z-20 rounded-full border border-white/30 px-7 py-2.5 font-mono text-xs font-semibold tracking-[0.26em] text-foreground opacity-0 shadow-2xl sm:text-sm"
      >
        // WARPING
      </span>
    </div>
  )
})
