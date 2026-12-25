// Shared Web Audio DSP Engine for the Music Listening Room.
// Chains: MediaElement -> Preamp Gain -> 8-Band Biquad EQ -> Stereo Balance -> Soft Limiter -> Analyser -> Destination.
// Strictly attached ONLY to same-origin uploaded audio blobs to prevent cross-origin CORS silence.

export interface EqBandMeta {
  index: number
  freq: number
  label: string
  type: BiquadFilterType
  q: number
}

export const EQ_BANDS: EqBandMeta[] = [
  { index: 0, freq: 60, label: '60', type: 'lowshelf', q: 0.7 },
  { index: 1, freq: 170, label: '170', type: 'peaking', q: 1.0 },
  { index: 2, freq: 350, label: '350', type: 'peaking', q: 1.0 },
  { index: 3, freq: 700, label: '700', type: 'peaking', q: 1.0 },
  { index: 4, freq: 1400, label: '1.4k', type: 'peaking', q: 1.0 },
  { index: 5, freq: 3200, label: '3.2k', type: 'peaking', q: 1.0 },
  { index: 6, freq: 6500, label: '6.5k', type: 'peaking', q: 1.0 },
  { index: 7, freq: 12000, label: '12k', type: 'highshelf', q: 0.7 },
]

export interface EqSettings {
  enabled: boolean
  presetId: string
  bands: number[] // 8 gain values in dB (-12 .. +12)
  preampDb: number // -12 .. +6
  balance: number // -1 (L) .. +1 (R)
  limiter: boolean
}

export interface EqPreset {
  id: string
  name: string
  description: string
  bands: number[]
  preampDb?: number
}

export const EQ_PRESETS: EqPreset[] = [
  { id: 'flat', name: 'Flat', description: 'Uncolored original mix', bands: [0, 0, 0, 0, 0, 0, 0, 0], preampDb: 0 },
  { id: 'bass', name: 'Bass Boost', description: 'Deep sub & warm punch', bands: [6.5, 5, 2, 0, -0.5, 0.5, 1.5, 2], preampDb: -2 },
  { id: 'vocal', name: 'Vocal', description: 'Crisp lyrics & presence', bands: [-2, -1.5, 1, 3.5, 4.5, 3, 1, -0.5], preampDb: -1 },
  { id: 'edm', name: 'EDM', description: 'Club sub & sparkling highs', bands: [5.5, 4, 1, -1.5, 1, 3, 4.5, 5], preampDb: -2.5 },
  { id: 'lofi', name: 'Lo-Fi', description: 'Warm, rolled-off late night', bands: [3.5, 2.5, 1, 0, -1, -2.5, -4, -5.5], preampDb: -0.5 },
  { id: 'rock', name: 'Rock', description: 'Tight low-end & guitar bite', bands: [4, 2.5, -1, -2, 1, 3, 4, 3.5], preampDb: -2 },
  { id: 'acoustic', name: 'Acoustic', description: 'Airy strings & intimacy', bands: [2.5, 2, 0.5, 1, 2, 2.5, 3, 2], preampDb: -1 },
  { id: 'studio', name: 'Studio', description: 'Subtle mastering polish', bands: [0.5, 0.5, 0, -0.5, 0.5, 1, 1.5, 1], preampDb: 0 },
]

export const DEFAULT_EQ_SETTINGS: EqSettings = {
  enabled: true,
  presetId: 'flat',
  bands: [0, 0, 0, 0, 0, 0, 0, 0],
  preampDb: 0,
  balance: 0,
  limiter: true,
}

const EQ_STORAGE_KEY = 'ux_portfolio_eq_v1'

export function loadEqSettings(): EqSettings {
  if (typeof window === 'undefined') return DEFAULT_EQ_SETTINGS
  try {
    const raw = window.localStorage.getItem(EQ_STORAGE_KEY)
    if (!raw) return DEFAULT_EQ_SETTINGS
    const parsed = JSON.parse(raw) as Partial<EqSettings>
    if (!parsed || !Array.isArray(parsed.bands) || parsed.bands.length !== EQ_BANDS.length) {
      return DEFAULT_EQ_SETTINGS
    }
    return {
      enabled: typeof parsed.enabled === 'boolean' ? parsed.enabled : true,
      presetId: typeof parsed.presetId === 'string' ? parsed.presetId : 'custom',
      bands: parsed.bands.map((v) => (Number.isFinite(Number(v)) ? Math.max(-12, Math.min(12, Number(v))) : 0)),
      preampDb: Number.isFinite(Number(parsed.preampDb)) ? Math.max(-12, Math.min(6, Number(parsed.preampDb))) : 0,
      balance: Number.isFinite(Number(parsed.balance)) ? Math.max(-1, Math.min(1, Number(parsed.balance))) : 0,
      limiter: typeof parsed.limiter === 'boolean' ? parsed.limiter : true,
    }
  } catch {
    return DEFAULT_EQ_SETTINGS
  }
}

