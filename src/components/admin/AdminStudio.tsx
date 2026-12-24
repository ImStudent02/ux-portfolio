import { useState } from 'react'
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Briefcase,
  Database,
  Download,
  Eye,
  EyeOff,
  FolderKanban,
  KeyRound,
  Layers,
  LayoutDashboard,
  LogOut,
  Music2,
  RotateCcw,
  Sparkles,
  Undo2,
  Upload,
  UserCircle,
  Wrench,
} from 'lucide-react'
import { ExperienceEditor, ProfileEditor, ProjectsEditor, SkillsEditor, ToggleRow } from '@/components/admin/AdminEditors'
import { MusicEditor } from '@/components/admin/MusicEditor'
import { KeysDbPanel } from '@/components/admin/KeysDbPanel'
import { ThemeOrbPicker } from '@/components/ui/MotionPrimitives'
import { useSurprise } from '@/motion/SurpriseProvider'
import { usePortfolio } from '@/store/portfolioStore'
import type { SurpriseIntensity } from '@/types/portfolio'
import { cn } from '@/lib/utils'

type AdminTab = 'overview' | 'profile' | 'projects' | 'skills' | 'experience' | 'music' | 'layout' | 'motion' | 'keys' | 'data'

const TABS: { id: AdminTab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'profile', label: 'Profile', icon: UserCircle },
  { id: 'projects', label: 'Projects', icon: FolderKanban },
  { id: 'skills', label: 'Skills', icon: Wrench },
  { id: 'experience', label: 'Timeline', icon: Briefcase },
  { id: 'music', label: 'My Music', icon: Music2 },
  { id: 'layout', label: 'Sections', icon: Layers },
  { id: 'motion', label: 'Theme & FX', icon: Sparkles },
  { id: 'keys', label: 'Keys & DB', icon: KeyRound },
  { id: 'data', label: 'Import / Export', icon: Database },
]

