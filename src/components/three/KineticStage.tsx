import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { getThemeMeta } from '@/data/themes'
import { useSurprise } from '@/motion/SurpriseProvider'
import { pickNonRepeating, prefersReducedMotion } from '@/motion/surpriseEngine'
import type { ThemeId } from '@/types/portfolio'

interface KineticStageProps {
  themeId: ThemeId
  enabled: boolean
  className?: string
}

const SCULPTURE_FORMS = [
  { id: 'torus-knot', label: 'Torus Knot' },
  { id: 'trefoil-twist', label: 'Twist Knot' },
  { id: 'icosa-crystal', label: 'Crystal' },
  { id: 'octa-prism', label: 'Octa Core' },
  { id: 'torus-halo', label: 'Gyro Ring' },
  { id: 'dodeca-gem', label: 'Dodeca Gem' },
] as const

type FormId = (typeof SCULPTURE_FORMS)[number]['id']

// Lightweight procedural geometries (~3.5x fewer triangles while staying silky smooth)
function buildGeometry(id: FormId): THREE.BufferGeometry {
  switch (id) {
    case 'trefoil-twist':
      return new THREE.TorusKnotGeometry(1.06, 0.22, 68, 12, 3, 5)
    case 'icosa-crystal':
      return new THREE.IcosahedronGeometry(1.42, 0)
    case 'octa-prism':
      return new THREE.OctahedronGeometry(1.48, 1)
    case 'torus-halo':
      return new THREE.TorusGeometry(1.22, 0.34, 14, 48)
    case 'dodeca-gem':
      return new THREE.DodecahedronGeometry(1.38, 0)
    default:
      return new THREE.TorusKnotGeometry(1.16, 0.25, 72, 12, 2, 3)
  }
}

