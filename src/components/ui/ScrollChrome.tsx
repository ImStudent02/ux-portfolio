import { useEffect, useMemo, useRef, useState } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'
import { prefersReducedMotion } from '@/motion/surpriseEngine'
import { usePortfolio } from '@/store/portfolioStore'
import { cn } from '@/lib/utils'

gsap.registerPlugin(ScrollTrigger, useGSAP)

// Global scroll chrome:
// 1. Thin glowing reading progress bar pinned to the top edge (scaleX scrubbed).
// 2. Desktop floating chapter dots on the right showing your live section + quick jump.
export function ScrollChrome({ routeKey }: { routeKey: string }) {
  const { data } = usePortfolio()
  const barRef = useRef<HTMLDivElement>(null)
  const [activeId, setActiveId] = useState<string>('hero')
  const [progressPct, setProgressPct] = useState(0)
  const [presentIds, setPresentIds] = useState<string[]>([])

  // Memoize visible sections so the array reference stays stable across renders
  const visibleSections = useMemo(
    () => data.sections.filter((s) => s.visible),
    [data.sections],
  )

  const presentSections = useMemo(
    () => visibleSections.filter((s) => presentIds.includes(s.id)),
    [presentIds, visibleSections],
  )

  // Scrub top progress ribbon + numeric % readout
  useGSAP(() => {
    if (!barRef.current) return
    const st = ScrollTrigger.create({
      start: 0,
      end: 'max',
      onUpdate: (self) => {
        if (barRef.current) {
          gsap.set(barRef.current, { scaleX: self.progress })
        }
        setProgressPct(Math.round(self.progress * 100))
      },
    })
    return () => st.kill()
  }, [routeKey])

  // Check which sections exist on the active route without causing infinite re-renders
  useEffect(() => {
    const triggers: ScrollTrigger[] = []
    const foundIds: string[] = []

    const scan = () => {
      foundIds.length = 0
      visibleSections.forEach((sec) => {
        const el = document.getElementById(sec.id)
        if (!el) return
        foundIds.push(sec.id)
        triggers.push(
          ScrollTrigger.create({
            trigger: el,
            start: 'top 52%',
            end: 'bottom 48%',
            onEnter: () => setActiveId(sec.id),
            onEnterBack: () => setActiveId(sec.id),
          }),
        )
      })
      const nextKey = foundIds.join(',')
      setPresentIds((prev) => (prev.join(',') === nextKey ? prev : [...foundIds]))
    }

    const frame = window.requestAnimationFrame(scan)
    return () => {
      window.cancelAnimationFrame(frame)
      triggers.forEach((t) => t.kill())
    }
  }, [routeKey, visibleSections])

  const jumpTo = (id: string) => {
    const el = document.getElementById(id)
    if (!el) return
    el.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' })
  }

  return (
    <>
      {/* Top glowing progress ribbon */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 z-[70] h-[2.5px] bg-transparent"
      >
        <div
          ref={barRef}
          className="h-full origin-left scale-x-0"
          style={{
            background: 'linear-gradient(90deg, var(--brand), var(--brand-2))',
            boxShadow: '0 0 12px var(--brand)',
          }}
        />
      </div>

      {/* Floating desktop chapter rail (shown when the page has 2+ landmark sections) */}
      {presentSections.length >= 2 && (
        <aside
          aria-label="Section chapters"
          className="pointer-events-none fixed top-1/2 right-4 z-40 hidden -translate-y-1/2 flex-col items-end gap-2 xl:flex"
        >
          <div className="glass-surface pointer-events-auto flex flex-col items-center gap-2.5 rounded-full px-2 py-3.5">
            {presentSections.map((sec, i) => {
              const active = activeId === sec.id
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => jumpTo(sec.id)}
                  aria-label={`Jump to ${sec.label}`}
                  aria-current={active ? 'true' : undefined}
                  title={`0${i} · ${sec.label}`}
                  className="group relative flex h-5 w-5 cursor-pointer items-center justify-center rounded-full"
                >
                  <span
                    className={cn(
                      'block rounded-full transition-all duration-300',
                      active
                        ? 'h-3 w-3 shadow-[0_0_10px_var(--brand)]'
                        : 'h-1.5 w-1.5 bg-muted-foreground/50 group-hover:h-2.5 group-hover:w-2.5 group-hover:bg-foreground',
                    )}
                    style={{ background: active ? 'var(--brand)' : undefined }}
                  />
                  <span className="pointer-events-none absolute right-8 whitespace-nowrap rounded-full border border-border bg-card px-2.5 py-1 font-mono text-[10px] font-medium uppercase tracking-wider text-foreground opacity-0 shadow-md transition-opacity group-hover:opacity-100">
                    0{i} · {sec.label}
                  </span>
                </button>
              )
            })}
            <span className="mt-1 border-t border-border pt-2 font-mono text-[9px] text-muted-foreground">
              {progressPct}%
            </span>
          </div>
        </aside>
      )}
    </>
  )
}
