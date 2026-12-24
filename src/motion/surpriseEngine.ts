import type { SplitTextEffect } from '@/components/SplitText'
import type { SurpriseIntensity } from '@/types/portfolio'

// All available surprise animation categories — picked randomly without immediate repeats
export type ClickEffectId =
  | 'pulse-ring'
  | 'spark-burst'
  | 'shard-fan'
  | 'orbital-halo'
  | 'ripple-echo'
  | 'comet-arc'
  | 'prism-flash'

export type ThemeTransitionId =
  | 'iris-expand'
  | 'curtain-sweep'
  | 'shutter-blinds'
  | 'diagonal-slice'
  | 'bloom-fade'

export type RevealPresetId =
  | 'rise-settle'
  | 'depth-zoom'
  | 'glide-left'
  | 'glide-right'
  | 'tilt-enter'
  | 'soft-skew'

export type ViewTransitionId =
  | 'rise-fade'
  | 'depth-scale'
  | 'curtain-left'
  | 'curtain-up'
  | 'tilt-settle'

export const CLICK_EFFECTS: ClickEffectId[] = [
  'pulse-ring',
  'spark-burst',
  'shard-fan',
  'orbital-halo',
  'ripple-echo',
  'comet-arc',
  'prism-flash',
]

export const CLICK_EFFECT_LABELS: Record<ClickEffectId, string> = {
  'pulse-ring': 'Pulse Ring',
  'spark-burst': 'Spark Burst',
  'shard-fan': 'Shard Fan',
  'orbital-halo': 'Orbital Halo',
  'ripple-echo': 'Ripple Echo',
  'comet-arc': 'Comet Arc',
  'prism-flash': 'Prism Flash',
}

export const THEME_TRANSITIONS: ThemeTransitionId[] = [
  'iris-expand',
  'curtain-sweep',
  'shutter-blinds',
  'diagonal-slice',
  'bloom-fade',
]

export const THEME_TRANSITION_LABELS: Record<ThemeTransitionId, string> = {
  'iris-expand': 'Iris Expand',
  'curtain-sweep': 'Curtain Sweep',
  'shutter-blinds': 'Shutter Blinds',
  'diagonal-slice': 'Diagonal Slice',
  'bloom-fade': 'Radial Bloom',
}

export const SPLIT_EFFECTS: SplitTextEffect[] = ['rise', 'blur', 'flip', 'pop', 'skew', 'wave', 'fade']

export const REVEAL_PRESETS: RevealPresetId[] = [
  'rise-settle',
  'depth-zoom',
  'glide-left',
  'glide-right',
  'tilt-enter',
  'soft-skew',
]

export const VIEW_TRANSITIONS: ViewTransitionId[] = [
  'rise-fade',
  'depth-scale',
  'curtain-left',
  'curtain-up',
  'tilt-settle',
]

// Remembers the last picked item per pool so the same effect never plays twice in a row
const lastPicked = new Map<string, string>()

export function pickNonRepeating<T extends string>(poolKey: string, items: readonly T[]): T {
  if (items.length <= 1) return items[0]
  const prev = lastPicked.get(poolKey)
  const candidates = items.filter((item) => item !== prev)
  const chosen = candidates[Math.floor(Math.random() * candidates.length)]
  lastPicked.set(poolKey, chosen)
  return chosen
}

// Scales particle counts and travel distances based on the Admin Studio intensity setting
export function getIntensityFactor(intensity: SurpriseIntensity): number {
  switch (intensity) {
    case 'subtle':
      return 0.65
    case 'playful':
      return 1.35
    default:
      return 1
  }
}

// Returns compositor-friendly GSAP "from" vars for each scroll reveal preset
export function getRevealFromVars(preset: RevealPresetId): {
  opacity: number
  x?: number
  y?: number
  scale?: number
  rotation?: number
  skewY?: number
} {
  switch (preset) {
    case 'depth-zoom':
      return { opacity: 0, scale: 0.92, y: 24 }
    case 'glide-left':
      return { opacity: 0, x: -34 }
    case 'glide-right':
      return { opacity: 0, x: 34 }
    case 'tilt-enter':
      return { opacity: 0, y: 34, rotation: -1.8, scale: 0.97 }
    case 'soft-skew':
      return { opacity: 0, y: 28, skewY: 2.2 }
    default:
      return { opacity: 0, y: 32 }
  }
}

// Lightweight check for reduced-motion user preference
export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

// Canvas particle type used by SurpriseProvider for crisp 60fps click reactions
export interface SurpriseShape {
  kind: 'circle' | 'ring' | 'shard' | 'arc' | 'star'
  x: number
  y: number
  vx: number
  vy: number
  radius: number
  targetRadius: number
  rotation: number
  vr: number
  color: string
  life: number
  maxLife: number
  lineWidth: number
  angleStart?: number
  angleSpan?: number
}

