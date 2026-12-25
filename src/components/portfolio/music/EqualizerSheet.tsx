import { useEffect, useMemo, useRef, useState } from 'react'
import { gsap } from 'gsap'
import { Power, RotateCcw, SlidersHorizontal, Volume2, VolumeX, X } from 'lucide-react'
import {
  EQ_BANDS,
  EQ_PRESETS,
  startEqAudition,
  stopEqAudition,
  updateEqAudition,
  type EqSettings,
} from '@/audio/audioEngine'
import { getContrastInk, safeHexAccent } from '@/lib/musicMeta'
import { prefersReducedMotion } from '@/motion/surpriseEngine'
import { cn } from '@/lib/utils'

interface EqualizerSheetProps {
  open: boolean
  onClose: () => void
  settings: EqSettings
  onChange: (next: EqSettings) => void
  accentHex: string
  isDarkTheme: boolean
  liveDspActive: boolean // True only for same-origin uploaded audio blobs
  trackTitle?: string
}

// Smooth spline path through the 8 EQ gain points
function buildEqCurvePath(bands: number[], width: number, height: number, padY = 18): string {
  const usableH = height - padY * 2
  const pts = bands.map((db, i) => {
    const x = (i / (bands.length - 1)) * width
    const norm = (12 - Math.max(-12, Math.min(12, db))) / 24
    const y = padY + norm * usableH
    return { x, y }
  })
  if (pts.length === 0) return ''
  let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i]
    const p1 = pts[i + 1]
    const cx = (p0.x + p1.x) / 2
    d += ` C ${cx.toFixed(1)} ${p0.y.toFixed(1)}, ${cx.toFixed(1)} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`
  }
  return d
}

interface VerticalFaderProps {
  freq: number
  label: string
  value: number
  enabled: boolean
  accent: string
  isDarkTheme: boolean
  onChange: (nextDb: number) => void
}

