import type { ThemeId, ThemeMeta } from '@/types/portfolio'

// Curated high-contrast theme definitions (CSS tokens live in src/index.css)
export const THEMES: ThemeMeta[] = [
  {
    id: 'obsidian',
    name: 'Obsidian',
    mode: 'dark',
    description: 'Deep studio obsidian with crisp white type & ice-cyan glass.',
    bg: '#07090e',
    fg: '#f8fafc',
    brand: '#7dd3fc',
    brand2: '#60a5fa',
    threePrimary: '#1e3a5f',
    threeSecondary: '#38bdf8',
    threeParticles: '#bae6fd',
  },
  {
    id: 'porcelain',
    name: 'Porcelain',
    mode: 'light',
    description: 'Crisp gallery paper with deep slate ink & royal cobalt accents.',
    bg: '#f8f7f4',
    fg: '#0f172a',
    brand: '#1d4ed8',
    brand2: '#0284c7',
    threePrimary: '#93c5fd',
    threeSecondary: '#1d4ed8',
    threeParticles: '#3b82f6',
  },
  {
    id: 'cobalt',
    name: 'Blueprint',
    mode: 'dark',
    description: 'Architectural navy with luminous cyan precision lines.',
    bg: '#06101e',
    fg: '#f0f6ff',
    brand: '#7dd3fc',
    brand2: '#38bdf8',
    threePrimary: '#163e6c',
    threeSecondary: '#38bdf8',
    threeParticles: '#bae6fd',
  },
  {
    id: 'terracotta',
    name: 'Terracotta',
    mode: 'light',
    description: 'Warm sunlit paper with deep espresso ink & burnt clay accents.',
    bg: '#fcf4eb',
    fg: '#1e130f',
    brand: '#b4390e',
    brand2: '#d97706',
    threePrimary: '#fdba74',
    threeSecondary: '#b4390e',
    threeParticles: '#ea580c',
  },
  {
    id: 'emerald',
    name: 'Emerald',
    mode: 'dark',
    description: 'Botanical night canvas with bright mint accents.',
    bg: '#05110e',
    fg: '#f2fcf7',
    brand: '#6ee7b7',
    brand2: '#34d399',
    threePrimary: '#0f4c3d',
    threeSecondary: '#34d399',
    threeParticles: '#a7f3d0',
  },
]

export function getThemeMeta(id: ThemeId): ThemeMeta {
  return THEMES.find((t) => t.id === id) ?? THEMES[0]
}
