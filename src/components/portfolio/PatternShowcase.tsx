import { useState, type ReactNode } from 'react'
import { Check, Code2, Copy, Eye, Layers, Sparkles } from 'lucide-react'
import { GlassCard, MagneticButton, SectionHeader } from '@/components/ui/MotionPrimitives'
import { getThemeMeta } from '@/data/themes'
import { useSurprise } from '@/motion/SurpriseProvider'
import { usePortfolio } from '@/store/portfolioStore'
import { cn } from '@/lib/utils'

interface PatternCardProps {
  title: string
  category: string
  tip: string
  code: string
  children: ReactNode
}

// Reusable creator-style educational card with live Preview <-> Code switcher + 1-click Copy.
function PatternCard({ title, category, tip, code, children }: PatternCardProps) {
  const { notify } = useSurprise()
  const [tab, setTab] = useState<'preview' | 'code'>('preview')
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      notify('Snippet copied!', title)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      notify('Copy unavailable')
    }
  }

  return (
    <GlassCard tilt={false} className="flex h-full flex-col overflow-hidden">
      {/* Header bar */}
      <div className="flex items-center justify-between gap-2 border-b border-border px-5 py-3.5">
        <div className="min-w-0">
          <p className="font-mono text-[10px] uppercase tracking-widest" style={{ color: 'var(--brand)' }}>
            {category}
          </p>
          <h3 className="truncate text-sm font-semibold text-foreground sm:text-base">{title}</h3>
        </div>

        <div className="flex shrink-0 items-center gap-1 rounded-full border border-border bg-background/60 p-0.5">
          <button
            type="button"
            onClick={() => setTab('preview')}
            aria-pressed={tab === 'preview'}
            className={cn(
              'inline-flex h-7 cursor-pointer items-center gap-1 rounded-full px-2.5 text-[11px] font-medium transition-colors',
              tab === 'preview' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground',
            )}
          >
            <Eye className="h-3 w-3" aria-hidden="true" />
            <span>UI</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('code')}
            aria-pressed={tab === 'code'}
            className={cn(
              'inline-flex h-7 cursor-pointer items-center gap-1 rounded-full px-2.5 text-[11px] font-medium transition-colors',
              tab === 'code' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground',
            )}
          >
            <Code2 className="h-3 w-3" aria-hidden="true" />
            <span>Code</span>
          </button>
        </div>
      </div>

      {/* Interactive stage or copyable snippet */}
      <div className="flex flex-1 flex-col justify-between p-5">
        {tab === 'preview' ? (
          <div className="flex min-h-44 items-center justify-center rounded-2xl border border-border/70 bg-background/50 p-5">
            {children}
          </div>
        ) : (
          <div className="relative flex min-h-44 flex-col rounded-2xl border border-border bg-black/55 p-4">
            <button
              type="button"
              onClick={handleCopy}
              aria-label={`Copy ${title} code`}
              className="absolute top-2.5 right-2.5 inline-flex h-7 cursor-pointer items-center gap-1 rounded-full bg-white/15 px-2.5 font-mono text-[10px] font-medium text-white hover:bg-white/25"
            >
              {copied ? <Check className="h-3 w-3" aria-hidden="true" /> : <Copy className="h-3 w-3" aria-hidden="true" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
            <pre className="overflow-x-auto pr-16 font-mono text-[11px] leading-relaxed text-slate-100">
              <code>{code}</code>
            </pre>
          </div>
        )}

        <p className="mt-4 text-xs leading-relaxed text-muted-foreground">{tip}</p>
      </div>
    </GlassCard>
  )
}