// Rock-solid 1:1 Pointer-Event vertical EQ fader (zero writing-mode quirks, zero jitter).
// Full keyboard accessibility via ArrowUp/ArrowDown/Home/End/PageUp/PageDown + double-click to zero.
function VerticalFader({ freq, label, value, enabled, accent, isDarkTheme, onChange }: VerticalFaderProps) {
  const trackRef = useRef<HTMLDivElement>(null)
  const draggingRef = useRef(false)
  const [dragging, setDragging] = useState(false)

  const setFromClientY = (clientY: number) => {
    const el = trackRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const pad = 12
    const usable = Math.max(1, rect.height - pad * 2)
    const ratio = Math.min(1, Math.max(0, (clientY - (rect.top + pad)) / usable))
    const rawDb = 12 - ratio * 24
    // Snap cleanly to 0.5 dB steps and magnet-snap gently near 0 dB
    const stepped = Math.round(rawDb * 2) / 2
    const snapped = Math.abs(stepped) <= 0.5 ? 0 : Math.max(-12, Math.min(12, stepped))
    onChange(snapped)
  }

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button > 0) return
    e.preventDefault()
    e.stopPropagation()
    draggingRef.current = true
    setDragging(true)
    e.currentTarget.setPointerCapture(e.pointerId)
    setFromClientY(e.clientY)
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return
    e.preventDefault()
    setFromClientY(e.clientY)
  }

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return
    draggingRef.current = false
    setDragging(false)
    try {
      e.currentTarget.releasePointerCapture(e.pointerId)
    } catch {
      // Ignore if already released
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? 2 : 0.5
    if (e.key === 'ArrowUp' || e.key === 'ArrowRight') {
      e.preventDefault()
      onChange(Math.min(12, value + step))
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') {
      e.preventDefault()
      onChange(Math.max(-12, value - step))
    } else if (e.key === 'PageUp') {
      e.preventDefault()
      onChange(Math.min(12, value + 3))
    } else if (e.key === 'PageDown') {
      e.preventDefault()
      onChange(Math.max(-12, value - 3))
    } else if (e.key === 'Home') {
      e.preventDefault()
      onChange(-12)
    } else if (e.key === 'End') {
      e.preventDefault()
      onChange(12)
    } else if (e.key === '0' || e.key === 'Backspace') {
      e.preventDefault()
      onChange(0)
    }
  }

  const effective = enabled ? value : 0
  const pctFromCenter = (Math.abs(effective) / 12) * 44
  const isBoost = effective >= 0
  const formatted = value > 0 ? `+${value.toFixed(value % 1 === 0 ? 0 : 1)}` : value.toFixed(value % 1 === 0 ? 0 : 1)

  return (
    <div className="flex flex-col items-center gap-2 select-none">
      <span
        className={cn(
          'w-full text-center font-mono text-[10px] font-semibold tabular-nums',
          enabled && value !== 0 ? 'text-foreground' : 'text-muted-foreground',
        )}
      >
        {formatted}
      </span>

      <div
        ref={trackRef}
        id={`eq-band-${freq}`}
        role="slider"
        tabIndex={0}
        aria-label={`${label} hertz gain`}
        aria-valuemin={-12}
        aria-valuemax={12}
        aria-valuenow={value}
        aria-valuetext={`${value > 0 ? '+' : ''}${value} decibels`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onDoubleClick={() => onChange(0)}
        onKeyDown={handleKeyDown}
        title="Drag to adjust · Double-click to reset to 0 dB"
        className={cn(
          'relative flex h-40 w-full max-w-11 cursor-ns-resize touch-none items-center justify-center rounded-2xl border bg-background/60 focus-visible:ring-2 focus-visible:ring-[var(--brand)] focus-visible:ring-offset-1 focus-visible:ring-offset-background focus-visible:outline-none sm:h-44',
          dragging ? 'border-[var(--brand)] bg-background/80' : 'border-border/80 hover:border-[var(--brand)]/55',
        )}
      >
        {/* Subtle vertical track rail */}
        <span aria-hidden="true" className="pointer-events-none absolute top-3 bottom-3 w-1 rounded-full bg-border/65" />

        {/* Center 0 dB reference tick */}
        <span aria-hidden="true" className="pointer-events-none absolute inset-x-2 top-1/2 h-px -translate-y-1/2 bg-border" />

        {/* Boost / Cut energy bar anchored to 0 dB centerline (instant response while dragging) */}
        <span
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute w-2 rounded-full',
            !dragging && 'transition-[height,top,bottom] duration-150 ease-out',
          )}
          style={{
            background: enabled ? accent : 'var(--muted-foreground)',
            opacity: enabled ? 0.92 : 0.3,
            height: `${pctFromCenter}%`,
            bottom: isBoost ? '50%' : undefined,
            top: isBoost ? undefined : '50%',
          }}
        />

        {/* Tactile thumb puck (zero lag while dragging) */}
        <span
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute left-1/2 h-4 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full border shadow-md',
            !dragging && 'transition-[top,transform] duration-150 ease-out',
            dragging && 'scale-110',
          )}
          style={{
            top: `${50 - (effective / 12) * 44}%`,
            borderColor: enabled ? (isDarkTheme ? 'rgba(255,255,255,0.55)' : 'rgba(15,23,42,0.28)') : 'var(--border)',
            background: enabled ? (isDarkTheme ? '#f8fafc' : '#0f172a') : 'var(--muted-foreground)',
          }}
        />
      </div>

      <span className="font-mono text-[10px] font-medium text-muted-foreground">{label}</span>
    </div>
  )
}

