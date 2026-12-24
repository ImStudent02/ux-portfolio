import type { SplitTextEffect } from '@/components/SplitText'
import type { SurpriseIntensity } from '@/types/portfolio'

// 14 distinct click surprise effects — picked randomly without immediate repeats
export type ClickEffectId =
  | 'pulse-ring'
  | 'spark-burst'
  | 'shard-fan'
  | 'orbital-halo'
  | 'ripple-echo'
  | 'comet-arc'
  | 'prism-flash'
  | 'confetti-ribbon'
  | 'spiral-galaxy'
  | 'hex-matrix'
  | 'firework-willow'
  | 'soundwave-bars'
  | 'crosshair-snap'
  | 'aurora-bloom'

// 10 distinct theme & page wipe transitions
export type ThemeTransitionId =
  | 'iris-expand'
  | 'curtain-sweep'
  | 'shutter-blinds'
  | 'diagonal-slice'
  | 'bloom-fade'
  | 'diamond-open'
  | 'split-doors'
  | 'corner-wipe'
  | 'oval-cinema'
  | 'zigzag-slice'

// 10 distinct ScrollTrigger entrance presets
export type RevealPresetId =
  | 'rise-settle'
  | 'depth-zoom'
  | 'glide-left'
  | 'glide-right'
  | 'tilt-enter'
  | 'soft-skew'
  | 'flip-up'
  | 'pop-bounce'
  | 'drop-in'
  | 'angle-drift'

// 8 distinct page / modal entrances
export type ViewTransitionId =
  | 'rise-fade'
  | 'depth-scale'
  | 'curtain-left'
  | 'curtain-right'
  | 'curtain-up'
  | 'tilt-settle'
  | 'soft-zoom-out'
  | 'perspective-lift'

export const CLICK_EFFECTS: ClickEffectId[] = [
  'pulse-ring',
  'spark-burst',
  'shard-fan',
  'orbital-halo',
  'ripple-echo',
  'comet-arc',
  'prism-flash',
  'confetti-ribbon',
  'spiral-galaxy',
  'hex-matrix',
  'firework-willow',
  'soundwave-bars',
  'crosshair-snap',
  'aurora-bloom',
]

export const CLICK_EFFECT_LABELS: Record<ClickEffectId, string> = {
  'pulse-ring': 'Pulse Ring',
  'spark-burst': 'Spark Burst',
  'shard-fan': 'Shard Fan',
  'orbital-halo': 'Orbital Halo',
  'ripple-echo': 'Ripple Echo',
  'comet-arc': 'Comet Arc',
  'prism-flash': 'Prism Flash',
  'confetti-ribbon': 'Confetti Ribbon',
  'spiral-galaxy': 'Spiral Galaxy',
  'hex-matrix': 'Hex Matrix',
  'firework-willow': 'Willow Firework',
  'soundwave-bars': 'Wave Bars',
  'crosshair-snap': 'Crosshair Snap',
  'aurora-bloom': 'Aurora Bloom',
}

export const THEME_TRANSITIONS: ThemeTransitionId[] = [
  'iris-expand',
  'curtain-sweep',
  'shutter-blinds',
  'diagonal-slice',
  'bloom-fade',
  'diamond-open',
  'split-doors',
  'corner-wipe',
  'oval-cinema',
  'zigzag-slice',
]

export const THEME_TRANSITION_LABELS: Record<ThemeTransitionId, string> = {
  'iris-expand': 'Iris Expand',
  'curtain-sweep': 'Curtain Sweep',
  'shutter-blinds': 'Shutter Blinds',
  'diagonal-slice': 'Diagonal Slice',
  'bloom-fade': 'Radial Bloom',
  'diamond-open': 'Diamond Open',
  'split-doors': 'Split Doors',
  'corner-wipe': 'Corner Wipe',
  'oval-cinema': 'Cinema Oval',
  'zigzag-slice': 'Angular Split',
}

