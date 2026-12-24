import { ArrowUpRight, Compass, FolderKanban, Gamepad2, Mail, Sparkles } from 'lucide-react'
import { synthFx } from '@/audio/synthFx'
import { HeroSection } from '@/components/portfolio/HeroSection'
import { MyMusicSection } from '@/components/portfolio/MyMusicSection'
import { OrbCatcherGame } from '@/components/game/OrbCatcherGame'
import { SectionHeader, SurpriseReveal } from '@/components/ui/MotionPrimitives'
import type { RouteName } from '@/router/useHashRoute'
import { usePortfolio } from '@/store/portfolioStore'
import type { ProjectItem } from '@/types/portfolio'

interface HomePageProps {
  onNavigate: (route: { name: RouteName; projectId?: string }, origin?: { x: number; y: number }) => void
  onOpenProject: (project: ProjectItem, origin?: { x: number; y: number }) => void
}

const LEVELS: {
  route: RouteName
  code: string
  tag: string
  title: string
  subtitle: string
  image: string
  accent: string
  icon: typeof Sparkles
}[] = [
  {
    route: 'work',
    code: '01',
    tag: 'EXHIBITION',
    title: 'Case Study Worlds',
    subtitle: 'Full-bleed interactive dossiers with parallax photography and phase explorers.',
    image: '/images/proj-kinetik.jpg',
    accent: '#38bdf8',
    icon: FolderKanban,
  },
  {
    route: 'lab',
    code: '02',
    tag: 'ARCADE LAB',
    title: 'Toys, Physics & Code',
    subtitle: 'Gravity orb cannon, 16-pad visual synth, and copyable UI/UX code patterns.',
    image: '/images/proj-luma.jpg',
    accent: '#ff5ea8',
    icon: Gamepad2,
  },
  {
    route: 'about',
    code: '03',
    tag: 'CODEX',
    title: 'Craft, Lore & Stack',
    subtitle: 'Scrubbed manifesto, opposing marquees, capability rings, and sticky timeline.',
    image: '/images/proj-pulse.jpg',
    accent: '#34d399',
    icon: Compass,
  },
  {
    route: 'contact',
    code: '04',
    tag: 'SIGNAL',
    title: 'Vibe Wall & Comms',
    subtitle: 'Drop live reaction sparks or open a direct channel for collaborations.',
    image: '/images/proj-verso.jpg',
    accent: '#fb923c',
    icon: Mail,
  },
]