// Water-Glass Equalizer Sheet (accessible popup dialog).
// Fixes: entrance animation runs strictly ONCE per open (never re-runs on slider drag or playback ticks),
// and vertical faders use 1:1 Pointer Events with setPointerCapture for rock-solid control.
export function EqualizerSheet({
  open,
  onClose,
  settings,
  onChange,
  accentHex,
  isDarkTheme,
  liveDspActive,
  trackTitle,
}: EqualizerSheetProps) {
  const backdropRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const closeBtnRef = useRef<HTMLButtonElement>(null)
  const onCloseRef = useRef(onClose)
  const [auditioning, setAuditioning] = useState(false)

  useEffect(() => {
    onCloseRef.current = onClose
  })

  const accent = safeHexAccent(accentHex, '#6366f1')
  const ink = getContrastInk(accent)

  // Run open animation & keyboard listener STRICTLY when `open` flips false -> true.
  // Never depends on inline `onClose` or changing `settings` / `currentTime`!
  useEffect(() => {
    if (!open) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeBtnRef.current?.focus({ preventScroll: true })

    if (!prefersReducedMotion()) {
      if (backdropRef.current) {
        gsap.fromTo(
          backdropRef.current,
          { opacity: 0 },
          { opacity: 1, duration: 0.22, ease: 'power2.out', clearProps: 'opacity' },
        )
      }
      if (panelRef.current) {
        gsap.fromTo(
          panelRef.current,
          { opacity: 0, y: 20, scale: 0.96 },
          { opacity: 1, y: 0, scale: 1, duration: 0.34, ease: 'expo.out', clearProps: 'transform,opacity' },
        )
      }
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        onCloseRef.current()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', onKeyDown)
      stopEqAudition()
      setAuditioning(false)
    }
  }, [open])

  // Keep the live EQ audition tone synced in real time when active
  useEffect(() => {
    if (auditioning) {
      updateEqAudition(settings)
    }
  }, [auditioning, settings])

  const toggleAudition = () => {
    if (auditioning) {
      stopEqAudition()
      setAuditioning(false)
    } else {
      const ok = startEqAudition(settings)
      setAuditioning(ok)
    }
  }

  const curveWidth = 560
  const curveHeight = 128

  const { linePath, areaPath } = useMemo(() => {
    const displayed = settings.enabled ? settings.bands : EQ_BANDS.map(() => 0)
    const line = buildEqCurvePath(displayed, curveWidth, curveHeight, 18)
    const area = `${line} L ${curveWidth} ${curveHeight} L 0 ${curveHeight} Z`
    return { linePath: line, areaPath: area }
  }, [settings.bands, settings.enabled])

  if (!open) return null

  const applyPreset = (presetId: string) => {
    const preset = EQ_PRESETS.find((p) => p.id === presetId)
    if (!preset) return
    onChange({
      ...settings,
      enabled: true,
      presetId: preset.id,
      bands: [...preset.bands],
      preampDb: preset.preampDb ?? 0,
    })
  }

  const updateBand = (index: number, db: number) => {
    const clamped = Math.max(-12, Math.min(12, db))
    if (settings.bands[index] === clamped && settings.presetId === 'custom' && settings.enabled) return
    const nextBands = [...settings.bands]
    nextBands[index] = clamped
    onChange({
      ...settings,
      enabled: true,
      presetId: 'custom',
      bands: nextBands,
    })
  }

  const resetFlat = () => {
    onChange({
      enabled: true,
      presetId: 'flat',
      bands: EQ_BANDS.map(() => 0),
      preampDb: 0,
      balance: 0,
      limiter: true,
    })
  }

  const balanceLabel =
    Math.abs(settings.balance) < 0.04
      ? 'Center'
      : settings.balance < 0
        ? `L ${Math.round(Math.abs(settings.balance) * 100)}%`
        : `R ${Math.round(settings.balance * 100)}%`

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="eq-sheet-title"
      data-no-surprise="true"
      className="fixed inset-0 z-[105] flex items-end justify-center p-2 sm:items-center sm:p-6"
    >
      {/* Dimmed translucent backdrop */}
      <button
        ref={backdropRef}
        type="button"
        aria-label="Close equalizer backdrop"
        onClick={onClose}
        className="fixed inset-0 cursor-pointer bg-black/55 backdrop-blur-md"
      />

      {/* Stable Water-Glass Equalizer Panel */}
      <div
        ref={panelRef}
        className={cn(
          'glass-surface liquid-rim relative z-10 flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-[28px] border shadow-2xl',
          isDarkTheme ? 'border-white/20 bg-card/88' : 'border-black/12 bg-background/94',
        )}
      >
        {/* Subtle water-caustic ambient glow inside the sheet */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -left-16 h-60 w-60 rounded-full opacity-28"
          style={{ background: `radial-gradient(circle, ${accent} 0%, transparent 70%)` }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -bottom-24 h-60 w-60 rounded-full opacity-20"
          style={{ background: 'radial-gradient(circle, var(--brand-2) 0%, transparent 70%)' }}
        />

        <div className="relative z-10 flex-1 space-y-5 overflow-y-auto p-5 sm:p-7">
          {/* Header */}
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className="flex h-8 w-8 items-center justify-center rounded-xl border"
                  style={{
                    borderColor: `color-mix(in srgb, ${accent} 55%, transparent)`,
                    background: `color-mix(in srgb, ${accent} 18%, transparent)`,
                  }}
                >
                  <SlidersHorizontal className="h-4 w-4" style={{ color: accent }} aria-hidden="true" />
                </span>
                <h2 id="eq-sheet-title" className="font-heading text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                  Equalizer
                </h2>
                <span
                  className={cn(
                    'rounded-full border px-2.5 py-0.5 font-mono text-[9px] font-semibold tracking-[0.14em] uppercase',
                    liveDspActive
                      ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                      : 'border-amber-500/40 bg-amber-500/15 text-amber-800 dark:text-amber-300',
                  )}
                >
                  {liveDspActive ? 'Live DSP Active' : 'Saved Profile'}
                </span>
              </div>
              {trackTitle && (
                <p className="max-w-md truncate pl-10 text-xs text-muted-foreground">{trackTitle}</p>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-pressed={settings.enabled}
                onClick={() => onChange({ ...settings, enabled: !settings.enabled })}
                title={settings.enabled ? 'Bypass EQ to compare flat' : 'Enable EQ'}
                className={cn(
                  'press-feedback inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition-colors',
                  settings.enabled
                    ? 'border-transparent shadow-sm'
                    : 'border-border bg-background/60 text-muted-foreground hover:text-foreground',
                )}
                style={settings.enabled ? { background: accent, color: ink } : undefined}
              >
                <Power className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{settings.enabled ? 'On' : 'Bypass'}</span>
              </button>

              <button
                type="button"
                onClick={resetFlat}
                aria-label="Reset equalizer to flat"
                title="Reset to Flat"
                className="press-feedback flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-border bg-background/65 text-muted-foreground hover:border-[var(--brand)] hover:text-foreground"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              </button>

              <button
                ref={closeBtnRef}
                type="button"
                onClick={onClose}
                aria-label="Close equalizer"
                className="press-feedback flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-border bg-background/65 text-foreground hover:border-[var(--brand)]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Preset Pills */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
                Presets
              </span>
              <span className="text-[11px] text-muted-foreground">
                {settings.presetId === 'custom'
                  ? 'Custom curve · double-click any bar to zero'
                  : EQ_PRESETS.find((p) => p.id === settings.presetId)?.description ?? ''}
              </span>
            </div>

            <div className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-0.5 sm:flex-wrap sm:overflow-visible">
              {EQ_PRESETS.map((preset) => {
                const active = settings.enabled && settings.presetId === preset.id
                return (
                  <button
                    key={preset.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => applyPreset(preset.id)}
                    className={cn(
                      'press-feedback min-h-8 shrink-0 cursor-pointer rounded-full border px-3 text-xs font-medium transition-colors',
                      active
                        ? 'border-transparent shadow-sm'
                        : 'border-border bg-background/60 text-foreground/85 hover:border-[var(--brand)] hover:text-foreground',
                    )}
                    style={active ? { background: accent, color: ink } : undefined}
                  >
                    {preset.name}
                  </button>
                )
              })}
              {settings.presetId === 'custom' && (
                <span className="inline-flex min-h-8 shrink-0 items-center rounded-full border border-[var(--brand)]/55 bg-[var(--brand)]/18 px-3 text-xs font-semibold text-foreground">
                  Custom
                </span>
              )}
            </div>
          </div>

          {/* Live Smooth SVG Frequency Response Curve */}
          <div className="relative overflow-hidden rounded-2xl border border-border/80 bg-background/45 p-3">
            <svg
              viewBox={`0 0 ${curveWidth} ${curveHeight}`}
              preserveAspectRatio="none"
              aria-hidden="true"
              className="h-24 w-full sm:h-28"
            >
              <defs>
                <linearGradient id="eq-area-grad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={accent} stopOpacity="0.42" />
                  <stop offset="100%" stopColor={accent} stopOpacity="0.02" />
                </linearGradient>
              </defs>
              <line x1="0" y1={curveHeight * 0.25} x2={curveWidth} y2={curveHeight * 0.25} stroke="currentColor" strokeOpacity="0.08" strokeDasharray="4 6" />
              <line x1="0" y1={curveHeight * 0.5} x2={curveWidth} y2={curveHeight * 0.5} stroke="currentColor" strokeOpacity="0.22" />
              <line x1="0" y1={curveHeight * 0.75} x2={curveWidth} y2={curveHeight * 0.75} stroke="currentColor" strokeOpacity="0.08" strokeDasharray="4 6" />

              <path d={areaPath} fill="url(#eq-area-grad)" />
              <path
                d={linePath}
                fill="none"
                stroke={settings.enabled ? accent : 'currentColor'}
                strokeOpacity={settings.enabled ? 1 : 0.35}
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <div className="pointer-events-none absolute top-2 left-3 font-mono text-[9px] text-muted-foreground/75">+12 dB</div>
            <div className="pointer-events-none absolute bottom-2 left-3 font-mono text-[9px] text-muted-foreground/75">-12 dB</div>
          </div>

          {/* 8 Rock-Solid Pointer-Event Vertical Band Faders */}
          <div className="grid grid-cols-8 gap-1.5 sm:gap-2.5">
            {EQ_BANDS.map((band) => (
              <VerticalFader
                key={band.freq}
                freq={band.freq}
                label={band.label}
                value={settings.bands[band.index] ?? 0}
                enabled={settings.enabled}
                accent={accent}
                isDarkTheme={isDarkTheme}
                onChange={(nextDb) => updateBand(band.index, nextDb)}
              />
            ))}
          </div>

          {/* Simple Tone Controls Strip */}
          <div className="grid gap-3 rounded-2xl border border-border/80 bg-background/45 p-4 sm:grid-cols-3 sm:items-center">
            <label className="space-y-1.5">
              <span className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                <span>Preamp</span>
                <span className="text-foreground tabular-nums">
                  {settings.preampDb > 0 ? `+${settings.preampDb}` : settings.preampDb} dB
                </span>
              </span>
              <input
                id="eq-preamp"
                type="range"
                min={-12}
                max={6}
                step={0.5}
                value={settings.preampDb}
                onChange={(e) => onChange({ ...settings, preampDb: Number(e.target.value) })}
                className="h-1.5 w-full cursor-pointer accent-[var(--brand)]"
              />
            </label>

            <label className="space-y-1.5">
              <span className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                <span>Balance</span>
                <span className="text-foreground tabular-nums">{balanceLabel}</span>
              </span>
              <input
                id="eq-balance"
                type="range"
                min={-1}
                max={1}
                step={0.05}
                value={settings.balance}
                onChange={(e) => onChange({ ...settings, balance: Number(e.target.value) })}
                className="h-1.5 w-full cursor-pointer accent-[var(--brand)]"
              />
            </label>

            <div className="flex items-center justify-between gap-2 sm:justify-end">
              <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                Soft Limiter
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={settings.limiter}
                onClick={() => onChange({ ...settings, limiter: !settings.limiter })}
                className={cn(
                  'press-feedback relative h-7 w-12 shrink-0 cursor-pointer rounded-full border border-border transition-colors',
                  settings.limiter ? '' : 'bg-secondary',
                )}
                style={settings.limiter ? { background: accent } : undefined}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    'block h-5 w-5 rounded-full bg-white shadow transition-transform',
                    settings.limiter ? 'translate-x-6' : 'translate-x-1',
                  )}
                />
              </button>
            </div>
          </div>

          {!liveDspActive && (
            <div className="flex flex-col gap-3 rounded-xl border border-amber-500/35 bg-amber-500/10 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-[11px] leading-relaxed text-amber-900 dark:text-amber-200">
                <strong>Why you don&apos;t hear EQ on YouTube tracks:</strong> browsers block Web Audio filters inside cross-origin YouTube/Drive iframes. Upload an <strong>.mp3/.wav</strong> in Admin Studio for live track EQ — or click <strong>Test EQ Live</strong> to hear every band right now.
              </p>
              <button
                type="button"
                aria-pressed={auditioning}
                onClick={toggleAudition}
                className={cn(
                  'press-feedback inline-flex min-h-9 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition-colors',
                  auditioning
                    ? 'border-transparent shadow-sm'
                    : 'border-amber-600/40 bg-background/80 text-foreground hover:border-[var(--brand)]',
                )}
                style={auditioning ? { background: accent, color: ink } : undefined}
              >
                {auditioning ? (
                  <>
                    <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Stop Test</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Test EQ Live</span>
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
