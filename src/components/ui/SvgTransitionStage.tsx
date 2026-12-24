import { forwardRef, useImperativeHandle, useRef, useState } from 'react'
import { gsap } from 'gsap'
import { synthFx } from '@/audio/synthFx'
import { pickNonRepeating, prefersReducedMotion } from '@/motion/surpriseEngine'

export type SvgTransitionKind = 'portal-rings' | 'liquid-morph' | 'blueprint-scan'

export interface SvgTransitionHandle {
  play: (label: string, onMidpoint: () => void, accentColor?: string) => SvgTransitionKind
}

const SVG_KINDS: SvgTransitionKind[] = ['portal-rings', 'liquid-morph', 'blueprint-scan']

// Pro choreographed SVG route/theme transition stage.
// Replaces flat slides/wipes with animated SVG targeting reticles, liquid Bézier morph paths,
// and blueprint stroke-dashoffset trace grids. Fast (~0.62s) and GPU-friendly.
export const SvgTransitionStage = forwardRef<SvgTransitionHandle>(function SvgTransitionStage(_, ref) {
  const rootRef = useRef<HTMLDivElement>(null)
  const labelRef = useRef<HTMLSpanElement>(null)
  const [kind, setKind] = useState<SvgTransitionKind>('portal-rings')
  const [accent, setAccent] = useState<string>('var(--brand)')
  const [caption, setCaption] = useState('WARPING')
  const busyRef = useRef(false)

  useImperativeHandle(ref, () => ({
    play(label: string, onMidpoint: () => void, accentColor?: string) {
      const nextKind = pickNonRepeating('svg-trans', SVG_KINDS)
      if (prefersReducedMotion()) {
        onMidpoint()
        return nextKind
      }
      if (busyRef.current) {
        onMidpoint()
        return nextKind
      }

      busyRef.current = true
      setKind(nextKind)
      setAccent(accentColor ?? 'var(--brand)')
      setCaption(label.toUpperCase())
      synthFx.warp()

      // Wait one frame so React renders the chosen SVG structure before animating it
      window.requestAnimationFrame(() => {
        const root = rootRef.current
        if (!root) {
          onMidpoint()
          busyRef.current = false
          return
        }

        gsap.killTweensOf(root)
        root.style.display = 'flex'
        const strokes = root.querySelectorAll<SVGGeometryElement>('[data-svg-draw]')
        const rings = root.querySelectorAll<SVGGElement>('[data-svg-ring]')
        const veil = root.querySelector<HTMLDivElement>('[data-svg-veil]')

        strokes.forEach((s) => {
          const len = s.getTotalLength ? s.getTotalLength() : 1200
          gsap.set(s, { strokeDasharray: len, strokeDashoffset: len })
        })

        const tl = gsap.timeline({
          onComplete: () => {
            root.style.display = 'none'
            busyRef.current = false
          },
        })

        // Smooth translucent dark glass backdrop (never a harsh flat slab!)
        tl.fromTo(veil, { opacity: 0 }, { opacity: 1, duration: 0.22, ease: 'power2.out' }, 0)

        if (nextKind === 'portal-rings') {
          tl.fromTo(
            rings,
            { scale: 0.4, opacity: 0, rotation: -35, transformOrigin: '50% 50%' },
            { scale: 1, opacity: 1, rotation: 0, duration: 0.34, stagger: 0.04, ease: 'back.out(1.4)' },
            0,
          )
          tl.to(strokes, { strokeDashoffset: 0, duration: 0.34, stagger: 0.03, ease: 'power3.out' }, 0.02)
        } else if (nextKind === 'liquid-morph') {
          const blob = root.querySelector<SVGPathElement>('[data-liquid-path]')
          if (blob) {
            tl.fromTo(
              blob,
              { scale: 0.25, opacity: 0, rotation: -12, transformOrigin: '50% 50%' },
              { scale: 1.35, opacity: 1, rotation: 8, duration: 0.36, ease: 'power3.inOut' },
              0,
            )
          }
          tl.to(strokes, { strokeDashoffset: 0, duration: 0.36, ease: 'power2.out' }, 0.04)
        } else {
          // blueprint-scan
          tl.to(strokes, { strokeDashoffset: 0, duration: 0.34, stagger: 0.02, ease: 'expo.out' }, 0)
        }

        // Label lock-in
        tl.fromTo(
          labelRef.current,
          { opacity: 0, letterSpacing: '0.5em', y: 8 },
          { opacity: 1, letterSpacing: '0.28em', y: 0, duration: 0.24, ease: 'power2.out' },
          0.08,
        )

        // Swap the actual route cleanly at peak choreography
        tl.add(onMidpoint, 0.3)

        // Crisp release exit
        tl.to(labelRef.current, { opacity: 0, y: -8, duration: 0.2, ease: 'power2.in' }, 0.36)
        tl.to(rings, { scale: 1.35, opacity: 0, rotation: 40, duration: 0.28, ease: 'power2.in' }, 0.34)
        tl.to(veil, { opacity: 0, duration: 0.28, ease: 'power2.inOut' }, 0.34)
      })

      return nextKind
    },
  }))

  return (
    <div
      ref={rootRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[110] hidden items-center justify-center"
    >
      {/* Frosted smoked glass veil so SVG neon geometry gleams like a pro game HUD */}
      <div
        data-svg-veil
        className="absolute inset-0"
        style={{
          background: 'color-mix(in srgb, var(--background) 86%, transparent)',
          backdropFilter: 'blur(18px) saturate(160%)',
          WebkitBackdropFilter: 'blur(18px) saturate(160%)',
        }}
      />

      {/* Animated SVG Canvas */}
      <svg viewBox="0 0 1200 720" preserveAspectRatio="xMidYMid slice" className="relative z-10 h-full w-full">
        {kind === 'portal-rings' && (
          <g fill="none" stroke={accent}>
            <g data-svg-ring>
              <circle cx="600" cy="360" r="145" strokeWidth="2.4" strokeDasharray="16 10" strokeOpacity="0.9" />
            </g>
            <g data-svg-ring>
              <circle cx="600" cy="360" r="215" strokeWidth="1.6" strokeDasharray="60 18 12 18" strokeOpacity="0.7" />
            </g>
            <g data-svg-ring>
              <circle cx="600" cy="360" r="295" strokeWidth="1.2" strokeOpacity="0.4" />
            </g>
            <path data-svg-draw d="M120 360 H420 M780 360 H1080" strokeWidth="1.4" strokeOpacity="0.55" />
            <path data-svg-draw d="M600 40 V190 M600 530 V680" strokeWidth="1.4" strokeOpacity="0.55" />
            <polygon data-svg-draw points="600,255 695,360 600,465 505,360" strokeWidth="1.8" strokeOpacity="0.85" />
          </g>
        )}

        {kind === 'liquid-morph' && (
          <g>
            <path
              data-liquid-path
              d="M600,140 C740,140 860,210 860,340 C860,470 740,580 580,580 C420,580 320,480 330,350 C340,220 460,140 600,140 Z"
              fill={accent}
              fillOpacity="0.16"
              stroke={accent}
              strokeWidth="2.5"
            />
            <path
              data-svg-draw
              d="M0 360 Q 300 180 600 360 T 1200 360"
              fill="none"
              stroke={accent}
              strokeWidth="2.2"
              strokeOpacity="0.8"
            />
            <path
              data-svg-draw
              d="M0 390 Q 300 560 600 390 T 1200 390"
              fill="none"
              stroke="var(--brand-2)"
              strokeWidth="1.6"
              strokeOpacity="0.7"
            />
          </g>
        )}

        {kind === 'blueprint-scan' && (
          <g fill="none" stroke={accent}>
            <path data-svg-draw d="M0 180 H1200 M0 360 H1200 M0 540 H1200" strokeWidth="1" strokeOpacity="0.45" />
            <path data-svg-draw d="M300 0 V720 M600 0 V720 M900 0 V720" strokeWidth="1" strokeOpacity="0.45" />
            <path data-svg-draw d="M120 720 L480 0 M720 720 L1080 0" strokeWidth="1.6" strokeOpacity="0.7" />
            <rect data-svg-draw x="430" y="290" width="340" height="140" rx="8" strokeWidth="2.2" />
            <path data-svg-draw d="M400 260 H440 M400 260 V300 M800 460 H760 M800 460 V420" strokeWidth="2.4" />
          </g>
        )}
      </svg>

      {/* Center locked-on HUD badge */}
      <span
        ref={labelRef}
        className="glass-surface absolute z-20 rounded-full border border-white/25 px-6 py-2 font-mono text-xs font-semibold tracking-[0.28em] text-foreground shadow-2xl sm:text-sm"
      >
        // {caption}
      </span>
    </div>
  )
})
