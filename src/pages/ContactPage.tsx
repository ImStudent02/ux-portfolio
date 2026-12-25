import { useState } from 'react'
import { ArrowUpRight, Flame, Heart, Rocket, Sparkles } from 'lucide-react'
import { ContactFooter } from '@/components/portfolio/SkillsExperienceSection'
import { EditorialRule } from '@/components/ui/EditorialChoreography'
import { GlassCard, SectionHeader } from '@/components/ui/MotionPrimitives'
import { useSurprise } from '@/motion/SurpriseProvider'
import { usePortfolio } from '@/store/portfolioStore'

const REACTIONS = [
  { id: 'wow', label: 'Mind Blown', icon: Sparkles, start: 42 },
  { id: 'craft', label: 'Clean Craft', icon: Flame, start: 29 },
  { id: 'love', label: 'Love the 3D', icon: Heart, start: 34 },
  { id: 'ship', label: 'Inspiring!', icon: Rocket, start: 18 },
]

// Dedicated Contact page (#/contact) with interactive Vibe Reaction buttons
// firing randomized click bursts so even casual visitors enjoy dropping a spark.
export function ContactPage({ onOpenAdmin }: { onOpenAdmin: () => void }) {
  const { data } = usePortfolio()
  const { fireBurstAt, notify } = useSurprise()
  const [counts, setCounts] = useState<Record<string, number>>(() => {
    try {
      const saved = window.localStorage.getItem('ux_portfolio_vibes_v1')
      if (saved) return JSON.parse(saved)
    } catch {
      // ignore storage errors
    }
    return Object.fromEntries(REACTIONS.map((r) => [r.id, r.start]))
  })

  const tapReaction = (id: string, label: string, e: React.MouseEvent<HTMLButtonElement>) => {
    fireBurstAt(e.clientX, e.clientY, 'comet-arc')
    setCounts((prev) => {
      const next = { ...prev, [id]: (prev[id] ?? 0) + 1 }
      try {
        window.localStorage.setItem('ux_portfolio_vibes_v1', JSON.stringify(next))
      } catch {
        // ignore
      }
      return next
    })
    notify(`Thanks for the vibe!`, `${label} recorded`)
  }

  return (
    <div className="min-h-screen pt-20 sm:pt-24">
      <section className="px-4 pt-12 sm:px-8">
        <div className="mx-auto max-w-6xl space-y-10">
          <SectionHeader
            index="HI"
            eyebrow="Leave a Vibe"
            title="Tap a spark before"
            accent="you go."
            description="Drop an instant reaction below — no forms required — or reach out directly to collaborate."
          />

          <EditorialRule index="SIGNAL 01" label="Public Reactions" caption="Local Feedback Wall" />

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {REACTIONS.map((r) => {
              const Icon = r.icon
              return (
                <GlassCard interactive key={r.id}>
                  <button
                    type="button"
                    onClick={(e) => tapReaction(r.id, r.label, e)}
                    className="flex w-full cursor-pointer flex-col items-center gap-3 p-6 text-center"
                  >
                    <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-secondary">
                      <Icon className="h-5 w-5" style={{ color: 'var(--brand)' }} aria-hidden="true" />
                    </span>
                    <span className="text-sm font-semibold text-foreground">{r.label}</span>
                    <span className="rounded-full bg-secondary px-2.5 py-0.5 font-mono text-xs text-muted-foreground">
                      {counts[r.id] ?? r.start}
                    </span>
                  </button>
                </GlassCard>
              )
            })}
          </div>

          <EditorialRule index="CHANNELS" label="External Links" caption={`${data.profile.socials.length} Profiles`} />

          <div className="flex flex-wrap gap-2.5">
            {data.profile.socials.map((s) => (
              <a
                key={s.id}
                href={s.url}
                target="_blank"
                rel="noreferrer"
                className="press-feedback inline-flex min-h-10 items-center gap-1.5 rounded-full border border-border bg-secondary/70 px-4 text-xs font-medium text-foreground hover:border-[var(--brand)]"
              >
                <span>{s.label}</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            ))}
          </div>
        </div>
      </section>

      <ContactFooter onOpenAdmin={onOpenAdmin} />
    </div>
  )
}