// Full dynamic Admin Studio panel (#admin).
// Every edit persists instantly to localStorage and updates the live portfolio reactively.
export function AdminStudio({
  onClose,
  adminEmail,
  onLogout,
}: {
  onClose: () => void
  adminEmail?: string
  onLogout?: () => Promise<void> | void
}) {
  const {
    data,
    canUndo,
    updateMotion,
    toggleSection,
    moveSection,
    exportJson,
    importJson,
    undo,
    resetDefaults,
  } = usePortfolio()
  const { lastSurprise, surpriseCount, fireBurstRain, shuffleHeroEffect, notify } = useSurprise()

  const [tab, setTab] = useState<AdminTab>('overview')
  const [importText, setImportText] = useState('')
  const [importError, setImportError] = useState<string | null>(null)
  const [confirmReset, setConfirmReset] = useState(false)

  const handleDownload = () => {
    const blob = new Blob([exportJson()], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `ux-portfolio-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
    notify('JSON exported', 'Backup downloaded')
  }

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      const result = importJson(String(reader.result ?? ''))
      if (result.ok) {
        setImportError(null)
        notify('Portfolio imported!', file.name)
      } else {
        setImportError(result.error ?? 'Failed to import JSON.')
      }
    }
    reader.readAsText(file)
  }

  const handlePasteImport = () => {
    const result = importJson(importText)
    if (result.ok) {
      setImportError(null)
      setImportText('')
      notify('Portfolio imported from JSON!')
    } else {
      setImportError(result.error ?? 'Invalid JSON.')
    }
  }

  return (
    <div className="min-h-screen px-4 py-6 sm:px-8 sm:py-8">
      <div className="mx-auto max-w-7xl space-y-6">
        {/* Sticky top control bar */}
        <header className="glass-surface sticky top-3 z-40 flex flex-wrap items-center justify-between gap-3 rounded-3xl px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="press-feedback inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full border border-border bg-secondary/70 px-3.5 text-xs font-medium text-foreground hover:border-[var(--brand)]"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Live Site</span>
            </button>
            <div>
              <h1 className="text-sm font-semibold text-foreground sm:text-base">Admin Studio</h1>
              <p className="hidden text-[11px] text-muted-foreground sm:block">
                {adminEmail ? `Signed in as ${adminEmail}` : 'Changes auto-save locally · Share via JSON export'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!canUndo}
              onClick={() => {
                undo()
                notify('Last change undone')
              }}
              className="press-feedback inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full border border-border bg-secondary/70 px-3 text-xs font-medium text-foreground disabled:opacity-40"
            >
              <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Undo</span>
            </button>
            <button
              type="button"
              onClick={handleDownload}
              className="press-feedback inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full bg-primary px-3.5 text-xs font-semibold text-primary-foreground"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Export JSON</span>
            </button>
            {onLogout && (
              <button
                type="button"
                onClick={() => void onLogout()}
                className="press-feedback inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full border border-border bg-secondary/70 px-3 text-xs font-medium text-foreground hover:border-destructive/50 hover:text-destructive"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            )}
          </div>
        </header>

        {/* Main layout: sidebar on desktop, scrollable pills on mobile */}
        <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
          <nav aria-label="Admin sections" className="flex gap-2 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible">
            {TABS.map((t) => {
              const Icon = t.icon
              const active = tab === t.id
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={cn(
                    'press-feedback flex min-h-11 shrink-0 cursor-pointer items-center gap-2.5 rounded-2xl px-4 text-sm font-medium transition-colors',
                    active
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'border border-border bg-card/60 text-muted-foreground hover:bg-secondary hover:text-foreground lg:border-transparent lg:bg-transparent',
                  )}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  <span>{t.label}</span>
                </button>
              )
            })}
          </nav>

          {/* Active panel content */}
          <main className="min-w-0 space-y-6">
            {tab === 'overview' && (
              <div className="space-y-6">
                <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                  {[
                    { label: 'Projects', value: data.projects.length },
                    { label: 'Skills', value: data.skills.length },
                    { label: 'Visible Sections', value: data.sections.filter((s) => s.visible).length },
                    { label: 'Surprises Fired', value: surpriseCount },
                  ].map((stat) => (
                    <div key={stat.label} className="glass-surface rounded-3xl p-5">
                      <p className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                        {stat.label}
                      </p>
                      <p className="mt-2 text-3xl font-semibold tracking-tight text-foreground">{stat.value}</p>
                    </div>
                  ))}
                </div>

                <div className="glass-surface rounded-3xl p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="text-lg font-semibold text-foreground">Live Theme &amp; Surprise Controls</h2>
                      <p className="text-sm text-muted-foreground">
                        Last effect: <span className="text-foreground">{lastSurprise}</span> · Updated{' '}
                        {new Date(data.updatedAt).toLocaleTimeString()}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={fireBurstRain}
                      className="press-feedback inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full bg-secondary px-4 text-xs font-medium text-foreground hover:bg-accent"
                    >
                      <Sparkles className="h-3.5 w-3.5" style={{ color: 'var(--brand)' }} aria-hidden="true" />
                      <span>Test Burst Rain</span>
                    </button>
                  </div>
                  <ThemeOrbPicker />
                </div>

                <div className="glass-surface rounded-3xl p-6">
                  <h2 className="text-base font-semibold text-foreground">Quick Jump</h2>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {TABS.filter((t) => t.id !== 'overview').map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setTab(t.id)}
                        className="press-feedback min-h-10 cursor-pointer rounded-full border border-border bg-secondary/70 px-4 text-xs font-medium text-foreground hover:border-[var(--brand)]"
                      >
                        Manage {t.label} →
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {tab === 'profile' && <ProfileEditor />}
            {tab === 'projects' && <ProjectsEditor />}
            {tab === 'skills' && <SkillsEditor />}
            {tab === 'experience' && <ExperienceEditor />}
            {tab === 'music' && <MusicEditor />}
            {tab === 'keys' && <KeysDbPanel />}

            {tab === 'layout' && (
              <div className="glass-surface rounded-3xl p-6 space-y-4">
                <div>
                  <h2 className="text-base font-semibold text-foreground">Section Order &amp; Visibility</h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Reorder sections or hide them on the live portfolio using single-pointer controls.
                  </p>
                </div>

                <div className="space-y-2.5">
                  {data.sections.map((section, idx) => (
                    <div
                      key={section.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-background/50 p-4"
                    >
                      <div className="flex items-center gap-3">
                        <span className="font-mono text-xs text-muted-foreground">0{idx + 1}</span>
                        <span className="text-sm font-medium text-foreground">{section.label}</span>
                        {!section.visible && (
                          <span className="rounded-full bg-secondary px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                            Hidden
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          aria-label={section.visible ? `Hide ${section.label}` : `Show ${section.label}`}
                          onClick={() => toggleSection(section.id)}
                          className="press-feedback inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-border bg-secondary/70 px-3 text-xs font-medium text-foreground"
                        >
                          {section.visible ? (
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          ) : (
                            <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                          <span>{section.visible ? 'Visible' : 'Hidden'}</span>
                        </button>
                        <button
                          type="button"
                          aria-label={`Move ${section.label} up`}
                          disabled={idx === 0}
                          onClick={() => moveSection(section.id, -1)}
                          className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-border text-muted-foreground hover:text-foreground disabled:opacity-30"
                        >
                          <ArrowUp className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Move ${section.label} down`}
                          disabled={idx === data.sections.length - 1}
                          onClick={() => moveSection(section.id, 1)}
                          className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-border text-muted-foreground hover:text-foreground disabled:opacity-30"
                        >
                          <ArrowDown className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {tab === 'motion' && (
              <div className="glass-surface rounded-3xl p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-semibold text-foreground">Theme &amp; Surprise Engine</h2>
                    <p className="text-sm text-muted-foreground">
                      Tune animation density and test non-repeating effects live.
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const next = shuffleHeroEffect()
                        notify(`Hero FX queued: ${next}`)
                      }}
                      className="press-feedback min-h-9 cursor-pointer rounded-full border border-border bg-secondary px-3.5 text-xs font-medium text-foreground"
                    >
                      Shuffle Hero FX
                    </button>
                    <button
                      type="button"
                      onClick={fireBurstRain}
                      className="press-feedback min-h-9 cursor-pointer rounded-full bg-primary px-3.5 text-xs font-semibold text-primary-foreground"
                    >
                      Fire Rain
                    </button>
                  </div>
                </div>

                <div>
                  <p className="mb-2 text-xs font-medium text-muted-foreground">Active Color Palette</p>
                  <ThemeOrbPicker />
                </div>

                <div>
                  <p className="mb-2 text-xs font-medium text-muted-foreground">Surprise Intensity</p>
                  <div className="flex flex-wrap gap-2">
                    {(['subtle', 'balanced', 'playful'] as SurpriseIntensity[]).map((level) => (
                      <button
                        key={level}
                        type="button"
                        onClick={() => {
                          updateMotion({ intensity: level })
                          notify(`Intensity: ${level}`)
                        }}
                        className={cn(
                          'press-feedback min-h-10 cursor-pointer rounded-full border px-4 text-xs font-medium capitalize transition-colors',
                          data.motion.intensity === level
                            ? 'border-transparent bg-primary text-primary-foreground'
                            : 'border-border bg-background/60 text-muted-foreground hover:text-foreground',
                        )}
                      >
                        {level}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-3">
                  <ToggleRow
                    label="Master Surprise Engine"
                    description="Enable or pause all randomized surprise behaviors across the site."
                    checked={data.motion.surpriseEnabled}
                    onChange={(v) => updateMotion({ surpriseEnabled: v })}
                  />
                  <ToggleRow
                    label="Click Sparks & Geometric Bursts"
                    description="Fire non-repeating canvas bursts at exact click coordinates."
                    checked={data.motion.clickSparks}
                    onChange={(v) => updateMotion({ clickSparks: v })}
                  />
                  <ToggleRow
                    label="Randomized Scroll Reveals"
                    description="Sections enter with varied GSAP ScrollTrigger presets."
                    checked={data.motion.scrollReveals}
                    onChange={(v) => updateMotion({ scrollReveals: v })}
                  />
                  <ToggleRow
                    label="Animated Theme Transitions"
                    description="Play iris, curtain, shutter, or diagonal wipe animations on theme switch."
                    checked={data.motion.animateThemeSwitch}
                    onChange={(v) => updateMotion({ animateThemeSwitch: v })}
                  />
                  <ToggleRow
                    label="Interactive Three.js Hero Stage"
                    description="Toggle the live WebGL sculpture reacting to pointer, scroll, and clicks."
                    checked={data.motion.threeStage}
                    onChange={(v) => updateMotion({ threeStage: v })}
                  />
                </div>
              </div>
            )}

            {tab === 'data' && (
              <div className="space-y-6">
                <div className="glass-surface rounded-3xl p-6 space-y-4">
                  <h2 className="text-base font-semibold text-foreground">Export &amp; Share</h2>
                  <p className="text-sm text-muted-foreground">
                    Download your entire portfolio configuration as portable JSON — commit it, back it up, or share it openly.
                  </p>
                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={handleDownload}
                      className="press-feedback inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full bg-primary px-5 text-xs font-semibold text-primary-foreground"
                    >
                      <Download className="h-4 w-4" aria-hidden="true" />
                      <span>Download JSON</span>
                    </button>

                    <label className="press-feedback inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full border border-border bg-secondary px-5 text-xs font-medium text-foreground">
                      <Upload className="h-4 w-4" aria-hidden="true" />
                      <span>Upload JSON File</span>
                      <input type="file" accept="application/json" onChange={handleFileUpload} className="sr-only" />
                    </label>
                  </div>
                </div>

                <div className="glass-surface rounded-3xl p-6 space-y-4">
                  <h2 className="text-base font-semibold text-foreground">Import JSON Paste</h2>
                  <textarea
                    rows={6}
                    value={importText}
                    onChange={(e) => setImportText(e.target.value)}
                    placeholder="Paste exported portfolio JSON here..."
                    className="w-full rounded-2xl border border-input bg-background/80 p-3.5 font-mono text-xs text-foreground focus:border-[var(--brand)] focus:outline-none"
                  />
                  {importError && (
                    <p role="alert" className="text-xs font-medium text-destructive">
                      {importError}
                    </p>
                  )}
                  <button
                    type="button"
                    disabled={!importText.trim()}
                    onClick={handlePasteImport}
                    className="press-feedback inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full bg-primary px-5 text-xs font-semibold text-primary-foreground disabled:opacity-40"
                  >
                    Apply Imported JSON
                  </button>
                </div>

                <div className="glass-surface rounded-3xl p-6 space-y-3 border-destructive/30">
                  <h2 className="text-base font-semibold text-foreground">Reset to Defaults</h2>
                  <p className="text-sm text-muted-foreground">
                    Restores the starter portfolio content and default settings (you can still press Undo).
                  </p>
                  {!confirmReset ? (
                    <button
                      type="button"
                      onClick={() => setConfirmReset(true)}
                      className="press-feedback inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full border border-destructive/40 px-4 text-xs font-medium text-destructive hover:bg-destructive/10"
                    >
                      <RotateCcw className="h-4 w-4" aria-hidden="true" />
                      <span>Reset Portfolio</span>
                    </button>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          resetDefaults()
                          setConfirmReset(false)
                          notify('Portfolio reset to defaults')
                        }}
                        className="press-feedback min-h-10 cursor-pointer rounded-full bg-destructive px-4 text-xs font-semibold text-white"
                      >
                        Confirm Reset
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmReset(false)}
                        className="press-feedback min-h-10 cursor-pointer rounded-full border border-border bg-secondary px-4 text-xs font-medium text-foreground"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  )
}
