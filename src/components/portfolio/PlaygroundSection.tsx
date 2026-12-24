import { useRef } from 'react'
import { gsap } from 'gsap'
import { Activity, Palette, Shuffle, Sparkles, Wand2, Waves } from 'lucide-react'
import { GlassCard, SectionHeader, SurpriseReveal, ThemeOrbPicker } from '@/components/ui/MotionPrimitives'
import { useSurprise } from '@/motion/SurpriseProvider'
import { prefersReducedMotion } from '@/motion/surpriseEngine'
import { usePortfolio } from '@/store/portfolioStore'
import type { PlaygroundItem } from '@/types/portfolio'

const ACTION_ICONS: Record<PlaygroundItem['actionType'], typeof Sparkles> = {
  'shuffle-hero': Shuffle,
  'theme-curtain': Palette,
  'burst-rain': Sparkles,
  'shockwave-3d': Waves,
  'glitch-card': Activity,
  'tilt-orbit': Wand2,
}

// Interactive "Surprise House Lab" where visitors directly trigger live animations & theme wipes.
export function PlaygroundSection() {
  const { data } = usePortfolio()
  const { shuffleHeroEffect, cycleThemeAnimated, fireBurstRain, triggerShockwave, notify } = useSurprise()
  const cardRefs = useRef<Record<string, HTMLDivElement | null>>({})

  const handlePlay = (item: PlaygroundItem, e: React.MouseEvent<HTMLButtonElement>) => {
    const el = cardRefs.current[item.id]

    if (item.actionType === 'shuffle-hero') {
      const next = shuffleHeroEffect()
      window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
      notify(`Hero FX: ${next}`, 'Scrolled up to replay')
      return
    }

    if (item.actionType === 'theme-curtain') {
      cycleThemeAnimated({ x: e.clientX, y: e.clientY })
      return
    }

    if (item.actionType === 'burst-rain') {
      fireBurstRain()
      return
    }

    if (item.actionType === 'shockwave-3d') {
      triggerShockwave((Math.random() - 0.5) * 1.4, (Math.random() - 0.5) * 1.4)
      notify('3D Shockwave sent', 'Impulse dispatched to Three.js stage')
      return
    }

    if (el && !prefersReducedMotion()) {
      if (item.actionType === 'tilt-orbit') {
        gsap.fromTo(
          el,
          { scale: 0.94, rotation: -4, y: -12 },
          { scale: 1, rotation: 0, y: 0, duration: 0.75, ease: 'elastic.out(1, 0.42)', clearProps: 'transform' },
        )
        notify('Spring Tilt Pulse', 'Under-damped elastic settle')
      } else {
        gsap
          .timeline()
          .to(el, { x: -8, skewX: 6, duration: 0.08, ease: 'power2.out' })
          .to(el, { x: 8, skewX: -5, duration: 0.08, ease: 'power2.out' })
          .to(el, { x: -4, skewX: 2, duration: 0.08, ease: 'power2.out' })
          .to(el, { x: 0, skewX: 0, duration: 0.16, ease: 'power3.out', clearProps: 'transform' })
        notify('Kinetic Scramble', 'Pure transform choreography at 60fps')
      }
    }
  }

  return (
    <section id="playground" className="relative px-4 py-20 sm:px-8 sm:py-28">
      <div className="mx-auto max-w-6xl">
        <SectionHeader
          index="02"
          eyebrow="Surprise Lab"
          title="Play with the"
          accent="motion engine."
          description="Every click in this portfolio fires a non-repeating surprise. Trigger live demos below or switch palettes with an animated curtain wipe."
        />

        {/* Inline live Theme Curtain Bar */}
        <SurpriseReveal className="mb-8">
          <div className="glass-surface flex flex-col gap-4 rounded-3xl p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
            <div>
              <p className="font-mono text-xs tracking-wider uppercase" style={{ color: 'var(--brand)' }}>
                Animated Theme Studio
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                Pick any palette — each switch uses a different wipe transition from your cursor.
              </p>
            </div>
            <ThemeOrbPicker />
          </div>
        </SurpriseReveal>

        {/* Interactive toy cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data.playground.map((item, idx) => {
            const Icon = ACTION_ICONS[item.actionType] ?? Sparkles
            return (
              <SurpriseReveal key={item.id} delay={Math.min(idx * 0.05, 0.25)}>
                <div
                  ref={(node) => {
                    cardRefs.current[item.id] = node
                  }}
                  className="h-full"
                >
                  <GlassCard interactive className="h-full">
                    <button
                      type="button"
                      onClick={(e) => handlePlay(item, e)}
                      className="flex h-full w-full cursor-pointer flex-col justify-between gap-6 p-6 text-left"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className="flex h-11 w-11 items-center justify-center rounded-2xl border border-border bg-secondary/70"
                          aria-hidden="true"
                        >
                          <Icon className="h-5 w-5" style={{ color: 'var(--brand)' }} />
                        </span>
                        <span className="rounded-full bg-secondary px-2.5 py-1 font-mono text-[10px] font-medium tracking-wider uppercase text-muted-foreground">
                          {item.tag}
                        </span>
                      </div>

                      <div>
                        <h3 className="text-lg font-semibold tracking-tight text-foreground">{item.title}</h3>
                        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{item.description}</p>
                      </div>

                      <span className="font-mono text-xs font-medium uppercase tracking-wider" style={{ color: 'var(--brand)' }}>
                        Trigger effect →
                      </span>
                    </button>
                  </GlassCard>
                </div>
              </SurpriseReveal>
            )
          })}
        </div>
      </div>
    </section>
  )
}
