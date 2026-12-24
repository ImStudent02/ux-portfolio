import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { CaseStudyModal } from '@/components/portfolio/CaseStudyModal'
import { HeroSection } from '@/components/portfolio/HeroSection'
import { Navbar } from '@/components/portfolio/Navbar'
import { PlaygroundSection } from '@/components/portfolio/PlaygroundSection'
import {
  AboutSection,
  ContactFooter,
  ExperienceSection,
  SkillsSection,
} from '@/components/portfolio/SkillsExperienceSection'
import { WorkSection } from '@/components/portfolio/WorkSection'
import { ScrollChrome } from '@/components/ui/ScrollChrome'
import { SurpriseProvider } from '@/motion/SurpriseProvider'
import { prefersReducedMotion, pickNonRepeating, VIEW_TRANSITIONS } from '@/motion/surpriseEngine'
import { PortfolioProvider, usePortfolio } from '@/store/portfolioStore'
import type { ProjectItem, SectionId } from '@/types/portfolio'

// Code-split the Admin Studio so public visitors never download editor code
const AdminStudio = lazy(() =>
  import('@/components/admin/AdminStudio').then((m) => ({ default: m.AdminStudio })),
)

gsap.registerPlugin(ScrollTrigger)

// Inner app router: switches cleanly between the Live Portfolio and Admin Studio (#admin)
// with randomized smooth transitions and dynamic section ordering.
function PortfolioShell() {
  const { data } = usePortfolio()
  const [view, setView] = useState<'site' | 'admin'>(() =>
    typeof window !== 'undefined' && window.location.hash === '#admin' ? 'admin' : 'site',
  )
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(null)
  const stageRef = useRef<HTMLDivElement>(null)

  // Keep hash URL synced so users can bookmark or share #admin directly
  useEffect(() => {
    const onHash = () => {
      setView(window.location.hash === '#admin' ? 'admin' : 'site')
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  // Animate view transitions between Live Site and Admin Studio
  useEffect(() => {
    const el = stageRef.current
    if (!el || prefersReducedMotion()) return
    const variant = pickNonRepeating('view', VIEW_TRANSITIONS)
    const from: gsap.TweenVars =
      variant === 'depth-scale'
        ? { opacity: 0, scale: 0.96 }
        : variant === 'curtain-left'
          ? { opacity: 0, x: 36 }
          : variant === 'curtain-up'
            ? { opacity: 0, y: 28 }
            : { opacity: 0, y: 18 }

    gsap.fromTo(el, from, {
      opacity: 1,
      x: 0,
      y: 0,
      scale: 1,
      duration: 0.45,
      ease: 'power3.out',
      clearProps: 'transform',
      onComplete: () => ScrollTrigger.refresh(),
    })
  }, [view])

  // Refresh ScrollTrigger positions whenever section layout changes from Admin Studio
  useEffect(() => {
    if (view !== 'site') return
    const id = window.setTimeout(() => ScrollTrigger.refresh(), 120)
    return () => window.clearTimeout(id)
  }, [data.sections, view])

  const openAdmin = useCallback(() => {
    setSelectedProject(null)
    window.location.hash = 'admin'
    setView('admin')
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [])

  const closeAdmin = useCallback(() => {
    window.history.pushState('', document.title, window.location.pathname + window.location.search)
    setView('site')
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [])

  const renderSection = (id: SectionId) => {
    switch (id) {
      case 'hero':
        return <HeroSection key={id} onOpenAdmin={openAdmin} />
      case 'work':
        return <WorkSection key={id} onSelectProject={setSelectedProject} onOpenAdmin={openAdmin} />
      case 'playground':
        return <PlaygroundSection key={id} />
      case 'skills':
        return <SkillsSection key={id} />
      case 'experience':
        return <ExperienceSection key={id} />
      case 'about':
        return <AboutSection key={id} />
      case 'contact':
        return <ContactFooter key={id} onOpenAdmin={openAdmin} />
    }
  }

  return (
    <div ref={stageRef} className="min-h-screen bg-background text-foreground">
      {/* Keyboard skip link for WCAG 2.2 compliance */}
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      {view === 'admin' ? (
        <main id="main-content">
          <Suspense
            fallback={
              <div className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">
                Loading Admin Studio…
              </div>
            }
          >
            <AdminStudio onClose={closeAdmin} />
          </Suspense>
        </main>
      ) : (
        <>
          <ScrollChrome />
          <Navbar onOpenAdmin={openAdmin} />
          <main id="main-content">
            {data.sections.filter((s) => s.visible).map((s) => renderSection(s.id))}
          </main>
          <CaseStudyModal
            project={selectedProject}
            projects={data.projects}
            onClose={() => setSelectedProject(null)}
            onSelect={setSelectedProject}
          />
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
