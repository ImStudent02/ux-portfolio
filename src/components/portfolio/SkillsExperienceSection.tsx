import { useMemo, useRef, useState } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'
import { ArrowUpRight, Check, Copy, Mail, MapPin, Settings2 } from 'lucide-react'
import { EditorialRule } from '@/components/ui/EditorialChoreography'
import { GlassCard, MagneticButton, SectionHeader, SurpriseReveal, ThemeOrbPicker } from '@/components/ui/MotionPrimitives'
import { useSurprise } from '@/motion/SurpriseProvider'
import { prefersReducedMotion } from '@/motion/surpriseEngine'
import { usePortfolio } from '@/store/portfolioStore'
import { cn } from '@/lib/utils'

gsap.registerPlugin(ScrollTrigger, useGSAP)

// 1. SkillsSection — filterable matrix with scrubbed dual opposing kinetic marquees
export function SkillsSection() {
  const { data } = usePortfolio()
  const [category, setCategory] = useState('All')
  const sectionRef = useRef<HTMLElement>(null)
  const gridRef = useRef<HTMLDivElement>(null)
  const ribbonARef = useRef<HTMLDivElement>(null)
  const ribbonBRef = useRef<HTMLDivElement>(null)

  const categories = useMemo(() => {
    const unique = Array.from(new Set(data.skills.map((s) => s.category)))
    return ['All', ...unique]
  }, [data.skills])

  const filtered = useMemo(
    () => (category === 'All' ? data.skills : data.skills.filter((s) => s.category === category)),
    [category, data.skills],
  )

  useGSAP(
    () => {
      if (prefersReducedMotion()) return
      const bars = gridRef.current?.querySelectorAll('[data-skill-bar]')
      if (bars?.length) {
        gsap.fromTo(
          bars,
          { scaleX: 0 },
          {
            scaleX: 1,
            duration: 0.78,
            ease: 'power3.out',
            stagger: 0.05,
            transformOrigin: 'left center',
            scrollTrigger: { trigger: gridRef.current, start: 'top 85%', once: true },
          },
        )
      }

      // Dual opposing scroll-scrubbed kinetic marquee ribbons
      if (ribbonARef.current && ribbonBRef.current) {
        gsap.fromTo(
          ribbonARef.current,
          { xPercent: -4 },
          {
            xPercent: -24,
            ease: 'none',
            scrollTrigger: { trigger: sectionRef.current, start: 'top bottom', end: 'bottom top', scrub: 0.6 },
          },
        )
        gsap.fromTo(
          ribbonBRef.current,
          { xPercent: -26 },
          {
            xPercent: -6,
            ease: 'none',
            scrollTrigger: { trigger: sectionRef.current, start: 'top bottom', end: 'bottom top', scrub: 0.6 },
          },
        )
      }
    },
    { scope: sectionRef, dependencies: [category, data.skills.length] },
  )

  return (
    <section ref={sectionRef} id="skills" className="relative overflow-x-clip px-4 py-20 sm:px-8 sm:py-28">
      {/* Dual opposing kinetic capability ribbons scrubbed directly to scroll */}
      {data.skills.length > 0 && (
        <div aria-hidden="true" className="mb-14 space-y-3 overflow-hidden select-none sm:mb-20">
          <div ref={ribbonARef} className="flex w-max gap-8 whitespace-nowrap will-change-transform">
            {[...data.skills, ...data.skills, ...data.skills].map((s, i) => (
              <span
                key={`a-${s.id}-${i}`}
                className="font-editorial text-4xl italic text-foreground/20 sm:text-6xl"
              >
                {s.name} <span className="not-italic text-[var(--brand)]/50">·</span>
              </span>
            ))}
          </div>
          <div ref={ribbonBRef} className="flex w-max gap-8 whitespace-nowrap will-change-transform">
            {[...data.skills, ...data.skills, ...data.skills].reverse().map((s, i) => (
              <span
                key={`b-${s.id}-${i}`}
                className="font-mono text-sm font-medium uppercase tracking-[0.22em] text-muted-foreground/55 sm:text-base"
              >
                {s.category} / {s.name}
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="mx-auto max-w-6xl">
        <EditorialRule index="SPEC" label="Skill Matrix" caption={`${data.skills.length} Disciplines`} className="mb-8" />
        <SectionHeader
          index="03"
          eyebrow="Capabilities"
          title="Design intuition meets"
          accent="production craft."
          description="Filter capabilities across design, motion, 3D, and engineering quality. Every row is editable in the Admin Studio."
        />

        {/* Category filter pills */}
        <div className="mb-8 flex flex-wrap gap-2" role="tablist" aria-label="Filter skills by category">
          {categories.map((cat) => {
            const active = category === cat
            return (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setCategory(cat)}
                className={cn(
                  'press-feedback min-h-9 cursor-pointer rounded-full border px-4 text-xs font-medium transition-all sm:text-sm',
                  active
                    ? 'border-transparent bg-primary text-primary-foreground'
                    : 'border-border bg-card/60 text-muted-foreground hover:text-foreground',
                )}
              >
                {cat}
              </button>
            )
          })}
        </div>

        {/* Skill cards */}
        <div ref={gridRef} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {filtered.map((skill) => (
            <GlassCard key={skill.id} tilt={false} className="p-5 sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="font-mono text-[10px] tracking-wider uppercase text-muted-foreground">
                    {skill.category}
                  </span>
                  <h3 className="mt-1 text-base font-semibold text-foreground sm:text-lg">{skill.name}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{skill.note}</p>
                </div>
                <span className="font-mono text-sm font-semibold" style={{ color: 'var(--brand)' }}>
                  {skill.level}%
                </span>
              </div>

              <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-secondary">
                <div
                  data-skill-bar
                  className="h-full rounded-full"
                  style={{
                    width: `${Math.min(100, Math.max(5, skill.level))}%`,
                    background: 'linear-gradient(90deg, var(--brand), var(--brand-2))',
                  }}
                />
              </div>
            </GlassCard>
          ))}
        </div>
      </div>
    </section>
  )
}

// 2. ExperienceSection — sticky split-screen chapter header + scroll-scrubbed glowing timeline beam
export function ExperienceSection() {
  const { data } = usePortfolio()
  const containerRef = useRef<HTMLDivElement>(null)
  const lineRef = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      if (!lineRef.current || prefersReducedMotion()) return
      gsap.fromTo(
        lineRef.current,
        { scaleY: 0 },
        {
          scaleY: 1,
          ease: 'none',
          transformOrigin: 'top center',
          scrollTrigger: {
            trigger: containerRef.current,
            start: 'top 76%',
            end: 'bottom 70%',
            scrub: 0.55,
          },
        },
      )
    },
    { scope: containerRef, dependencies: [data.experience.length] },
  )

  return (
    <section id="experience" className="relative px-4 py-20 sm:px-8 sm:py-28">
      <div className="mx-auto mb-10 max-w-6xl">
        <EditorialRule index="TIMELINE" label="Career Monograph" caption={`${data.experience.length} Chapters`} />
      </div>
      <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-12 lg:gap-12">
        {/* Sticky left chapter column */}
        <div className="lg:col-span-4">
          <div className="lg:sticky lg:top-28">
            <div className="flex items-center gap-3 font-mono text-xs tracking-wider uppercase text-muted-foreground">
              <span style={{ color: 'var(--brand)' }}>04</span>
              <span className="h-px w-8 bg-border" aria-hidden="true" />
              <span>Journey</span>
            </div>
            <h2 className="display-lg mt-4 font-semibold text-foreground">
              Selected roles &amp;{' '}
              <span className="font-editorial font-normal italic" style={{ color: 'var(--brand)' }}>
                impact.
              </span>
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-muted-foreground sm:text-base">
              This chapter stays anchored as you scroll — watching the timeline beam illuminate each milestone in sync with your scroll position.
            </p>
            <div className="mt-6 inline-flex items-center gap-2 rounded-full border border-border bg-secondary/60 px-3.5 py-1.5 font-mono text-[11px] uppercase tracking-wider text-foreground">
              <span className="h-2 w-2 rounded-full" style={{ background: 'var(--brand)' }} aria-hidden="true" />
              <span>{data.experience.length} chapters recorded</span>
            </div>
          </div>
        </div>

        {/* Right scrolling timeline track */}
        <div ref={containerRef} className="relative space-y-6 pl-8 sm:pl-12 lg:col-span-8">
          <div aria-hidden="true" className="absolute top-2 bottom-2 left-3 w-px bg-border sm:left-4" />
          <div
            ref={lineRef}
            aria-hidden="true"
            className="absolute top-2 bottom-2 left-3 w-[2px] sm:left-4"
            style={{
              background: 'linear-gradient(180deg, var(--brand), var(--brand-2))',
              boxShadow: '0 0 10px var(--brand)',
            }}
          />

          {data.experience.map((item, idx) => (
            <SurpriseReveal key={item.id} delay={Math.min(idx * 0.06, 0.2)} className="relative">
              <span
                aria-hidden="true"
                className="absolute top-7 -left-[26px] h-3.5 w-3.5 rounded-full border-2 border-background sm:-left-[38px]"
                style={{ background: 'var(--brand)' }}
              />
              <GlassCard tilt={false} className="p-6 sm:p-8">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <span className="font-mono text-xs tracking-wider uppercase" style={{ color: 'var(--brand)' }}>
                    {item.period}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                    <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                    {item.location}
                  </span>
                </div>

                <h3 className="mt-2 text-xl font-semibold tracking-tight text-foreground sm:text-2xl">{item.role}</h3>
                <p className="text-sm font-medium text-muted-foreground">{item.company}</p>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">{item.highlight}</p>

                <div className="mt-4 flex flex-wrap gap-1.5">
                  {item.tags.map((tag, tagIdx) => (
                    <span key={`${tag}-${tagIdx}`} className="rounded-full bg-secondary px-2.5 py-1 text-[11px] font-medium text-secondary-foreground">
                      {tag}
                    </span>
                  ))}
                </div>
              </GlassCard>
            </SurpriseReveal>
          ))}
        </div>
      </div>
    </section>
  )
}

// 3. AboutSection — Apple Keynote word-by-word scrubbed manifesto reveal
export function AboutSection() {
  const { data } = usePortfolio()
  const manifestoRef = useRef<HTMLParagraphElement>(null)
  const words = useMemo(() => data.profile.manifesto.split(/\s+/).filter(Boolean), [data.profile.manifesto])

  useGSAP(
    () => {
      if (prefersReducedMotion() || !manifestoRef.current) return
      const wordEls = manifestoRef.current.querySelectorAll('[data-scrub-word]')
      if (!wordEls.length) return
      gsap.fromTo(
        wordEls,
        { opacity: 0.16 },
        {
          opacity: 1,
          stagger: 0.08,
          ease: 'none',
          scrollTrigger: {
            trigger: manifestoRef.current,
            start: 'top 82%',
            end: 'bottom 52%',
            scrub: 0.5,
          },
        },
      )
    },
    { scope: manifestoRef, dependencies: [data.profile.manifesto] },
  )

  return (
    <section id="about" className="relative px-4 py-20 sm:px-8 sm:py-28">
      <div className="mx-auto max-w-6xl">
        <EditorialRule index="CODEX" label="Manifesto & Principles" caption={data.profile.location} className="mb-8" />
        <SectionHeader
          index="05"
          eyebrow="About & Ethos"
          title="Built in the open,"
          accent="shared freely."
        />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <GlassCard className="flex h-full flex-col justify-between gap-8 p-7 sm:p-10">
              <div className="space-y-6">
                <p
                  ref={manifestoRef}
                  className="font-editorial text-2xl leading-snug italic text-foreground sm:text-3xl md:text-4xl"
                >
                  “
                  {words.map((word, idx) => (
                    <span key={`${word}-${idx}`} data-scrub-word className="inline">
                      {word}{' '}
                    </span>
                  ))}
                  ”
                </p>
                <p className="text-base leading-relaxed text-muted-foreground">{data.profile.bio}</p>
              </div>

              <div className="flex flex-wrap gap-2 pt-2">
                {data.profile.socials.map((social) => (
                  <a
                    key={social.id}
                    href={social.url}
                    target="_blank"
                    rel="noreferrer"
                    className="press-feedback inline-flex min-h-10 items-center gap-1.5 rounded-full border border-border bg-secondary/70 px-4 text-xs font-medium text-foreground transition-colors hover:border-[var(--brand)]"
                  >
                    <span>{social.label}</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                ))}
              </div>
            </GlassCard>
          </div>

          <SurpriseReveal delay={0.08} className="lg:col-span-5">
            <div className="flex h-full flex-col gap-6">
              {data.profile.creatorImage && (
                <div className="liquid-rim relative aspect-[4/5] w-full overflow-hidden rounded-3xl border border-white/15 bg-card shadow-xl">
                  <img
                    src={data.profile.creatorImage}
                    alt={`${data.profile.name} creative studio`}
                    loading="lazy"
                    decoding="async"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none'
                    }}
                    className="h-full w-full object-cover"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                  <span className="glass-surface absolute right-4 bottom-4 left-4 rounded-2xl px-4 py-2.5 font-mono text-[11px] uppercase tracking-wider text-white">
                    Studio Atmosphere · {data.profile.location}
                  </span>
                </div>
              )}

              <GlassCard className="flex flex-1 flex-col justify-between gap-6 p-7 sm:p-8">
                <div>
                  <p className="font-mono text-xs tracking-wider uppercase" style={{ color: 'var(--brand)' }}>
                    Operating Principles
                  </p>
                  <ul className="mt-5 space-y-4">
                    {data.profile.values.map((val, idx) => (
                      <li key={val} className="flex items-start gap-3.5">
                        <span className="mt-0.5 font-mono text-xs text-muted-foreground">0{idx + 1}</span>
                        <span className="text-sm leading-relaxed text-foreground sm:text-base">{val}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-2xl border border-border bg-secondary/50 p-4 text-xs leading-relaxed text-muted-foreground">
                  Every primitive in this repo — <code className="text-foreground">SurpriseEngine</code>,{' '}
                  <code className="text-foreground">KineticStage</code>, <code className="text-foreground">GlassCard</code>,
                  and the full <code className="text-foreground">Admin Studio</code> — is modular and ready to reuse.
                </div>
              </GlassCard>
            </div>
          </SurpriseReveal>
        </div>
      </div>
    </section>
  )
}

// 4. ContactFooter — grand finale scrubbed scale-rise CTA + compact footer
export function ContactFooter({ onOpenAdmin }: { onOpenAdmin: () => void }) {
  const { data } = usePortfolio()
  const { notify, fireBurstAt } = useSurprise()
  const [copied, setCopied] = useState(false)
  const ctaRef = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      if (prefersReducedMotion() || !ctaRef.current) return
      gsap.fromTo(
        ctaRef.current,
        { scale: 0.9, y: 40, opacity: 0.6 },
        {
          scale: 1,
          y: 0,
          opacity: 1,
          ease: 'none',
          scrollTrigger: {
            trigger: ctaRef.current,
            start: 'top 92%',
            end: 'top 42%',
            scrub: 0.6,
          },
        },
      )
    },
    { scope: ctaRef },
  )

  const handleCopy = async (e: React.MouseEvent<HTMLButtonElement>) => {
    try {
      await navigator.clipboard.writeText(data.profile.email)
      setCopied(true)
      fireBurstAt(e.clientX, e.clientY, 'prism-flash')
      notify('Email copied!', data.profile.email)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      notify('Copy unavailable', data.profile.email)
    }
  }

  return (
    <>
      <section id="contact" className="relative px-4 py-20 sm:px-8 sm:py-28">
        <div ref={ctaRef} className="mx-auto max-w-6xl will-change-transform">
          <GlassCard className="relative overflow-hidden p-8 text-center sm:p-14 md:p-20">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{ background: 'var(--hero-glow)' }}
            />
            <div className="relative z-10 mx-auto max-w-2xl">
              <p className="font-mono text-xs tracking-[0.2em] uppercase" style={{ color: 'var(--brand)' }}>
                06 · Start a conversation
              </p>
              <h2 className="display-lg mt-4 font-semibold text-foreground">
                Let’s build something{' '}
                <span className="font-editorial font-normal italic" style={{ color: 'var(--brand)' }}>
                  unforgettable.
                </span>
              </h2>
              <p className="mt-4 text-base text-muted-foreground sm:text-lg">
                Available for product design engineering, interactive launches, design systems, and ambitious collaborations.
              </p>

              <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                <a href={`mailto:${data.profile.email}`} className="inline-flex">
                  <MagneticButton size="lg" variant="primary">
                    <Mail className="h-4 w-4" aria-hidden="true" />
                    <span>{data.profile.email}</span>
                  </MagneticButton>
                </a>

                <MagneticButton size="lg" variant="glass" onClick={handleCopy}>
                  {copied ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
                  <span>{copied ? 'Copied' : 'Copy Email'}</span>
                </MagneticButton>
              </div>
            </div>
          </GlassCard>
        </div>
      </section>

      <footer className="border-t border-border px-4 py-10 sm:px-8">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-sm font-semibold text-foreground">{data.profile.name}</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Built with React, TypeScript, Tailwind v4, GSAP, Three.js &amp; shadcn/ui · Openly shareable architecture.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <ThemeOrbPicker compact />
            <button
              type="button"
              onClick={onOpenAdmin}
              className="press-feedback inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full border border-border bg-secondary/70 px-3.5 text-xs font-medium text-foreground hover:border-[var(--brand)]"
            >
              <Settings2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Admin Studio</span>
            </button>
          </div>
        </div>
      </footer>
    </>
  )
}
