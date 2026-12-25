import { Compass, FolderKanban, Home, Mail, Music2, Sparkles } from 'lucide-react'
import type { RouteName } from '@/router/useHashRoute'
import { cn } from '@/lib/utils'

interface MobileTabDockProps {
  activeRoute: RouteName
  onNavigate: (route: { name: RouteName }, origin?: { x: number; y: number }) => void
}

const MOBILE_TABS: { name: RouteName; label: string; icon: typeof Home }[] = [
  { name: 'home', label: 'Home', icon: Home },
  { name: 'work', label: 'Work', icon: FolderKanban },
  { name: 'lab', label: 'Lab', icon: Sparkles },
  { name: 'music', label: 'Music', icon: Music2 },
  { name: 'about', label: 'About', icon: Compass },
  { name: 'contact', label: 'Hi', icon: Mail },
]

// Native-feeling iOS-style floating Bottom Tab Dock for mobile screens (< 768px).
// Keeps every room inside effortless thumb reach instead of shrinking a desktop header.
export function MobileTabDock({ activeRoute, onNavigate }: MobileTabDockProps) {
  const isSelected = (name: RouteName) =>
    activeRoute === name || (name === 'work' && activeRoute === 'case-study')

  return (
    <nav
      aria-label="Mobile bottom navigation"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-50 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:hidden"
    >
      <div className="glass-surface liquid-rim pointer-events-auto mx-auto grid max-w-md grid-cols-6 gap-1 rounded-3xl bg-background/90 p-1.5 shadow-2xl">
        {MOBILE_TABS.map((tab) => {
          const Icon = tab.icon
          const active = isSelected(tab.name)
          return (
            <button
              key={tab.name}
              type="button"
              onClick={(e) => onNavigate({ name: tab.name }, { x: e.clientX, y: e.clientY })}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'press-feedback relative flex min-h-12 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-2xl transition-all',
                active
                  ? 'pill-gradient-active'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <Icon className="h-4.5 w-4.5" aria-hidden="true" />
              <span className="text-[10px] font-medium tracking-wide">{tab.label}</span>
            </button>
          )
        })}
      </div>
    </nav>
  )
}
