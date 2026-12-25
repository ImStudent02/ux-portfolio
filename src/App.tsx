import { lazy, Suspense, useCallback, useEffect, useRef } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { Navbar } from '@/components/portfolio/Navbar'
import { MobileTabDock } from '@/components/portfolio/MobileTabDock'
import { LiquidGlassDefs } from '@/components/ui/LiquidGlassDefs'
import { VectorBackdrop } from '@/components/ui/VectorBackdrop'
import { GameHudChrome } from '@/components/ui/GameHudChrome'
import {
  AboutSection,
  ContactFooter,
  ExperienceSection,
  SkillsSection,
} from '@/components/portfolio/SkillsExperienceSection'
import { ScrollChrome } from '@/components/ui/ScrollChrome'
import { SurpriseProvider, useSurprise } from '@/motion/SurpriseProvider'
import { prefersReducedMotion, pickNonRepeating, VIEW_TRANSITIONS } from '@/motion/surpriseEngine'
import { HomePage } from '@/pages/HomePage'
import { useHashRoute, type RouteName } from '@/router/useHashRoute'
import { PortfolioProvider, usePortfolio } from '@/store/portfolioStore'
import type { ProjectItem } from '@/types/portfolio'

gsap.registerPlugin(ScrollTrigger)

// Code-split secondary routes so initial #/ landing bundle stays lean & fast (low TBT)
const WorkPage = lazy(() =>
  import('@/pages/WorkPage').then((m) => ({ default: m.WorkPage })),
)
const CaseStudyPage = lazy(() =>
  import('@/pages/CaseStudyPage').then((m) => ({ default: m.CaseStudyPage })),
)
const ContactPage = lazy(() =>
  import('@/pages/ContactPage').then((m) => ({ default: m.ContactPage })),
)
const AdminAuthGate = lazy(() =>
  import('@/components/admin/AdminAuthGate').then((m) => ({ default: m.AdminAuthGate })),
)
const AdminStudio = lazy(() =>
  import('@/components/admin/AdminStudio').then((m) => ({ default: m.AdminStudio })),
)
const SurpriseLabPage = lazy(() =>
  import('@/pages/SurpriseLabPage').then((m) => ({ default: m.SurpriseLabPage })),
)
const MusicPage = lazy(() =>
  import('@/pages/MusicPage').then((m) => ({ default: m.MusicPage })),
)

const ROUTE_LABELS: Record<RouteName, string> = {
  home: 'Home',
  work: 'Exhibition Hall',
  'case-study': 'Case Study',
  lab: 'Surprise Lab',
  music: 'Sound Room',
  about: 'About & Craft',
  contact: 'Contact',
  admin: 'Admin Studio',
}