export const SPLIT_EFFECTS: SplitTextEffect[] = ['rise', 'blur', 'flip', 'pop', 'skew', 'wave']

export const REVEAL_PRESETS: RevealPresetId[] = [
  'rise-settle',
  'depth-zoom',
  'glide-left',
  'glide-right',
  'tilt-enter',
  'soft-skew',
  'flip-up',
  'pop-bounce',
  'drop-in',
  'angle-drift',
]

export const VIEW_TRANSITIONS: ViewTransitionId[] = [
  'rise-fade',
  'depth-scale',
  'curtain-left',
  'curtain-right',
  'curtain-up',
  'tilt-settle',
  'soft-zoom-out',
  'perspective-lift',
]

// Remembers recent picks per pool so users never see repeats close together
const recentHistory = new Map<string, string[]>()

export function pickNonRepeating<T extends string>(poolKey: string, items: readonly T[]): T {
  if (items.length <= 1) return items[0]
  const hist = recentHistory.get(poolKey) ?? []
  const avoidCount = Math.min(Math.max(1, Math.floor(items.length / 2)), items.length - 1)
  const blocked = new Set(hist.slice(-avoidCount))
  const candidates = items.filter((item) => !blocked.has(item))
  const chosen = candidates[Math.floor(Math.random() * candidates.length)] ?? items[0]
  recentHistory.set(poolKey, [...hist.slice(-8), chosen])
  return chosen
}

// Scales particle counts and travel distances based on the Admin Studio intensity setting
export function getIntensityFactor(intensity: SurpriseIntensity): number {
  switch (intensity) {
    case 'subtle':
      return 0.42
    case 'playful':
      return 0.92
    default:
      return 0.58
  }
}

// Returns compositor-friendly GSAP "from" vars for each scroll reveal preset
export function getRevealFromVars(preset: RevealPresetId): {
  opacity: number
  x?: number
  y?: number
  scale?: number
  rotation?: number
  rotationX?: number
  skewY?: number
  skewX?: number
} {
  switch (preset) {
    case 'depth-zoom':
      return { opacity: 0, scale: 0.9, y: 26 }
    case 'glide-left':
      return { opacity: 0, x: -42 }
    case 'glide-right':
      return { opacity: 0, x: 42 }
    case 'tilt-enter':
      return { opacity: 0, y: 36, rotation: -2.6, scale: 0.96 }
    case 'soft-skew':
      return { opacity: 0, y: 30, skewY: 3 }
    case 'flip-up':
      return { opacity: 0, y: 32, rotationX: -22, scale: 0.95 }
    case 'pop-bounce':
      return { opacity: 0, scale: 0.84, y: 18 }
    case 'drop-in':
      return { opacity: 0, y: -32, scale: 0.96 }
    case 'angle-drift':
      return { opacity: 0, x: 28, y: 24, skewX: -4 }
    default:
      return { opacity: 0, y: 34 }
  }
}

// Lightweight check for reduced-motion user preference
export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