// Art-Gaming Developer Home Experience:
// - Zero boring 2x2 card grid!
// - Interactive Level-Select World Map connected by an animated glowing SVG constellation path.
// - Full-bleed swipeable Visual Reel strip.
// - Live playable PULSE CATCH mini-game right on Home.
// - Diagonal chamfered Boss/Quest showcase bands for featured Case Studies.
export function HomePage({ onNavigate, onOpenProject }: HomePageProps) {
  const { data } = usePortfolio()
  const featured = data.projects.slice(0, 3)
  const showMusic = data.sections.find((s) => s.id === 'music')?.visible !== false

  return (
    <div>
      <HeroSection onOpenAdmin={() => onNavigate({ name: 'admin' })} />

      <div className="mx-auto max-w-6xl px-4 sm:px-8">
        <div className="section-divider" aria-hidden="true" />
      </div>

      {/* Level-Select World Map connected by animated SVG path */}
      <section id="world-map" className="relative px-4 py-20 sm:px-8 sm:py-28">
        <div className="mx-auto max-w-6xl">
          <SectionHeader
            index="MAP"
            eyebrow="Select Your Level"
            title="Enter the"
            accent="universe."
            description="Every stage warps with choreographed SVG portal animations — no boring static templates."
          />

          <div className="relative">
            {/* Animated SVG constellation spline linking all 4 stages on desktop */}
            <svg
              aria-hidden="true"
              viewBox="0 0 1100 180"
              preserveAspectRatio="none"
              className="pointer-events-none absolute top-1/2 left-0 hidden h-32 w-full -translate-y-1/2 opacity-50 lg:block"
            >
              <path
                d="M 40 120 C 240 10, 320 170, 550 80 C 780 -10, 880 170, 1060 60"
                fill="none"
                stroke="var(--brand)"
                strokeWidth="2"
                strokeDasharray="10 10"
                className="animate-svg-dash"
              />
            </svg>

            <div className="relative z-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
              {LEVELS.map((level, idx) => {
                const Icon = level.icon
                return (
                  <SurpriseReveal
                    key={level.route}
                    delay={idx * 0.06}
                    className={idx % 2 === 1 ? 'lg:translate-y-8' : ''}
                  >
                    <button
                      type="button"
                      onMouseEnter={() => synthFx.hover()}
                      onClick={(e) => onNavigate({ name: level.route }, { x: e.clientX, y: e.clientY })}
                      className="hud-chamfer press-feedback group relative flex aspect-[4/5] w-full cursor-pointer flex-col justify-between overflow-hidden border border-white/15 p-6 text-left shadow-2xl transition-shadow duration-300 hover:shadow-[0_24px_60px_-20px_color-mix(in_srgb,var(--brand)_55%,rgba(0,0,0,0.85))]"
                      style={{ background: '#090c14' }}
                    >
                      <img
                        src={level.image}
                        alt={level.title}
                        loading="lazy"
                        decoding="async"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none'
                        }}
                        className="absolute inset-0 h-full w-full object-cover opacity-72 transition-transform duration-700 ease-out group-hover:scale-112"
                      />
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-gradient-to-t from-black/94 via-black/40 to-black/28"
                      />
                      {/* Colored corner ambient glow (zero-blur radial gradient for locked 60fps) */}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute -top-10 -right-10 h-44 w-44 rounded-full opacity-45 transition-opacity duration-300 group-hover:opacity-75"
                        style={{
                          background: `radial-gradient(circle, ${level.accent} 0%, transparent 70%)`,
                        }}
                      />

                      {/* Animated glowing accent frame bar */}
                      <span
                        aria-hidden="true"
                        className="absolute inset-x-0 top-0 h-1 transition-all duration-300 group-hover:h-1.5"
                        style={{ background: level.accent, boxShadow: `0 0 16px ${level.accent}` }}
                      />

                      <div className="relative z-10 flex items-start justify-between">
                        <span
                          className="flex h-10 w-10 items-center justify-center rounded-xl text-white backdrop-blur-md"
                          style={{ background: 'rgba(0,0,0,0.48)', border: `1px solid ${level.accent}` }}
                        >
                          <Icon className="h-4.5 w-4.5" style={{ color: level.accent }} aria-hidden="true" />
                        </span>
                        <span className="font-heading text-4xl font-bold leading-none text-white/25 transition-colors group-hover:text-white/75">
                          {level.code}
                        </span>
                      </div>

                      <div className="relative z-10 space-y-2">
                        <p className="font-mono text-[10px] font-semibold tracking-[0.22em] uppercase" style={{ color: level.accent }}>
                          // {level.tag}
                        </p>
                        <h3 className="font-heading text-xl font-bold tracking-tight text-white">
                          {level.title}
                        </h3>
                        <p className="text-xs leading-relaxed text-white/78">{level.subtitle}</p>
                        <span
                          className="inline-flex items-center gap-1 pt-2 font-mono text-[11px] font-semibold uppercase tracking-widest text-white"
                        >
                          <span>Enter Level</span>
                          <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" style={{ color: level.accent }} aria-hidden="true" />
                        </span>
                      </div>
                    </button>
                  </SurpriseReveal>
                )
              })}
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 sm:px-8">
        <div className="section-divider" aria-hidden="true" />
      </div>

      {/* Playable Arcade Mini-Game directly on Home! */}
      <section id="arcade-preview" className="px-4 py-14 sm:px-8 sm:py-20">
        <div className="mx-auto max-w-6xl">
          <SectionHeader
            index="PLAY"
            eyebrow="Entertainment First"
            title="Play before you"
            accent="read."
            description="Toggle SFX in the bottom-right corner for procedural synth chimes while you dodge hazards and chain combos."
          />
          <OrbCatcherGame />
        </div>
      </section>

      {showMusic && (
        <>
          <div className="mx-auto max-w-6xl px-4 sm:px-8">
            <div className="section-divider" aria-hidden="true" />
          </div>
          <MyMusicSection onOpenAdmin={() => onNavigate({ name: 'admin' })} />
        </>
      )}

      <div className="mx-auto max-w-6xl px-4 sm:px-8">
        <div className="section-divider" aria-hidden="true" />
      </div>

      {/* Full-bleed asymmetric Featured Quest Strips (no boxy card grid!) */}
      {featured.length > 0 && (
        <section id="featured-quests" className="px-4 py-16 sm:px-8 sm:py-24">
          <div className="mx-auto max-w-6xl space-y-8">
            <SectionHeader
              index="QUEST"
              eyebrow="Featured Missions"
              title="Open a full"
              accent="dossier."
              action={
                <button
                  type="button"
                  onClick={(e) => onNavigate({ name: 'work' }, { x: e.clientX, y: e.clientY })}
                  className="press-feedback inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full border border-border bg-secondary/70 px-4 text-xs font-medium text-foreground hover:border-[var(--brand)]"
                >
                  <span>All {data.projects.length} missions</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              }
            />

            <div className="space-y-6">
              {featured.map((project, idx) => (
                <SurpriseReveal key={project.id} delay={idx * 0.06}>
                  <button
                    type="button"
                    onMouseEnter={() => synthFx.hover()}
                    onClick={(e) => onOpenProject(project, { x: e.clientX, y: e.clientY })}
                    className="hud-chamfer press-feedback group relative flex min-h-60 w-full cursor-pointer items-end overflow-hidden border border-white/15 p-7 text-left shadow-2xl sm:min-h-72 sm:p-10"
                    style={{
                      background: `linear-gradient(125deg, ${project.accentFrom} 0%, ${project.accentTo} 100%)`,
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
                        className="absolute inset-0 h-full w-full object-cover opacity-85 transition-transform duration-700 ease-out group-hover:scale-106"
                      />
                    )}
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/55 to-black/15"
                    />

                    {/* Giant ghost numeral */}
                    <span
                      aria-hidden="true"
                      className="font-heading absolute top-4 right-6 text-7xl font-bold leading-none text-white/15 transition-all group-hover:text-white/35 sm:text-9xl"
                    >
                      0{idx + 1}
                    </span>

                    <div className="relative z-10 flex w-full flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                      <div className="max-w-2xl">
                        <p className="font-mono text-xs font-medium tracking-[0.22em] uppercase text-white/80">
                          // {project.category} · {project.year} · {project.role}
                        </p>
                        <h3 className="mt-2 font-heading text-3xl font-bold tracking-tight text-white sm:text-5xl">
                          {project.title}
                        </h3>
                        <p className="mt-2 text-sm text-white/85 sm:text-base">{project.subtitle}</p>
                      </div>

                      <span className="inline-flex w-fit shrink-0 items-center gap-2 rounded-full border border-white/30 bg-white/15 px-5 py-2.5 font-mono text-xs font-semibold uppercase tracking-widest text-white backdrop-blur-md transition-colors group-hover:bg-white group-hover:text-black">
                        <span>Open Dossier</span>
                        <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                      </span>
                    </div>
                  </button>
                </SurpriseReveal>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  )
}
