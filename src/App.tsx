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
import { WorkPage } from '@/pages/WorkPage'
import { CaseStudyPage } from '@/pages/CaseStudyPage'
import { ContactPage } from '@/pages/ContactPage'
import { useHashRoute, type RouteName } from '@/router/useHashRoute'
import { PortfolioProvider, usePortfolio } from '@/store/portfolioStore'
import type { ProjectItem } from '@/types/portfolio'

gsap.registerPlugin(ScrollTrigger)

// Code-split heavier pages so initial landing loads fast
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

  // Animate each page arrival with a subtle optical focus/depth entrance (no slideshow swipes)
  useEffect(() => {
    const el = stageRef.current
    if (!el || prefersReducedMotion()) return
    const variant = pickNonRepeating('view', VIEW_TRANSITIONS)
    const from: gsap.TweenVars =
      variant === 'focus-pull'
        ? { opacity: 0.2, filter: 'blur(8px)', scale: 1.012 }
        : variant === 'depth-push'
          ? { opacity: 0.15, scale: 0.985 }
          : variant === 'micro-lift'
            ? { opacity: 0.15, y: 14 }
            : variant === 'perspective-settle'
              ? { opacity: 0.2, y: 14, rotationX: -2.5, transformPerspective: 1000 }
              : { opacity: 0.2 }

    gsap.fromTo(el, from, {
      opacity: 1,
      y: 0,
      scale: 1,
      rotationX: 0,
      filter: 'blur(0px)',
      duration: 0.42,
      ease: 'expo.out',
      clearProps: 'transform,filter',
      onComplete: () => ScrollTrigger.refresh(),
    })
  }, [route.raw])

  // Navigate with a cinematic SVG warp (uses exclusive vinyl-soundwave animation for #/music!)
  const goTo = useCallback(
    (next: { name: RouteName; projectId?: string }, origin?: { x: number; y: number }, accent?: string) => {
      if (next.name === route.name && next.projectId === route.projectId) return
      const isMusic = next.name === 'music'
      triggerPageCurtain(
        ROUTE_LABELS[next.name],
        () => navigate(next),
        isMusic ? '#ec4899' : accent,
        origin,
        isMusic ? 'vinyl-soundwave' : undefined,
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
              <>
                <WorkPage onOpenProject={openProject} onOpenAdmin={() => goTo({ name: 'admin' })} />
                <ContactFooter onOpenAdmin={() => goTo({ name: 'admin' })} />
              </>
            )}

            {route.name === 'case-study' && activeProject && (
              <>
                <CaseStudyPage
                  project={activeProject}
                  projects={data.projects}
                  onBack={(o) => goTo({ name: 'work' }, o)}
                  onOpenProject={openProject}
                />
                <ContactFooter onOpenAdmin={() => goTo({ name: 'admin' })} />
              </>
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

            {route.name === 'contact' && <ContactPage onOpenAdmin={() => goTo({ name: 'admin' })} />}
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
