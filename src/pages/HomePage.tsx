import { Aperture, ArrowUpRight, Compass, FolderKanban, Mail, Sparkles } from 'lucide-react'
import { HeroSection } from '@/components/portfolio/HeroSection'
import { GlassCard, SectionHeader, SurpriseReveal } from '@/components/ui/MotionPrimitives'
import type { RouteName } from '@/router/useHashRoute'
import { usePortfolio } from '@/store/portfolioStore'
import type { ProjectItem } from '@/types/portfolio'

interface HomePageProps {
  onNavigate: (route: { name: RouteName; projectId?: string }, origin?: { x: number; y: number }) => void
  onOpenProject: (project: ProjectItem, origin?: { x: number; y: number }) => void
}

const PORTALS: {
  route: RouteName
  index: string
  title: string
  subtitle: string
  accent: string
  icon: typeof Sparkles
}[] = [
  {
    route: 'work',
    index: '01',
    title: 'Exhibition Hall',
    subtitle: 'Full magazine-style case studies with parallax art, metrics, and interactive chapters.',
    accent: 'linear-gradient(135deg, #38bdf8, #818cf8)',
    icon: FolderKanban,
  },
  {
    route: 'lab',
    index: '02',
    title: 'Surprise Lab Arcade',
    subtitle: 'Just here to play? Launch physics orbs, jam on the ripple pad, and unlock every effect.',
    accent: 'linear-gradient(135deg, #c084fc, #f472b6)',
    icon: Sparkles,
  },
  {
    route: 'about',
    index: '03',
    title: 'Craft & Journey',
    subtitle: 'Word-by-word scrubbed manifesto, dual opposing marquees, skills, and sticky timeline.',
    accent: 'linear-gradient(135deg, #34d399, #2dd4bf)',
    icon: Compass,
  },
  {
    route: 'contact',
    index: '04',
    title: 'Say Hello',
    subtitle: 'Leave a live vibe reaction, grab the email, or start a collaboration.',
    accent: 'linear-gradient(135deg, #fb923c, #facc15)',
    icon: Mail,
  },
]

