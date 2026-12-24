import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { getThemeMeta } from '@/data/themes'
import { useSurprise } from '@/motion/SurpriseProvider'
import { prefersReducedMotion } from '@/motion/surpriseEngine'
import type { ThemeId } from '@/types/portfolio'

interface KineticStageProps {
  themeId: ThemeId
  enabled: boolean
  className?: string
}

// Reusable interactive Three.js sculpture for the hero background.
// Uses THREE.Timer + setAnimationLoop (Three.js r188 best practices), caps DPR at 2,
// smoothly lerps theme colors, and reacts to pointer motion, scroll, and click shockwaves.
export function KineticStage({ themeId, enabled, className = '' }: KineticStageProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const { shockwaveSignal } = useSurprise()
  const [webglFailed, setWebglFailed] = useState(false)

  const targetColorsRef = useRef({
    primary: new THREE.Color(getThemeMeta(themeId).threePrimary),
    secondary: new THREE.Color(getThemeMeta(themeId).threeSecondary),
    particles: new THREE.Color(getThemeMeta(themeId).threeParticles),
  })

  const pulseRef = useRef({ energy: 0, targetX: 0, targetY: 0, pointerX: 0, pointerY: 0, scroll: 0 })

  // Update target colors when theme changes (no shader rebuilds or geometry recreation)
  useEffect(() => {
    const meta = getThemeMeta(themeId)
    targetColorsRef.current.primary.set(meta.threePrimary)
    targetColorsRef.current.secondary.set(meta.threeSecondary)
    targetColorsRef.current.particles.set(meta.threeParticles)
  }, [themeId])

  // Trigger a physical elastic wave impulse whenever the user clicks anywhere or hits Shockwave
  useEffect(() => {
    if (shockwaveSignal.id === 0) return
    pulseRef.current.energy = Math.min(1.8, pulseRef.current.energy + 0.95)
    pulseRef.current.targetX = shockwaveSignal.x * 0.65
    pulseRef.current.targetY = shockwaveSignal.y * 0.45
  }, [shockwaveSignal])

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
      setWebglFailed(true)
      return
    }

    const reduced = prefersReducedMotion()
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight)
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.08
    renderer.domElement.style.display = 'block'
    renderer.domElement.style.width = '100%'
    renderer.domElement.style.height = '100%'
    container.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(
      46,
      (container.clientWidth || window.innerWidth) / Math.max(container.clientHeight || window.innerHeight, 1),
      0.1,
      100,
    )
    camera.position.set(0, 0.2, 6.2)

    // Balanced three-point lighting for crisp glass-like highlights across light & dark themes
    const ambient = new THREE.AmbientLight(0xffffff, 0.65)
    scene.add(ambient)

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.2)
    keyLight.position.set(4, 5, 5)
    scene.add(keyLight)

    const rimLight = new THREE.PointLight(targetColorsRef.current.secondary.clone(), 16, 20)
    rimLight.position.set(-4, -2, 3)
    scene.add(rimLight)

    const fillLight = new THREE.PointLight(targetColorsRef.current.primary.clone(), 14, 20)
    fillLight.position.set(3.5, 2.2, 2.5)
    scene.add(fillLight)

    const sculpture = new THREE.Group()
    scene.add(sculpture)

    // 1. Core sculpted torus knot with silky sheen
    const knotGeo = new THREE.TorusKnotGeometry(1.18, 0.3, 140, 20, 2, 3)
    const knotMat = new THREE.MeshPhysicalMaterial({
      color: targetColorsRef.current.primary.clone(),
      emissive: targetColorsRef.current.secondary.clone(),
      emissiveIntensity: 0.22,
      roughness: 0.22,
      metalness: 0.55,
      clearcoat: 0.85,
      clearcoatRoughness: 0.16,
      transparent: true,
      opacity: 0.82,
    })
    const knotMesh = new THREE.Mesh(knotGeo, knotMat)
    sculpture.add(knotMesh)

    // 2. Outer architectural wireframe shell
    const shellGeo = new THREE.IcosahedronGeometry(2.15, 1)
    const shellMat = new THREE.MeshBasicMaterial({
      color: targetColorsRef.current.secondary.clone(),
      wireframe: true,
      transparent: true,
      opacity: 0.2,
    })
    const shellMesh = new THREE.Mesh(shellGeo, shellMat)
    sculpture.add(shellMesh)

    // 3. Tilted orbital halo ring
    const ringGeo = new THREE.TorusGeometry(2.7, 0.018, 12, 120)
    const ringMat = new THREE.MeshBasicMaterial({
      color: targetColorsRef.current.primary.clone(),
      transparent: true,
      opacity: 0.42,
    })
    const ringMesh = new THREE.Mesh(ringGeo, ringMat)
    ringMesh.rotation.set(Math.PI * 0.42, 0.28, 0)
    sculpture.add(ringMesh)

    // 4. Lightweight ambient particle constellation
    const particleCount = window.innerWidth < 768 ? 110 : 220
    const positions = new Float32Array(particleCount * 3)
    for (let i = 0; i < particleCount; i++) {
      const r = 3.2 + Math.random() * 5.2
      const theta = Math.random() * Math.PI * 2
      const phi = Math.acos(2 * Math.random() - 1)
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta)
      positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta) * 0.72
      positions[i * 3 + 2] = r * Math.cos(phi) - 1.5
    }
    const particleGeo = new THREE.BufferGeometry()
    particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    const particleMat = new THREE.PointsMaterial({
      color: targetColorsRef.current.particles.clone(),
      size: 0.048,
      transparent: true,
      opacity: 0.65,
      sizeAttenuation: true,
      depthWrite: false,
    })
    const particles = new THREE.Points(particleGeo, particleMat)
    scene.add(particles)

    // Track pointer and scroll smoothly (passive listeners for zero scroll jank)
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

    // Keep camera projection synced on resize
    const onResize = () => {
      const width = container.clientWidth || window.innerWidth
      const height = Math.max(container.clientHeight || window.innerHeight, 1)
      camera.aspect = width / height
      camera.updateProjectionMatrix()
      renderer.setSize(width, height)
      // Slightly scale sculpture down on narrow mobile screens for clean framing
      const compactScale = width < 640 ? 0.68 : width < 1024 ? 0.85 : 1
      sculpture.scale.setScalar(compactScale)
    }
    onResize()
    window.addEventListener('resize', onResize)

    // Modern Three.js Timer (automatically freezes delta when tab is hidden)
    const timer = new THREE.Timer()
    timer.connect(document)

    const animate = () => {
      timer.update()
      const dt = Math.min(timer.getDelta(), 0.05)
      const elapsed = timer.getElapsed()
      const p = pulseRef.current

      // Smoothly interpolate theme colors so theme changes feel cinematic in 3D too
      const lerpAlpha = Math.min(1, dt * 4.5)
      knotMat.color.lerp(targetColorsRef.current.primary, lerpAlpha)
      knotMat.emissive.lerp(targetColorsRef.current.secondary, lerpAlpha)
      shellMat.color.lerp(targetColorsRef.current.secondary, lerpAlpha)
      ringMat.color.lerp(targetColorsRef.current.primary, lerpAlpha)
      particleMat.color.lerp(targetColorsRef.current.particles, lerpAlpha)
      fillLight.color.lerp(targetColorsRef.current.primary, lerpAlpha)
      rimLight.color.lerp(targetColorsRef.current.secondary, lerpAlpha)

      // Smoothly decay click shockwave energy
      p.energy *= Math.pow(0.08, dt)
      if (p.energy < 0.002) p.energy = 0

      // Smooth pointer follow
      p.pointerX += (p.targetX - p.pointerX) * Math.min(1, dt * 3.2)
      p.pointerY += (p.targetY - p.pointerY) * Math.min(1, dt * 3.2)

      const baseScale = (container.clientWidth || window.innerWidth) < 640 ? 0.68 : (container.clientWidth || window.innerWidth) < 1024 ? 0.85 : 1
      const shockScale = 1 + Math.sin(elapsed * 18) * 0.035 * p.energy + p.energy * 0.09
      sculpture.scale.setScalar(baseScale * shockScale)

      if (!reduced) {
        const spinBoost = 1 + p.energy * 2.2
        knotMesh.rotation.x += dt * 0.19 * spinBoost
        knotMesh.rotation.y += dt * 0.28 * spinBoost
        shellMesh.rotation.x -= dt * 0.08 * spinBoost
        shellMesh.rotation.y += dt * 0.11 * spinBoost
        ringMesh.rotation.z += dt * 0.18 * spinBoost
        particles.rotation.y = elapsed * 0.025 + p.pointerX * 0.16
        particles.rotation.x = p.pointerY * 0.08
      }

      // Subtle parallax responding to pointer & hero scroll progress
      sculpture.position.x = p.pointerX * 0.45
      sculpture.position.y = p.pointerY * 0.28 - p.scroll * 0.9
      knotMat.emissiveIntensity = 0.2 + p.energy * 0.55

      renderer.render(scene, camera)
    }

    if (reduced) {
      // Draw one serene static frame for reduced-motion visitors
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
      knotGeo.dispose()
      knotMat.dispose()
      shellGeo.dispose()
      shellMat.dispose()
      ringGeo.dispose()
      ringMat.dispose()
      particleGeo.dispose()
      particleMat.dispose()
      renderer.dispose()
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement)
      }
    }
  }, [enabled])

  if (!enabled || webglFailed) return null

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
    />
  )
}
