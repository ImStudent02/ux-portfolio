import { useState } from 'react'
import { Menu, Palette, Settings2, Sparkles, X } from 'lucide-react'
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
  { name: 'about', label: 'About', hint: 'Story & skills' },
  { name: 'contact', label: 'Contact', hint: 'Say hello' },
]

// Floating Apple-style translucent glass navigation pill for multi-page exploration.
// Switching tabs triggers a randomized dual-gradient curtain wipe.
export function Navbar({ activeRoute, onNavigate }: NavbarProps) {
  const { data, updateMotion } = usePortfolio()
  const { cycleThemeAnimated, notify } = useSurprise()
  const [menuOpen, setMenuOpen] = useState(false)

  const activeTheme = getThemeMeta(data.motion.theme)

  const toggleSurprise = () => {
    const next = !data.motion.surpriseEnabled
    updateMotion({ surpriseEnabled: next })
    notify(next ? 'Surprise Engine ON' : 'Surprise Engine paused')
  }

  const handleNav = (name: RouteName, e: React.MouseEvent<HTMLButtonElement>) => {
    setMenuOpen(false)
    onNavigate({ name }, { x: e.clientX, y: e.clientY })
  }

  const isSelected = (name: RouteName) =>
    activeRoute === name || (name === 'work' && activeRoute === 'case-study')

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-6 sm:pt-4">
      <div className="glass-surface pointer-events-auto mx-auto flex max-w-6xl items-center justify-between gap-2 rounded-full px-3 py-2 sm:px-4">
        {/* Brand monogram linking to Home */}
        <button
          type="button"
          onClick={(e) => handleNav('home', e)}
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
          <span className="hidden sm:inline">{data.profile.name}</span>
        </button>

        {/* Desktop multi-page navigation tabs */}
        <nav aria-label="Main navigation" className="hidden items-center gap-1 lg:flex">
          {NAV_ITEMS.map((item) => {
            const active = isSelected(item.name)
            return (
              <button
                key={item.name}
                type="button"
                onClick={(e) => handleNav(item.name, e)}
                aria-current={active ? 'page' : undefined}
                title={item.hint}
                className={cn(
                  'press-feedback cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-medium transition-all',
                  active
                    ? 'bg-primary text-primary-foreground shadow-sm'
                    : 'text-muted-foreground hover:bg-secondary/80 hover:text-foreground',
                )}
              >
                {item.label}
              </button>
            )
          })}
        </nav>

        {/* Action controls */}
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
            onClick={(e) => handleNav('admin', e)}
            className="press-feedback inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-primary px-3.5 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90"
            aria-label="Open Admin Studio"
          >
            <Settings2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Admin</span>
          </button>

          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-expanded={menuOpen}
            aria-controls="mobile-nav-drawer"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="press-feedback inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-border text-foreground lg:hidden"
          >
            {menuOpen ? <X className="h-4 w-4" aria-hidden="true" /> : <Menu className="h-4 w-4" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {/* Responsive mobile drawer */}
      {menuOpen && (
        <nav
          id="mobile-nav-drawer"
          aria-label="Mobile navigation"
          className="glass-surface pointer-events-auto animate-in fade-in slide-in-from-top-2 mx-auto mt-2 max-w-6xl rounded-3xl p-3 duration-200 lg:hidden"
        >
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
            {NAV_ITEMS.map((item) => {
              const active = isSelected(item.name)
              return (
                <button
                  key={item.name}
                  type="button"
                  onClick={(e) => handleNav(item.name, e)}
                  className={cn(
                    'flex min-h-11 cursor-pointer flex-col items-start justify-center rounded-2xl px-4 text-left transition-colors',
                    active ? 'bg-primary text-primary-foreground' : 'text-foreground hover:bg-secondary',
                  )}
                >
                  <span className="text-sm font-medium">{item.label}</span>
                  <span className={cn('text-[10px]', active ? 'text-primary-foreground/75' : 'text-muted-foreground')}>
                    {item.hint}
                  </span>
                </button>
              )
            })}
          </div>
        </nav>
      )}
    </header>
  )
}
