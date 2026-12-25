import { useEffect, useRef, useState } from 'react'
import { Play, RotateCcw, Shield, Trophy } from 'lucide-react'
import { synthFx } from '@/audio/synthFx'
import { getThemeMeta } from '@/data/themes'
import { usePortfolio } from '@/store/portfolioStore'

interface Entity {
  x: number
  y: number
  vy: number
  r: number
  kind: 'orb' | 'gold' | 'hazard'
}

interface Pop {
  x: number
  y: number
  text: string
  life: number
  color: string
}

const BEST_KEY = 'ux_portfolio_pulse_best_v1'

// Real playable 60fps Canvas mini-game ("PULSE CATCH"):
// Pilot the glowing shield ring with mouse or finger to catch energy orbs,
// rack up combos, and dodge red hazards. High score persists locally.
export function OrbCatcherGame() {
  const { data } = usePortfolio()
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const themeRef = useRef(getThemeMeta(data.motion.theme))

  const [mode, setMode] = useState<'idle' | 'playing' | 'over'>('idle')
  const [score, setScore] = useState(0)
  const [combo, setCombo] = useState(1)
  const [lives, setLives] = useState(3)
  const [best, setBest] = useState<number>(() => {
    try {
      return Number(window.localStorage.getItem(BEST_KEY) || 0)
    } catch {
      return 0
    }
  })

  const stateRef = useRef({
    mode: 'idle' as 'idle' | 'playing' | 'over',
    playerX: 0.5,
    playerY: 0.82,
    score: 0,
    combo: 1,
    lives: 3,
    spawnTimer: 0,
    elapsed: 0,
    entities: [] as Entity[],
    pops: [] as Pop[],
  })

  useEffect(() => {
    themeRef.current = getThemeMeta(data.motion.theme)
  }, [data.motion.theme])

  const startGame = () => {
    stateRef.current = {
      mode: 'playing',
      playerX: 0.5,
      playerY: 0.82,
      score: 0,
      combo: 1,
      lives: 3,
      spawnTimer: 0.25,
      elapsed: 0,
      entities: [],
      pops: [],
    }
    setScore(0)
    setCombo(1)
    setLives(3)
    setMode('playing')
    synthFx.levelUp()
  }

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let raf = 0
    let last = performance.now()
    let inView = false

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      canvas.width = Math.max(1, Math.floor(rect.width * dpr))
      canvas.height = Math.max(1, Math.floor(rect.height * dpr))
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    const drawFrame = (now: number, dt: number) => {
      const rect = canvas.getBoundingClientRect()
      const w = rect.width
      const h = rect.height
      if (w <= 0 || h <= 0) return
      const s = stateRef.current
      const theme = themeRef.current

      ctx.clearRect(0, 0, w, h)

      // Subtle arena grid lines
      ctx.strokeStyle = 'rgba(255,255,255,0.05)'
      ctx.lineWidth = 1
      for (let gx = 48; gx < w; gx += 48) {
        ctx.beginPath()
        ctx.moveTo(gx, 0)
        ctx.lineTo(gx, h)
        ctx.stroke()
      }

      const px = s.playerX * w
      const py = s.playerY * h

      if (s.mode === 'playing') {
        s.elapsed += dt
        s.spawnTimer -= dt
        const difficulty = 1 + Math.min(1.6, s.elapsed / 35)

        if (s.spawnTimer <= 0) {
          s.spawnTimer = Math.max(0.28, 0.72 / difficulty)
          const roll = Math.random()
          const kind: Entity['kind'] = roll < 0.24 ? 'hazard' : roll > 0.84 ? 'gold' : 'orb'
          s.entities.push({
            x: 24 + Math.random() * Math.max(24, w - 48),
            y: -18,
            vy: (155 + Math.random() * 110) * difficulty,
            r: kind === 'gold' ? 11 : kind === 'hazard' ? 13 : 9,
            kind,
          })
        }

        const nextEntities: Entity[] = []
        for (const e of s.entities) {
          e.y += e.vy * dt
          const dist = Math.hypot(e.x - px, e.y - py)

          if (dist < e.r + 24) {
            if (e.kind === 'hazard') {
              s.lives -= 1
              s.combo = 1
              synthFx.hit()
              s.pops.push({ x: e.x, y: e.y, text: '-1 SHIELD', life: 0.75, color: '#ff5b6e' })
              setLives(s.lives)
              setCombo(1)
              if (s.lives <= 0) {
                s.mode = 'over'
                setMode('over')
                if (s.score > best) {
                  setBest(s.score)
                  try {
                    window.localStorage.setItem(BEST_KEY, String(s.score))
                  } catch {
                    // ignore
                  }
                }
              }
            } else {
              const pts = (e.kind === 'gold' ? 30 : 10) * s.combo
              s.score += pts
              s.combo = Math.min(8, s.combo + 1)
              synthFx.collect(s.combo)
              s.pops.push({
                x: e.x,
                y: e.y,
                text: `+${pts}`,
                life: 0.65,
                color: e.kind === 'gold' ? '#fde047' : theme.brand,
              })
              setScore(s.score)
              setCombo(s.combo)
            }
            continue
          }

          if (e.y < h + 30) nextEntities.push(e)
        }
        s.entities = nextEntities
      }

      // Draw entities
      for (const e of s.entities) {
        ctx.save()
        if (e.kind === 'hazard') {
          ctx.translate(e.x, e.y)
          ctx.rotate(now * 0.004)
          ctx.fillStyle = '#ff4d6d'
          ctx.strokeStyle = '#ffd6de'
          ctx.lineWidth = 1.5
          ctx.beginPath()
          ctx.moveTo(0, -e.r)
          ctx.lineTo(e.r, 0)
          ctx.lineTo(0, e.r)
          ctx.lineTo(-e.r, 0)
          ctx.closePath()
          ctx.fill()
          ctx.stroke()
        } else {
          ctx.fillStyle = e.kind === 'gold' ? '#fde047' : theme.brand
          ctx.beginPath()
          ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2)
          ctx.fill()
        }
        ctx.restore()
      }

      // Draw floating score pops
      s.pops = s.pops.filter((p) => {
        p.life -= dt
        p.y -= dt * 42
        if (p.life <= 0) return false
        ctx.save()
        ctx.globalAlpha = Math.min(1, p.life * 1.6)
        ctx.fillStyle = p.color
        ctx.font = '700 13px "JetBrains Mono", monospace'
        ctx.textAlign = 'center'
        ctx.fillText(p.text, p.x, p.y)
        ctx.restore()
        return true
      })

      // Draw player Aegis Ring (crisp strokes without expensive per-frame shadowBlur)
      ctx.save()
      ctx.strokeStyle = theme.brand
      ctx.lineWidth = 2.8
      ctx.beginPath()
      ctx.arc(px, py, 24, 0, Math.PI * 2)
      ctx.stroke()
      ctx.strokeStyle = '#ffffff'
      ctx.lineWidth = 1.2
      ctx.beginPath()
      ctx.arc(px, py, 10, 0, Math.PI * 2)
      ctx.stroke()
      ctx.restore()
    }

    const tick = (now: number) => {
      raf = 0
      const dt = Math.min(0.032, Math.max(0.001, (now - last) / 1000))
      last = now
      drawFrame(now, dt)
      if (inView && stateRef.current.mode === 'playing') {
        raf = window.requestAnimationFrame(tick)
      }
    }

    const scheduleTick = () => {
      if (!raf && inView && stateRef.current.mode === 'playing') {
        last = performance.now()
        raf = window.requestAnimationFrame(tick)
      }
    }

    const onResize = () => {
      resize()
      drawFrame(performance.now(), 0.016)
    }

    resize()
    drawFrame(performance.now(), 0.016)
    window.addEventListener('resize', onResize, { passive: true })

    // Only animate while visible on screen AND actively playing (0 idle CPU/TBT cost!)
    const observer = new IntersectionObserver(
      (entries) => {
        inView = entries[0]?.isIntersecting ?? false
        if (inView) {
          drawFrame(performance.now(), 0.016)
          scheduleTick()
        } else if (raf) {
          window.cancelAnimationFrame(raf)
          raf = 0
        }
      },
      { threshold: 0.01 },
    )
    observer.observe(canvas)

    return () => {
      observer.disconnect()
      if (raf) window.cancelAnimationFrame(raf)
      window.removeEventListener('resize', onResize)
    }
  }, [best, mode])

  const movePlayer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    stateRef.current.playerX = Math.max(0.06, Math.min(0.94, (e.clientX - rect.left) / Math.max(rect.width, 1)))
    stateRef.current.playerY = Math.max(0.25, Math.min(0.9, (e.clientY - rect.top) / Math.max(rect.height, 1)))
  }

  return (
    <div className="glass-surface hud-chamfer overflow-hidden border border-white/15">
      {/* Arcade HUD bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-3.5">
        <div className="flex items-center gap-3">
          <span className="h-2 w-2 rounded-full bg-[var(--brand)] animate-pulse" aria-hidden="true" />
          <div>
            <h2 className="font-heading text-base font-bold tracking-tight text-foreground sm:text-lg">
              PULSE CATCH // MINI-GAME
            </h2>
            <p className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
              Catch orbs · Dodge red diamonds
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 font-mono text-xs">
          <span className="rounded-full bg-secondary px-3 py-1 text-foreground">SCORE: {score}</span>
          <span className="rounded-full bg-secondary px-3 py-1" style={{ color: 'var(--brand)' }}>
            x{combo}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-3 py-1 text-foreground">
            <Shield className="h-3.5 w-3.5" style={{ color: 'var(--brand)' }} aria-hidden="true" />
            {lives}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full border border-border px-3 py-1 text-muted-foreground">
            <Trophy className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
            {best}
          </span>
        </div>
      </div>

      {/* Playable canvas */}
      <div className="relative h-80 w-full bg-[#060913]/85 sm:h-96">
        <canvas
          ref={canvasRef}
          onPointerMove={movePlayer}
          onPointerDown={movePlayer}
          className="h-full w-full cursor-none touch-none"
          aria-label="Pulse Catch mini-game arena"
        />

        {mode !== 'playing' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-black/55 p-6 text-center backdrop-blur-sm">
            <p className="font-mono text-xs tracking-[0.25em] uppercase" style={{ color: 'var(--brand)' }}>
              {mode === 'over' ? `SYSTEM BREACH · FINAL SCORE ${score}` : 'READY PLAYER ONE'}
            </p>
            <h3 className="font-heading text-3xl font-bold text-white sm:text-4xl">
              {mode === 'over' ? 'Run it back?' : 'Test your reflexes.'}
            </h3>
            <button
              type="button"
              onClick={startGame}
              className="press-feedback inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-full bg-primary px-7 text-sm font-semibold text-primary-foreground shadow-xl"
            >
              {mode === 'over' ? <RotateCcw className="h-4 w-4" aria-hidden="true" /> : <Play className="h-4 w-4" aria-hidden="true" />}
              <span>{mode === 'over' ? 'Play Again' : 'Launch Game'}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