// Builds a coordinated burst of shapes for a chosen click surprise effect
export function createBurstShapes(
  effect: ClickEffectId,
  x: number,
  y: number,
  colors: string[],
  intensity: SurpriseIntensity,
): SurpriseShape[] {
  const k = getIntensityFactor(intensity)
  const shapes: SurpriseShape[] = []
  const pickColor = (i: number) => colors[i % colors.length]

  if (effect === 'pulse-ring') {
    for (let i = 0; i < 2; i++) {
      shapes.push({
        kind: 'ring',
        x,
        y,
        vx: 0,
        vy: 0,
        radius: 6 + i * 10,
        targetRadius: (58 + i * 34) * k,
        rotation: 0,
        vr: 0,
        color: pickColor(i),
        life: 0,
        maxLife: 0.58 + i * 0.14,
        lineWidth: 2.2 - i * 0.7,
      })
    }
    return shapes
  }

  if (effect === 'ripple-echo') {
    for (let i = 0; i < 3; i++) {
      shapes.push({
        kind: 'ring',
        x,
        y,
        vx: 0,
        vy: 0,
        radius: 4 + i * 6,
        targetRadius: (36 + i * 28) * k,
        rotation: 0,
        vr: 0,
        color: pickColor(i),
        life: -i * 0.07,
        maxLife: 0.55,
        lineWidth: 1.8,
      })
    }
    return shapes
  }

  if (effect === 'spark-burst') {
    const count = Math.round(12 * k)
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.3
      const speed = (105 + Math.random() * 115) * k
      shapes.push({
        kind: 'circle',
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        radius: 2.5 + Math.random() * 2.5,
        targetRadius: 0.5,
        rotation: 0,
        vr: 0,
        color: pickColor(i),
        life: 0,
        maxLife: 0.48 + Math.random() * 0.22,
        lineWidth: 1,
      })
    }
    return shapes
  }

  if (effect === 'shard-fan') {
    const count = Math.round(9 * k)
    const base = Math.random() * Math.PI * 2
    for (let i = 0; i < count; i++) {
      const angle = base + (Math.PI * 2 * i) / count
      const speed = (130 + Math.random() * 80) * k
      shapes.push({
        kind: 'shard',
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        radius: (8 + Math.random() * 6) * k,
        targetRadius: 1,
        rotation: angle,
        vr: (Math.random() - 0.5) * 6,
        color: pickColor(i),
        life: 0,
        maxLife: 0.52 + Math.random() * 0.18,
        lineWidth: 2,
      })
    }
    return shapes
  }

  if (effect === 'orbital-halo') {
    for (let i = 0; i < 3; i++) {
      const start = Math.random() * Math.PI * 2
      shapes.push({
        kind: 'arc',
        x,
        y,
        vx: 0,
        vy: 0,
        radius: (16 + i * 16) * k,
        targetRadius: (50 + i * 24) * k,
        rotation: start,
        vr: (i % 2 === 0 ? 1 : -1) * (3.2 + i * 0.8),
        color: pickColor(i),
        life: 0,
        maxLife: 0.62,
        lineWidth: 2.4 - i * 0.4,
        angleStart: start,
        angleSpan: Math.PI * (0.65 + Math.random() * 0.4),
      })
    }
    return shapes
  }

  if (effect === 'comet-arc') {
    const count = Math.round(8 * k)
    for (let i = 0; i < count; i++) {
      const angle = -Math.PI * 0.85 + Math.random() * Math.PI * 0.7
      const speed = (120 + Math.random() * 140) * k
      shapes.push({
        kind: 'star',
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        radius: (4.5 + Math.random() * 4) * k,
        targetRadius: 0.8,
        rotation: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 8,
        color: pickColor(i),
        life: 0,
        maxLife: 0.6 + Math.random() * 0.2,
        lineWidth: 1.8,
      })
    }
    return shapes
  }

  // prism-flash: crisp ring + small radial diamond stars
  shapes.push({
    kind: 'ring',
    x,
    y,
    vx: 0,
    vy: 0,
    radius: 8,
    targetRadius: 68 * k,
    rotation: 0,
    vr: 0,
    color: pickColor(0),
    life: 0,
    maxLife: 0.48,
    lineWidth: 2.5,
  })
  const count = Math.round(6 * k)
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + Math.PI / 6
    const speed = 115 * k
    shapes.push({
      kind: 'star',
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      radius: 5.5 * k,
      targetRadius: 0.5,
      rotation: angle,
      vr: 5,
      color: pickColor(i + 1),
      life: 0,
      maxLife: 0.52,
      lineWidth: 1.6,
    })
  }
  return shapes
}
