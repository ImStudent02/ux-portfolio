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

function buildGeometry(id: FormId): THREE.BufferGeometry {
  switch (id) {
    case 'trefoil-twist':
      return new THREE.TorusKnotGeometry(1.06, 0.22, 128, 18, 3, 5)
    case 'icosa-crystal':
      return new THREE.IcosahedronGeometry(1.42, 0)
    case 'octa-prism':
      return new THREE.OctahedronGeometry(1.48, 1)
    case 'torus-halo':
      return new THREE.TorusGeometry(1.22, 0.34, 24, 96)
    case 'dodeca-gem':
      return new THREE.DodecahedronGeometry(1.38, 0)
    default:
      return new THREE.TorusKnotGeometry(1.16, 0.25, 140, 20, 2, 3)
  }
}

// Living, dynamically morphing Three.js sculpture:
// - Picks a random geometry on every visit so no two visitors start the same.
// - Smoothly auto-morphs every ~9s AND instantly whenever morphSignal fires.
// - Emits an expanding 3D shockwave ring on every click/tap.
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
    pulseRef.current.energy = Math.min(2.2, pulseRef.current.energy + 1.25)
    pulseRef.current.targetX = shockwaveSignal.x * 0.85
    pulseRef.current.targetY = shockwaveSignal.y * 0.6
  }, [shockwaveSignal])

  useEffect(() => {
    if (morphSignal === 0) return
    pulseRef.current.morphRequested += 1
  }, [morphSignal])

  useEffect(() => {
    if (!enabled) return
    const container = containerRef.current
    if (!container) return

    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      })
    } catch {
      return
    }

    const reduced = prefersReducedMotion()
    const isMobile = window.innerWidth < 768
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2))
    renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight)
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.08
    renderer.domElement.style.display = 'block'
    renderer.domElement.style.width = '100%'
    renderer.domElement.style.height = '100%'
    container.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(
      45,
      (container.clientWidth || window.innerWidth) / Math.max(container.clientHeight || window.innerHeight, 1),
      0.1,
      100,
    )
    camera.position.set(0, 0.1, 6.8)

    scene.add(new THREE.AmbientLight(0xffffff, 0.6))
    const keyLight = new THREE.DirectionalLight(0xffffff, 2.0)
    keyLight.position.set(4, 5, 5)
    scene.add(keyLight)

    const rimLight = new THREE.PointLight(targetColorsRef.current.secondary.clone(), 16, 22)
    rimLight.position.set(-4.5, -2.5, 3)
    scene.add(rimLight)

    const fillLight = new THREE.PointLight(targetColorsRef.current.primary.clone(), 13, 22)
    fillLight.position.set(3.8, 2.2, 2.5)
    scene.add(fillLight)

    const sculpture = new THREE.Group()
    sculpture.position.z = -0.6
    scene.add(sculpture)

    // Pick a fresh random geometry per visitor so the hero never looks identical twice
    const initialFormId = pickNonRepeating('3d-form', SCULPTURE_FORMS.map((f) => f.id))
    const initialForm = SCULPTURE_FORMS.find((f) => f.id === initialFormId) ?? SCULPTURE_FORMS[0]
    setSculptureForm(initialForm.label)

    const knotMat = new THREE.MeshPhysicalMaterial({
      color: targetColorsRef.current.primary.clone(),
      emissive: targetColorsRef.current.secondary.clone(),
      emissiveIntensity: 0.24,
      roughness: 0.24,
      metalness: 0.58,
      clearcoat: 0.9,
      clearcoatRoughness: 0.16,
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
    })
    const knotMesh = new THREE.Mesh(buildGeometry(initialForm.id), knotMat)
    sculpture.add(knotMesh)

    const shellGeo = new THREE.IcosahedronGeometry(2.35, 1)
    const shellMat = new THREE.MeshBasicMaterial({
      color: targetColorsRef.current.secondary.clone(),
      wireframe: true,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
    })
    const shellMesh = new THREE.Mesh(shellGeo, shellMat)
    sculpture.add(shellMesh)

    const ringGeo = new THREE.TorusGeometry(2.9, 0.018, 12, 120)
    const ringMat = new THREE.MeshBasicMaterial({
      color: targetColorsRef.current.primary.clone(),
      transparent: true,
      opacity: 0.44,
      depthWrite: false,
    })
    const ringMesh = new THREE.Mesh(ringGeo, ringMat)
    ringMesh.rotation.set(Math.PI * 0.42, 0.28, 0)
    sculpture.add(ringMesh)

    const waveGeo = new THREE.TorusGeometry(1.3, 0.032, 12, 96)
    const waveMat = new THREE.MeshBasicMaterial({
      color: targetColorsRef.current.primary.clone(),
      transparent: true,
      opacity: 0,
      depthWrite: false,
    })
    const waveMesh = new THREE.Mesh(waveGeo, waveMat)
    sculpture.add(waveMesh)

    // Soft glowing circular dot texture
    const dotCanvas = document.createElement('canvas')
    dotCanvas.width = 64
    dotCanvas.height = 64
    const dotCtx = dotCanvas.getContext('2d')
    if (dotCtx) {
      const grad = dotCtx.createRadialGradient(32, 32, 2, 32, 32, 30)
      grad.addColorStop(0, 'rgba(255,255,255,1)')
      grad.addColorStop(0.45, 'rgba(255,255,255,0.55)')
      grad.addColorStop(1, 'rgba(255,255,255,0)')
      dotCtx.fillStyle = grad
      dotCtx.fillRect(0, 0, 64, 64)
    }
    const dotTexture = new THREE.CanvasTexture(dotCanvas)

    const particleCount = isMobile ? 75 : 185
    const positions = new Float32Array(particleCount * 3)
    for (let i = 0; i < particleCount; i++) {
      const r = 3.6 + Math.random() * 5.2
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
      size: isMobile ? 0.17 : 0.14,
      transparent: true,
      opacity: 0.58,
      sizeAttenuation: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
    })
    const particles = new THREE.Points(particleGeo, particleMat)
    scene.add(particles)

    // Smooth morph state machine (shrink -> swap geometry -> spring open + shockwave)
    let morphPhase: 'idle' | 'shrinking' | 'growing' = 'idle'
    let morphScale = 1
    let lastHandledMorph = pulseRef.current.morphRequested
    let autoMorphTimer = 0
    const orbitDir = Math.random() > 0.5 ? 1 : -1

    const beginMorph = () => {
      if (morphPhase !== 'idle' || reduced) return
      morphPhase = 'shrinking'
    }

    const swapGeometry = () => {
      const nextId = pickNonRepeating('3d-form', SCULPTURE_FORMS.map((f) => f.id))
      const nextForm = SCULPTURE_FORMS.find((f) => f.id === nextId) ?? SCULPTURE_FORMS[0]
      const oldGeo = knotMesh.geometry
      knotMesh.geometry = buildGeometry(nextForm.id)
      oldGeo.dispose()
      ringMesh.rotation.set(
        Math.PI * (0.2 + Math.random() * 0.6),
        Math.random() * Math.PI,
        Math.random() * 0.6,
      )
      setSculptureForm(nextForm.label)
      pulseRef.current.energy = Math.min(2.0, pulseRef.current.energy + 0.9)
    }

    const onPointerMove = (e: PointerEvent) => {
      pulseRef.current.targetX = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1
      pulseRef.current.targetY = -(e.clientY / Math.max(window.innerHeight, 1)) * 2 + 1
    }
    const onScroll = () => {
      const maxScroll = Math.max(window.innerHeight * 1.2, 1)
      pulseRef.current.scroll = Math.min(1, window.scrollY / maxScroll)
    }
    window.addEventListener('pointermove', onPointerMove, { passive: true })
    window.addEventListener('scroll', onScroll, { passive: true })

    const onResize = () => {
      const width = container.clientWidth || window.innerWidth
      const height = Math.max(container.clientHeight || window.innerHeight, 1)
      camera.aspect = width / height
      camera.updateProjectionMatrix()
      renderer.setSize(width, height)
    }
    onResize()
    window.addEventListener('resize', onResize)

    const timer = new THREE.Timer()
    timer.connect(document)

    const animate = () => {
      timer.update()
      const dt = Math.min(timer.getDelta(), 0.05)
      const elapsed = timer.getElapsed()
      const p = pulseRef.current

      // Trigger morph from button/rain or automatic living cycle every ~9.5s
      if (p.morphRequested !== lastHandledMorph) {
        lastHandledMorph = p.morphRequested
        autoMorphTimer = 0
        beginMorph()
      } else if (!reduced) {
        autoMorphTimer += dt
        if (autoMorphTimer >= 9.5) {
          autoMorphTimer = 0
          beginMorph()
        }
      }

      if (morphPhase === 'shrinking') {
        morphScale = Math.max(0.08, morphScale - dt * 3.4)
        knotMesh.rotation.y += dt * 4.5
        if (morphScale <= 0.1) {
          swapGeometry()
          morphPhase = 'growing'
        }
      } else if (morphPhase === 'growing') {
        morphScale = Math.min(1, morphScale + dt * 2.8)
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
      fillLight.color.lerp(targetColorsRef.current.primary, lerpAlpha)
      rimLight.color.lerp(targetColorsRef.current.secondary, lerpAlpha)

      p.energy *= Math.pow(0.11, dt)
      if (p.energy < 0.002) p.energy = 0

      const waveProgress = 1 - Math.min(1, p.energy / 1.4)
      waveMesh.scale.setScalar(0.8 + waveProgress * 2.6)
      waveMesh.lookAt(camera.position)
      waveMat.opacity = Math.min(0.85, p.energy * 0.55)

      p.pointerX += (p.targetX - p.pointerX) * Math.min(1, dt * 3.8)
      p.pointerY += (p.targetY - p.pointerY) * Math.min(1, dt * 3.8)

      const width = container.clientWidth || window.innerWidth
      const baseScale = width < 640 ? 0.62 : width < 1024 ? 0.82 : 1
      const shockScale = 1 + Math.sin(elapsed * 20) * 0.04 * p.energy + p.energy * 0.13
      sculpture.scale.setScalar(baseScale * shockScale)
      knotMesh.scale.setScalar(morphScale)

      if (!reduced) {
        const spinBoost = 1 + p.energy * 3.0
        knotMesh.rotation.x += dt * 0.2 * spinBoost * orbitDir
        knotMesh.rotation.y += dt * 0.3 * spinBoost
        shellMesh.rotation.x -= dt * 0.09 * spinBoost
        shellMesh.rotation.y += dt * 0.13 * spinBoost * orbitDir
        ringMesh.rotation.z += dt * 0.22 * spinBoost
        particles.rotation.y = elapsed * 0.032 * orbitDir + p.pointerX * 0.18
        particles.rotation.x = p.pointerY * 0.09
      }

      sculpture.position.x = p.pointerX * (width < 640 ? 0.25 : 0.55)
      sculpture.position.y = p.pointerY * 0.28 - p.scroll * 0.85
      knotMat.emissiveIntensity = 0.22 + p.energy * 0.72

      renderer.render(scene, camera)
    }

    if (reduced) {
      animate()
    } else {
      renderer.setAnimationLoop(animate)
    }

    return () => {
      renderer.setAnimationLoop(null)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onResize)
      timer.dispose()
      knotMesh.geometry.dispose()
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