// Educational UI/UX Design + Code Breakdown Showcase
// Inspired by Instagram design-to-code creators: bite-sized live components with copyable code.
export function PatternShowcase() {
  const { data } = usePortfolio()
  const { notify } = useSurprise()
  const theme = getThemeMeta(data.motion.theme)

  // Demo 1: Glassmorphism Toggle Switch
  const [toggleOn, setToggleOn] = useState(true)

  // Demo 2: Dynamic Island Status Pill
  const islandStates = ['Idle', 'Playing Mix', 'Synced 100%', 'Ready!'] as const
  const [islandIdx, setIslandIdx] = useState(0)

  // Demo 3: Holographic Tilt Pass
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50 })

  // Demo 4: Before / After Contrast Comparison Slider
  const [split, setSplit] = useState(52)

  // Copy helper for live palette tokens
  const copyToken = async (label: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value)
      notify(`Copied ${label}`, value)
    } catch {
      notify(label, value)
    }
  }

  return (
    <section id="patterns" className="px-4 py-16 sm:px-8 sm:py-24">
      <div className="mx-auto max-w-6xl">
        <SectionHeader
          index="UI"
          eyebrow="Design × Code Library"
          title="Interactive examples,"
          accent="open to copy."
          description="Inspired by bite-sized UI/UX design-to-code creator breakdowns — play with each micro-component live, flip to Code, and copy straight into your project."
        />

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {/* 1. Glassmorphism Toggle */}
          <PatternCard
            title="Glass Toggle Switch"
            category="Micro-UI · CSS"
            tip="Use translucent backdrop-blur + bright top rim border and spring easing on the thumb."
            code={`<button role="switch" aria-checked={on}
  className="relative h-10 w-20 rounded-full
    border border-white/25 backdrop-blur-xl
    transition-colors">
  <span className={\`block h-8 w-8 rounded-full
    bg-white shadow transition-transform
    duration-300 \${on ? 'translate-x-10' : 'translate-x-1'}\`} />
</button>`}
          >
            <div className="flex flex-col items-center gap-3">
              <button
                type="button"
                role="switch"
                aria-checked={toggleOn}
                aria-label="Demo glass toggle"
                onClick={() => setToggleOn((v) => !v)}
                className="relative flex h-12 w-24 cursor-pointer items-center rounded-full border border-white/25 px-1 backdrop-blur-xl transition-all duration-300"
                style={{
                  background: toggleOn
                    ? `linear-gradient(135deg, ${theme.brand}, ${theme.brand2})`
                    : 'rgba(255,255,255,0.12)',
                  boxShadow: toggleOn ? `0 8px 24px -6px ${theme.brand}` : 'none',
                }}
              >
                <span
                  className={cn(
                    'h-9 w-9 rounded-full bg-white shadow-md transition-transform duration-300 ease-out',
                    toggleOn ? 'translate-x-12' : 'translate-x-0',
                  )}
                />
              </button>
              <span className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                {toggleOn ? 'Active · Glass On' : 'Muted · Tap to flip'}
              </span>
            </div>
          </PatternCard>

          {/* 2. Dynamic Island Morphing Pill */}
          <PatternCard
            title="Morphing Status Pill"
            category="Motion · Apple UX"
            tip="One container smoothly morphing width & content beats jarring toast pop-ups."
            code={`<button onClick={next}
  className="inline-flex items-center gap-2
    rounded-full bg-black px-5 py-2.5 text-white
    transition-all duration-300 active:scale-95">
  <span className="h-2.5 w-2.5 rounded-full
    bg-cyan-400 animate-pulse" />
  <span>{status}</span>
</button>`}
          >
            <button
              type="button"
              onClick={() => setIslandIdx((i) => (i + 1) % islandStates.length)}
              className="press-feedback inline-flex cursor-pointer items-center gap-2.5 rounded-full border border-white/15 bg-black px-5 py-3 text-xs font-medium text-white shadow-xl transition-all duration-300"
              style={{ minWidth: islandIdx === 0 ? 116 : islandIdx === 1 ? 168 : 154 }}
            >
              <span
                className="h-2.5 w-2.5 shrink-0 animate-pulse rounded-full"
                style={{ background: islandIdx % 2 === 0 ? theme.brand : theme.brand2 }}
                aria-hidden="true"
              />
              <span>{islandStates[islandIdx]}</span>
            </button>
          </PatternCard>

          {/* 3. Holographic Tilt Card */}
          <PatternCard
            title="Holo Tilt Pass"
            category="3D Feel · Pointer"
            tip="Combine small rotateX/rotateY angles with a moving radial highlight following the cursor."
            code={`const rx = (0.5 - py) * 14
const ry = (px - 0.5) * 16
style={{
  transform: \`perspective(600px)
    rotateX(\${rx}deg) rotateY(\${ry}deg)\`
}}`}
          >
            <div
              onPointerMove={(e) => {
                const r = e.currentTarget.getBoundingClientRect()
                const px = (e.clientX - r.left) / r.width
                const py = (e.clientY - r.top) / r.height
                setTilt({ rx: (0.5 - py) * 14, ry: (px - 0.5) * 16, gx: px * 100, gy: py * 100 })
              }}
              onPointerLeave={() => setTilt({ rx: 0, ry: 0, gx: 50, gy: 50 })}
              className="relative flex h-32 w-full max-w-60 items-end overflow-hidden rounded-2xl border border-white/25 p-4 text-white shadow-lg transition-transform duration-150 ease-out"
              style={{
                background: `linear-gradient(135deg, ${theme.brand} 0%, ${theme.brand2} 100%)`,
                transform: `perspective(600px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
              }}
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(255,255,255,0.45), transparent 55%)`,
                }}
              />
              <div className="relative z-10">
                <p className="font-mono text-[10px] uppercase tracking-widest text-white/85">Creator Pass</p>
                <p className="text-sm font-semibold">{data.profile.name}</p>
              </div>
            </div>
          </PatternCard>

          {/* 4. Before vs. After Contrast Slider */}
          <PatternCard
            title="Bad vs. Good Contrast"
            category="UX Lesson · WCAG"
            tip="Drag the slider: always check foreground/background contrast (>= 4.5:1) so text never fights imagery."
            code={`/* ❌ Weak: #6b7280 on #4c1d95 (~2.1:1) */
/* ✅ Strong: #f8fafc on #07090e (~18:1) */
.hero-title {
  color: var(--foreground);
  text-shadow: 0 2px 24px var(--background);
}`}
          >
            <div className="w-full space-y-3">
              <div className="relative h-24 w-full overflow-hidden rounded-xl border border-border">
                {/* Good high-contrast side */}
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#07090e] p-3 text-center">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-[#7dd3fc]">After · WCAG AA</span>
                  <span className="mt-1 text-base font-semibold text-white">Crystal Clear</span>
                </div>
                {/* Bad low-contrast overlay clipped by slider */}
                <div
                  className="absolute inset-0 flex flex-col items-center justify-center bg-[#5b4b8a] p-3 text-center"
                  style={{ clipPath: `inset(0 ${100 - split}% 0 0)` }}
                >
                  <span className="font-mono text-[10px] uppercase tracking-wider text-[#8e7cc3]">Before · Weak</span>
                  <span className="mt-1 text-base font-semibold text-[#9a8cc9]">Hard to read</span>
                </div>
                {/* Divider line */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 w-0.5 bg-white shadow"
                  style={{ left: `${split}%` }}
                />
              </div>
              <input
                type="range"
                min={10}
                max={90}
                value={split}
                onChange={(e) => setSplit(Number(e.target.value))}
                aria-label="Compare weak vs high contrast UI"
                className="w-full accent-[var(--brand)]"
              />
            </div>
          </PatternCard>

          {/* 5. Magnetic Press Button */}
          <PatternCard
            title="Magnetic Tactile Button"
            category="Interaction · GSAP"
            tip="Instant scale feedback on pointer-down + gentle cursor pull makes CTAs feel physical."
            code={`/* Instant press feedback */
.btn:active {
  transform: scale(0.965);
  transition: transform 110ms ease-out;
}`}
          >
            <div className="flex flex-col items-center gap-3">
              <MagneticButton
                size="md"
                variant="primary"
                onClick={() => notify('Tactile click!', 'Respond on pointer-down')}
              >
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                <span>Hover &amp; Press</span>
              </MagneticButton>
              <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                Move cursor nearby
              </span>
            </div>
          </PatternCard>

          {/* 6. Live Theme Token Swatches */}
          <PatternCard
            title="Live Token Palette"
            category="Design Tokens · Tap"
            tip="Tap any swatch to copy the exact hex color from the active theme — works with Prism too!"
            code={`:root[data-theme="${theme.id}"] {
  --background: ${theme.bg};
  --foreground: ${theme.fg};
  --brand: ${theme.brand};
  --brand-2: ${theme.brand2};
}`}
          >
            <div className="grid w-full grid-cols-2 gap-2.5">
              {[
                { label: 'Canvas', value: theme.bg },
                { label: 'Ink', value: theme.fg },
                { label: 'Brand', value: theme.brand },
                { label: 'Accent', value: theme.brand2 },
              ].map((sw) => (
                <button
                  key={sw.label}
                  type="button"
                  onClick={() => copyToken(sw.label, sw.value)}
                  className="press-feedback flex cursor-pointer items-center gap-2.5 rounded-xl border border-border bg-card/70 p-2.5 text-left hover:border-[var(--brand)]"
                >
                  <span
                    className="h-7 w-7 shrink-0 rounded-lg border border-white/20 shadow-inner"
                    style={{ background: sw.value }}
                    aria-hidden="true"
                  />
                  <span className="min-w-0">
                    <span className="block text-[11px] font-semibold text-foreground">{sw.label}</span>
                    <span className="block truncate font-mono text-[10px] text-muted-foreground">{sw.value}</span>
                  </span>
                </button>
              ))}
            </div>
          </PatternCard>
        </div>

        <div className="mt-8 flex items-center justify-center gap-2 font-mono text-xs text-muted-foreground">
          <Layers className="h-3.5 w-3.5" style={{ color: 'var(--brand)' }} aria-hidden="true" />
          <span>Inspired by clean UI/UX design-to-code creator carousels · Built &amp; shared openly</span>
        </div>
      </div>
    </section>
  )
}