// Multi-page Home: iconic 3D Hero Stage + interactive Room Portals + featured Case Study teasers.
export function HomePage({ onNavigate, onOpenProject }: HomePageProps) {
  const { data } = usePortfolio()
  const featured = data.projects.slice(0, 2)

  return (
    <div>
      <HeroSection onOpenAdmin={() => onNavigate({ name: 'admin' })} />

      {/* Instagram-Creator Visual Reels / Story Strip (swipeable on mobile!) */}
      {data.projects.length > 0 && (
        <section id="visual-feed" className="px-4 py-12 sm:px-8 sm:py-16">
          <div className="mx-auto max-w-6xl">
            <div className="mb-6 flex items-end justify-between gap-4">
              <div>
                <p className="inline-flex items-center gap-2 font-mono text-xs tracking-wider uppercase" style={{ color: 'var(--brand)' }}>
                  <Aperture className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Visual Feed · Creator Reels</span>
                </p>
                <h2 className="mt-1 font-heading text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                  Nature, light &amp;{' '}
                  <span className="font-editorial font-normal italic" style={{ color: 'var(--brand)' }}>
                    liquid glass.
                  </span>
                </h2>
              </div>
              <span className="hidden font-mono text-[11px] uppercase tracking-wider text-muted-foreground sm:inline">
                Swipe or tap any frame
              </span>
            </div>

            <div className="no-scrollbar flex snap-x snap-mandatory gap-4 overflow-x-auto pb-3 md:grid md:grid-cols-4 md:overflow-visible">
              {data.projects.slice(0, 4).map((project) => (
                <button
                  key={`reel-${project.id}`}
                  type="button"
                  onClick={(e) => onOpenProject(project, { x: e.clientX, y: e.clientY })}
                  className="liquid-rim press-feedback group relative aspect-[4/5] w-[72vw] max-w-[280px] shrink-0 cursor-pointer snap-start overflow-hidden rounded-[2rem] border border-white/15 text-left shadow-xl md:w-auto md:max-w-none"
                  style={{
                    background: `linear-gradient(155deg, ${project.accentFrom} 0%, ${project.accentTo} 100%)`,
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
                      className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-110"
                    />
                  )}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent"
                  />
                  <div className="glass-surface absolute inset-x-3 bottom-3 rounded-2xl p-3.5 text-white">
                    <p className="font-mono text-[10px] uppercase tracking-wider text-white/80">
                      {project.category} · {project.year}
                    </p>
                    <p className="mt-0.5 truncate text-sm font-semibold text-white">{project.title}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Four distinct rooms / portals */}
      <section id="portals" className="px-4 py-20 sm:px-8 sm:py-28">
        <div className="mx-auto max-w-6xl">
          <SectionHeader
            index="01"
            eyebrow="Choose Your Room"
            title="Every tab is a"
            accent="different world."
            description="Built as a true multi-page playground — each room has its own mood, transition curtain, and interactive choreography."
          />

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:gap-6">
            {PORTALS.map((portal, idx) => {
              const Icon = portal.icon
              return (
                <SurpriseReveal key={portal.route} delay={idx * 0.06}>
                  <GlassCard interactive className="group h-full">
                    <button
                      type="button"
                      onClick={(e) => onNavigate({ name: portal.route }, { x: e.clientX, y: e.clientY })}
                      className="flex h-full w-full cursor-pointer flex-col justify-between gap-8 p-7 text-left sm:p-9"
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className="flex h-12 w-12 items-center justify-center rounded-2xl text-white shadow-md"
                          style={{ background: portal.accent }}
                          aria-hidden="true"
                        >
                          <Icon className="h-5 w-5" />
                        </span>
                        <span className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-widest text-muted-foreground">
                          {portal.index}
                          <ArrowUpRight
                            className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                            style={{ color: 'var(--brand)' }}
                            aria-hidden="true"
                          />
                        </span>
                      </div>

                      <div>
                        <h3 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                          {portal.title}
                        </h3>
                        <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground sm:text-base">
                          {portal.subtitle}
                        </p>
                      </div>

                      <span
                        className="font-mono text-xs font-medium uppercase tracking-widest"
                        style={{ color: 'var(--brand)' }}
                      >
                        Enter room →
                      </span>
                    </button>
                  </GlassCard>
                </SurpriseReveal>
              )
            })}
          </div>
        </div>
      </section>

      {/* Featured Case Study preview linking to full dedicated Case Study pages */}
      {featured.length > 0 && (
        <section id="featured" className="px-4 py-12 sm:px-8 sm:py-20">
          <div className="mx-auto max-w-6xl">
            <SectionHeader
              index="02"
              eyebrow="Featured Stories"
              title="Open a full"
              accent="case study."
              description="Each story opens as its own full-screen editorial page with parallax art, interactive chapters, and measured outcomes."
              action={
                <button
                  type="button"
                  onClick={(e) => onNavigate({ name: 'work' }, { x: e.clientX, y: e.clientY })}
                  className="press-feedback inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full border border-border bg-secondary/70 px-4 text-xs font-medium text-foreground hover:border-[var(--brand)]"
                >
                  <span>Browse all {data.projects.length}</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              }
            />

            <div className="grid gap-6 md:grid-cols-2">
              {featured.map((project, idx) => (
                <SurpriseReveal key={project.id} delay={idx * 0.08}>
                  <GlassCard interactive className="group h-full">
                    <button
                      type="button"
                      onClick={(e) => onOpenProject(project, { x: e.clientX, y: e.clientY })}
                      className="flex h-full w-full cursor-pointer flex-col text-left"
                    >
                      <div
                        className="relative flex min-h-60 flex-col justify-between overflow-hidden p-6 sm:p-8"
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
                            className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                          />
                        )}
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-black/15"
                        />
                        <span className="relative z-10 w-fit rounded-full bg-black/35 px-3 py-1 font-mono text-[11px] font-medium uppercase tracking-wider text-white backdrop-blur-md">
                          {project.category} · {project.year}
                        </span>
                        <h3 className="relative z-10 mt-8 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                          {project.title}
                        </h3>
                      </div>
                      <div className="flex flex-1 flex-col justify-between gap-4 p-6">
                        <p className="text-sm leading-relaxed text-muted-foreground">{project.subtitle}</p>
                        <span className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-widest" style={{ color: 'var(--brand)' }}>
                          Read full case study
                          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </span>
                      </div>
                    </button>
                  </GlassCard>
                </SurpriseReveal>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  )
}
