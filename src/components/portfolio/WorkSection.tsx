import { useMemo, useState } from 'react'
import { ArrowUpRight, Plus } from 'lucide-react'
import { GlassCard, SectionHeader, SurpriseReveal } from '@/components/ui/MotionPrimitives'
import { usePortfolio } from '@/store/portfolioStore'
import type { ProjectItem } from '@/types/portfolio'
import { cn } from '@/lib/utils'

interface WorkSectionProps {
  onSelectProject: (project: ProjectItem) => void
  onOpenAdmin: () => void
}

// Asymmetric editorial bento grid of case studies.
// Categories, featured spans, gradients, and copy all update dynamically from Admin Studio.
export function WorkSection({ onSelectProject, onOpenAdmin }: WorkSectionProps) {
  const { data } = usePortfolio()
  const [activeCategory, setActiveCategory] = useState('All')

  const categories = useMemo(() => {
    const unique = Array.from(new Set(data.projects.map((p) => p.category)))
    return ['All', ...unique]
  }, [data.projects])

  const filtered = useMemo(() => {
    if (activeCategory === 'All') return data.projects
    return data.projects.filter((p) => p.category === activeCategory)
  }, [activeCategory, data.projects])

  return (
    <section id="work" className="relative px-4 py-20 sm:px-8 sm:py-28">
      <div className="mx-auto max-w-6xl">
        <SectionHeader
          index="01"
          eyebrow="Selected Work"
          title="Case studies built for"
          accent="feel & scale."
          description="Every card is live data from the Admin Studio. Filter by craft area, hover for 3D tilt & spotlight, and click to open the interactive case study."
          action={
            <button
              type="button"
              onClick={onOpenAdmin}
              className="press-feedback inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full border border-border bg-secondary/70 px-4 text-xs font-medium text-foreground transition-colors hover:border-[var(--brand)]"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add Project in Admin</span>
            </button>
          }
        />

        {/* Category filter pills */}
        <div
          className="mb-8 flex flex-wrap items-center gap-2 sm:mb-10"
          role="tablist"
          aria-label="Filter projects by category"
        >
          {categories.map((cat) => {
            const active = activeCategory === cat
            return (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveCategory(cat)}
                className={cn(
                  'press-feedback min-h-9 cursor-pointer rounded-full border px-4 text-xs font-medium transition-all sm:text-sm',
                  active
                    ? 'border-transparent bg-primary text-primary-foreground shadow-sm'
                    : 'border-border bg-card/50 text-muted-foreground hover:border-foreground/30 hover:text-foreground',
                )}
              >
                {cat}
              </button>
            )
          })}
        </div>

        {/* Asymmetric bento grid */}
        {filtered.length === 0 ? (
          <div className="glass-surface rounded-3xl p-12 text-center">
            <p className="text-muted-foreground">No projects in this category yet. Add one in Admin Studio.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:gap-6">
            {filtered.map((project, idx) => (
              <SurpriseReveal
                key={project.id}
                delay={Math.min(idx * 0.05, 0.25)}
                className={cn(project.featured && idx === 0 && filtered.length > 2 && 'md:col-span-2')}
              >
                <GlassCard interactive className="group h-full">
                  <button
                    type="button"
                    onClick={() => onSelectProject(project)}
                    className="flex h-full w-full cursor-pointer flex-col text-left focus-visible:outline-none"
                    aria-label={`Open case study: ${project.title}`}
                  >
                    {/* Expressive gradient visual preview banner */}
                    <div
                      className={cn(
                        'relative flex w-full flex-col justify-between overflow-hidden p-6 sm:p-8',
                        project.featured && idx === 0 && filtered.length > 2 ? 'min-h-56 sm:min-h-72' : 'min-h-48 sm:min-h-56',
                      )}
                      style={{
                        background: `linear-gradient(135deg, ${project.accentFrom} 0%, ${project.accentTo} 100%)`,
                      }}
                    >
                      {/* Subtle geometric mesh overlay */}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 opacity-20 transition-transform duration-700 group-hover:scale-105"
                        style={{
                          backgroundImage:
                            'radial-gradient(circle at 20% 20%, rgba(255,255,255,0.55) 0, transparent 42%), linear-gradient(to right, rgba(255,255,255,0.18) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.18) 1px, transparent 1px)',
                          backgroundSize: '100% 100%, 40px 40px, 40px 40px',
                        }}
                      />

                      <div className="relative z-10 flex items-center justify-between gap-2">
                        <span className="rounded-full bg-black/25 px-3 py-1 font-mono text-[11px] font-medium tracking-wider uppercase text-white backdrop-blur-md">
                          {project.category} · {project.year}
                        </span>
                        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/20 text-white backdrop-blur-md transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:bg-white/30">
                          <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                        </span>
                      </div>

                      <div className="relative z-10 mt-8">
                        <p className="font-mono text-xs uppercase tracking-widest text-white/80">
                          {project.role}
                        </p>
                        <h3 className="mt-1 text-2xl font-semibold tracking-tight text-white sm:text-3xl md:text-4xl">
                          {project.title}
                        </h3>
                      </div>
                    </div>

                    {/* Details body */}
                    <div className="flex flex-1 flex-col justify-between gap-5 p-6 sm:p-8">
                      <div>
                        <p className="text-sm font-medium text-foreground sm:text-base">{project.subtitle}</p>
                        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{project.summary}</p>
                      </div>

                      {/* Metrics row */}
                      {project.metrics.length > 0 && (
                        <div className="grid grid-cols-3 gap-3 border-t border-border pt-4">
                          {project.metrics.slice(0, 3).map((m) => (
                            <div key={m.label}>
                              <div className="text-sm font-semibold text-foreground sm:text-base">{m.value}</div>
                              <div className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                                {m.label}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Tag pills */}
                      <div className="flex flex-wrap gap-1.5">
                        {project.tags.slice(0, 5).map((tag) => (
                          <span
                            key={tag}
                            className="rounded-full bg-secondary px-2.5 py-1 text-[11px] font-medium text-secondary-foreground"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>
                  </button>
                </GlassCard>
              </SurpriseReveal>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
