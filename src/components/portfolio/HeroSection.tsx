import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'
import { ArrowDownRight, Box, Settings2, Shuffle, Sparkles } from 'lucide-react'
const SplitText = lazy(() => import('@/components/SplitText'))
import { MagneticButton, SurpriseCounterPill } from '@/components/ui/MotionPrimitives'
import { useSurprise } from '@/motion/SurpriseProvider'
import { prefersReducedMotion } from '@/motion/surpriseEngine'
import { usePortfolio } from '@/store/portfolioStore'

gsap.registerPlugin(ScrollTrigger, useGSAP)

// Code-split Three.js so the hero headline paints first (better LCP)
const KineticStage = lazy(() =>
  import('@/components/three/KineticStage').then((m) => ({ default: m.KineticStage })),
)

interface HeroSectionProps {
  onOpenAdmin: () => void
}

// Full-viewport editorial hero layered over the interactive Three.js sculpture.
// Clicking the headline or "Shuffle FX" randomizes the SplitText animation live.
export function HeroSection({ onOpenAdmin }: HeroSectionProps) {
  const { data } = usePortfolio()
  const {
    heroEffect,
    heroShuffleKey,
    sculptureForm,
    shuffleHeroEffect,
    fireBurstRain,
    triggerShockwave,
    triggerMorph,
    notify,
  } = useSurprise()
  const sectionRef = useRef<HTMLElement>(null)
  const centerpieceRef = useRef<HTMLDivElement>(null)
  const metricsRef = useRef<HTMLDivElement>(null)
  const [mount3D, setMount3D] = useState(false)

  // Defer loading/compiling Three.js (547 KB + WebGL shaders) until browser idle or first user interaction.
  // Cuts initial Total Blocking Time (TBT) drastically while keeping the full 3D stage alive!
  useEffect(() => {
    if (!data.motion.threeStage || mount3D) return
    let done = false
    const activate = () => {
      if (done) return
      done = true
      setMount3D(true)
    }

    const events = ['pointermove', 'pointerdown', 'scroll', 'keydown', 'touchstart'] as const
    events.forEach((ev) => window.addEventListener(ev, activate, { once: true, passive: true }))

    let idleId: number | undefined
    let timerId: number | undefined
    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number
      cancelIdleCallback?: (id: number) => void
    }
    if (typeof w.requestIdleCallback === 'function') {
      idleId = w.requestIdleCallback(() => {
        timerId = window.setTimeout(activate, 4500)
      }, { timeout: 5000 })
    } else {
      timerId = window.setTimeout(activate, 4500)
    }

    return () => {
      done = true
      events.forEach((ev) => window.removeEventListener(ev, activate))
      if (idleId !== undefined && typeof w.cancelIdleCallback === 'function') {
        w.cancelIdleCallback(idleId)
      }
      if (timerId !== undefined) window.clearTimeout(timerId)
    }
  }, [data.motion.threeStage, mount3D])

  // Scrubbed depth exit: headline lifts & scales smoothly as you dive into the portfolio
  useGSAP(
    () => {
      if (prefersReducedMotion() || !centerpieceRef.current || !metricsRef.current) return
      gsap.to(centerpieceRef.current, {
        y: -72,
        scale: 0.92,
        opacity: 0.25,
        ease: 'none',
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top top',
          end: 'bottom 20%',
          scrub: 0.6,
        },
      })
      gsap.to(metricsRef.current, {
        y: -36,
        ease: 'none',
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top top',
          end: 'bottom top',
          scrub: 0.5,
        },
      })
    },
    { scope: sectionRef },
  )

  const handleShuffle = () => {
    const next = shuffleHeroEffect()
    triggerShockwave(0, 0)
    notify(`Hero FX: ${next}`, 'SplitText randomized')
  }

  return (
    <section
      ref={sectionRef}
      id="hero"
      className="bg-architectural-grid relative flex min-h-[100svh] w-full flex-col justify-between overflow-hidden px-4 pt-20 pb-6 sm:px-8 sm:pt-24 sm:pb-8"
    >
      {/* Parallax surreal water-glass backdrop image (gracefully hidden if unavailable) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <img
          src="/images/hero-liquid.jpg"
          alt=""
          fetchPriority="high"
          decoding="async"
          onError={(e) => {
            e.currentTarget.style.display = 'none'
          }}
          className="h-full w-full scale-105 object-cover opacity-34 transition-opacity duration-700"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, color-mix(in srgb, var(--background) 78%, transparent) 0%, color-mix(in srgb, var(--background) 40%, transparent) 45%, var(--background) 100%)',
          }}
        />
      </div>

      {/* Ambient radial theme glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{ background: 'var(--hero-glow)' }}
      />

      {/* Subtle rotating architectural SVG targeting reticle behind the 3D stage */}
      <svg
        aria-hidden="true"
        viewBox="0 0 600 600"
        className="pointer-events-none absolute top-1/2 left-1/2 h-[680px] w-[680px] -translate-x-1/2 -translate-y-1/2 animate-[spin_68s_linear_infinite] opacity-28"
      >
        <circle cx="300" cy="300" r="245" fill="none" stroke="var(--brand)" strokeWidth="1" strokeDasharray="4 14" />
        <circle cx="300" cy="300" r="280" fill="none" stroke="var(--brand-2)" strokeWidth="0.9" strokeDasharray="90 36 14 36" />
        <path d="M300 20 V68 M300 532 V580 M20 300 H68 M532 300 H580" stroke="var(--brand)" strokeWidth="1.4" />
      </svg>

      {/* Interactive Three.js WebGL sculpture (deferred past initial TBT window) */}
      {mount3D && (
        <Suspense fallback={null}>
          <KineticStage themeId={data.motion.theme} enabled={data.motion.threeStage} />
        </Suspense>
      )}

      {/* Top metadata row */}
      <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3">
        <div className="glass-surface badge-shimmer inline-flex items-center gap-2.5 rounded-full px-3.5 py-1.5 text-xs font-medium text-foreground">
          <span className="relative flex h-2.5 w-2.5" aria-hidden="true">
            <span
              className="animate-pulse-dot absolute inset-0 rounded-full"
              style={{ background: 'linear-gradient(135deg, var(--brand), var(--brand-2))' }}
            />
            <span
              className="relative h-2.5 w-2.5 rounded-full"
              style={{
                background: 'linear-gradient(135deg, var(--brand), var(--brand-2))',
                boxShadow: '0 0 10px var(--brand)',
              }}
            />
          </span>
          <span>{data.profile.availability}</span>
        </div>

        <SurpriseCounterPill />
      </div>

      {/* Main editorial centerpiece over a soft radial readability scrim */}
      <div
        ref={centerpieceRef}
        className="relative z-10 mx-auto my-auto flex w-full max-w-6xl flex-col items-center py-6 text-center will-change-transform sm:py-8"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-x-6 -inset-y-8 -z-10 rounded-full"
          style={{ background: 'var(--hero-scrim)' }}
        />

        <p className="hero-text-crisp mb-5 font-mono text-xs font-medium tracking-[0.2em] uppercase text-foreground/90 sm:text-sm">
          {data.profile.role} · {data.profile.location}
        </p>

        <h1 className="display-xl hero-text-crisp max-w-5xl font-semibold text-foreground">
          <button
            type="button"
            onClick={handleShuffle}
            className="cursor-pointer rounded-2xl text-inherit transition-opacity hover:opacity-90 focus-visible:outline-2"
            title="Click to randomize text animation"
          >
            {heroShuffleKey === 0 ? (
              <>
                <span className="block">{data.profile.headlineTop}</span>
                <span className="font-editorial text-gradient-brand block font-normal italic">
                  {data.profile.headlineAccent}
                </span>
              </>
            ) : (
              <Suspense
                fallback={
                  <>
                    <span className="block">{data.profile.headlineTop}</span>
                    <span className="font-editorial text-gradient-brand block font-normal italic">
                      {data.profile.headlineAccent}
                    </span>
                  </>
                }
              >
                <SplitText
                  key={`top-${heroShuffleKey}-${data.profile.headlineTop}`}
                  text={data.profile.headlineTop}
                  tag="span"
                  className="block"
                  effect={heroEffect}
                  splitType="chars"
                  delay={32}
                  duration={0.95}
                  trigger="load"
                />
                <span className="font-editorial text-gradient-brand block font-normal italic">
                  <SplitText
                    key={`accent-${heroShuffleKey}-${data.profile.headlineAccent}`}
                    text={data.profile.headlineAccent}
                    tag="span"
                    effect={heroEffect}
                    splitType="words"
                    delay={70}
                    duration={1.05}
                    trigger="load"
                  />
                </span>
              </Suspense>
            )}
          </button>
        </h1>

        <p className="hero-text-crisp mt-6 max-w-2xl text-base leading-relaxed font-medium text-foreground/90 sm:mt-8 sm:text-lg md:text-xl">
          {data.profile.tagline}
        </p>

        {/* Primary CTA cluster */}
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3 sm:mt-10">
          <a href="#work" className="inline-flex">
            <MagneticButton size="lg" variant="primary">
              <span>Explore Work</span>
              <ArrowDownRight className="h-4 w-4" aria-hidden="true" />
            </MagneticButton>
          </a>

          <MagneticButton size="lg" variant="glass" onClick={handleShuffle}>
            <Shuffle className="h-4 w-4" style={{ color: 'var(--brand)' }} aria-hidden="true" />
            <span>Shuffle FX</span>
          </MagneticButton>

          <MagneticButton size="lg" variant="glass" onClick={onOpenAdmin}>
            <Settings2 className="h-4 w-4" aria-hidden="true" />
            <span>Admin Studio</span>
          </MagneticButton>
        </div>

        {/* Live 3D Form Morph & Surprise hint */}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => {
              triggerMorph()
              notify('Morphing 3D form…')
            }}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-background/60 px-3.5 py-1.5 font-mono text-[11px] font-medium tracking-wider uppercase text-foreground/85 backdrop-blur-sm transition-colors hover:text-foreground"
          >
            <Box className="h-3.5 w-3.5" style={{ color: 'var(--brand)' }} aria-hidden="true" />
            <span>3D: {sculptureForm}</span>
          </button>

          <button
            type="button"
            onClick={fireBurstRain}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-background/60 px-3.5 py-1.5 font-mono text-[11px] font-medium tracking-wider uppercase text-foreground/85 backdrop-blur-sm transition-colors hover:text-foreground"
          >
            <Sparkles className="h-3 w-3" style={{ color: 'var(--brand)' }} aria-hidden="true" />
            <span>Tap anywhere · {heroEffect} FX</span>
          </button>
        </div>
      </div>

      {/* Bottom metrics strip driven by Admin profile metrics */}
      <div ref={metricsRef} className="relative z-10 mx-auto w-full max-w-6xl will-change-transform">
        <div className="glass-surface card-luxury liquid-rim relative grid grid-cols-2 divide-x divide-y divide-border overflow-hidden rounded-3xl sm:grid-cols-4 sm:divide-y-0">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-8 top-0 h-px opacity-80"
            style={{ background: 'linear-gradient(90deg, transparent, var(--brand), var(--brand-2), transparent)' }}
          />
          {data.profile.metrics.map((metric) => (
            <div key={metric.id} className="group flex flex-col items-center justify-center px-4 py-4 text-center transition-colors hover:bg-white/[0.03] sm:py-5">
              <span className="font-heading text-gradient-subtle text-xl font-bold tracking-tight sm:text-2xl">
                {metric.value}
              </span>
              <span className="mt-1 font-mono text-[10px] tracking-[0.18em] uppercase text-muted-foreground">
                {metric.label}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
