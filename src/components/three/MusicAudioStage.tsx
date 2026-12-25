import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { getOrCreateAudioGraph, type SharedAudioGraph } from '@/audio/audioEngine'
import { hashStringSeed, safeHexAccent } from '@/lib/musicMeta'
import { prefersReducedMotion } from '@/motion/surpriseEngine'

interface MusicAudioStageProps {
  accentHex: string
  secondaryHex: string
  isDarkTheme: boolean
  isPlaying: boolean
  enabled: boolean
  trackId: string
  audioElement: HTMLAudioElement | null
  canAnalyseAudio: boolean // True ONLY for same-origin IndexedDB upload blob URLs (prevents CORS silence)
  className?: string
}

const VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

// GLSL ES 3.00 sonic aura shader (2-ring harmonic spectrum + radial bloom around the vinyl platter).
// Keeps transparent output premultiply-safe on both dark obsidian and bright porcelain themes.
const FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uEnergy;
  uniform float uBass;
  uniform float uMid;
  uniform float uTreble;
  uniform float uSeed;
  uniform float uOpacity;
  uniform float uIsDark;
  uniform vec3 uAccent;
  uniform vec3 uSecondary;

  varying vec2 vUv;

  void main() {
    vec2 p = vUv * 2.0 - 1.0;
    float dist = length(p);
    float angle = atan(p.y, p.x);

    // Dual harmonic wave around circumference
    float phase = uSeed * 6.28318;
    float waveA = sin(angle * 16.0 + uTime * 2.1 + phase) * 0.5 + 0.5;
    float waveB = cos(angle * 28.0 - uTime * 3.1 - phase * 0.5) * 0.5 + 0.5;
    float waveC = sin(angle * 8.0 + uTime * 1.15) * 0.5 + 0.5;
    float spectrum = mix(waveC, mix(waveA, waveB, 0.45), 0.7);

    // Primary audio-reactive ring just outside the vinyl rim (r ~= 0.61)
    float ringRadius = 0.61 + uBass * 0.048 + spectrum * (0.018 + uMid * 0.052 + uEnergy * 0.025);
    float ringThickness = 0.026 + uEnergy * 0.018;
    float ringGlow = exp(-pow((dist - ringRadius) / ringThickness, 2.0));

    // Secondary crisp outer harmonic trace
    float outerRadius = 0.72 + uMid * 0.065 + waveB * (0.016 + uTreble * 0.048);
    float outerRing = exp(-pow((dist - outerRadius) / 0.014, 2.0)) * (0.42 + uTreble * 0.55);

    // Subtle radial equalizer petals extending outward from the groove
    float petalMask = smoothstep(0.54, 0.59, dist) * smoothstep(0.95, 0.64, dist);
    float spokes = pow(abs(sin(angle * 24.0 + phase * 0.25)), 12.0);
    float petalReach = 0.62 + (0.06 + uBass * 0.12 + uMid * 0.09) * (0.4 + 0.6 * waveA);
    float petals = spokes * petalMask * smoothstep(petalReach, 0.55, dist) * (0.36 + uEnergy * 0.68);

    // Soft ambient cushion glow behind the vinyl
    float ambient = exp(-pow((dist - 0.52) / 0.25, 2.0)) * (0.22 + uBass * 0.24);

    // Clean fade before quad bounds so zero hard square edges appear
    float edgeFade = smoothstep(0.99, 0.76, dist);

    // Blend track accent and theme secondary smoothly around the circle
    float mixFactor = 0.5 + 0.5 * sin(angle * 2.0 + uTime * 0.65 + phase);
    vec3 col = mix(uAccent, uSecondary, mixFactor);

    // Boost crisp ring core highlight on dark themes; deepen saturation subtly on light themes
    float coreMix = clamp(ringGlow * 0.45 + outerRing * 0.25, 0.0, 1.0);
    vec3 finalColor = mix(col, mix(vec3(1.0), col, 0.35), uIsDark * coreMix);

    float intensity = (ringGlow * (0.68 + uEnergy * 0.45) + outerRing * 0.58 + petals + ambient) * edgeFade;
    float alphaBase = mix(0.76, 0.94, uIsDark);
    float alpha = clamp(intensity * alphaBase * uOpacity, 0.0, 0.94);

    gl_FragColor = vec4(finalColor, alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

// Lightweight 2-draw-call Three.js sonic halo & particle ring behind the turntable platter.
// Automatically pauses offscreen, respects prefers-reduced-motion, and suspends Web Audio in hidden tabs.
export function MusicAudioStage({
  accentHex,
  secondaryHex,
  isDarkTheme,
  isPlaying,
  enabled,
  trackId,
  audioElement,
  canAnalyseAudio,
  className = '',
}: MusicAudioStageProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const stateRef = useRef({
    accent: new THREE.Color(safeHexAccent(accentHex)),
    secondary: new THREE.Color(safeHexAccent(secondaryHex, '#818cf8')),
    isDark: isDarkTheme ? 1 : 0,
    isPlaying,
    seed: hashStringSeed(trackId),
    audioElement,
    canAnalyseAudio,
  })

  useEffect(() => {
    stateRef.current.accent.set(safeHexAccent(accentHex))
    stateRef.current.secondary.set(safeHexAccent(secondaryHex, '#818cf8'))
    stateRef.current.isDark = isDarkTheme ? 1 : 0
    stateRef.current.isPlaying = isPlaying
    stateRef.current.seed = hashStringSeed(trackId)
    stateRef.current.audioElement = audioElement
    stateRef.current.canAnalyseAudio = canAnalyseAudio
  }, [accentHex, audioElement, canAnalyseAudio, isDarkTheme, isPlaying, secondaryHex, trackId])

  useEffect(() => {
    if (!enabled) return
    const container = containerRef.current
    if (!container) return

    const isMobile = window.innerWidth < 768
    const reduced = prefersReducedMotion()

    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: false, // Smooth shaders + dots don't need costly MSAA
        alpha: true,
        powerPreference: 'high-performance',
        stencil: false,
        depth: false,
      })
    } catch {
      return
    }

    const getSize = () => ({
      w: Math.max(container.clientWidth, 240),
      h: Math.max(container.clientHeight, 240),
    })

    const initialSize = getSize()
    const initialSide = Math.min(initialSize.w, initialSize.h)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.0 : 1.25))
    renderer.setSize(initialSize.w, initialSize.h)
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.05
    renderer.domElement.style.display = 'block'
    renderer.domElement.style.width = '100%'
    renderer.domElement.style.height = '100%'
    container.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    const camera = new THREE.OrthographicCamera(
      -initialSize.w / Math.max(initialSide, 1),
      initialSize.w / Math.max(initialSide, 1),
      initialSize.h / Math.max(initialSide, 1),
      -initialSize.h / Math.max(initialSide, 1),
      0.1,
      10,
    )
    camera.position.z = 2

    const uniforms = {
      uTime: { value: 0 },
      uEnergy: { value: 0.18 },
      uBass: { value: 0.12 },
      uMid: { value: 0.1 },
      uTreble: { value: 0.08 },
      uSeed: { value: stateRef.current.seed },
      uOpacity: { value: 1.0 },
      uIsDark: { value: stateRef.current.isDark },
      uAccent: { value: stateRef.current.accent.clone() },
      uSecondary: { value: stateRef.current.secondary.clone() },
    }

    const planeGeo = new THREE.PlaneGeometry(2, 2)
    const haloMat = new THREE.ShaderMaterial({
      uniforms,
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
    })
    const haloMesh = new THREE.Mesh(planeGeo, haloMat)
    scene.add(haloMesh)

    // Soft circular sprite texture for orbiting frequency dust (32x32 minimal VRAM)
    const dotCanvas = document.createElement('canvas')
    dotCanvas.width = 32
    dotCanvas.height = 32
    const dotCtx = dotCanvas.getContext('2d')
    if (dotCtx) {
      const grad = dotCtx.createRadialGradient(16, 16, 1, 16, 16, 15)
      grad.addColorStop(0, 'rgba(255,255,255,1)')
      grad.addColorStop(0.45, 'rgba(255,255,255,0.45)')
      grad.addColorStop(1, 'rgba(255,255,255,0)')
      dotCtx.fillStyle = grad
      dotCtx.fillRect(0, 0, 32, 32)
    }
    const dotTex = new THREE.CanvasTexture(dotCanvas)

    const particleCount = isMobile ? 36 : 64
    const baseAngles = new Float32Array(particleCount)
    const baseRadii = new Float32Array(particleCount)
    const baseSpeeds = new Float32Array(particleCount)
    const positions = new Float32Array(particleCount * 3)

    for (let i = 0; i < particleCount; i++) {
      baseAngles[i] = (i / particleCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.14
      baseRadii[i] = 0.61 + Math.random() * 0.25
      baseSpeeds[i] = (Math.random() > 0.5 ? 1 : -1) * (0.08 + Math.random() * 0.16)
      positions[i * 3] = Math.cos(baseAngles[i]) * baseRadii[i]
      positions[i * 3 + 1] = Math.sin(baseAngles[i]) * baseRadii[i]
      positions[i * 3 + 2] = 0.1
    }

    const pointsGeo = new THREE.BufferGeometry()
    const posAttr = new THREE.BufferAttribute(positions, 3)
    posAttr.setUsage(THREE.DynamicDrawUsage)
    pointsGeo.setAttribute('position', posAttr)

    const pointsMat = new THREE.PointsMaterial({
      color: stateRef.current.accent.clone(),
      map: dotTex,
      size: isMobile ? 9 : 11,
      sizeAttenuation: false,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    })
    const points = new THREE.Points(pointsGeo, pointsMat)
    scene.add(points)

    // Precompile shaders to eliminate first-frame stutter
    renderer.compile(scene, camera)

    const timer = new THREE.Timer()
    timer.connect(document)

    let smoothBass = 0.1
    let smoothMid = 0.08
    let smoothTreble = 0.06
    let smoothEnergy = 0.15
    let isVisible = true
    let activeGraph: SharedAudioGraph | null = null

    const onVisibilityChange = () => {
      if (activeGraph) {
        if (document.hidden) {
          activeGraph.ctx.suspend().catch(() => {})
        } else if (stateRef.current.isPlaying) {
          activeGraph.ctx.resume().catch(() => {})
        }
      }
    }
    document.addEventListener('visibilitychange', onVisibilityChange)

    const resizeObserver = new ResizeObserver(() => {
      const { w, h } = getSize()
      const side = Math.min(w, h)
      camera.left = -w / Math.max(side, 1)
      camera.right = w / Math.max(side, 1)
      camera.top = h / Math.max(side, 1)
      camera.bottom = -h / Math.max(side, 1)
      camera.updateProjectionMatrix()
      renderer.setSize(w, h)
    })
    resizeObserver.observe(container)

    const animate = () => {
      if (!isVisible) return
      timer.update()
      const dt = Math.min(timer.getDelta(), 0.05)
      const elapsed = timer.getElapsed()
      const s = stateRef.current

      let targetBass = 0.08
      let targetMid = 0.06
      let targetTreble = 0.05

      // Use real FFT analysis only for safe same-origin uploaded audio blobs
      if (s.canAnalyseAudio && s.audioElement && s.isPlaying) {
        const graph = getOrCreateAudioGraph(s.audioElement)
        if (graph) {
          activeGraph = graph
          if (graph.ctx.state === 'suspended' && !document.hidden) {
            graph.ctx.resume().catch(() => {})
          }
          graph.analyser.getByteFrequencyData(graph.data)
          const bins = graph.data
          let bassSum = 0
          let midSum = 0
          let trebleSum = 0
          for (let i = 0; i < 10; i++) bassSum += bins[i]
          for (let i = 10; i < 28; i++) midSum += bins[i]
          for (let i = 28; i < Math.min(54, bins.length); i++) trebleSum += bins[i]
          targetBass = bassSum / (10 * 255)
          targetMid = midSum / (18 * 255)
          targetTreble = trebleSum / (26 * 255)
        }
      } else if (s.isPlaying && !reduced) {
        // Track-seeded harmonic envelope for YouTube/Drive/external streams (never risks CORS muting)
        const bpmPhase = elapsed * (1.85 + s.seed * 0.9)
        const beat = Math.pow(0.5 + 0.5 * Math.sin(bpmPhase * Math.PI), 3.0)
        targetBass = 0.24 + beat * 0.52
        targetMid = 0.18 + 0.34 * (0.5 + 0.5 * Math.sin(elapsed * 3.1 + s.seed * 12.0))
        targetTreble = 0.14 + 0.3 * (0.5 + 0.5 * Math.cos(elapsed * 5.2 + s.seed * 7.0))
      } else if (!reduced) {
        // Calm idle studio breathing when paused / waiting on facade
        targetBass = 0.08 + 0.05 * Math.sin(elapsed * 0.9 + s.seed * 4.0)
        targetMid = 0.06 + 0.04 * Math.cos(elapsed * 0.7)
        targetTreble = 0.05 + 0.03 * Math.sin(elapsed * 1.15)
      }

      const targetEnergy = (targetBass * 0.5 + targetMid * 0.32 + targetTreble * 0.18) * (s.isPlaying ? 1.15 : 0.72)
      const smoothing = Math.min(1, dt * (s.isPlaying ? 8.5 : 3.5))
      smoothBass += (targetBass - smoothBass) * smoothing
      smoothMid += (targetMid - smoothMid) * smoothing
      smoothTreble += (targetTreble - smoothTreble) * smoothing
      smoothEnergy += (targetEnergy - smoothEnergy) * smoothing

      const colorLerp = Math.min(1, dt * 4.8)
      uniforms.uAccent.value.lerp(s.accent, colorLerp)
      uniforms.uSecondary.value.lerp(s.secondary, colorLerp)
      uniforms.uIsDark.value += (s.isDark - uniforms.uIsDark.value) * colorLerp
      uniforms.uSeed.value += (s.seed - uniforms.uSeed.value) * Math.min(1, dt * 2.5)
      uniforms.uTime.value = reduced ? 0 : elapsed * (s.isPlaying ? 1.05 : 0.35)
      uniforms.uBass.value = smoothBass
      uniforms.uMid.value = smoothMid
      uniforms.uTreble.value = smoothTreble
      uniforms.uEnergy.value = smoothEnergy

      pointsMat.color.copy(uniforms.uAccent.value)
      pointsMat.opacity = 0.24 + smoothEnergy * 0.58

      if (!reduced) {
        const arr = posAttr.array as Float32Array
        const orbitBoost = s.isPlaying ? 1.65 : 0.45
        for (let i = 0; i < particleCount; i++) {
          const ang = baseAngles[i] + elapsed * baseSpeeds[i] * orbitBoost
          const rad = baseRadii[i] + smoothBass * 0.095 + Math.sin(elapsed * 2.2 + i) * 0.012
          arr[i * 3] = Math.cos(ang) * rad
          arr[i * 3 + 1] = Math.sin(ang) * rad
        }
        posAttr.needsUpdate = true
      }

      renderer.render(scene, camera)
    }

    const observer = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true
        if (isVisible && !reduced) {
          timer.update()
          renderer.setAnimationLoop(animate)
        } else {
          renderer.setAnimationLoop(null)
        }
      },
      { threshold: 0.01 },
    )
    observer.observe(container)

    if (reduced) {
      animate()
    } else {
      renderer.setAnimationLoop(animate)
    }

    return () => {
      observer.disconnect()
      resizeObserver.disconnect()
      document.removeEventListener('visibilitychange', onVisibilityChange)
      renderer.setAnimationLoop(null)
      timer.dispose()
      planeGeo.dispose()
      haloMat.dispose()
      pointsGeo.dispose()
      pointsMat.dispose()
      dotTex.dispose()
      renderer.dispose()
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement)
      }
    }
  }, [enabled])

  if (!enabled) return null

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
    />
  )
}
