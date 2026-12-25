import { useEffect, useMemo, useRef, useState } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'
import { ArrowLeft, ArrowRight, Code2, ExternalLink, Maximize2, Sparkles, X } from 'lucide-react'
import { EditorialRule, MaskedLine } from '@/components/ui/EditorialChoreography'
import { GlassCard, MagneticButton } from '@/components/ui/MotionPrimitives'
import { prefersReducedMotion } from '@/motion/surpriseEngine'
import type { ProjectItem } from '@/types/portfolio'
import { cn } from '@/lib/utils'

gsap.registerPlugin(ScrollTrigger, useGSAP)

interface CaseStudyPageProps {
  project: ProjectItem
  projects: ProjectItem[]
  onBack: (origin?: { x: number; y: number }) => void
  onOpenProject: (project: ProjectItem, origin?: { x: number; y: number }) => void
}

type ChapterKey = 'problem' | 'approach' | 'outcome'

// Full dedicated Case Study page (#/work/:id) — magazine-style editorial storytelling
// replacing the cramped popup modal. Includes parallax hero art, sticky metadata sidebar,
// interactive phase switcher, word-scrubbed outcome highlight, and portal footer nav.
export function CaseStudyPage({ project, projects, onBack, onOpenProject }: CaseStudyPageProps) {
  const [activePhase, setActivePhase] = useState<ChapterKey>('problem')
  const [inspectOpen, setInspectOpen] = useState(false)
  const [inspectOrigin, setInspectOrigin] = useState<{ x: number; y: number }>({ x: 0, y: 0 })
  const pageRef = useRef<HTMLDivElement>(null)
  const heroArtRef = useRef<HTMLDivElement>(null)
  const outcomeRef = useRef<HTMLParagraphElement>(null)
  const phaseCardRef = useRef<HTMLDivElement>(null)
  const lightboxImgRef = useRef<HTMLImageElement>(null)
  const lightboxCloseRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!inspectOpen) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    lightboxCloseRef.current?.focus()
    if (lightboxImgRef.current && !prefersReducedMotion()) {
      const originX = inspectOrigin.x - window.innerWidth / 2
      const originY = inspectOrigin.y - window.innerHeight / 2
      gsap.fromTo(
        lightboxImgRef.current,
        { opacity: 0.25, scale: 0.72, x: originX * 0.25, y: originY * 0.25 },
        { opacity: 1, scale: 1, x: 0, y: 0, duration: 0.45, ease: 'expo.out', clearProps: 'transform' },
      )
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setInspectOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', onKey)
    }
  }, [inspectOpen, inspectOrigin.x, inspectOrigin.y])

  const currentIdx = projects.findIndex((p) => p.id === project.id)
  const prevProject = projects.length > 1 ? projects[(currentIdx - 1 + projects.length) % projects.length] : null
  const nextProject = projects.length > 1 ? projects[(currentIdx + 1) % projects.length] : null

  const outcomeWords = useMemo(() => project.outcome.split(/\s+/).filter(Boolean), [project.outcome])

  const phases: { key: ChapterKey; index: string; label: string; copy: string }[] = [
    { key: 'problem', index: '01', label: 'The Challenge', copy: project.problem },
    { key: 'approach', index: '02', label: 'The Craft & Approach', copy: project.approach },
    { key: 'outcome', index: '03', label: 'Measured Outcome', copy: project.outcome },
  ]

  useGSAP(
    () => {
      if (prefersReducedMotion()) return

      if (heroArtRef.current) {
        gsap.fromTo(
          heroArtRef.current,
          { yPercent: 0, scale: 1.04 },
          {
            yPercent: 12,
            scale: 1.12,
            ease: 'none',
            scrollTrigger: { trigger: heroArtRef.current, start: 'top top', end: 'bottom top', scrub: 0.5 },
          },
        )
      }

      if (outcomeRef.current) {
        const wordEls = outcomeRef.current.querySelectorAll('[data-cs-word]')
        if (wordEls.length) {
          gsap.fromTo(
            wordEls,
            { opacity: 0.2 },
            {
              opacity: 1,
              stagger: 0.08,
              ease: 'none',
              scrollTrigger: { trigger: outcomeRef.current, start: 'top 84%', end: 'bottom 58%', scrub: 0.5 },
            },
          )
        }
      }
    },
    { scope: pageRef, dependencies: [project.id] },
  )

  const handlePhaseChange = (key: ChapterKey) => {
    setActivePhase(key)
    if (phaseCardRef.current && !prefersReducedMotion()) {
      gsap.fromTo(
        phaseCardRef.current,
        { opacity: 0, y: 14, scale: 0.98 },
        { opacity: 1, y: 0, scale: 1, duration: 0.4, ease: 'power3.out', clearProps: 'transform' },
      )
    }
  }

  const activePhaseData = phases.find((p) => p.key === activePhase) ?? phases[0]

  return (
    <article ref={pageRef} className="min-h-screen px-4 pt-24 pb-20 sm:px-8 sm:pt-28">
      <div className="mx-auto max-w-6xl space-y-12 sm:space-y-16">
        {/* Top back breadcrumb */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={(e) => onBack({ x: e.clientX, y: e.clientY })}
            className="press-feedback inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full border border-border bg-secondary/70 px-4 text-xs font-medium text-foreground transition-colors hover:border-[var(--brand)]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>All Case Studies</span>
          </button>

          <span className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
            Case 0{currentIdx + 1} / 0{projects.length}
          </span>
        </div>

        {/* Full-bleed editorial visual hero with real photography, parallax depth & optical inspect trigger */}
        <div
          className="liquid-rim group relative flex min-h-[340px] items-end overflow-hidden rounded-[2rem] border border-white/15 p-8 shadow-2xl sm:min-h-[460px] sm:p-14 md:p-16"
          style={{
            background: `linear-gradient(135deg, ${project.accentFrom} 0%, ${project.accentTo} 100%)`,
          }}
        >
          <div
            ref={heroArtRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 will-change-transform"
          >
            {project.coverImage ? (
              <img
                src={project.coverImage}
                alt={project.title}
                fetchPriority="high"
                decoding="async"
                onError={(e) => {
                  e.currentTarget.style.display = 'none'
                }}
                className="h-full w-full object-cover"
              />
            ) : (
              <div
                className="h-full w-full opacity-25"
                style={{
                  backgroundImage:
                    'radial-gradient(circle at 20% 25%, rgba(255,255,255,0.7) 0, transparent 42%), linear-gradient(to right, rgba(255,255,255,0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.22) 1px, transparent 1px)',
                  backgroundSize: '100% 100%, 48px 48px, 48px 48px',
                }}
              />
            )}
          </div>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/28 to-black/15"
          />

          {project.coverImage && (
            <button
              type="button"
              onClick={(e) => {
                setInspectOrigin({ x: e.clientX, y: e.clientY })
                setInspectOpen(true)
              }}
              aria-label={`Inspect full artwork for ${project.title}`}
              className="press-feedback absolute top-5 right-5 z-20 inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full border border-white/30 bg-black/45 px-3.5 font-mono text-[10px] font-semibold tracking-wider uppercase text-white backdrop-blur-md transition-colors hover:bg-black/70"
            >
              <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Inspect</span>
            </button>
          )}

          <div className="relative z-10 max-w-4xl">
            <span className="inline-flex items-center gap-2 rounded-full bg-black/40 px-3.5 py-1 font-mono text-xs font-medium tracking-wider uppercase text-white backdrop-blur-md">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              {project.category} · {project.year}
            </span>

            <h1 className="display-xl mt-6 font-semibold text-white">{project.title}</h1>
            <p className="mt-4 max-w-2xl text-lg leading-relaxed text-white/90 sm:text-xl">
              {project.subtitle}
            </p>
          </div>
        </div>

        {/* Metrics band */}
        {project.metrics.length > 0 && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {project.metrics.map((m) => (
              <GlassCard key={m.label} tilt={false} className="p-6 sm:p-7">
                <p className="font-heading text-gradient-brand text-3xl font-bold tracking-tight sm:text-4xl">
                  {m.value}
                </p>
                <p className="mt-1.5 font-mono text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
                  {m.label}
                </p>
              </GlassCard>
            ))}
          </div>
        )}

        {/* Split layout: sticky meta sidebar + deep narrative */}
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
          <aside className="lg:col-span-4">
            <div className="space-y-6 lg:sticky lg:top-28">
              <GlassCard tilt={false} className="p-6 space-y-5">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">Role</p>
                  <p className="mt-1 text-sm font-semibold text-foreground">{project.role}</p>
                </div>
                <div className="border-t border-border pt-4">
                  <p className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">Discipline</p>
                  <p className="mt-1 text-sm font-semibold text-foreground">{project.category}</p>
                </div>
                <div className="border-t border-border pt-4">
                  <p className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">Year</p>
                  <p className="mt-1 text-sm font-semibold text-foreground">{project.year}</p>
                </div>
                <div className="border-t border-border pt-4">
                  <p className="mb-2 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">Stack &amp; Focus</p>
                  <div className="flex flex-wrap gap-1.5">
                    {project.tags.map((t) => (
                      <span key={t} className="rounded-full bg-secondary px-2.5 py-1 text-xs font-medium text-secondary-foreground">
                        {t}
                      </span>
                    ))}
                  </div>
                </div>

                {(project.liveUrl || project.repoUrl) && (
                  <div className="flex flex-wrap gap-2 border-t border-border pt-4">
                    {project.liveUrl && (
                      <a href={project.liveUrl} target="_blank" rel="noreferrer" className="inline-flex">
                        <MagneticButton size="sm" variant="primary">
                          <span>Live Site</span>
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        </MagneticButton>
                      </a>
                    )}
                    {project.repoUrl && (
                      <a href={project.repoUrl} target="_blank" rel="noreferrer" className="inline-flex">
                        <MagneticButton size="sm" variant="glass">
                          <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Source</span>
                        </MagneticButton>
                      </a>
                    )}
                  </div>
                )}
              </GlassCard>
            </div>
          </aside>

          {/* Editorial narrative body */}
          <div className="space-y-12 lg:col-span-8">
            <div className="space-y-4">
              <p className="font-mono text-xs uppercase tracking-widest" style={{ color: 'var(--brand)' }}>
                Overview
              </p>
              <p className="text-xl leading-relaxed text-foreground sm:text-2xl">{project.summary}</p>
            </div>

            {/* Interactive Phase Explorer */}
            <GlassCard tilt={false} className="p-6 sm:p-8">
              <div className="flex flex-wrap gap-2" role="tablist" aria-label="Case study process chapters">
                {phases.map((phase) => {
                  const active = activePhase === phase.key
                  return (
                    <button
                      key={phase.key}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => handlePhaseChange(phase.key)}
                      className={cn(
                        'press-feedback min-h-10 cursor-pointer rounded-full border px-4 text-xs font-medium transition-all sm:text-sm',
                        active
                          ? 'border-transparent bg-primary text-primary-foreground'
                          : 'border-border bg-background/60 text-muted-foreground hover:text-foreground',
                      )}
                    >
                      {phase.index} · {phase.label}
                    </button>
                  )
                })}
              </div>

              <div ref={phaseCardRef} className="mt-6 rounded-2xl border border-border bg-background/50 p-6">
                <p className="font-mono text-xs uppercase tracking-widest" style={{ color: 'var(--brand)' }}>
                  Chapter {activePhaseData.index}
                </p>
                <h2 className="mt-2 text-2xl font-semibold tracking-tight text-foreground">{activePhaseData.label}</h2>
                <p className="mt-3 text-base leading-relaxed text-muted-foreground sm:text-lg">{activePhaseData.copy}</p>
              </div>
            </GlassCard>

            {/* Full stacked editorial chapters */}
            <div className="space-y-12">
              <div className="space-y-4">
                <EditorialRule index="CH 01" label="The Challenge" caption={project.year} />
                <MaskedLine>
                  <span className="font-editorial text-gradient-brand inline-block text-5xl italic">
                    01
                  </span>
                </MaskedLine>
                <h2 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                  The Challenge
                </h2>
                <p className="text-base leading-relaxed text-muted-foreground sm:text-lg">{project.problem}</p>
              </div>

              <div className="space-y-4">
                <EditorialRule index="CH 02" label="The Craft & Approach" caption={project.role} />
                <MaskedLine>
                  <span className="font-editorial text-gradient-brand inline-block text-5xl italic">
                    02
                  </span>
                </MaskedLine>
                <h2 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                  The Craft &amp; Approach
                </h2>
                <p className="text-base leading-relaxed text-muted-foreground sm:text-lg">{project.approach}</p>
              </div>

              <div className="space-y-4">
                <EditorialRule index="CH 03" label="Measured Outcome" caption={project.category} />
                <MaskedLine>
                  <span className="font-editorial text-gradient-brand inline-block text-5xl italic">
                    03
                  </span>
                </MaskedLine>
                <h2 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                  Measured Outcome
                </h2>
                <p
                  ref={outcomeRef}
                  className="font-editorial mt-4 text-2xl leading-snug italic text-foreground sm:text-3xl md:text-4xl"
                >
                  “
                  {outcomeWords.map((w, i) => (
                    <span key={`${w}-${i}`} data-cs-word className="inline">
                      {w}{' '}
                    </span>
                  ))}
                  ”
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Portal cards to Previous / Next case studies */}
        {(prevProject || nextProject) && (
          <div className="grid gap-5 border-t border-border pt-12 md:grid-cols-2">
            {prevProject && (
              <GlassCard interactive className="group">
                <button
                  type="button"
                  onClick={(e) => onOpenProject(prevProject, { x: e.clientX, y: e.clientY })}
                  className="flex w-full cursor-pointer flex-col gap-3 p-7 text-left"
                >
                  <span className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-muted-foreground">
                    <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-1" aria-hidden="true" />
                    Previous Case Study
                  </span>
                  <span className="text-2xl font-semibold tracking-tight text-foreground">{prevProject.title}</span>
                  <span className="text-sm text-muted-foreground">{prevProject.subtitle}</span>
                </button>
              </GlassCard>
            )}

            {nextProject && (
              <GlassCard interactive className="group">
                <button
                  type="button"
                  onClick={(e) => onOpenProject(nextProject, { x: e.clientX, y: e.clientY })}
                  className="flex w-full cursor-pointer flex-col items-end gap-3 p-7 text-right"
                >
                  <span className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-muted-foreground">
                    Next Case Study
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                  </span>
                  <span className="text-2xl font-semibold tracking-tight text-foreground">{nextProject.title}</span>
                  <span className="text-sm text-muted-foreground">{nextProject.subtitle}</span>
                </button>
              </GlassCard>
            )}
          </div>
        )}
      </div>

      {/* Optical aperture image inspection lightbox */}
      {inspectOpen && project.coverImage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Artwork preview: ${project.title}`}
          className="fixed inset-0 z-[120] flex items-center justify-center p-4 sm:p-8"
        >
          <button
            type="button"
            aria-label="Close artwork preview"
            onClick={() => setInspectOpen(false)}
            className="fixed inset-0 cursor-pointer bg-black/85 backdrop-blur-md"
          />
          <button
            ref={lightboxCloseRef}
            type="button"
            aria-label="Close full artwork"
            onClick={() => setInspectOpen(false)}
            className="press-feedback fixed top-5 right-5 z-20 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-white/25 bg-black/60 text-white hover:bg-black"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
          <img
            ref={lightboxImgRef}
            src={project.coverImage}
            alt={project.title}
            className="relative z-10 max-h-[86vh] w-auto max-w-[92vw] rounded-2xl border border-white/15 object-contain shadow-2xl will-change-transform"
          />
        </div>
      )}
    </article>
  )
}
