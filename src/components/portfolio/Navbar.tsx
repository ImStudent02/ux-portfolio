import { Palette, Settings2, Sparkles } from 'lucide-react'
import { getThemeMeta } from '@/data/themes'
import { useSurprise } from '@/motion/SurpriseProvider'
import type { RouteName } from '@/router/useHashRoute'
import { usePortfolio } from '@/store/portfolioStore'
import { cn } from '@/lib/utils'

interface NavbarProps {
  activeRoute: RouteName
  onNavigate: (route: { name: RouteName }, origin?: { x: number; y: number }) => void
}

const NAV_ITEMS: { name: RouteName; label: string; hint: string }[] = [
  { name: 'home', label: 'Home', hint: 'Welcome stage' },
  { name: 'work', label: 'Work', hint: 'Case studies' },
  { name: 'lab', label: 'Surprise Lab', hint: 'Interactive arcade' },
  { name: 'music', label: 'Music', hint: 'My Music room' },
  { name: 'about', label: 'About', hint: 'Story & skills' },
  { name: 'contact', label: 'Contact', hint: 'Say hello' },
]

// Floating Apple-style translucent glass top bar.
// On mobile (< md), primary navigation moves to MobileTabDock for effortless thumb reach,
// keeping this top bar uncluttered and native-feeling.
export function Navbar({ activeRoute, onNavigate }: NavbarProps) {
  const { data, updateMotion } = usePortfolio()
  const { cycleThemeAnimated, notify } = useSurprise()

  const activeTheme = getThemeMeta(data.motion.theme)

  const toggleSurprise = () => {
    const next = !data.motion.surpriseEnabled
    updateMotion({ surpriseEnabled: next })
    notify(next ? 'Surprise Engine ON' : 'Surprise Engine paused')
  }

  const isSelected = (name: RouteName) =>
    activeRoute === name || (name === 'work' && activeRoute === 'case-study')

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-6 sm:pt-4">
      <div className="glass-surface liquid-rim pointer-events-auto mx-auto flex max-w-6xl items-center justify-between gap-2 rounded-full bg-background/88 px-3 py-2 sm:px-4">
        {/* Brand monogram */}
        <button
          type="button"
          onClick={(e) => onNavigate({ name: 'home' }, { x: e.clientX, y: e.clientY })}
          className="press-feedback flex cursor-pointer items-center gap-2.5 rounded-full pr-2 text-sm font-semibold tracking-tight text-foreground"
          aria-label={`${data.profile.name} — Home`}
        >
          <span
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-mono text-xs font-semibold text-white shadow-sm"
            style={{
              background: `linear-gradient(135deg, ${activeTheme.brand}, ${activeTheme.brand2})`,
            }}
            aria-hidden="true"
          >
            {data.profile.monogram}
          </span>
          <span className="truncate max-w-32 sm:max-w-none">{data.profile.name}</span>
        </button>

        {/* Tablet & Desktop navigation tabs */}
        <nav aria-label="Main navigation" className="hidden items-center gap-1 md:flex">
          {NAV_ITEMS.map((item) => {
            const active = isSelected(item.name)
            return (
              <button
                key={item.name}
                type="button"
                onClick={(e) => onNavigate({ name: item.name }, { x: e.clientX, y: e.clientY })}
                aria-current={active ? 'page' : undefined}
                title={item.hint}
                className={cn(
                  'press-feedback cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all',
                  active
                    ? 'pill-gradient-active'
                    : 'text-muted-foreground hover:bg-secondary/80 hover:text-foreground',
                )}
              >
                {item.label}
              </button>
            )
          })}
        </nav>

        {/* Quick controls */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={toggleSurprise}
            aria-pressed={data.motion.surpriseEnabled}
            aria-label={data.motion.surpriseEnabled ? 'Pause surprise animations' : 'Enable surprise animations'}
            title={data.motion.surpriseEnabled ? 'Surprise Mode ON' : 'Surprise Mode PAUSED'}
            className={cn(
              'press-feedback inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border transition-colors',
              data.motion.surpriseEnabled
                ? 'border-[var(--brand)] bg-secondary text-foreground'
                : 'border-border bg-transparent text-muted-foreground hover:text-foreground',
            )}
          >
            <Sparkles
              className="h-4 w-4"
              style={{ color: data.motion.surpriseEnabled ? 'var(--brand)' : undefined }}
              aria-hidden="true"
            />
          </button>

          <button
            type="button"
            onClick={(e) => cycleThemeAnimated({ x: e.clientX, y: e.clientY })}
            aria-label={`Cycle color theme (current: ${activeTheme.name})`}
            title={`Theme: ${activeTheme.name} (click for animated switch)`}
            className="press-feedback inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-border bg-secondary/70 px-3 text-xs font-medium text-foreground transition-colors hover:border-[var(--brand)]"
          >
            <Palette className="h-3.5 w-3.5" style={{ color: 'var(--brand)' }} aria-hidden="true" />
            <span className="hidden sm:inline">{activeTheme.name}</span>
          </button>

          <button
            type="button"
            onClick={(e) => onNavigate({ name: 'admin' }, { x: e.clientX, y: e.clientY })}
            className="press-feedback badge-shimmer inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-primary px-3 text-xs font-semibold text-primary-foreground shadow-sm transition-all hover:brightness-110 sm:px-3.5"
            aria-label="Open Admin Studio"
          >
            <Settings2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Admin</span>
          </button>
        </div>
      </div>
    </header>
  )
}
