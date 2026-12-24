import type { ThemeId, ThemeMeta } from '@/types/portfolio'

// Curated award-winning theme definitions (CSS tokens live in src/index.css)
export const THEMES: ThemeMeta[] = [
  {
    id: 'obsidian',
    name: 'Obsidian',
    mode: 'dark',
    description: 'Deep studio black with electric indigo & violet glass.',
    bg: '#08090c',
    fg: '#f4f5f7',
    brand: '#7c9cff',
    brand2: '#c084fc',
    threePrimary: '#7c9cff',
    threeSecondary: '#c084fc',
    threeParticles: '#a5b4fc',
  },
  {
    id: 'porcelain',
    name: 'Porcelain',
    mode: 'light',
    description: 'Crisp gallery paper with cobalt ink & magenta accents.',
    bg: '#f7f6f2',
    fg: '#14161a',
    brand: '#2563eb',
    brand2: '#db2777',
    threePrimary: '#2563eb',
    threeSecondary: '#db2777',
    threeParticles: '#3b82f6',
  },
  {
    id: 'cobalt',
    name: 'Blueprint',
    mode: 'dark',
    description: 'Architectural navy with luminous cyan precision lines.',
    bg: '#071120',
    fg: '#edf4ff',
    brand: '#38bdf8',
    brand2: '#818cf8',
    threePrimary: '#38bdf8',
    threeSecondary: '#818cf8',
    threeParticles: '#7dd3fc',
  },
  {
    id: 'terracotta',
    name: 'Terracotta',
    mode: 'light',
    description: 'Warm sunlit paper with burnt clay & amber highlights.',
    bg: '#fbf3ea',
    fg: '#241814',
    brand: '#c2410c',
    brand2: '#d97706',
    threePrimary: '#c2410c',
    threeSecondary: '#d97706',
    threeParticles: '#ea580c',
  },
  {
    id: 'emerald',
    name: 'Emerald',
    mode: 'dark',
    description: 'Botanical night canvas with mint & chartreuse shimmer.',
    bg: '#061310',
    fg: '#eefaf5',
    brand: '#34d399',
    brand2: '#a3e635',
    threePrimary: '#34d399',
    threeSecondary: '#a3e635',
    threeParticles: '#6ee7b7',
  },
]

export function getThemeMeta(id: ThemeId): ThemeMeta {
  return THEMES.find((t) => t.id === id) ?? THEMES[0]
}
