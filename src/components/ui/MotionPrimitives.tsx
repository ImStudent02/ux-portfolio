import { useRef, type ButtonHTMLAttributes, type HTMLAttributes, type ReactNode } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'
import { Check, Sparkles } from 'lucide-react'
import { THEMES } from '@/data/themes'
import { useSurprise } from '@/motion/SurpriseProvider'
import {
  getRevealFromVars,
  pickNonRepeating,
  prefersReducedMotion,
  REVEAL_PRESETS,
} from '@/motion/surpriseEngine'
import { usePortfolio } from '@/store/portfolioStore'
import type { ThemeId } from '@/types/portfolio'
import { cn } from '@/lib/utils'

gsap.registerPlugin(ScrollTrigger, useGSAP)

// 1. MagneticButton — Apple instant press feedback + smooth GSAP quickTo magnetic pull
interface MagneticButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  strength?: number
  variant?: 'primary' | 'glass' | 'ghost'
  size?: 'sm' | 'md' | 'lg'
}

export function MagneticButton({
  children,
  className,
  strength = 0.24,
  variant = 'primary',
  size = 'md',
  type = 'button',
  ...props
}: MagneticButtonProps) {
  const ref = useRef<HTMLButtonElement>(null)
  const quickRef = useRef<{ x: gsap.QuickToFunc; y: gsap.QuickToFunc } | null>(null)

  const handleMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (prefersReducedMotion() || e.pointerType === 'touch') return
    const el = ref.current
    if (!el) return
    if (!quickRef.current) {
      quickRef.current = {
        x: gsap.quickTo(el, 'x', { duration: 0.35, ease: 'power3.out' }),
        y: gsap.quickTo(el, 'y', { duration: 0.35, ease: 'power3.out' }),
      }
    }
    const rect = el.getBoundingClientRect()
    const dx = (e.clientX - (rect.left + rect.width / 2)) * strength
    const dy = (e.clientY - (rect.top + rect.height / 2)) * strength
    quickRef.current.x(dx)
    quickRef.current.y(dy)
  }

  const handleLeave = () => {
    quickRef.current?.x(0)
    quickRef.current?.y(0)
  }

  const variantClasses = {
    primary:
      'bg-gradient-to-br from-[var(--brand)] to-[var(--brand-2)] text-[var(--brand-foreground)] shadow-[inset_0_1px_0_rgba(255,255,255,0.42),0_12px_30px_-10px_color-mix(in_srgb,var(--brand)_70%,transparent)] hover:brightness-110',
    glass:
      'glass-surface liquid-rim text-foreground hover:border-[var(--brand)] hover:shadow-[0_14px_34px_-14px_color-mix(in_srgb,var(--brand)_55%,transparent)]',
    ghost: 'text-foreground hover:bg-secondary/70',
  }[variant]

  const sizeClasses = {
    sm: 'min-h-9 px-3.5 text-xs gap-1.5',
    md: 'min-h-11 px-5 text-sm gap-2',
    lg: 'min-h-12 px-6 text-sm font-semibold gap-2.5 sm:text-base',
  }[size]

  return (
    <button
      ref={ref}
      type={type}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      className={cn(
        'press-feedback inline-flex cursor-pointer items-center justify-center rounded-full font-medium transition-colors select-none disabled:pointer-events-none disabled:opacity-50',
        variantClasses,
        sizeClasses,
        className,
      )}
      {...props}
    >
      {children}
    </button>
  )
}

// 2. GlassCard — translucent layered surface with 3D tilt & pointer spotlight sheen
interface GlassCardProps extends HTMLAttributes<HTMLDivElement> {
  tilt?: boolean
  interactive?: boolean
  children: ReactNode
}

