import { useEffect, useRef, useState } from 'react'
import { gsap } from 'gsap'
import { Flame, Orbit, RotateCcw, Sparkles, Trophy, Waves } from 'lucide-react'
import { EditorialRule } from '@/components/ui/EditorialChoreography'
import { GlassCard, MagneticButton, SectionHeader, ThemeOrbPicker } from '@/components/ui/MotionPrimitives'
import { PlaygroundSection } from '@/components/portfolio/PlaygroundSection'
import { PatternShowcase } from '@/components/portfolio/PatternShowcase'
import { OrbCatcherGame } from '@/components/game/OrbCatcherGame'
import { getThemeMeta } from '@/data/themes'
import { useSurprise } from '@/motion/SurpriseProvider'
import { CLICK_EFFECTS, prefersReducedMotion, THEME_TRANSITIONS } from '@/motion/surpriseEngine'
import { usePortfolio } from '@/store/portfolioStore'

interface Orb {
  x: number
  y: number
  vx: number
  vy: number
  r: number
  color: string
}

const PAD_LABELS = [
  'Pulse',
  'Spark',
  'Shard',
  'Halo',
  'Echo',
  'Comet',
  'Prism',
  'Confetti',
  'Spiral',
  'Hex',
  'Willow',
  'Wave',
  'Snap',
  'Aurora',
  'Morph 3D',
  'Chaos',
]

