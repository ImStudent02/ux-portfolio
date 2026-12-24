import { useMemo, useRef, useState } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'
import { ArrowRight, ArrowUpRight, Plus } from 'lucide-react'
import { GlassCard, SectionHeader } from '@/components/ui/MotionPrimitives'
import { prefersReducedMotion } from '@/motion/surpriseEngine'
import { usePortfolio } from '@/store/portfolioStore'
import type { ProjectItem } from '@/types/portfolio'
import { cn } from '@/lib/utils'

gsap.registerPlugin(ScrollTrigger, useGSAP)

interface WorkSectionProps {
  onSelectProject: (project: ProjectItem) => void
  onOpenAdmin: () => void
}

// Creative Selected Work Showcase:
// - Desktop (>=1024px): PINS smoothly and glides horizontally as you scroll vertically,
//   with a live progress bar, parallax artwork shifts, and card count indicator.
// - Mobile (<1024px): Clean touch-friendly vertical stack with staggered reveals.
export function WorkSection({ onSelectProject, onOpenAdmin }: WorkSectionProps) {
  const { data } = usePortfolio()
  const [activeCategory, setActiveCategory] = useState('All')
  const [galleryProgress, setGalleryProgress] = useState(0)

  const sectionRef = useRef<HTMLElement>(null)
  const pinWrapRef = useRef<HTMLDivElement>(null)
  const trackRef = useRef<HTMLDivElement>(null)
  const progressBarRef = useRef<HTMLDivElement>(null)

  const categories = useMemo(() => {
    const unique = Array.from(new Set(data.projects.map((p) => p.category)))
    return ['All', ...unique]
  }, [data.projects])

  const filtered = useMemo(() => {
    if (activeCategory === 'All') return data.projects
    return data.projects.filter((p) => p.category === activeCategory)
  }, [activeCategory, data.projects])

  useGSAP(
    () => {
      if (prefersReducedMotion() || !trackRef.current || !pinWrapRef.current || filtered.length < 2) {
        return
      }

      const mm = gsap.matchMedia()

      // Desktop: pinned horizontal exhibition gallery (exact GSAP ease: "none" pattern)
      mm.add('(min-width: 1024px)', () => {
        const track = trackRef.current!
        const getScrollDistance = () => Math.max(0, track.scrollWidth - pinWrapRef.current!.clientWidth + 64)

        const horizTween = gsap.to(track, {
          x: () => -getScrollDistance(),
          ease: 'none',
          scrollTrigger: {
            trigger: pinWrapRef.current,
            start: 'top top+=84',
            end: () => `+=${Math.max(600, getScrollDistance())}`,
            pin: true,
            scrub: 0.75,
            invalidateOnRefresh: true,
            onUpdate: (self) => {
              setGalleryProgress(self.progress)
              if (progressBarRef.current) {
                gsap.set(progressBarRef.current, { scaleX: self.progress })
              }
            },
          },
        })

        // Subtle inner artwork parallax tied to the horizontal containerAnimation
        const banners = track.querySelectorAll('[data-work-art]')
        banners.forEach((art) => {
          gsap.fromTo(
            art,
            { xPercent: -6, scale: 1.08 },
            {
              xPercent: 6,
              scale: 1.08,
              ease: 'none',
              scrollTrigger: {
                containerAnimation: horizTween,
                trigger: art.closest('[data-work-card]') as Element,
                start: 'left right',
                end: 'right left',
                scrub: true,
              },
            },
          )
        })
      })

      // Mobile & Tablet: crisp staggered vertical entrance
      mm.add('(max-width: 1023px)', () => {
        const cards = trackRef.current?.querySelectorAll('[data-work-card]')
        if (!cards?.length) return
        gsap.fromTo(
          cards,
          { opacity: 0, y: 36, scale: 0.97 },
          {
            opacity: 1,
            y: 0,
            scale: 1,
            duration: 0.65,
            stagger: 0.08,
            ease: 'power3.out',
            clearProps: 'transform',
            scrollTrigger: { trigger: trackRef.current, start: 'top 86%', once: true },
          },
        )
      })

      return () => mm.revert()
    },
    { scope: sectionRef, dependencies: [activeCategory, filtered.length], revertOnUpdate: true },
  )

  const activeIndex = Math.min(filtered.length, Math.max(1, Math.round(galleryProgress * (filtered.length - 1)) + 1))

  return (
    <section ref={sectionRef} id="work" className="relative overflow-x-clip px-4 py-20 sm:px-8 sm:py-28">
      <div className="mx-auto max-w-6xl">
        <SectionHeader
          index="01"
          eyebrow="Selected Work"
          title="Case studies built for"
          accent="feel & scale."
          description="Keep scrolling on desktop to glide horizontally through the exhibition track — or click any card to open the full interactive case study."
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
          className="mb-8 flex flex-wrap items-center justify-between gap-4 sm:mb-10"
        >
          <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Filter projects by category">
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
                      : 'border-border bg-card/60 text-muted-foreground hover:border-foreground/30 hover:text-foreground',
                  )}
                >
                  {cat}
                </button>
              )
            })}
          </div>

          <span className="hidden items-center gap-2 font-mono text-xs uppercase tracking-wider text-muted-foreground lg:inline-flex">
            <span>Scroll to glide</span>
            <ArrowRight className="h-3.5 w-3.5" style={{ color: 'var(--brand)' }} aria-hidden="true" />
          </span>
        </div>
      </div>

      {/* Pinned horizontal track wrapper on desktop / vertical stack on mobile */}
      {filtered.length === 0 ? (
        <div className="mx-auto max-w-6xl">
          <div className="glass-surface rounded-3xl p-12 text-center">
            <p className="text-muted-foreground">No projects in this category yet. Add one in Admin Studio.</p>
          </div>
        </div>
      ) : (
        <div ref={pinWrapRef} className="mx-auto max-w-[1440px] lg:pt-2">
          <div
            ref={trackRef}
            className="flex flex-col gap-5 lg:w-max lg:flex-row lg:items-stretch lg:gap-7 lg:pl-[max(2rem,calc((100vw-72rem)/2))] lg:pr-12"
          >
            {filtered.map((project, idx) => (
              <div
                key={project.id}
                data-work-card
                className="w-full shrink-0 lg:w-[520px] xl:w-[580px]"
              >
                <GlassCard interactive className="group flex h-full flex-col">
                  <button
                    type="button"
                    onClick={() => onSelectProject(project)}
                    className="flex h-full w-full cursor-pointer flex-col text-left focus-visible:outline-none"
                    aria-label={`Open case study: ${project.title}`}
                  >
                    {/* Expressive parallax gradient visual banner */}
                    <div
                      className="relative flex min-h-52 w-full flex-col justify-between overflow-hidden p-6 sm:min-h-64 sm:p-8"
                      style={{
                        background: `linear-gradient(135deg, ${project.accentFrom} 0%, ${project.accentTo} 100%)`,
                      }}
                    >
                      <div
                        data-work-art
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 opacity-25 will-change-transform"
                        style={{
                          backgroundImage:
                            'radial-gradient(circle at 22% 24%, rgba(255,255,255,0.65) 0, transparent 42%), linear-gradient(to right, rgba(255,255,255,0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.22) 1px, transparent 1px)',
                          backgroundSize: '100% 100%, 40px 40px, 40px 40px',
                        }}
                      />

                      <div className="relative z-10 flex items-center justify-between gap-2">
                        <span className="rounded-full bg-black/30 px-3 py-1 font-mono text-[11px] font-medium tracking-wider uppercase text-white backdrop-blur-md">
                          0{idx + 1} · {project.category} · {project.year}
                        </span>
                        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/20 text-white backdrop-blur-md transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:bg-white/30">
                          <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                        </span>
                      </div>

                      <div className="relative z-10 mt-10">
                        <p className="font-mono text-xs uppercase tracking-widest text-white/90">
                          {project.role}
                        </p>
                        <h3 className="mt-1 text-2xl font-semibold tracking-tight text-white sm:text-3xl md:text-4xl">
                          {project.title}
                        </h3>
                      </div>
                    </div>

                    {/* Details body */}
                    <div className="flex flex-1 flex-col justify-between gap-5 p-6 sm:p-7">
                      <div>
                        <p className="text-sm font-semibold text-foreground sm:text-base">{project.subtitle}</p>
                        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{project.summary}</p>
                      </div>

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
              </div>
            ))}
          </div>

          {/* Desktop horizontal gallery progress meter */}
          {filtered.length > 1 && (
            <div className="mx-auto mt-8 hidden max-w-6xl items-center gap-4 px-2 lg:flex">
              <span className="font-mono text-xs font-medium text-foreground">
                0{activeIndex} / 0{filtered.length}
              </span>
              <div className="h-1 flex-1 overflow-hidden rounded-full bg-secondary">
                <div
                  ref={progressBarRef}
                  className="h-full origin-left scale-x-0 rounded-full"
                  style={{ background: 'linear-gradient(90deg, var(--brand), var(--brand-2))' }}
                />
              </div>
              <span className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                Exhibition Track
              </span>
            </div>
          )}
        </div>
      )}
    </section>
  )
}
