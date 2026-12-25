// Central typed schema for the entire dynamically scalable portfolio.
// Every section, project, theme, and motion setting is driven by these types.

export type ThemeId = 'obsidian' | 'porcelain' | 'cobalt' | 'terracotta' | 'emerald' | 'prism'

export type SectionId = 'hero' | 'work' | 'playground' | 'music' | 'skills' | 'experience' | 'about' | 'contact'

export type MusicSourceType = 'upload' | 'youtube' | 'drive' | 'url'

export interface MusicTrack {
  id: string
  title: string
  artist: string
  mood: string
  sourceType: MusicSourceType
  sourceUrl: string // YouTube, Google Drive, or direct audio URL (empty for local uploads)
  fileName?: string
  mimeType?: string
  sizeBytes?: number
  coverColor: string
  note?: string
  votes?: number // Upvote-only counter for Top Listing on #/music
}

export type SurpriseIntensity = 'subtle' | 'balanced' | 'playful'

export interface HeroMetric {
  id: string
  label: string
  value: string
}

export interface SocialLink {
  id: string
  label: string
  url: string
}

export interface ProfileData {
  name: string
  monogram: string
  role: string
  headlineTop: string
  headlineAccent: string
  tagline: string
  availability: string
  location: string
  email: string
  bio: string
  manifesto: string
  creatorImage?: string
  values: string[]
  metrics: HeroMetric[]
  socials: SocialLink[]
}

export interface ProjectMetric {
  label: string
  value: string
}

export interface ProjectItem {
  id: string
  title: string
  subtitle: string
  category: string
  year: string
  role: string
  featured: boolean
  accentFrom: string
  accentTo: string
  coverImage?: string
  summary: string
  problem: string
  approach: string
  outcome: string
  tags: string[]
  metrics: ProjectMetric[]
  liveUrl?: string
  repoUrl?: string
}

export interface PlaygroundItem {
  id: string
  title: string
  description: string
  tag: string
  actionType: 'shuffle-hero' | 'theme-curtain' | 'burst-rain' | 'shockwave-3d' | 'glitch-card' | 'tilt-orbit'
}

export interface SkillItem {
  id: string
  name: string
  category: string
  level: number // 0 - 100
  note: string
}

export interface ExperienceItem {
  id: string
  period: string
  role: string
  company: string
  location: string
  highlight: string
  tags: string[]
}

export interface SectionConfig {
  id: SectionId
  label: string
  visible: boolean
}

export interface MotionSettings {
  theme: ThemeId
  surpriseEnabled: boolean
  intensity: SurpriseIntensity
  clickSparks: boolean
  scrollReveals: boolean
  threeStage: boolean
  animateThemeSwitch: boolean
  equalizerEnabled?: boolean // Optional Admin toggle for the 8-band Water-Glass EQ in My Music
}

export interface PortfolioData {
  version: number
  updatedAt: string
  profile: ProfileData
  projects: ProjectItem[]
  playground: PlaygroundItem[]
  skills: SkillItem[]
  experience: ExperienceItem[]
  music: MusicTrack[]
  sections: SectionConfig[]
  motion: MotionSettings
}

export interface ThemeMeta {
  id: ThemeId
  name: string
  mode: 'dark' | 'light'
  description: string
  bg: string
  fg: string
  brand: string
  brand2: string
  threePrimary: string
  threeSecondary: string
  threeParticles: string
}
