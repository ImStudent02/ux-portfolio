import { useMemo, useRef, useState } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'
import { ArrowUpRight, Check, Copy, Mail, MapPin, Settings2 } from 'lucide-react'
import { GlassCard, MagneticButton, SectionHeader, SurpriseReveal, ThemeOrbPicker } from '@/components/ui/MotionPrimitives'
import { useSurprise } from '@/motion/SurpriseProvider'
import { prefersReducedMotion } from '@/motion/surpriseEngine'
import { usePortfolio } from '@/store/portfolioStore'
import { cn } from '@/lib/utils'

gsap.registerPlugin(ScrollTrigger, useGSAP)

// 1. SkillsSection — filterable matrix with animated proficiency bars & marquee ticker
export function SkillsSection() {
  const { data } = usePortfolio()
  const [category, setCategory] = useState('All')
  const gridRef = useRef<HTMLDivElement>(null)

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
      if (!bars?.length) return
      gsap.fromTo(
        bars,
        { scaleX: 0 },
        {
          scaleX: 1,
          duration: 0.75,
          ease: 'power3.out',
          stagger: 0.05,
          transformOrigin: 'left center',
          scrollTrigger: { trigger: gridRef.current, start: 'top 85%', once: true },
        },
      )
    },
    { scope: gridRef, dependencies: [category, data.skills.length] },
  )

  return (
    <section id="skills" className="relative px-4 py-20 sm:px-8 sm:py-28">
      <div className="mx-auto max-w-6xl">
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
                    : 'border-border bg-card/50 text-muted-foreground hover:text-foreground',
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

        {/* Smooth infinite capabilities marquee */}
        {data.skills.length > 0 && (
          <div className="mt-12 overflow-hidden rounded-full border border-border bg-card/40 py-3" aria-hidden="true">
            <div className="animate-marquee flex w-max gap-8 whitespace-nowrap px-4">
              {[...data.skills, ...data.skills].map((s, i) => (
                <span key={`${s.id}-${i}`} className="inline-flex items-center gap-3 font-mono text-xs uppercase tracking-widest text-muted-foreground">
                  <span className="h-1.5 w-1.5 rounded-full" style={{ background: 'var(--brand)' }} />
                  {s.name}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  )
}

// 2. ExperienceSection — editorial vertical timeline with scroll-scrubbed progress line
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
            start: 'top 78%',
            end: 'bottom 72%',
            scrub: 0.6,
          },
        },
      )
    },
    { scope: containerRef, dependencies: [data.experience.length] },
  )

  return (
    <section id="experience" className="relative px-4 py-20 sm:px-8 sm:py-28">
      <div className="mx-auto max-w-6xl">
        <SectionHeader
          index="04"
          eyebrow="Journey"
          title="Selected roles &"
          accent="impact."
          description="A timeline scrubbed directly to your scroll position via GSAP ScrollTrigger."
        />

        <div ref={containerRef} className="relative space-y-6 pl-8 sm:pl-12">
          {/* Background track + live scroll-scrubbed highlight beam */}
          <div aria-hidden="true" className="absolute top-2 bottom-2 left-3 w-px bg-border sm:left-4" />
          <div
            ref={lineRef}
            aria-hidden="true"
            className="absolute top-2 bottom-2 left-3 w-px sm:left-4"
            style={{ background: 'linear-gradient(180deg, var(--brand), var(--brand-2))' }}
          />

          {data.experience.map((item, idx) => (
            <SurpriseReveal key={item.id} delay={Math.min(idx * 0.06, 0.24)} className="relative">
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
                <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted-foreground sm:text-base">
                  {item.highlight}
                </p>

                <div className="mt-4 flex flex-wrap gap-1.5">
                  {item.tags.map((tag) => (
                    <span key={tag} className="rounded-full bg-secondary px-2.5 py-1 text-[11px] font-medium text-secondary-foreground">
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

// 3. AboutSection — editorial manifesto, values grid, and open-sharing philosophy
export function AboutSection() {
  const { data } = usePortfolio()

  return (
    <section id="about" className="relative px-4 py-20 sm:px-8 sm:py-28">
      <div className="mx-auto max-w-6xl">
        <SectionHeader
          index="05"
          eyebrow="About & Ethos"
          title="Built in the open,"
          accent="shared freely."
        />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <SurpriseReveal className="lg:col-span-7">
            <GlassCard className="flex h-full flex-col justify-between gap-8 p-7 sm:p-10">
              <div className="space-y-5">
                <p className="font-editorial text-2xl leading-snug italic text-foreground sm:text-3xl md:text-4xl">
                  “{data.profile.manifesto}”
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
          </SurpriseReveal>

          <SurpriseReveal delay={0.08} className="lg:col-span-5">
            <GlassCard className="flex h-full flex-col justify-between gap-6 p-7 sm:p-10">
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
          </SurpriseReveal>
        </div>
      </div>
    </section>
  )
}

// 4. ContactFooter — bold closing CTA with copy-email feedback + compact footer
export function ContactFooter({ onOpenAdmin }: { onOpenAdmin: () => void }) {
  const { data } = usePortfolio()
  const { notify, fireBurstAt } = useSurprise()
  const [copied, setCopied] = useState(false)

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
        <div className="mx-auto max-w-6xl">
          <SurpriseReveal>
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
          </SurpriseReveal>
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