// Canvas particle type used by SurpriseProvider for crisp 60fps click reactions
export interface SurpriseShape {
  kind: 'circle' | 'ring' | 'shard' | 'arc' | 'star' | 'rect' | 'hex'
  x: number
  y: number
  vx: number
  vy: number
  gravity?: number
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

// Builds a coordinated burst of shapes for any of the 14 click surprise effects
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
    for (let i = 0; i < 3; i++) {
      shapes.push({
        kind: 'ring',
        x,
        y,
        vx: 0,
        vy: 0,
        radius: 8 + i * 10,
        targetRadius: (76 + i * 44) * k,
        rotation: 0,
        vr: 0,
        color: pickColor(i),
        life: -i * 0.06,
        maxLife: 0.78,
        lineWidth: 3 - i * 0.65,
      })
    }
    return shapes
  }

  if (effect === 'ripple-echo') {
    for (let i = 0; i < 4; i++) {
      shapes.push({
        kind: 'ring',
        x,
        y,
        vx: 0,
        vy: 0,
        radius: 5 + i * 7,
        targetRadius: (44 + i * 34) * k,
        rotation: 0,
        vr: 0,
        color: pickColor(i),
        life: -i * 0.075,
        maxLife: 0.72,
        lineWidth: 2.2,
      })
    }
    return shapes
  }

  if (effect === 'spark-burst') {
    const count = Math.round(14 * k)
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.3
      const speed = (145 + Math.random() * 145) * k
      shapes.push({
        kind: 'circle',
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        radius: 3.8 + Math.random() * 3.2,
        targetRadius: 0.6,
        rotation: 0,
        vr: 0,
        color: pickColor(i),
        life: 0,
        maxLife: 0.68 + Math.random() * 0.25,
        lineWidth: 1,
      })
    }
    return shapes
  }

  if (effect === 'shard-fan') {
    const count = Math.round(10 * k)
    const base = Math.random() * Math.PI * 2
    for (let i = 0; i < count; i++) {
      const angle = base + (Math.PI * 2 * i) / count
      const speed = (165 + Math.random() * 105) * k
      shapes.push({
        kind: 'shard',
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        radius: (12 + Math.random() * 8) * k,
        targetRadius: 1.5,
        rotation: angle,
        vr: (Math.random() - 0.5) * 7,
        color: pickColor(i),
        life: 0,
        maxLife: 0.7 + Math.random() * 0.22,
        lineWidth: 2.8,
      })
    }
    return shapes
  }

  if (effect === 'orbital-halo') {
    for (let i = 0; i < 4; i++) {
      const start = Math.random() * Math.PI * 2
      shapes.push({
        kind: 'arc',
        x,
        y,
        vx: 0,
        vy: 0,
        radius: (18 + i * 18) * k,
        targetRadius: (62 + i * 28) * k,
        rotation: start,
        vr: (i % 2 === 0 ? 1 : -1) * (3.8 + i * 0.8),
        color: pickColor(i),
        life: 0,
        maxLife: 0.85,
        lineWidth: 3 - i * 0.45,
        angleStart: start,
        angleSpan: Math.PI * (0.7 + Math.random() * 0.45),
      })
    }
    return shapes
  }

  if (effect === 'comet-arc') {
    const count = Math.round(10 * k)
    for (let i = 0; i < count; i++) {
      const angle = -Math.PI * 0.9 + Math.random() * Math.PI * 0.8
      const speed = (155 + Math.random() * 165) * k
      shapes.push({
        kind: 'star',
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        radius: (6.5 + Math.random() * 5) * k,
        targetRadius: 1,
        rotation: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 9,
        color: pickColor(i),
        life: 0,
        maxLife: 0.82 + Math.random() * 0.22,
        lineWidth: 2.2,
      })
    }
    return shapes
  }

  if (effect === 'confetti-ribbon') {
    const count = Math.round(15 * k)
    for (let i = 0; i < count; i++) {
      const angle = -Math.PI + Math.random() * Math.PI * 2
      const speed = (120 + Math.random() * 180) * k
      shapes.push({
        kind: 'rect',
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 65,
        gravity: 340,
        radius: 6 + Math.random() * 5,
        targetRadius: 2.5,
        rotation: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 14,
        color: pickColor(i),
        life: 0,
        maxLife: 0.92 + Math.random() * 0.28,
        lineWidth: 2,
      })
    }
    return shapes
  }

  if (effect === 'spiral-galaxy') {
    const count = Math.round(14 * k)
    const twist = Math.random() * Math.PI * 2
    for (let i = 0; i < count; i++) {
      const angle = twist + i * 0.58
      const speed = (65 + i * 16) * k
      shapes.push({
        kind: 'circle',
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        radius: 2.6 + (i % 4) * 1.3,
        targetRadius: 0.6,
        rotation: angle,
        vr: 3.5,
        color: pickColor(i),
        life: -i * 0.02,
        maxLife: 0.78,
        lineWidth: 1,
      })
    }
    return shapes
  }

  if (effect === 'hex-matrix') {
    for (let i = 0; i < 3; i++) {
      shapes.push({
        kind: 'hex',
        x,
        y,
        vx: 0,
        vy: 0,
        radius: (10 + i * 12) * k,
        targetRadius: (62 + i * 36) * k,
        rotation: (i * Math.PI) / 6,
        vr: (i % 2 === 0 ? 1 : -1) * 1.6,
        color: pickColor(i),
        life: -i * 0.07,
        maxLife: 0.82,
        lineWidth: 2.5,
      })
    }
    return shapes
  }

  if (effect === 'firework-willow') {
    const count = Math.round(14 * k)
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.18
      const speed = (130 + Math.random() * 110) * k
      shapes.push({
        kind: 'circle',
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 40,
        gravity: 280,
        radius: 3.4 + Math.random() * 2,
        targetRadius: 0.5,
        rotation: 0,
        vr: 0,
        color: pickColor(i),
        life: 0,
        maxLife: 1.05,
        lineWidth: 1,
      })
    }
    return shapes
  }

  if (effect === 'soundwave-bars') {
    const count = Math.round(12 * k)
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count
      const speed = (100 + (i % 3) * 55) * k
      shapes.push({
        kind: 'shard',
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        radius: (9 + (i % 3) * 5) * k,
        targetRadius: 2,
        rotation: angle + Math.PI / 2,
        vr: 0,
        color: pickColor(i),
        life: 0,
        maxLife: 0.62,
        lineWidth: 3.8,
      })
    }
    return shapes
  }

  if (effect === 'crosshair-snap') {
    shapes.push({
      kind: 'ring',
      x,
      y,
      vx: 0,
      vy: 0,
      radius: 66 * k,
      targetRadius: 20 * k,
      rotation: 0,
      vr: 0,
      color: pickColor(0),
      life: 0,
      maxLife: 0.55,
      lineWidth: 2.2,
    })
    for (let i = 0; i < 4; i++) {
      const angle = (Math.PI / 2) * i
      shapes.push({
        kind: 'shard',
        x: x + Math.cos(angle) * 28 * k,
        y: y + Math.sin(angle) * 28 * k,
        vx: Math.cos(angle) * 90 * k,
        vy: Math.sin(angle) * 90 * k,
        radius: 14 * k,
        targetRadius: 4,
        rotation: angle,
        vr: 0,
        color: pickColor(1),
        life: 0,
        maxLife: 0.58,
        lineWidth: 2.6,
      })
    }
    return shapes
  }

  if (effect === 'aurora-bloom') {
    for (let i = 0; i < 3; i++) {
      shapes.push({
        kind: 'circle',
        x: x + (Math.random() - 0.5) * 32,
        y: y + (Math.random() - 0.5) * 32,
        vx: (Math.random() - 0.5) * 50,
        vy: -30 - Math.random() * 45,
        radius: 6,
        targetRadius: (64 + i * 24) * k,
        rotation: 0,
        vr: 0,
        color: pickColor(i),
        life: -i * 0.06,
        maxLife: 0.85,
        lineWidth: 1,
      })
    }
    return shapes
  }

  // prism-flash
  shapes.push({
    kind: 'ring',
    x,
    y,
    vx: 0,
    vy: 0,
    radius: 10,
    targetRadius: 92 * k,
    rotation: 0,
    vr: 0,
    color: pickColor(0),
    life: 0,
    maxLife: 0.68,
    lineWidth: 3.2,
  })
  const count = Math.round(8 * k)
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + Math.PI / 8
    const speed = 150 * k
    shapes.push({
      kind: 'star',
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      radius: 7.5 * k,
      targetRadius: 0.8,
      rotation: angle,
      vr: 6,
      color: pickColor(i + 1),
      life: 0,
      maxLife: 0.72,
      lineWidth: 2,
    })
  }
  return shapes
}