// Multi-page shell with randomized curtain wipes & GSAP entrances per route
function PortfolioShell() {
  const { data } = usePortfolio()
  const { triggerPageCurtain } = useSurprise()
  const { route, navigate } = useHashRoute()
  const stageRef = useRef<HTMLDivElement>(null)
  const hasMountedRef = useRef(false)

  // Skip entrance animation on first paint (instant sharp SI/LCP); animate only subsequent navigations
  // using compositor-only transform + opacity (no full-page filter: blur repaints!).
  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true
      return
    }
    const el = stageRef.current
    if (!el || prefersReducedMotion()) return
    const variant = pickNonRepeating('view', VIEW_TRANSITIONS)
    const from: gsap.TweenVars =
      variant === 'focus-pull'
        ? { opacity: 0.35, scale: 1.012 }
        : variant === 'depth-push'
          ? { opacity: 0.25, scale: 0.985 }
          : variant === 'micro-lift'
            ? { opacity: 0.25, y: 14 }
            : variant === 'perspective-settle'
              ? { opacity: 0.3, y: 14, rotationX: -2.5, transformPerspective: 1000 }
              : { opacity: 0.3 }

    gsap.fromTo(el, from, {
      opacity: 1,
      y: 0,
      scale: 1,
      rotationX: 0,
      duration: 0.38,
      ease: 'expo.out',
      clearProps: 'transform',
      onComplete: () => ScrollTrigger.refresh(),
    })
  }, [route.raw])

  // Navigate with a context-aware GPU-composited SVG choreography tailored to what you clicked
  const goTo = useCallback(
    (next: { name: RouteName; projectId?: string }, origin?: { x: number; y: number }, accent?: string) => {
      if (next.name === route.name && next.projectId === route.projectId) return
      const routeAccent =
        accent ??
        (next.name === 'music'
          ? '#ec4899'
          : next.name === 'lab'
            ? '#ff5ea8'
            : next.name === 'work'
              ? '#38bdf8'
              : next.name === 'about'
                ? '#34d399'
                : next.name === 'contact'
                  ? '#fb923c'
                  : undefined)
      triggerPageCurtain(
        ROUTE_LABELS[next.name],
        () => navigate(next),
        routeAccent,
        origin,
        next.name === 'music' ? 'vinyl-soundwave' : undefined,
        next.name,
      )
    },
    [navigate, route.name, route.projectId, triggerPageCurtain],
  )

  const openProject = useCallback(
    (project: ProjectItem, origin?: { x: number; y: number }) => {
      goTo({ name: 'case-study', projectId: project.id }, origin, project.accentFrom)
    },
    [goTo],
  )

  const activeProject =
    route.name === 'case-study'
      ? data.projects.find((p) => p.id === route.projectId) ?? data.projects[0] ?? null
      : null

  const PageFallback = (
    <div className="flex min-h-[60vh] items-center justify-center pt-24 text-sm text-muted-foreground">
      Loading room…
    </div>
  )

  return (
    <div className="relative min-h-screen bg-background text-foreground">
      <LiquidGlassDefs />
      <VectorBackdrop />
      {/* Ultra-subtle tactile film grain for gallery-grade material depth */}
      <div
        aria-hidden="true"
        className="surface-grain pointer-events-none fixed inset-0 z-[5] opacity-[0.032]"
      />
      <GameHudChrome route={route.name} />
      {/* Keyboard skip link for WCAG 2.2 compliance */}
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      {route.name === 'admin' ? (
        <main id="main-content" ref={stageRef} className="relative z-10">
          <Suspense fallback={PageFallback}>
            <AdminAuthGate onBackHome={() => goTo({ name: 'home' })}>
              {({ email, onLogout }) => (
                <AdminStudio onClose={() => goTo({ name: 'home' })} adminEmail={email} onLogout={onLogout} />
              )}
            </AdminAuthGate>
          </Suspense>
        </main>
      ) : (
        <>
          <ScrollChrome routeKey={route.raw} />
          <Navbar activeRoute={route.name} onNavigate={(r, o) => goTo(r, o)} />

          <main id="main-content" ref={stageRef} className="relative z-10 pb-24 md:pb-0">
            {route.name === 'home' && (
              <>
                <HomePage onNavigate={(r, o) => goTo(r, o)} onOpenProject={openProject} />
                <ContactFooter onOpenAdmin={() => goTo({ name: 'admin' })} />
              </>
            )}

            {route.name === 'work' && (
              <Suspense fallback={PageFallback}>
                <WorkPage onOpenProject={openProject} onOpenAdmin={() => goTo({ name: 'admin' })} />
                <ContactFooter onOpenAdmin={() => goTo({ name: 'admin' })} />
              </Suspense>
            )}

            {route.name === 'case-study' && activeProject && (
              <Suspense fallback={PageFallback}>
                <CaseStudyPage
                  project={activeProject}
                  projects={data.projects}
                  onBack={(o) => goTo({ name: 'work' }, o)}
                  onOpenProject={openProject}
                />
                <ContactFooter onOpenAdmin={() => goTo({ name: 'admin' })} />
              </Suspense>
            )}

            {route.name === 'lab' && (
              <Suspense fallback={PageFallback}>
                <SurpriseLabPage />
                <ContactFooter onOpenAdmin={() => goTo({ name: 'admin' })} />
              </Suspense>
            )}

            {route.name === 'music' && (
              <Suspense fallback={PageFallback}>
                <MusicPage
                  onBackHome={(o) => goTo({ name: 'home' }, o)}
                  onOpenAdmin={(o) => goTo({ name: 'admin' }, o)}
                />
                <ContactFooter onOpenAdmin={() => goTo({ name: 'admin' })} />
              </Suspense>
            )}

            {route.name === 'about' && (
              <div className="pt-16 sm:pt-20">
                <AboutSection />
                <SkillsSection />
                <ExperienceSection />
                <ContactFooter onOpenAdmin={() => goTo({ name: 'admin' })} />
              </div>
            )}

            {route.name === 'contact' && (
              <Suspense fallback={PageFallback}>
                <ContactPage onOpenAdmin={() => goTo({ name: 'admin' })} />
              </Suspense>
            )}
          </main>

          <MobileTabDock activeRoute={route.name} onNavigate={(r, o) => goTo(r, o)} />
        </>
      )}
    </div>
  )
}

export default function App() {
  return (
    <PortfolioProvider>
      <SurpriseProvider>
        <PortfolioShell />
      </SurpriseProvider>
    </PortfolioProvider>
  )
}
