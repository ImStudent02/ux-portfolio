import { useEffect, useRef } from 'react'
import { gsap } from 'gsap'
import { ArrowLeft, ArrowRight, Code2, ExternalLink, X } from 'lucide-react'
import { prefersReducedMotion, pickNonRepeating, VIEW_TRANSITIONS } from '@/motion/surpriseEngine'
import type { ProjectItem } from '@/types/portfolio'

interface CaseStudyModalProps {
  project: ProjectItem | null
  projects: ProjectItem[]
  onClose: () => void
  onSelect: (project: ProjectItem) => void
}

// Accessible full case study overlay with randomized smooth GSAP entrance & keyboard navigation.
export function CaseStudyModal({ project, projects, onClose, onSelect }: CaseStudyModalProps) {
  const panelRef = useRef<HTMLDivElement>(null)
  const closeBtnRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!project) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeBtnRef.current?.focus()

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', onKey)
    }
  }, [project, onClose])

  useEffect(() => {
    if (!project || !panelRef.current || prefersReducedMotion()) return
    const variant = pickNonRepeating('modal', VIEW_TRANSITIONS)
    const from: gsap.TweenVars =
      variant === 'depth-push'
        ? { opacity: 0, scale: 0.96, y: 12 }
        : variant === 'focus-pull'
          ? { opacity: 0, filter: 'blur(8px)', scale: 1.02 }
          : variant === 'perspective-settle'
            ? { opacity: 0, y: 18, rotationX: -3, transformPerspective: 900 }
            : { opacity: 0, y: 18 }

    gsap.fromTo(panelRef.current, from, {
      opacity: 1,
      y: 0,
      scale: 1,
      rotationX: 0,
      filter: 'blur(0px)',
      duration: 0.44,
      ease: 'expo.out',
      clearProps: 'transform,filter',
    })
  }, [project])

  if (!project) return null

  const currentIdx = projects.findIndex((p) => p.id === project.id)
  const prevProject = projects.length > 1 ? projects[(currentIdx - 1 + projects.length) % projects.length] : null
  const nextProject = projects.length > 1 ? projects[(currentIdx + 1) % projects.length] : null

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="case-study-title"
      className="fixed inset-0 z-[80] flex items-center justify-center p-3 sm:p-6"
    >
      {/* Dimming scrim */}
      <button
        type="button"
        aria-label="Close case study backdrop"
        onClick={onClose}
        className="fixed inset-0 cursor-pointer bg-black/65 backdrop-blur-md"
      />

      {/* Scrollable modal sheet */}
      <div
        ref={panelRef}
        className="relative z-10 flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-border bg-card shadow-2xl"
      >
        {/* Visual header */}
        <div
          className="relative shrink-0 p-6 sm:p-10"
          style={{
            background: `linear-gradient(135deg, ${project.accentFrom} 0%, ${project.accentTo} 100%)`,
          }}
        >
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Close case study"
            className="press-feedback absolute top-4 right-4 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-black/30 text-white backdrop-blur-md hover:bg-black/50"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>

          <p className="font-mono text-xs tracking-widest uppercase text-white/85">
            {project.category} · {project.year} · {project.role}
          </p>
          <h2 id="case-study-title" className="mt-2 pr-12 text-3xl font-semibold tracking-tight text-white sm:text-5xl">
            {project.title}
          </h2>
          <p className="mt-2 max-w-2xl text-sm text-white/90 sm:text-base">{project.subtitle}</p>
        </div>

        {/* Content body */}
        <div className="flex-1 overflow-y-auto p-6 sm:p-10">
          {project.metrics.length > 0 && (
            <div className="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {project.metrics.map((m) => (
                <div key={m.label} className="rounded-2xl border border-border bg-secondary/50 p-4">
                  <div className="text-xl font-semibold text-foreground sm:text-2xl">{m.value}</div>
                  <div className="mt-0.5 font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                    {m.label}
                  </div>
                </div>
              ))}
            </div>
          )}

          <p className="text-base leading-relaxed text-foreground sm:text-lg">{project.summary}</p>

          <div className="mt-8 grid gap-6 md:grid-cols-3">
            <div className="rounded-2xl border border-border bg-background/60 p-5">
              <h3 className="font-mono text-xs font-medium tracking-wider uppercase" style={{ color: 'var(--brand)' }}>
                01 · Problem
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">{project.problem}</p>
            </div>
            <div className="rounded-2xl border border-border bg-background/60 p-5">
              <h3 className="font-mono text-xs font-medium tracking-wider uppercase" style={{ color: 'var(--brand)' }}>
                02 · Approach
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">{project.approach}</p>
            </div>
            <div className="rounded-2xl border border-border bg-background/60 p-5">
              <h3 className="font-mono text-xs font-medium tracking-wider uppercase" style={{ color: 'var(--brand)' }}>
                03 · Outcome
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">{project.outcome}</p>
            </div>
          </div>

          {/* Tags and external links */}
          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-6">
            <div className="flex flex-wrap gap-1.5">
              {project.tags.map((tag) => (
                <span key={tag} className="rounded-full bg-secondary px-3 py-1 text-xs font-medium text-secondary-foreground">
                  {tag}
                </span>
              ))}
            </div>

            <div className="flex items-center gap-2">
              {project.repoUrl && (
                <a
                  href={project.repoUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="press-feedback inline-flex min-h-10 items-center gap-1.5 rounded-full border border-border bg-secondary px-4 text-xs font-medium text-foreground hover:border-[var(--brand)]"
                >
                  <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Source</span>
                </a>
              )}
              {project.liveUrl && (
                <a
                  href={project.liveUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="press-feedback inline-flex min-h-10 items-center gap-1.5 rounded-full bg-primary px-4 text-xs font-semibold text-primary-foreground hover:opacity-90"
                >
                  <span>Live Preview</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              )}
            </div>
          </div>
        </div>

        {/* Next / Previous footer navigation */}
        {(prevProject || nextProject) && (
          <div className="flex shrink-0 items-center justify-between gap-2 border-t border-border bg-secondary/40 px-4 py-3 sm:px-8">
            {prevProject ? (
              <button
                type="button"
                onClick={() => onSelect(prevProject)}
                className="press-feedback inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full px-3 text-xs font-medium text-foreground hover:bg-secondary"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="max-w-32 truncate sm:max-w-none">{prevProject.title}</span>
              </button>
            ) : (
              <span />
            )}

            {nextProject ? (
              <button
                type="button"
                onClick={() => onSelect(nextProject)}
                className="press-feedback inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full px-3 text-xs font-medium text-foreground hover:bg-secondary"
              >
                <span className="max-w-32 truncate sm:max-w-none">{nextProject.title}</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : (
              <span />
            )}
          </div>
        )}
      </div>
    </div>
  )
}
