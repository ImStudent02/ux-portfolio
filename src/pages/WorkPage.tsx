import { useMemo, useState } from 'react'
import { ArrowUpRight, LayoutGrid, List, Plus, Search } from 'lucide-react'
import { EditorialPlate, EditorialRule } from '@/components/ui/EditorialChoreography'
import { GlassCard, SectionHeader } from '@/components/ui/MotionPrimitives'
import { usePortfolio } from '@/store/portfolioStore'
import type { ProjectItem } from '@/types/portfolio'
import { cn } from '@/lib/utils'

interface WorkPageProps {
  onOpenProject: (project: ProjectItem, origin?: { x: number; y: number }) => void
  onOpenAdmin: () => void
}

// Dedicated Work Exhibition page (#/work) with category filters, live search,
// and Grid <-> Index view toggle. Clicking any item opens its full page (#/work/:id).
export function WorkPage({ onOpenProject, onOpenAdmin }: WorkPageProps) {
  const { data } = usePortfolio()
  const [category, setCategory] = useState('All')
  const [query, setQuery] = useState('')
  const [mode, setMode] = useState<'grid' | 'list'>('grid')

  const categories = useMemo(
    () => ['All', ...Array.from(new Set(data.projects.map((p) => p.category)))],
    [data.projects],
  )

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return data.projects.filter((p) => {
      const catOk = category === 'All' || p.category === category
      const qOk =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.subtitle.toLowerCase().includes(q) ||
        p.tags.some((t) => t.toLowerCase().includes(q))
      return catOk && qOk
    })
  }, [category, data.projects, query])

  return (
    <div className="min-h-screen px-4 pt-28 pb-20 sm:px-8 sm:pt-32">
      <div className="mx-auto max-w-6xl">
        <SectionHeader
          index="WORK"
          eyebrow="Exhibition Archive"
          title="Full-page"
          accent="case studies."
          description="Browse in gallery or editorial index view. Click any project for its own dedicated story page — managed live from Admin Studio."
          action={
            <button
              type="button"
              onClick={onOpenAdmin}
              className="press-feedback inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full border border-border bg-secondary/70 px-4 text-xs font-medium text-foreground hover:border-[var(--brand)]"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add in Admin</span>
            </button>
          }
        />

        {/* Controls toolbar: search + view toggle */}
        <div className="glass-surface mb-6 flex flex-col gap-3 rounded-3xl p-4 sm:flex-row sm:items-center sm:justify-between">
          <label className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search titles, tags, disciplines…"
              className="w-full rounded-full border border-input bg-background/70 py-2 pr-4 pl-10 text-sm text-foreground placeholder:text-muted-foreground focus:border-[var(--brand)] focus:outline-none"
            />
          </label>

          <div className="flex items-center gap-1.5 self-end sm:self-auto" role="group" aria-label="View mode">
            <button
              type="button"
              onClick={() => setMode('grid')}
              aria-pressed={mode === 'grid'}
              className={cn(
                'press-feedback inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-xs font-medium transition-colors',
                mode === 'grid' ? 'bg-primary text-primary-foreground' : 'bg-secondary/70 text-muted-foreground hover:text-foreground',
              )}
            >
              <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Gallery</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('list')}
              aria-pressed={mode === 'list'}
              className={cn(
                'press-feedback inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-xs font-medium transition-colors',
                mode === 'list' ? 'bg-primary text-primary-foreground' : 'bg-secondary/70 text-muted-foreground hover:text-foreground',
              )}
            >
              <List className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Index</span>
            </button>
          </div>
        </div>

        {/* Category pills */}
        <div className="mb-10 flex flex-wrap gap-2" role="tablist" aria-label="Filter projects">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={category === cat}
              onClick={() => setCategory(cat)}
              className={cn(
                'press-feedback min-h-9 cursor-pointer rounded-full border px-4 text-xs font-medium transition-all sm:text-sm',
                category === cat
                  ? 'border-transparent bg-primary text-primary-foreground'
                  : 'border-border bg-card/60 text-muted-foreground hover:text-foreground',
              )}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Editorial hairline divider between filter controls & exhibition plate grid */}
        <EditorialRule
          index="ARCHIVE"
          label={`${filtered.length} ${filtered.length === 1 ? 'Plate' : 'Plates'}`}
          caption={category === 'All' ? 'All Disciplines' : category}
          className="mb-8"
        />

        {/* Results */}
        {filtered.length === 0 ? (
          <div className="glass-surface rounded-3xl p-14 text-center text-muted-foreground">
            No matching case studies found. Try clearing your filter or search.
          </div>
        ) : mode === 'grid' ? (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {filtered.map((project, idx) => (
              <EditorialPlate key={project.id} delay={Math.min(idx * 0.06, 0.24)}>
                <GlassCard interactive className="group h-full">
                  <button
                    type="button"
                    onClick={(e) => onOpenProject(project, { x: e.clientX, y: e.clientY })}
                    className="flex h-full w-full cursor-pointer flex-col text-left"
                  >
                    <div
                      className="relative flex aspect-[16/10] w-full flex-col justify-between overflow-hidden p-6 sm:p-8"
                      style={{
                        background: `linear-gradient(135deg, ${project.accentFrom} 0%, ${project.accentTo} 100%)`,
                      }}
                    >
                      {project.coverImage && (
                        <img
                          src={project.coverImage}
                          alt={project.title}
                          loading="lazy"
                          decoding="async"
                          onError={(e) => {
                            e.currentTarget.style.display = 'none'
                          }}
                          className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-108"
                        />
                      )}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/78 via-black/20 to-black/15"
                      />
                      <div className="relative z-10 flex items-center justify-between gap-2">
                        <span className="rounded-full bg-black/35 px-3 py-1 font-mono text-[11px] font-medium uppercase tracking-wider text-white backdrop-blur-md">
                          {project.category} · {project.year}
                        </span>
                        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/25 text-white backdrop-blur-md transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                          <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                        </span>
                      </div>
                      <h2 className="relative z-10 mt-8 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                        {project.title}
                      </h2>
                    </div>
                    <div className="flex flex-1 flex-col justify-between gap-5 p-6">
                      <p className="text-sm leading-relaxed text-muted-foreground">{project.summary}</p>
                      <div className="flex flex-wrap gap-1.5">
                        {project.tags.slice(0, 5).map((tag) => (
                          <span key={tag} className="rounded-full bg-secondary px-2.5 py-1 text-[11px] font-medium text-secondary-foreground">
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>
                  </button>
                </GlassCard>
              </EditorialPlate>
            ))}
          </div>
        ) : (
          <div className="glass-surface divide-y divide-border overflow-hidden rounded-3xl">
            {filtered.map((project, idx) => (
              <button
                key={project.id}
                type="button"
                onClick={(e) => onOpenProject(project, { x: e.clientX, y: e.clientY })}
                className="group flex w-full cursor-pointer flex-col gap-3 p-5 text-left transition-colors hover:bg-secondary/60 sm:flex-row sm:items-center sm:justify-between sm:p-7"
              >
                <div className="flex items-center gap-4">
                  <span className="font-mono text-xs text-muted-foreground">0{idx + 1}</span>
                  <span
                    className="h-10 w-10 shrink-0 rounded-xl"
                    style={{ background: `linear-gradient(135deg, ${project.accentFrom}, ${project.accentTo})` }}
                    aria-hidden="true"
                  />
                  <div>
                    <h2 className="text-lg font-semibold text-foreground sm:text-xl">{project.title}</h2>
                    <p className="text-xs text-muted-foreground sm:text-sm">{project.subtitle}</p>
                  </div>
                </div>
                <div className="flex items-center gap-4 self-end sm:self-auto">
                  <span className="rounded-full bg-secondary px-3 py-1 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                    {project.category} · {project.year}
                  </span>
                  <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" style={{ color: 'var(--brand)' }} aria-hidden="true" />
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
