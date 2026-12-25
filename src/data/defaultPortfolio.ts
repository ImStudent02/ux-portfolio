import { DEFAULT_PLAYLIST } from '@/data/defaultPlaylist'
import type { PortfolioData } from '@/types/portfolio'

// Starter portfolio data shown on first visit.
// Everything here can be edited, reordered, exported, or reset inside the Admin Studio (#admin).
export const DEFAULT_PORTFOLIO: PortfolioData = {
  version: 1,
  updatedAt: '2026-12-24T17:00:00.000Z',
  profile: {
    name: 'Aarav Mehta',
    monogram: 'AM',
    role: 'Creative Technologist & UX Engineer',
    headlineTop: 'Interfaces that feel',
    headlineAccent: 'unexpectedly alive.',
    tagline:
      'I craft playful, high-craft digital products where design systems, physics-driven motion, and real-time 3D work together — and share the architecture openly.',
    availability: 'Open for select 2027 collaborations',
    location: 'Bengaluru, IN · Remote Worldwide',
    email: 'hello@aaravmehta.design',
    bio: 'I bridge visual design and production engineering. From micro-interactions that respond on pointer-down to scalable component platforms and WebGL hero stages, my goal is software that feels effortless, fast, and quietly surprising.',
    creatorImage: '/images/creator-studio.jpg',
    manifesto:
      'Great craft shouldn’t stay locked behind closed agency doors. Every system in this portfolio — the Admin Studio, the randomized Surprise Engine, the reusable motion primitives — is built clean so others can learn from it, remix it, and ship something better.',
    values: [
      'Respond on pointer-down, never lag behind intent',
      'Accessibility & 60fps are design features, not afterthoughts',
      'Share the systems openly so the whole craft moves forward',
      'Playfulness with restraint — delight never blocks clarity',
    ],
    metrics: [
      { id: 'm1', label: 'Shipped Systems', value: '28+' },
      { id: 'm2', label: 'Motion Budget', value: '60 fps' },
      { id: 'm3', label: 'A11y Target', value: 'WCAG AA' },
      { id: 'm4', label: 'Surprise Variants', value: '25+' },
    ],
    socials: [
      { id: 's1', label: 'GitHub', url: 'https://github.com' },
      { id: 's2', label: 'LinkedIn', url: 'https://linkedin.com' },
      { id: 's3', label: 'Dribbble', url: 'https://dribbble.com' },
      { id: 's4', label: 'X / Twitter', url: 'https://x.com' },
    ],
  },
  projects: [
    {
      id: 'proj-kinetic-os',
      title: 'Kinetik Design System',
      subtitle: 'Motion-first component library across web & native',
      category: 'Design Systems',
      year: '2026',
      role: 'Lead UX Engineer',
      featured: true,
      accentFrom: '#6366f1',
      accentTo: '#c084fc',
      coverImage: '/images/proj-kinetik.jpg',
      summary:
        'A unified 64-component library pairing optical typography tokens, translucent layers, and interruptible spring physics with zero layout shift.',
      problem:
        'Four product teams shipped inconsistent animations, mismatched focus styles, and heavy bundles that dropped frames on mid-range mobile devices.',
      approach:
        'Built shared design tokens, replaced fixed CSS keyframes with velocity-aware motion primitives, and added automated accessibility & bundle-budget gates in CI.',
      outcome:
        'Cut UI engineering time by 42%, boosted Lighthouse performance from 74 to 98, and made reduced-motion equivalents automatic across every surface.',
      tags: ['React', 'TypeScript', 'GSAP', 'Tailwind v4', 'WCAG AA'],
      metrics: [
        { label: 'Adoption', value: '4 teams' },
        { label: 'Dev Speed', value: '+42%' },
        { label: 'Lighthouse', value: '98/100' },
      ],
      liveUrl: 'https://example.com',
      repoUrl: 'https://github.com',
    },
    {
      id: 'proj-luma-spatial',
      title: 'Luma Audio Canvas',
      subtitle: 'Interactive 3D soundscape studio in the browser',
      category: 'Creative 3D',
      year: '2026',
      role: 'Design & WebGL Engineer',
      featured: true,
      accentFrom: '#0ea5e9',
      accentTo: '#6366f1',
      coverImage: '/images/proj-luma.jpg',
      summary:
        'Real-time WebGL spatial mixer where sound stems float as glass sculptures users drag, sculpt, and harmonize at 60fps.',
      problem:
        'Traditional DAW interfaces overwhelm casual creators with dense sliders and opaque menus.',
      approach:
        'Designed direct-manipulation 3D orbs with pointer capture, velocity momentum, and adaptive quality tiers that cap DPR on mobile GPUs.',
      outcome:
        'Featured in three interactive design showcases with 18K+ first-week sessions and a 4m 20s average exploration time.',
      tags: ['Three.js', 'WebGL', 'Spatial UX', 'Pointer Events'],
      metrics: [
        { label: 'Sessions', value: '18K+' },
        { label: 'Avg. Time', value: '4m 20s' },
        { label: 'Frame Rate', value: '60 fps' },
      ],
      liveUrl: 'https://example.com',
    },
    {
      id: 'proj-pulse-fintech',
      title: 'Pulse Ledger',
      subtitle: 'Calm analytics experience for independent founders',
      category: 'Product UX',
      year: '2025',
      role: 'Product Designer',
      featured: false,
      accentFrom: '#10b981',
      accentTo: '#84cc16',
      coverImage: '/images/proj-pulse.jpg',
      summary:
        'Reimagined cashflow forecasting around clarity, instant feedback, and keyboard-first workflows that turn spreadsheets into calm decisions.',
      problem:
        'Founders spent hours exporting CSVs and struggled to spot runway risks quickly on mobile.',
      approach:
        'Ran 14 usability sessions, simplified navigation from 9 views to 3 core lenses, and added responsive summary cards with animated delta transitions.',
      outcome:
        'Raised weekly active retention by 31% and reduced onboarding drop-off nearly in half.',
      tags: ['UX Research', 'Prototyping', 'Data Viz', 'Mobile UX'],
      metrics: [
        { label: 'Retention', value: '+31%' },
        { label: 'Drop-off', value: '-46%' },
        { label: 'Time to Insight', value: '12 sec' },
      ],
    },
    {
      id: 'proj-verso-editorial',
      title: 'Verso Reading Room',
      subtitle: 'Dynamic magazine engine with tactile page physics',
      category: 'Motion Craft',
      year: '2025',
      role: 'Frontend Architect',
      featured: false,
      accentFrom: '#ea580c',
      accentTo: '#f59e0b',
      coverImage: '/images/proj-verso.jpg',
      summary:
        'An editorial CMS and reader pairing Instrument Serif typography, live theme curtains, and scroll-choreographed visual essays.',
      problem:
        'Long-form web essays felt static and fatigued readers on high-contrast screens.',
      approach:
        'Created five curated paper/night themes with animated iris transitions, optical line-heights, and ScrollTrigger progress choreography.',
      outcome:
        'Increased article completion rate from 38% to 67% across desktop and mobile readers.',
      tags: ['GSAP ScrollTrigger', 'Typography', 'Theming', 'CMS'],
      metrics: [
        { label: 'Read Completion', value: '67%' },
        { label: 'Themes', value: '5 live' },
        { label: 'CLS Score', value: '0.00' },
      ],
    },
  ],
  playground: [
    {
      id: 'play-1',
      title: 'Hero Text Roulette',
      description: 'Randomizes the hero SplitText animation style (rise, blur, flip, pop, skew, wave) and replays it live.',
      tag: 'SplitText',
      actionType: 'shuffle-hero',
    },
    {
      id: 'play-2',
      title: 'Curtain Theme Shift',
      description: 'Cycles to the next award-winning palette using a non-repeating animated wipe from your cursor.',
      tag: 'Theme FX',
      actionType: 'theme-curtain',
    },
    {
      id: 'play-3',
      title: 'WebGL Shockwave',
      description: 'Sends a physical kinetic impulse straight through the Three.js sculpture in the hero stage.',
      tag: 'Three.js',
      actionType: 'shockwave-3d',
    },
    {
      id: 'play-4',
      title: 'Surprise Burst Rain',
      description: 'Fires a choreographed cascade of 5 random geometric click surprises across the viewport.',
      tag: 'Particles',
      actionType: 'burst-rain',
    },
    {
      id: 'play-5',
      title: 'Spring Tilt Pulse',
      description: 'Demonstrates critically damped vs. momentum overshoot spring settles directly on this card.',
      tag: 'Physics',
      actionType: 'tilt-orbit',
    },
    {
      id: 'play-6',
      title: 'Kinetic Scramble',
      description: 'Triggers a crisp transform + opacity micro-sequence without ever touching layout properties.',
      tag: '60 FPS',
      actionType: 'glitch-card',
    },
  ],
  skills: [
    { id: 'sk1', name: 'Interaction & Motion Design', category: 'Craft', level: 96, note: 'Springs, choreography, tactile feedback' },
    { id: 'sk2', name: 'React & TypeScript', category: 'Engineering', level: 95, note: 'Reusable architecture & strict typing' },
    { id: 'sk3', name: 'GSAP & ScrollTrigger', category: 'Motion', level: 94, note: 'Timelines, SplitText, 60fps transforms' },
    { id: 'sk4', name: 'Design Systems & Tokens', category: 'Craft', level: 93, note: 'Multi-theme CSS variables & Radix/Base UI' },
    { id: 'sk5', name: 'Three.js & WebGL', category: '3D', level: 84, note: 'Interactive shaders, lighting, performance' },
    { id: 'sk6', name: 'Accessibility (WCAG 2.2)', category: 'Quality', level: 92, note: 'Keyboard flows, contrast, reduced motion' },
    { id: 'sk7', name: 'Core Web Vitals & SEO', category: 'Quality', level: 90, note: 'Zero CLS, capped DPR, semantic markup' },
    { id: 'sk8', name: 'UX Research & Prototyping', category: 'Craft', level: 89, note: 'Interactive prototypes tested with users' },
  ],
  experience: [
    {
      id: 'exp1',
      period: '2025 — Present',
      role: 'Staff UX Engineer & Creative Technologist',
      company: 'Studio Northline',
      location: 'Bengaluru · Remote',
      highlight:
        'Leading the design engineering practice — shipping expressive web systems, 3D product showcases, and open-source motion primitives.',
      tags: ['Design Systems', 'Three.js', 'GSAP'],
    },
    {
      id: 'exp2',
      period: '2023 — 2025',
      role: 'Senior Product Designer & Frontend Engineer',
      company: 'Kinetik Labs',
      location: 'Remote',
      highlight:
        'Architected a multi-brand UI platform across 4 product squads, cutting release cycles by 40% while maintaining 95+ Lighthouse scores.',
      tags: ['React', 'TypeScript', 'WCAG AA'],
    },
    {
      id: 'exp3',
      period: '2021 — 2023',
      role: 'Interactive Developer',
      company: 'Paperplane Digital',
      location: 'Mumbai, IN',
      highlight:
        'Built editorial storytelling sites, interactive micro-sites, and fluid mobile experiences for cultural and technology clients.',
      tags: ['Motion Craft', 'CSS Architecture', 'Storytelling'],
    },
  ],
  music: DEFAULT_PLAYLIST,
  sections: [
    { id: 'hero', label: 'Hero Stage', visible: true },
    { id: 'work', label: 'Selected Work', visible: true },
    { id: 'playground', label: 'Surprise Lab', visible: true },
    { id: 'music', label: 'My Music', visible: true },
    { id: 'skills', label: 'Capabilities', visible: true },
    { id: 'experience', label: 'Journey', visible: true },
    { id: 'about', label: 'About & Ethos', visible: true },
    { id: 'contact', label: 'Contact CTA', visible: true },
  ],
  motion: {
    theme: 'obsidian',
    surpriseEnabled: true,
    intensity: 'balanced',
    clickSparks: true,
    scrollReveals: true,
    threeStage: true,
    animateThemeSwitch: true,
    equalizerEnabled: false,
  },
}