export function GlassCard({
  tilt = true,
  interactive = false,
  className,
  children,
  onPointerMove,
  onPointerLeave,
  ...props
}: GlassCardProps) {
  const ref = useRef<HTMLDivElement>(null)
  const glowRef = useRef<HTMLDivElement>(null)

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    onPointerMove?.(e)
    const el = ref.current
    if (!el || prefersReducedMotion() || e.pointerType === 'touch') return
    const rect = el.getBoundingClientRect()
    const px = (e.clientX - rect.left) / Math.max(rect.width, 1)
    const py = (e.clientY - rect.top) / Math.max(rect.height, 1)

    if (glowRef.current) {
      glowRef.current.style.opacity = '1'
      glowRef.current.style.background = `radial-gradient(320px circle at ${(px * 100).toFixed(1)}% ${(py * 100).toFixed(1)}%, color-mix(in srgb, var(--brand) 20%, transparent), transparent 65%)`
    }

    if (tilt) {
      const rx = (0.5 - py) * 7
      const ry = (px - 0.5) * 8
      gsap.to(el, {
        rotateX: rx,
        rotateY: ry,
        transformPerspective: 900,
        duration: 0.35,
        ease: 'power2.out',
        overwrite: 'auto',
      })
    }
  }

  const handleLeave = (e: React.PointerEvent<HTMLDivElement>) => {
    onPointerLeave?.(e)
    const el = ref.current
    if (glowRef.current) glowRef.current.style.opacity = '0'
    if (el && tilt) {
      gsap.to(el, {
        rotateX: 0,
        rotateY: 0,
        duration: 0.55,
        ease: 'power3.out',
        overwrite: 'auto',
      })
    }
  }

  return (
    <div
      ref={ref}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      className={cn(
        'glass-surface card-luxury liquid-rim relative overflow-hidden rounded-3xl transition-colors duration-300',
        interactive && 'cursor-pointer hover:border-[color-mix(in_srgb,var(--brand)_55%,transparent)]',
        className,
      )}
      {...props}
    >
      {/* Delicate top-edge prismatic reflection hairline */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-6 top-0 z-20 h-px opacity-75"
        style={{
          background: 'linear-gradient(90deg, transparent, var(--brand), var(--brand-2), transparent)',
        }}
      />
      <div
        ref={glowRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300"
      />
      <div className="relative z-10 h-full">{children}</div>
    </div>
  )
}

// 3. SurpriseReveal — wraps any section or card with a non-repeating ScrollTrigger reveal
interface SurpriseRevealProps {
  children: ReactNode
  className?: string
  delay?: number
}

export function SurpriseReveal({ children, className, delay = 0 }: SurpriseRevealProps) {
  const ref = useRef<HTMLDivElement>(null)
  const { data } = usePortfolio()

  useGSAP(
    () => {
      const el = ref.current
      if (!el) return
      if (!data.motion.scrollReveals || !data.motion.surpriseEnabled || prefersReducedMotion()) {
        gsap.set(el, { clearProps: 'transform,opacity' })
        return
      }
      const preset = pickNonRepeating('reveal', REVEAL_PRESETS)
      const fromVars = getRevealFromVars(preset)
      gsap.fromTo(
        el,
        fromVars,
        {
          opacity: 1,
          x: 0,
          y: 0,
          scale: 1,
          rotation: 0,
          rotationX: 0,
          skewX: 0,
          skewY: 0,
          duration: 0.78,
          delay,
          ease: 'power3.out',
          clearProps: 'transform',
          scrollTrigger: {
            trigger: el,
            start: 'top 88%',
            once: true,
          },
        },
      )
    },
    { scope: ref, dependencies: [data.motion.scrollReveals, data.motion.surpriseEnabled] },
  )

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  )
}

// 4. SectionHeader — 2D editorial choreography header with drawing hairline rule & masked baseline slide-up
interface SectionHeaderProps {
  index: string
  eyebrow: string
  title: string
  accent?: string
  description?: string
  action?: ReactNode
}