export function saveEqSettings(settings: EqSettings): void {
  try {
    window.localStorage.setItem(EQ_STORAGE_KEY, JSON.stringify(settings))
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export interface SharedAudioGraph {
  ctx: AudioContext
  preamp: GainNode
  filters: BiquadFilterNode[]
  panner: StereoPannerNode | null
  limiter: DynamicsCompressorNode
  analyser: AnalyserNode
  data: Uint8Array<ArrayBuffer>
}

const graphCache = new WeakMap<HTMLAudioElement, SharedAudioGraph>()

function dbToGain(db: number): number {
  return Math.pow(10, db / 20)
}

export function getOrCreateAudioGraph(el: HTMLAudioElement): SharedAudioGraph | null {
  const existing = graphCache.get(el)
  if (existing) return existing
  if (typeof window === 'undefined') return null

  try {
    const AudioCtor =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!AudioCtor) return null

    const ctx = new AudioCtor()
    const source = ctx.createMediaElementSource(el)

    const preamp = ctx.createGain()
    preamp.gain.value = 1

    const filters = EQ_BANDS.map((band) => {
      const node = ctx.createBiquadFilter()
      node.type = band.type
      node.frequency.value = band.freq
      node.Q.value = band.q
      node.gain.value = 0
      return node
    })

    const panner = typeof ctx.createStereoPanner === 'function' ? ctx.createStereoPanner() : null

    const limiter = ctx.createDynamicsCompressor()
    limiter.threshold.value = -1.5
    limiter.knee.value = 12
    limiter.ratio.value = 12
    limiter.attack.value = 0.003
    limiter.release.value = 0.12

    const analyser = ctx.createAnalyser()
    analyser.fftSize = 128 // 64 bins — ultra-lightweight sampling for the 3D shader
    analyser.smoothingTimeConstant = 0.78

    // Connect DSP pipeline in series
    let tail: AudioNode = source
    tail.connect(preamp)
    tail = preamp

    for (const f of filters) {
      tail.connect(f)
      tail = f
    }

    if (panner) {
      tail.connect(panner)
      tail = panner
    }

    tail.connect(limiter)
    limiter.connect(analyser)
    analyser.connect(ctx.destination)

    const buffer = new ArrayBuffer(analyser.frequencyBinCount)
    const data = new Uint8Array(buffer)
    const graph: SharedAudioGraph = { ctx, preamp, filters, panner, limiter, analyser, data }
    graphCache.set(el, graph)
    return graph
  } catch {
    return null
  }
}

// Smoothly ramp filter & preamp parameters to prevent audible clicks/pops while dragging sliders
export function applyEqToAudioElement(el: HTMLAudioElement | null, settings: EqSettings): void {
  if (!el) return
  const graph = graphCache.get(el)
  if (!graph) return

  const now = graph.ctx.currentTime
  const active = settings.enabled

  graph.preamp.gain.setTargetAtTime(active ? dbToGain(settings.preampDb) : 1, now, 0.025)

  graph.filters.forEach((filter, idx) => {
    const gain = active ? (settings.bands[idx] ?? 0) : 0
    filter.gain.setTargetAtTime(gain, now, 0.025)
  })

  if (graph.panner) {
    graph.panner.pan.setTargetAtTime(active ? settings.balance : 0, now, 0.025)
  }

  // Relax compressor threshold when limiter is bypassed
  graph.limiter.ratio.setTargetAtTime(active && settings.limiter ? 12 : 1, now, 0.04)
  graph.limiter.threshold.setTargetAtTime(active && settings.limiter ? -1.5 : 0, now, 0.04)
}

export function getPresetLabel(presetId: string): string {
  if (presetId === 'custom') return 'Custom'
  return EQ_PRESETS.find((p) => p.id === presetId)?.name ?? 'Flat'
}

// Self-contained musical demo loop routed through the EXACT same 8-band EQ DSP formula,
// so users can immediately hear every preset, fader, preamp, balance, and limiter even on YouTube tracks.
interface EqAuditionRig {
  ctx: AudioContext
  preamp: GainNode
  filters: BiquadFilterNode[]
  panner: StereoPannerNode | null
  limiter: DynamicsCompressorNode
  masterGain: GainNode
  timer: number
  stop: () => void
}

let activeAudition: EqAuditionRig | null = null

export function stopEqAudition(): void {
  if (!activeAudition) return
  try {
    activeAudition.stop()
  } catch {
    // Ignore teardown errors
  }
  activeAudition = null
}

export function updateEqAudition(settings: EqSettings): void {
  if (!activeAudition) return
  const { ctx, preamp, filters, panner, limiter } = activeAudition
  const now = ctx.currentTime
  const active = settings.enabled

  preamp.gain.setTargetAtTime(active ? dbToGain(settings.preampDb) : 1, now, 0.025)
  filters.forEach((f, idx) => {
    f.gain.setTargetAtTime(active ? (settings.bands[idx] ?? 0) : 0, now, 0.025)
  })
  if (panner) {
    panner.pan.setTargetAtTime(active ? settings.balance : 0, now, 0.025)
  }
  limiter.ratio.setTargetAtTime(active && settings.limiter ? 12 : 1, now, 0.04)
  limiter.threshold.setTargetAtTime(active && settings.limiter ? -1.5 : 0, now, 0.04)
}

export function startEqAudition(settings: EqSettings): boolean {
  stopEqAudition()
  if (typeof window === 'undefined') return false

  try {
    const AudioCtor =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!AudioCtor) return false

    const ctx = new AudioCtor()
    const preamp = ctx.createGain()
    const filters = EQ_BANDS.map((band) => {
      const node = ctx.createBiquadFilter()
      node.type = band.type
      node.frequency.value = band.freq
      node.Q.value = band.q
      node.gain.value = 0
      return node
    })
    const panner = typeof ctx.createStereoPanner === 'function' ? ctx.createStereoPanner() : null
    const limiter = ctx.createDynamicsCompressor()
    const masterGain = ctx.createGain()
    masterGain.gain.value = 0.22

    let tail: AudioNode = preamp
    for (const f of filters) {
      tail.connect(f)
      tail = f
    }
    if (panner) {
      tail.connect(panner)
      tail = panner
    }
    tail.connect(limiter)
    limiter.connect(masterGain)
    masterGain.connect(ctx.destination)

    // Schedule a warm broadband musical pulse (sub bass + mid pad + crisp hi-hat shimmer)
    // so Low (60-170Hz), Mid (350Hz-3.2kHz), and High (6.5k-12kHz) bands are unmistakably audible.
    const noiseLen = Math.floor(ctx.sampleRate * 0.08)
    const noiseBuf = ctx.createBuffer(1, noiseLen, ctx.sampleRate)
    const noiseData = noiseBuf.getChannelData(0)
    for (let i = 0; i < noiseLen; i++) {
      noiseData[i] = (Math.random() * 2 - 1) * (1 - i / noiseLen)
    }

    let step = 0
    const playBeat = () => {
      if (ctx.state === 'closed') return
      const now = ctx.currentTime

      // Sub kick on steps 0 & 2
      if (step % 2 === 0) {
        const kick = ctx.createOscillator()
        const kickGain = ctx.createGain()
        kick.type = 'sine'
        kick.frequency.setValueAtTime(115, now)
        kick.frequency.exponentialRampToValueAtTime(48, now + 0.16)
        kickGain.gain.setValueAtTime(0.95, now)
        kickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.34)
        kick.connect(kickGain)
        kickGain.connect(preamp)
        kick.start(now)
        kick.stop(now + 0.36)
      }

      // Warm harmonic chord pad every bar
      if (step % 4 === 0) {
        const chord = step % 8 === 0 ? [196, 293.66, 392, 493.88, 783.99] : [220, 329.63, 440, 523.25, 880]
        chord.forEach((freq, i) => {
          const osc = ctx.createOscillator()
          const g = ctx.createGain()
          osc.type = i % 2 === 0 ? 'sawtooth' : 'triangle'
          osc.frequency.setValueAtTime(freq, now)
          g.gain.setValueAtTime(0.001, now)
          g.gain.linearRampToValueAtTime(0.1 / chord.length, now + 0.08)
          g.gain.exponentialRampToValueAtTime(0.001, now + 1.5)
          osc.connect(g)
          g.connect(preamp)
          osc.start(now)
          osc.stop(now + 1.55)
        })
      }

      // Crisp broadband shimmer (makes 3.2k–12k bands pop immediately)
      const hat = ctx.createBufferSource()
      hat.buffer = noiseBuf
      const hp = ctx.createBiquadFilter()
      hp.type = 'highpass'
      hp.frequency.value = 4200
      const hatGain = ctx.createGain()
      hatGain.gain.setValueAtTime(step % 2 === 1 ? 0.24 : 0.11, now)
      hatGain.gain.exponentialRampToValueAtTime(0.001, now + 0.07)
      hat.connect(hp)
      hp.connect(hatGain)
      hatGain.connect(preamp)
      hat.start(now)
      hat.stop(now + 0.08)

      step += 1
    }

    if (ctx.state === 'suspended') {
      void ctx.resume()
    }
    playBeat()
    const timer = window.setInterval(playBeat, 380)

    activeAudition = {
      ctx,
      preamp,
      filters,
      panner,
      limiter,
      masterGain,
      timer,
      stop: () => {
        window.clearInterval(timer)
        masterGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.03)
        window.setTimeout(() => {
          void ctx.close().catch(() => {})
        }, 140)
      },
    }
    updateEqAudition(settings)
    return true
  } catch {
    return false
  }
}