// Performance-tuned morphing Three.js sculpture:
// - Uses MeshStandardMaterial (much faster than clearcoat MeshPhysicalMaterial).
// - Uses Hemisphere + 2 Directional lights (no costly per-pixel PointLights).
// - Caps DPR at 1.5 desktop / 1.25 mobile & disables MSAA on mobile.
// - Automatically PAUSES the render loop via IntersectionObserver when scrolled off-screen.
export function KineticStage({ themeId, enabled, className = '' }: KineticStageProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const { shockwaveSignal, morphSignal, setSculptureForm } = useSurprise()

  const targetColorsRef = useRef({
    primary: new THREE.Color(getThemeMeta(themeId).threePrimary),
    secondary: new THREE.Color(getThemeMeta(themeId).threeSecondary),
    particles: new THREE.Color(getThemeMeta(themeId).threeParticles),
  })

  const pulseRef = useRef({
    energy: 0,
    targetX: 0,
    targetY: 0,
    pointerX: 0,
    pointerY: 0,
    scroll: 0,
    morphRequested: 0,
  })

  useEffect(() => {
    const meta = getThemeMeta(themeId)
    targetColorsRef.current.primary.set(meta.threePrimary)
    targetColorsRef.current.secondary.set(meta.threeSecondary)
    targetColorsRef.current.particles.set(meta.threeParticles)
  }, [themeId])

  useEffect(() => {
    if (shockwaveSignal.id === 0) return
    pulseRef.current.energy = Math.min(2.0, pulseRef.current.energy + 1.15)
    pulseRef.current.targetX = shockwaveSignal.x * 0.75
    pulseRef.current.targetY = shockwaveSignal.y * 0.55
  }, [shockwaveSignal])

  useEffect(() => {
    if (morphSignal === 0) return
    pulseRef.current.morphRequested += 1
  }, [morphSignal])

  useEffect(() => {
    if (!enabled) return
    const container = containerRef.current
    if (!container) return

    const isMobile = window.innerWidth < 768
    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isMobile,
        alpha: true,
        powerPreference: 'high-performance',
        stencil: false,
        depth: true,
      })
    } catch {
      return
    }

    const reduced = prefersReducedMotion()
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.5))
    renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight)
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.05
    renderer.domElement.style.display = 'block'
    renderer.domElement.style.width = '100%'
    renderer.domElement.style.height = '100%'
    container.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(
      45,
      (container.clientWidth || window.innerWidth) / Math.max(container.clientHeight || window.innerHeight, 1),
      0.1,
      50,
    )
    camera.position.set(0, 0.1, 6.8)

    // Fast lighting rig: 1 Hemisphere + 2 Directional (dramatically cheaper than PointLights)
    const hemiLight = new THREE.HemisphereLight(0xffffff, 0x1e293b, 0.9)
    scene.add(hemiLight)

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.9)
    keyLight.position.set(4, 5, 5)
    scene.add(keyLight)

    const rimLight = new THREE.DirectionalLight(targetColorsRef.current.secondary.clone(), 1.4)
    rimLight.position.set(-4, -3, 2)
    scene.add(rimLight)

    const sculpture = new THREE.Group()
    sculpture.position.z = -0.6
    scene.add(sculpture)

    // Pick a random starting form per visit
    const initialFormId = pickNonRepeating('3d-form', SCULPTURE_FORMS.map((f) => f.id))
    const initialForm = SCULPTURE_FORMS.find((f) => f.id === initialFormId) ?? SCULPTURE_FORMS[0]
    setSculptureForm(initialForm.label)

    // Cache geometries once so morphing never allocates/stutters mid-animation
    const geoCache = new Map<FormId, THREE.BufferGeometry>()
    const getGeo = (id: FormId) => {
      let g = geoCache.get(id)
      if (!g) {
        g = buildGeometry(id)
        geoCache.set(id, g)
      }
      return g
    }

    const knotMat = new THREE.MeshStandardMaterial({
      color: targetColorsRef.current.primary.clone(),
      emissive: targetColorsRef.current.secondary.clone(),
      emissiveIntensity: 0.24,
      roughness: 0.22,
      metalness: 0.65,
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
    })
    const knotMesh = new THREE.Mesh(getGeo(initialForm.id), knotMat)
    sculpture.add(knotMesh)

    const shellGeo = new THREE.IcosahedronGeometry(2.35, 1)
    const shellMat = new THREE.MeshBasicMaterial({
      color: targetColorsRef.current.secondary.clone(),
      wireframe: true,
      transparent: true,
      opacity: 0.2,
      depthWrite: false,
    })
    const shellMesh = new THREE.Mesh(shellGeo, shellMat)
    sculpture.add(shellMesh)

    const ringGeo = new THREE.TorusGeometry(2.9, 0.018, 8, 64)
    const ringMat = new THREE.MeshBasicMaterial({
      color: targetColorsRef.current.primary.clone(),
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    })
    const ringMesh = new THREE.Mesh(ringGeo, ringMat)
    ringMesh.rotation.set(Math.PI * 0.42, 0.28, 0)
    sculpture.add(ringMesh)

    const waveGeo = new THREE.TorusGeometry(1.3, 0.032, 8, 48)
    const waveMat = new THREE.MeshBasicMaterial({
      color: targetColorsRef.current.primary.clone(),
      transparent: true,
      opacity: 0,
      depthWrite: false,
    })
    const waveMesh = new THREE.Mesh(waveGeo, waveMat)
    sculpture.add(waveMesh)

    // Tiny soft radial dot texture (32x32 is plenty and cuts GPU texture sampling cost)
    const dotCanvas = document.createElement('canvas')
    dotCanvas.width = 32
    dotCanvas.height = 32
    const dotCtx = dotCanvas.getContext('2d')
    if (dotCtx) {
      const grad = dotCtx.createRadialGradient(16, 16, 1, 16, 16, 15)
      grad.addColorStop(0, 'rgba(255,255,255,1)')
      grad.addColorStop(0.5, 'rgba(255,255,255,0.5)')
      grad.addColorStop(1, 'rgba(255,255,255,0)')
      dotCtx.fillStyle = grad
      dotCtx.fillRect(0, 0, 32, 32)
    }
    const dotTexture = new THREE.CanvasTexture(dotCanvas)

    const particleCount = isMobile ? 55 : 120
    const positions = new Float32Array(particleCount * 3)
    for (let i = 0; i < particleCount; i++) {
      const r = 3.6 + Math.random() * 5.0
      const theta = Math.random() * Math.PI * 2
      const phi = Math.acos(2 * Math.random() - 1)
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta)
      positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta) * 0.72
      positions[i * 3 + 2] = r * Math.cos(phi) - 1.8
    }
    const particleGeo = new THREE.BufferGeometry()
    particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    const particleMat = new THREE.PointsMaterial({
      color: targetColorsRef.current.particles.clone(),
      map: dotTexture,
      size: isMobile ? 0.19 : 0.15,
      transparent: true,
      opacity: 0.56,
      sizeAttenuation: true,
      depthWrite: false,
    })
    const particles = new THREE.Points(particleGeo, particleMat)
    scene.add(particles)

    // Warm up shaders before first frame to avoid first-frame stutter
    renderer.compile(scene, camera)

    let morphPhase: 'idle' | 'shrinking' | 'growing' = 'idle'
    let morphScale = 1
    let lastHandledMorph = pulseRef.current.morphRequested
    let autoMorphTimer = 0
    let isVisible = true
    const orbitDir = Math.random() > 0.5 ? 1 : -1

    const swapGeometry = () => {
      const nextId = pickNonRepeating('3d-form', SCULPTURE_FORMS.map((f) => f.id))
      const nextForm = SCULPTURE_FORMS.find((f) => f.id === nextId) ?? SCULPTURE_FORMS[0]
      knotMesh.geometry = getGeo(nextForm.id)
      ringMesh.rotation.set(
        Math.PI * (0.2 + Math.random() * 0.6),
        Math.random() * Math.PI,
        Math.random() * 0.6,
      )
      setSculptureForm(nextForm.label)
      pulseRef.current.energy = Math.min(2.0, pulseRef.current.energy + 0.85)
    }

    const onPointerMove = (e: PointerEvent) => {
      if (!isVisible) return
      pulseRef.current.targetX = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1
      pulseRef.current.targetY = -(e.clientY / Math.max(window.innerHeight, 1)) * 2 + 1
    }
    const onScroll = () => {
      const maxScroll = Math.max(window.innerHeight * 1.2, 1)
      pulseRef.current.scroll = Math.min(1, window.scrollY / maxScroll)
    }
    window.addEventListener('pointermove', onPointerMove, { passive: true })
    window.addEventListener('scroll', onScroll, { passive: true })

    let resizeRaf = 0
    const onResize = () => {
      if (resizeRaf) return
      resizeRaf = window.requestAnimationFrame(() => {
        resizeRaf = 0
        const width = container.clientWidth || window.innerWidth
        const height = Math.max(container.clientHeight || window.innerHeight, 1)
        camera.aspect = width / height
        camera.updateProjectionMatrix()
        renderer.setSize(width, height)
      })
    }
    window.addEventListener('resize', onResize, { passive: true })

    const timer = new THREE.Timer()
    timer.connect(document)

    const animate = () => {
      if (!isVisible) return
      timer.update()
      const dt = Math.min(timer.getDelta(), 0.05)
      const elapsed = timer.getElapsed()
      const p = pulseRef.current

      if (p.morphRequested !== lastHandledMorph) {
        lastHandledMorph = p.morphRequested
        autoMorphTimer = 0
        if (morphPhase === 'idle' && !reduced) morphPhase = 'shrinking'
      } else if (!reduced) {
        autoMorphTimer += dt
        if (autoMorphTimer >= 10 && morphPhase === 'idle') {
          autoMorphTimer = 0
          morphPhase = 'shrinking'
        }
      }

      if (morphPhase === 'shrinking') {
        morphScale = Math.max(0.08, morphScale - dt * 3.6)
        knotMesh.rotation.y += dt * 4.2
        if (morphScale <= 0.1) {
          swapGeometry()
          morphPhase = 'growing'
        }
      } else if (morphPhase === 'growing') {
        morphScale = Math.min(1, morphScale + dt * 3.0)
        if (morphScale >= 0.995) {
          morphScale = 1
          morphPhase = 'idle'
        }
      }

      const lerpAlpha = Math.min(1, dt * 4.5)
      knotMat.color.lerp(targetColorsRef.current.primary, lerpAlpha)
      knotMat.emissive.lerp(targetColorsRef.current.secondary, lerpAlpha)
      shellMat.color.lerp(targetColorsRef.current.secondary, lerpAlpha)
      ringMat.color.lerp(targetColorsRef.current.primary, lerpAlpha)
      waveMat.color.lerp(targetColorsRef.current.primary, lerpAlpha)
      particleMat.color.lerp(targetColorsRef.current.particles, lerpAlpha)
      rimLight.color.lerp(targetColorsRef.current.secondary, lerpAlpha)

      p.energy *= Math.pow(0.11, dt)
      if (p.energy < 0.002) p.energy = 0

      // Skip wave matrix work completely when idle
      if (p.energy > 0.01) {
        waveMesh.visible = true
        const waveProgress = 1 - Math.min(1, p.energy / 1.4)
        waveMesh.scale.setScalar(0.8 + waveProgress * 2.5)
        waveMesh.lookAt(camera.position)
        waveMat.opacity = Math.min(0.82, p.energy * 0.52)
      } else {
        waveMesh.visible = false
      }

      p.pointerX += (p.targetX - p.pointerX) * Math.min(1, dt * 3.8)
      p.pointerY += (p.targetY - p.pointerY) * Math.min(1, dt * 3.8)

      const width = container.clientWidth || window.innerWidth
      const baseScale = width < 640 ? 0.62 : width < 1024 ? 0.82 : 1
      const shockScale = 1 + Math.sin(elapsed * 18) * 0.035 * p.energy + p.energy * 0.11
      sculpture.scale.setScalar(baseScale * shockScale)
      knotMesh.scale.setScalar(morphScale)

      if (!reduced) {
        const spinBoost = 1 + p.energy * 2.6
        knotMesh.rotation.x += dt * 0.2 * spinBoost * orbitDir
        knotMesh.rotation.y += dt * 0.28 * spinBoost
        shellMesh.rotation.x -= dt * 0.08 * spinBoost
        shellMesh.rotation.y += dt * 0.12 * spinBoost * orbitDir
        ringMesh.rotation.z += dt * 0.2 * spinBoost
        particles.rotation.y = elapsed * 0.028 * orbitDir + p.pointerX * 0.16
        particles.rotation.x = p.pointerY * 0.08
      }

      sculpture.position.x = p.pointerX * (width < 640 ? 0.22 : 0.48)
      sculpture.position.y = p.pointerY * 0.24 - p.scroll * 0.8
      knotMat.emissiveIntensity = 0.22 + p.energy * 0.65

      renderer.render(scene, camera)
    }

    // Automatically pause WebGL rendering whenever the hero scrolls out of view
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
      renderer.setAnimationLoop(null)
      if (resizeRaf) window.cancelAnimationFrame(resizeRaf)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onResize)
      timer.dispose()
      geoCache.forEach((g) => g.dispose())
      geoCache.clear()
      knotMat.dispose()
      shellGeo.dispose()
      shellMat.dispose()
      ringGeo.dispose()
      ringMat.dispose()
      waveGeo.dispose()
      waveMat.dispose()
      particleGeo.dispose()
      particleMat.dispose()
      dotTexture.dispose()
      renderer.dispose()
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement)
      }
    }
  }, [enabled, setSculptureForm])

  if (!enabled) return null

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
    />
  )
}
