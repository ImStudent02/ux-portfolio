import { useRef, type ReactNode } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'
import { cn } from '@/lib/utils'

gsap.registerPlugin(ScrollTrigger, useGSAP)

// 1. EditorialRule — Swiss architectural hairline divider that draws left-to-right on scroll
//    with optional left folio label and right coordinate caption.
interface EditorialRuleProps {
  index?: string
  label?: string
  caption?: string
  className?: string
}

export function EditorialRule({ index, label, caption, className }: EditorialRuleProps) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const lineRef = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const mm = gsap.matchMedia()
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        if (!lineRef.current) return
        gsap.fromTo(
          lineRef.current,
          { scaleX: 0 },
          {
            scaleX: 1,
            duration: 0.9,
            ease: 'power3.out',
            transformOrigin: 'left center',
            scrollTrigger: {
              trigger: wrapRef.current,
              start: 'top 90%',
              once: true,
            },
          },
        )
      })
      return () => mm.revert()
    },
    { scope: wrapRef },
  )

  return (
    <div ref={wrapRef} className={cn('w-full', className)}>
      {(index || label || caption) && (
        <div className="mb-2.5 flex items-center justify-between gap-4 font-mono text-[10px] tracking-[0.2em] uppercase text-muted-foreground">
          <span className="flex items-center gap-2.5 truncate">
            {index && (
              <span className="font-semibold tabular-nums" style={{ color: 'var(--brand)' }}>
                {index}
              </span>
            )}
            {label && <span className="truncate">{label}</span>}
          </span>
          {caption && <span className="hidden shrink-0 sm:inline">{caption}</span>}
        </div>
      )}
      <div className="relative h-px w-full overflow-hidden bg-border/55">
        <div
          ref={lineRef}
          className="h-full w-full origin-left will-change-transform"
          style={{
            background:
              'linear-gradient(90deg, var(--brand) 0%, var(--brand-2) 55%, color-mix(in srgb, var(--border) 60%, transparent) 100%)',
          }}
        />
      </div>
    </div>
  )
}

// 2. EditorialPlate — 2D monograph frame reveal using compositor-friendly clip-path curtain
//    + subtle inner scale settle. Keeps layout geometry untouched (zero CLS).
interface EditorialPlateProps {
  children: ReactNode
  className?: string
  delay?: number
}

export function EditorialPlate({ children, className, delay = 0 }: EditorialPlateProps) {
  const ref = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const mm = gsap.matchMedia()
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const el = ref.current
        if (!el) return
        gsap.fromTo(
          el,
          { clipPath: 'inset(10% 0% 0% 0% round 1.5rem)', y: 22, opacity: 0.7 },
          {
            clipPath: 'inset(0% 0% 0% 0% round 1.5rem)',
            y: 0,
            opacity: 1,
            duration: 0.78,
            delay,
            ease: 'power3.out',
            clearProps: 'clipPath,transform,opacity',
            scrollTrigger: {
              trigger: el,
              start: 'top 90%',
              once: true,
            },
          },
        )
      })
      return () => mm.revert()
    },
    { scope: ref, dependencies: [delay] },
  )

  return (
    <div ref={ref} className={cn('editorial-plate-frame', className)}>
      {children}
    </div>
  )
}

// 3. EditorialFolioRail — Scroll-scrubbed horizontal 2D typographic ribbon bridging major sections.
//    Pure transform xPercent driven by vertical scroll (ease: "none" for 1:1 physical sync).
interface EditorialFolioRailProps {
  items: string[]
  direction?: 'left' | 'right'
  className?: string
}

export function EditorialFolioRail({ items, direction = 'left', className }: EditorialFolioRailProps) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const trackRef = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const mm = gsap.matchMedia()
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        if (!trackRef.current) return
        const fromX = direction === 'left' ? -2 : -22
        const toX = direction === 'left' ? -22 : -2
        gsap.fromTo(
          trackRef.current,
          { xPercent: fromX },
          {
            xPercent: toX,
            ease: 'none',
            scrollTrigger: {
              trigger: wrapRef.current,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.5,
            },
          },
        )
      })
      return () => mm.revert()
    },
    { scope: wrapRef, dependencies: [direction] },
  )

  const repeated = [...items, ...items, ...items]

  return (
    <div
      ref={wrapRef}
      aria-hidden="true"
      className={cn(
        'relative overflow-hidden border-y border-border/65 bg-background/40 py-4 select-none sm:py-5',
        className,
      )}
    >
      <div ref={trackRef} className="flex w-max items-center gap-8 whitespace-nowrap will-change-transform sm:gap-12">
        {repeated.map((label, i) => (
          <span key={`${label}-${i}`} className="inline-flex items-center gap-8 sm:gap-12">
            <span className="font-heading text-sm font-semibold tracking-[0.26em] uppercase text-foreground/75 sm:text-base">
              {label}
            </span>
            <span
              className="h-1.5 w-1.5 rotate-45"
              style={{ background: i % 2 === 0 ? 'var(--brand)' : 'var(--brand-2)' }}
            />
          </span>
        ))}
      </div>
    </div>
  )
}

// 4. MaskedLine — crisp 2D print-baseline reveal for monumental numerals & editorial pull-quotes.
interface MaskedLineProps {
  children: ReactNode
  className?: string
  delay?: number
}

export function MaskedLine({ children, className, delay = 0 }: MaskedLineProps) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const innerRef = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const mm = gsap.matchMedia()
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        if (!innerRef.current) return
        gsap.fromTo(
          innerRef.current,
          { yPercent: 108 },
          {
            yPercent: 0,
            duration: 0.72,
            delay,
            ease: 'power4.out',
            clearProps: 'transform',
            scrollTrigger: {
              trigger: wrapRef.current,
              start: 'top 90%',
              once: true,
            },
          },
        )
      })
      return () => mm.revert()
    },
    { scope: wrapRef, dependencies: [delay] },
  )

  return (
    <div ref={wrapRef} className={cn('overflow-hidden', className)}>
      <div ref={innerRef} className="will-change-transform">
        {children}
      </div>
    </div>
  )
}
