import { resolveMusicEmbed } from '@/lib/musicEmbed'
import type { MusicTrack } from '@/types/portfolio'

export interface TrackDisplayMeta {
  title: string
  durationLabel: string | null
  customNote: string | null
  hasNonLatin: boolean
}

// Parse "Duration: 2:57" out of auto-filled playlist notes while preserving real user notes
export function parseTrackDisplay(track: MusicTrack): TrackDisplayMeta {
  const rawNote = track.note?.trim() ?? ''
  let durationLabel: string | null = null
  let customNote: string | null = rawNote || null

  const exactDuration = rawNote.match(/^duration\s*:\s*(\d{1,2}:\d{2}(?::\d{2})?)$/i)
  if (exactDuration) {
    durationLabel = exactDuration[1]
    customNote = null
  } else {
    const embeddedDuration = rawNote.match(/\bduration\s*:\s*(\d{1,2}:\d{2}(?::\d{2})?)\b/i)
    if (embeddedDuration) {
      durationLabel = embeddedDuration[1]
    }
  }

  // Detect CJK, Hangul, Devanagari, or Gujarati characters so titles use comfortable line-height
  const hasNonLatin = /[\u0900-\u097F\u0A80-\u0AFF\u3040-\u30FF\u4E00-\u9FFF\uAC00-\uD7AF]/.test(track.title)

  return {
    title: track.title.trim() || 'Untitled Track',
    durationLabel,
    customNote,
    hasNonLatin,
  }
}

// Resolve artwork thumbnail and indicate whether YouTube's 4:3 hqdefault needs letterbox cropping
export function getTrackThumbnail(track: MusicTrack): { url: string | null; cropLetterbox: boolean } {
  if (track.sourceType === 'upload') return { url: null, cropLetterbox: false }
  const resolved = resolveMusicEmbed(track.sourceUrl, track.sourceType)
  if (!resolved.thumbnailUrl) return { url: null, cropLetterbox: false }
  return {
    url: resolved.thumbnailUrl,
    cropLetterbox: resolved.kind === 'youtube',
  }
}

// Compute a deterministic numeric seed from any string (used for unique waveforms & shader motion)
export function hashStringSeed(input: string): number {
  let hash = 2166136261
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return (hash >>> 0) / 4294967295
}

// Deterministic waveform bar silhouette per track (values normalized 0.16 .. 1.0)
export function generateWaveformBars(seedText: string, count = 44): number[] {
  let state = Math.max(1, Math.floor(hashStringSeed(seedText) * 0xffffffff))
  const nextRand = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 4294967295
  }

  return Array.from({ length: count }, (_, idx) => {
    const pos = idx / Math.max(1, count - 1)
    // Gentle musical envelope: quieter intro/outro, energetic chorus swells in the middle
    const envelope = 0.42 + 0.58 * Math.sin(Math.PI * Math.pow(pos, 0.92))
    const groove = 0.55 + 0.45 * Math.sin(pos * Math.PI * (5 + (nextRand() * 2)))
    const micro = 0.35 + nextRand() * 0.65
    const height = envelope * (0.58 * groove + 0.42 * micro)
    return Math.min(1, Math.max(0.16, height))
  })
}

// Safely parse #RGB or #RRGGBB hex strings into normalized sRGB channels for contrast calculation
function parseHexRgb(color: string): [number, number, number] | null {
  const clean = color.trim()
  if (/^#[0-9a-f]{3}$/i.test(clean)) {
    const r = parseInt(clean[1] + clean[1], 16)
    const g = parseInt(clean[2] + clean[2], 16)
    const b = parseInt(clean[3] + clean[3], 16)
    return [r, g, b]
  }
  if (/^#[0-9a-f]{6}$/i.test(clean)) {
    const r = parseInt(clean.slice(1, 3), 16)
    const g = parseInt(clean.slice(3, 5), 16)
    const b = parseInt(clean.slice(5, 7), 16)
    return [r, g, b]
  }
  return null
}

// Return WCAG-friendly foreground ink (#07090e or #ffffff) on top of dynamic track accent colors
export function getContrastInk(bgColor: string): '#07090e' | '#ffffff' {
  const rgb = parseHexRgb(bgColor)
  if (!rgb) return '#ffffff'
  const toLinear = (c: number) => {
    const s = c / 255
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)
  }
  const lum = 0.2126 * toLinear(rgb[0]) + 0.7152 * toLinear(rgb[1]) + 0.0722 * toLinear(rgb[2])
  return lum > 0.36 ? '#07090e' : '#ffffff'
}

// Format seconds into screen-reader friendly duration text (e.g. "1 minute 24 seconds")
export function formatSpokenTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0 seconds'
  const total = Math.floor(seconds)
  const mins = Math.floor(total / 60)
  const secs = total % 60
  if (mins === 0) return `${secs} second${secs === 1 ? '' : 's'}`
  return `${mins} minute${mins === 1 ? '' : 's'} ${secs} second${secs === 1 ? '' : 's'}`
}

// Convert a valid #hex accent to a safe fallback hex for Three.js Color parsing
export function safeHexAccent(color: string | undefined, fallback = '#6366f1'): string {
  if (!color) return fallback
  const trimmed = color.trim()
  if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(trimmed)) return trimmed
  return fallback
}
