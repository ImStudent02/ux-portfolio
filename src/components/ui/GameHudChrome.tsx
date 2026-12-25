import { useEffect, useRef, useState } from 'react'
import { Volume2, VolumeX } from 'lucide-react'
import { setSoundEnabled } from '@/audio/synthFx'
import type { RouteName } from '@/router/useHashRoute'

const STAGE_CODES: Record<RouteName, string> = {
  home: 'STAGE 00 // NEXUS',
  work: 'STAGE 01 // EXHIBITION',
  'case-study': 'STAGE 01.X // DOSSIER',
  lab: 'STAGE 02 // ARCADE LAB',
  music: 'STAGE 03 // SOUND ROOM',
  about: 'STAGE 04 // CODEX',
  contact: 'STAGE 05 // SIGNAL',
  admin: 'DEV // CONSOLE',
}

// AAA Art-Game framing HUD:
// - Subtle corner L-bracket targeting marks
// - Live pointer telemetry updated directly on DOM refs (0 React re-renders per mouse move!)
// - Toggleable procedural Web Audio synth sound button (muted by default)
export function GameHudChrome({ route }: { route: RouteName }) {
  const coordsRef = useRef<HTMLSpanElement>(null)
  const [soundOn, setSoundOn] = useState(false)

  useEffect(() => {
    let raf = 0
    let px = 0
    let py = 0
    const onMove = (e: PointerEvent) => {
      px = Math.round(e.clientX)
      py = Math.round(e.clientY)
      if (!raf) {
        raf = window.requestAnimationFrame(() => {
          raf = 0
          if (coordsRef.current) {
            coordsRef.current.textContent = `X:${String(px).padStart(4, '0')} Y:${String(py).padStart(4, '0')}`
          }
        })
      }
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => {
      if (raf) window.cancelAnimationFrame(raf)
      window.removeEventListener('pointermove', onMove)
    }
  }, [])

  const toggleSound = () => {
    const next = !soundOn
    setSoundOn(next)
    setSoundEnabled(next)
  }

  return (
    <div aria-hidden="false" className="pointer-events-none fixed inset-0 z-30">
      {/* Subtle 4-corner game HUD L-brackets */}
      <span className="absolute top-3 left-3 hidden h-5 w-5 border-t border-l border-[var(--brand)]/55 sm:block" />
      <span className="absolute top-3 right-3 hidden h-5 w-5 border-t border-r border-[var(--brand)]/55 sm:block" />
      <span className="absolute bottom-3 left-3 hidden h-5 w-5 border-b border-l border-[var(--brand)]/55 md:block" />
      <span className="absolute right-3 bottom-3 hidden h-5 w-5 border-r border-b border-[var(--brand)]/55 md:block" />

      {/* Bottom-left live telemetry (desktop only) */}
      <div className="absolute bottom-4 left-6 hidden items-center gap-2.5 rounded-full border border-border/60 bg-background/82 px-3 py-1 font-mono text-[10px] tracking-[0.16em] text-foreground/85 backdrop-blur-md md:flex">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-[var(--brand)] animate-pulse" aria-hidden="true" />
          <span>{STAGE_CODES[route]}</span>
        </span>
        <span aria-hidden="true" className="text-border">|</span>
        <span ref={coordsRef}>X:0000 Y:0000</span>
      </div>

      {/* Bottom-right Sound FX toggle (lifted above MobileTabDock on phones) */}
      <button
        type="button"
        onClick={toggleSound}
        aria-pressed={soundOn}
        aria-label={soundOn ? 'Mute synth sound effects' : 'Enable synth sound effects'}
        title={soundOn ? 'SFX Audio ON' : 'SFX Audio OFF (click to enable)'}
        className="press-feedback glass-surface pointer-events-auto absolute right-4 bottom-24 flex h-9 cursor-pointer items-center gap-1.5 rounded-full px-3 font-mono text-[10px] font-medium tracking-wider uppercase text-foreground md:right-6 md:bottom-3.5"
      >
        {soundOn ? (
          <Volume2 className="h-3.5 w-3.5" style={{ color: 'var(--brand)' }} aria-hidden="true" />
        ) : (
          <VolumeX className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
        )}
        <span className="hidden sm:inline">{soundOn ? 'SFX ON' : 'SFX OFF'}</span>
      </button>
    </div>
  )
}
