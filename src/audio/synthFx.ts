// Tiny procedural Web Audio API sound engine for game/UI feedback.
// Zero external MP3s; stays muted until the user enables Sound ON.

let audioCtx: AudioContext | null = null
let enabled = false

function getCtx(): AudioContext | null {
  if (!enabled || typeof window === 'undefined') return null
  if (!audioCtx) {
    const AudioCtor =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!AudioCtor) return null
    audioCtx = new AudioCtor()
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {})
  }
  return audioCtx
}

export function setSoundEnabled(next: boolean) {
  enabled = next
  if (next) playTone(520, 0.06, 'sine', 0.05)
}

export function isSoundEnabled(): boolean {
  return enabled
}

function playTone(freq: number, duration: number, type: OscillatorType, volume: number, endFreq?: number) {
  const ctx = getCtx()
  if (!ctx) return
  const now = ctx.currentTime
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(freq, now)
  if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration)
  gain.gain.setValueAtTime(volume, now)
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration)
  osc.connect(gain)
  gain.connect(ctx.destination)
  osc.start(now)
  osc.stop(now + duration)
}

export const synthFx = {
  click: () => playTone(440, 0.055, 'triangle', 0.04, 620),
  hover: () => playTone(760, 0.03, 'sine', 0.018, 860),
  warp: () => {
    playTone(190, 0.28, 'sine', 0.06, 560)
    playTone(320, 0.24, 'triangle', 0.03, 780)
  },
  // Warm vinyl-drop chord played when entering the dedicated #/music Sound Room
  musicDrop: () => {
    playTone(130.8, 0.36, 'sine', 0.06, 261.6)
    window.setTimeout(() => playTone(329.6, 0.28, 'triangle', 0.045), 90)
    window.setTimeout(() => playTone(392.0, 0.32, 'sine', 0.045), 160)
    window.setTimeout(() => playTone(493.9, 0.42, 'sine', 0.05), 240)
  },
  collect: (combo = 1) => {
    const base = 520 + Math.min(combo, 10) * 55
    playTone(base, 0.12, 'sine', 0.06, base * 1.45)
  },
  hit: () => playTone(180, 0.22, 'sawtooth', 0.06, 65),
  levelUp: () => {
    playTone(523, 0.1, 'triangle', 0.05)
    window.setTimeout(() => playTone(659, 0.1, 'triangle', 0.05), 80)
    window.setTimeout(() => playTone(784, 0.18, 'sine', 0.06), 160)
  },
}