// Dedicated Surprise House Arcade page (#/lab).
// Designed so ANY visitor can stay and play even if they don't need a portfolio.
export function SurpriseLabPage() {
  const { data } = usePortfolio()
  const { discoveredEffects, surpriseCount, fireBurstAt, fireBurstRain, triggerShockwave, triggerMorph, notify } = useSurprise()
  const totalUnlockable = CLICK_EFFECTS.length + THEME_TRANSITIONS.length

  // Gravity Spark Cannon state
  const arenaRef = useRef<HTMLCanvasElement>(null)
  const orbsRef = useRef<Orb[]>([])
  const gravityRef = useRef(560)
  const [zeroG, setZeroG] = useState(false)
  const [orbCount, setOrbCount] = useState(0)

  // Visual Ripple Pad refs
  const padRefs = useRef<(HTMLButtonElement | null)[]>([])

  // Physics loop for the interactive Gravity Spark Cannon arena
  useEffect(() => {
    const canvas = arenaRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let raf = 0
    let last = performance.now()

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.max(1, Math.floor(rect.width * dpr))
      canvas.height = Math.max(1, Math.floor(rect.height * dpr))
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    window.addEventListener('resize', resize)

    const tick = (now: number) => {
      const dt = Math.min(0.032, Math.max(0.001, (now - last) / 1000))
      last = now
      const rect = canvas.getBoundingClientRect()
      const w = rect.width
      const h = rect.height

      ctx.clearRect(0, 0, w, h)

      const g = gravityRef.current
      for (const orb of orbsRef.current) {
        orb.vy += g * dt
        orb.x += orb.vx * dt
        orb.y += orb.vy * dt

        // Bounce off walls and floor smoothly
        if (orb.x - orb.r < 0) {
          orb.x = orb.r
          orb.vx = Math.abs(orb.vx) * 0.86
        } else if (orb.x + orb.r > w) {
          orb.x = w - orb.r
          orb.vx = -Math.abs(orb.vx) * 0.86
        }
        if (orb.y + orb.r > h) {
          orb.y = h - orb.r
          orb.vy = -Math.abs(orb.vy) * 0.82
          orb.vx *= 0.96
        } else if (orb.y - orb.r < 0) {
          orb.y = orb.r
          orb.vy = Math.abs(orb.vy) * 0.85
        }

        ctx.save()
        ctx.shadowColor = orb.color
        ctx.shadowBlur = 18
        ctx.fillStyle = orb.color
        ctx.beginPath()
        ctx.arc(orb.x, orb.y, orb.r, 0, Math.PI * 2)
        ctx.fill()
        ctx.restore()
      }

      raf = window.requestAnimationFrame(tick)
    }
    raf = window.requestAnimationFrame(tick)

    return () => {
      window.cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
    }
  }, [])

  const spawnOrbs = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = arenaRef.current
    if (!canvas) return
    const rect = canvas.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top
    const theme = getThemeMeta(data.motion.theme)
    const palette = [theme.brand, theme.brand2, theme.threePrimary, theme.fg]

    const fresh: Orb[] = Array.from({ length: 4 }, (_, i) => ({
      x,
      y,
      vx: (Math.random() - 0.5) * 420,
      vy: -140 - Math.random() * 240,
      r: 8 + Math.random() * 10,
      color: palette[i % palette.length],
    }))
    orbsRef.current = [...orbsRef.current.slice(-56), ...fresh]
    setOrbCount(orbsRef.current.length)
  }

  const toggleGravity = () => {
    const next = !zeroG
    setZeroG(next)
    gravityRef.current = next ? 0 : 560
    notify(next ? 'Zero-G enabled!' : 'Gravity restored')
  }

  const clearOrbs = () => {
    orbsRef.current = []
    setOrbCount(0)
    notify('Arena cleared')
  }

  const hitPad = (idx: number, e: React.MouseEvent<HTMLButtonElement>) => {
    if (idx === 14) {
      triggerMorph()
      triggerShockwave(0, 0)
      fireBurstAt(e.clientX, e.clientY, 'hex-matrix')
      notify('3D Form Morphed!', 'Sculpture geometry transformed')
    } else if (idx === 15) {
      fireBurstRain()
    } else {
      fireBurstAt(e.clientX, e.clientY, CLICK_EFFECTS[idx % CLICK_EFFECTS.length])
      triggerShockwave((idx % 4) / 2 - 0.75, Math.floor(idx / 4) / 2 - 0.5)
    }

    if (!prefersReducedMotion()) {
      const btn = padRefs.current[idx]
      if (btn) {
        gsap.fromTo(
          btn,
          { scale: 0.86 },
          { scale: 1, duration: 0.55, ease: 'elastic.out(1, 0.38)', clearProps: 'transform' },
        )
      }
      // Subtle neighbor bounce wave
      ;[idx - 1, idx + 1, idx - 4, idx + 4].forEach((nIdx) => {
        const neighbor = padRefs.current[nIdx]
        if (neighbor) {
          gsap.fromTo(
            neighbor,
            { scale: 0.94 },
            { scale: 1, duration: 0.45, delay: 0.05, ease: 'power3.out', clearProps: 'transform' },
          )
        }
      })
    }
  }

  return (
    <div className="min-h-screen pt-24 pb-16 sm:pt-28">
      {/* Discovery Arcade Header */}
      <section className="px-4 py-8 sm:px-8 sm:py-12">
        <div className="mx-auto max-w-6xl space-y-8">
          <SectionHeader
            index="LAB"
            eyebrow="Surprise House Arcade"
            title="Play with physics,"
            accent="light & chaos."
            description="No portfolio reading required — launch glowing orbs, jam on the ripple pad, flip themes, and unlock every hidden surprise effect."
            action={
              <MagneticButton size="md" variant="primary" onClick={fireBurstRain}>
                <Flame className="h-4 w-4" aria-hidden="true" />
                <span>Fire Burst Rain</span>
              </MagneticButton>
            }
          />

          {/* Trophy & discovery progress banner */}
          <div className="grid gap-4 sm:grid-cols-3">
            <GlassCard tilt={false} className="flex items-center gap-4 p-5">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-secondary">
                <Trophy className="h-5 w-5" style={{ color: 'var(--brand)' }} aria-hidden="true" />
              </span>
              <div>
                <p className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">Effects Unlocked</p>
                <p className="text-2xl font-semibold text-foreground">
                  {Math.min(discoveredEffects.length, totalUnlockable)} / {totalUnlockable}
                </p>
              </div>
            </GlassCard>

            <GlassCard tilt={false} className="flex items-center gap-4 p-5">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-secondary">
                <Sparkles className="h-5 w-5" style={{ color: 'var(--brand)' }} aria-hidden="true" />
              </span>
              <div>
                <p className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">Total Surprises</p>
                <p className="text-2xl font-semibold text-foreground">{surpriseCount}</p>
              </div>
            </GlassCard>

            <GlassCard tilt={false} className="flex flex-col justify-center gap-2 p-5">
              <p className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">Switch Vibe</p>
              <ThemeOrbPicker compact />
            </GlassCard>
          </div>

          <EditorialRule index="ARCADE 01" label="Pulse Catch Arena" caption="Canvas Physics" />

          {/* Toy #0: Playable Pulse Catch Arcade Mini-Game */}
          <OrbCatcherGame />

          <EditorialRule index="PHYSICS 02" label="Gravity Spark Cannon" caption="Interactive Emitter" />

          {/* Toy #1: Interactive Gravity Spark Cannon */}
          <GlassCard tilt={false} className="overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-6 py-4">
              <div>
                <h2 className="text-lg font-semibold text-foreground">Gravity Spark Cannon</h2>
                <p className="text-xs text-muted-foreground">
                  Click or tap anywhere inside the arena to launch glowing physics orbs ({orbCount} active).
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={toggleGravity}
                  className="press-feedback inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full border border-border bg-secondary px-3.5 text-xs font-medium text-foreground"
                >
                  <Orbit className="h-3.5 w-3.5" style={{ color: 'var(--brand)' }} aria-hidden="true" />
                  <span>{zeroG ? 'Zero-G ON' : 'Zero-G OFF'}</span>
                </button>
                <button
                  type="button"
                  onClick={clearOrbs}
                  className="press-feedback inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full border border-border bg-background/60 px-3.5 text-xs font-medium text-foreground"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Clear</span>
                </button>
              </div>
            </div>

            <div className="relative h-72 w-full bg-background/70 sm:h-96">
              {orbCount === 0 && (
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                  <p className="inline-flex items-center gap-2 rounded-full border border-border bg-card/80 px-4 py-2 font-mono text-xs uppercase tracking-wider text-muted-foreground">
                    <Waves className="h-4 w-4" style={{ color: 'var(--brand)' }} aria-hidden="true" />
                    Tap inside to spawn orbs
                  </p>
                </div>
              )}
              <canvas
                ref={arenaRef}
                onPointerDown={spawnOrbs}
                className="h-full w-full cursor-crosshair touch-none"
                aria-label="Interactive physics orb arena"
              />
            </div>
          </GlassCard>

          <EditorialRule index="TACTILE 03" label="Visual Ripple Pad" caption="16-Key Synth Grid" />

          {/* Toy #2: Visual Ripple Pad */}
          <GlassCard tilt={false} className="p-6 sm:p-8">
            <div className="mb-6">
              <h2 className="text-lg font-semibold text-foreground sm:text-xl">Visual Ripple Pad</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Every pad triggers a distinct surprise burst and sends a wave bounce across neighboring tiles.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
              {PAD_LABELS.map((label, idx) => (
                <button
                  key={label}
                  ref={(el) => {
                    padRefs.current[idx] = el
                  }}
                  type="button"
                  onClick={(e) => hitPad(idx, e)}
                  className="press-feedback group flex min-h-20 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-2xl border border-border bg-background/60 p-4 text-center transition-colors hover:border-[var(--brand)] hover:bg-secondary/80 sm:min-h-24"
                >
                  <span
                    className="h-2.5 w-2.5 rounded-full transition-transform group-hover:scale-150"
                    style={{
                      background: idx % 2 === 0 ? 'var(--brand)' : 'var(--brand-2)',
                      boxShadow: '0 0 10px var(--brand)',
                    }}
                    aria-hidden="true"
                  />
                  <span className="font-mono text-xs font-medium uppercase tracking-wider text-foreground">
                    {label}
                  </span>
                </button>
              ))}
            </div>
          </GlassCard>
        </div>
      </section>

      {/* Bite-sized interactive Design × Code breakdowns */}
      <PatternShowcase />

      {/* Reuse existing interactive motion cards & theme studio */}
      <PlaygroundSection />
    </div>
  )
}