export function SectionHeader({ index, eyebrow, title, accent, description, action }: SectionHeaderProps) {
  const headerRef = useRef<HTMLDivElement>(null)
  const ruleRef = useRef<HTMLSpanElement>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const metaRef = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const mm = gsap.matchMedia()
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: headerRef.current,
            start: 'top 90%',
            once: true,
          },
        })
        if (ruleRef.current) {
          tl.fromTo(
            ruleRef.current,
            { scaleX: 0 },
            { scaleX: 1, duration: 0.72, ease: 'power3.out', transformOrigin: 'left center' },
            0,
          )
        }
        if (headingRef.current) {
          tl.fromTo(
            headingRef.current,
            { yPercent: 105 },
            { yPercent: 0, duration: 0.74, ease: 'power4.out', clearProps: 'transform' },
            0.05,
          )
        }
        if (metaRef.current) {
          tl.fromTo(
            metaRef.current,
            { opacity: 0, y: 12 },
            { opacity: 1, y: 0, duration: 0.56, ease: 'power3.out', clearProps: 'transform,opacity' },
            0.16,
          )
        }
      })
      return () => mm.revert()
    },
    { scope: headerRef },
  )

  return (
    <div
      ref={headerRef}
      className="mb-10 flex flex-col gap-5 sm:mb-14 md:flex-row md:items-end md:justify-between"
    >
      <div className="max-w-2xl space-y-3.5">
        <div className="flex items-center gap-3 font-mono text-xs tracking-wider uppercase text-muted-foreground">
          <span
            className="rounded-full px-2.5 py-0.5 text-[10px] font-semibold tracking-widest tabular-nums"
            style={{
              background: 'linear-gradient(135deg, color-mix(in srgb, var(--brand) 22%, transparent), color-mix(in srgb, var(--brand-2) 22%, transparent))',
              border: '1px solid color-mix(in srgb, var(--brand) 42%, transparent)',
              color: 'var(--brand)',
            }}
          >
            {index}
          </span>
          <span
            ref={ruleRef}
            className="h-px w-12 origin-left will-change-transform"
            style={{ background: 'linear-gradient(90deg, var(--brand), var(--brand-2))' }}
            aria-hidden="true"
          />
          <span className="text-foreground/80">{eyebrow}</span>
        </div>

        {/* Masked baseline reveal */}
        <div className="overflow-hidden pb-1">
          <h2 ref={headingRef} className="display-lg font-semibold text-foreground will-change-transform">
            {title}{' '}
            {accent && <span className="font-editorial text-gradient-brand font-normal italic">{accent}</span>}
          </h2>
        </div>

        {description && (
          <div ref={metaRef}>
            <p className="text-base leading-relaxed text-muted-foreground sm:text-lg">{description}</p>
          </div>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  )
}

// 5. ThemeOrbPicker — reusable swatch selector triggering animated randomized theme wipes
export function ThemeOrbPicker({ compact = false }: { compact?: boolean }) {
  const { data } = usePortfolio()
  const { switchThemeAnimated } = useSurprise()

  const handleSelect = (id: ThemeId, e: React.MouseEvent<HTMLButtonElement>) => {
    switchThemeAnimated(id, { x: e.clientX, y: e.clientY })
  }

  return (
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Color theme">
      {THEMES.map((theme) => {
        const active = data.motion.theme === theme.id
        return (
          <button
            key={theme.id}
            type="button"
            onClick={(e) => handleSelect(theme.id, e)}
            aria-label={`Switch to ${theme.name} theme`}
            aria-pressed={active}
            title={`${theme.name} — ${theme.description}`}
            className={cn(
              'press-feedback relative inline-flex cursor-pointer items-center gap-2 rounded-full border transition-all',
              compact ? 'h-8 w-8 justify-center' : 'px-3 py-1.5 text-xs font-medium',
              active
                ? 'border-[var(--brand)] bg-secondary text-foreground shadow-sm'
                : 'border-border bg-card/60 text-muted-foreground hover:border-foreground/30 hover:text-foreground',
            )}
          >
            <span
              className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-white/25"
              style={{
                background: `linear-gradient(135deg, ${theme.brand} 0%, ${theme.brand2} 100%)`,
              }}
              aria-hidden="true"
            >
              {active && compact && <Check className="h-2.5 w-2.5 text-white drop-shadow" />}
            </span>
            {!compact && <span>{theme.name}</span>}
          </button>
        )
      })}
    </div>
  )
}

// 6. SurpriseCounterPill — live status chip that displays, bounces, & fires surprises
export function SurpriseCounterPill({ className }: { className?: string }) {
  const { lastSurprise, surpriseCount, fireBurstRain } = useSurprise()
  const pillRef = useRef<HTMLButtonElement>(null)

  useGSAP(
    () => {
      if (surpriseCount === 0 || !pillRef.current || prefersReducedMotion()) return
      gsap.fromTo(
        pillRef.current,
        { scale: 1.12 },
        { scale: 1, duration: 0.42, ease: 'elastic.out(1, 0.45)', clearProps: 'transform' },
      )
    },
    { scope: pillRef, dependencies: [surpriseCount] },
  )

  return (
    <button
      ref={pillRef}
      type="button"
      onClick={fireBurstRain}
      className={cn(
        'press-feedback glass-surface inline-flex cursor-pointer items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-medium text-foreground',
        className,
      )}
      aria-label={`Fire surprise rain. Last effect: ${lastSurprise}. Total surprises: ${surpriseCount}`}
    >
      <Sparkles className="h-3.5 w-3.5" style={{ color: 'var(--brand)' }} aria-hidden="true" />
      <span className="max-w-36 truncate">{lastSurprise}</span>
      <span className="rounded-full bg-secondary px-1.5 py-0.5 font-mono text-[10px] text-foreground">
        {surpriseCount}
      </span>
    </button>
  )
}
