import { useState } from 'react'
import { ArrowDown, ArrowUp, Copy, Plus, Star, Trash2, X } from 'lucide-react'
import { useSurprise } from '@/motion/SurpriseProvider'
import { usePortfolio } from '@/store/portfolioStore'
import type { ExperienceItem, ProjectItem, SkillItem } from '@/types/portfolio'
import { cn } from '@/lib/utils'

// Reusable accessible text input with label
export function FieldInput({
  label,
  value,
  onChange,
  placeholder,
  type = 'text',
}: {
  label: string
  value: string
  onChange: (next: string) => void
  placeholder?: string
  type?: string
}) {
  return (
    <label className="block space-y-1.5">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-xl border border-input bg-background/80 px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/60 transition-colors focus:border-[var(--brand)] focus:outline-none"
      />
    </label>
  )
}

// Parse comma-separated tag text into a clean, duplicate-free string array
function parseTags(raw: string): string[] {
  const seen = new Set<string>()
  const out: string[] = []
  for (const part of raw.split(',')) {
    const clean = part.trim()
    if (!clean || seen.has(clean.toLowerCase())) continue
    seen.add(clean.toLowerCase())
    out.push(clean)
  }
  return out
}

// Reusable comma-separated tag input with live removable chips.
// Keeps a raw draft while focused so typing commas, spaces, and multi-word tags never gets eaten.
export function FieldTagsInput({
  label,
  value,
  onChange,
  placeholder = 'e.g. Design Systems, React, Motion',
}: {
  label: string
  value: string[]
  onChange: (next: string[]) => void
  placeholder?: string
}) {
  const [focused, setFocused] = useState(false)
  const [draft, setDraft] = useState('')

  // Show raw typing draft while focused; show normalized external value when unfocused (handles Undo/Reset/switch)
  const displayValue = focused ? draft : value.join(', ')

  const handleChange = (raw: string) => {
    setDraft(raw)
    onChange(parseTags(raw))
  }

  const removeTag = (index: number) => {
    const next = value.filter((_, i) => i !== index)
    onChange(next)
    setDraft(next.join(', '))
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      const trimmed = draft.trim()
      if (!trimmed || trimmed.endsWith(',')) return
      const next = `${trimmed}, `
      setDraft(next)
      onChange(parseTags(next))
    }
  }

  return (
    <div className="space-y-2">
      <label className="block space-y-1.5">
        <span className="text-xs font-medium text-muted-foreground">{label}</span>
        <input
          type="text"
          value={displayValue}
          onFocus={() => {
            setDraft(value.join(', '))
            setFocused(true)
          }}
          onBlur={() => {
            setFocused(false)
            onChange(parseTags(draft))
          }}
          onChange={(e) => handleChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className="w-full rounded-xl border border-input bg-background/80 px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/60 transition-colors focus:border-[var(--brand)] focus:outline-none"
        />
      </label>

      {value.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {value.map((tag, idx) => (
            <span
              key={`${tag}-${idx}`}
              className="inline-flex items-center gap-1 rounded-full border border-border bg-secondary/80 px-2.5 py-1 text-[11px] font-medium text-secondary-foreground"
            >
              <span>{tag}</span>
              <button
                type="button"
                aria-label={`Remove tag ${tag}`}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => removeTag(idx)}
                className="cursor-pointer rounded-full p-0.5 text-muted-foreground transition-colors hover:bg-background/60 hover:text-destructive"
              >
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  )
}

// Reusable accessible textarea with label
export function FieldTextarea({
  label,
  value,
  onChange,
  rows = 3,
}: {
  label: string
  value: string
  onChange: (next: string) => void
  rows?: number
}) {
  return (
    <label className="block space-y-1.5">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      <textarea
        rows={rows}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full resize-y rounded-xl border border-input bg-background/80 px-3.5 py-2.5 text-sm text-foreground transition-colors focus:border-[var(--brand)] focus:outline-none"
      />
    </label>
  )
}

// Reusable accessible toggle switch row
export function ToggleRow({
  label,
  description,
  checked,
  onChange,
}: {
  label: string
  description?: string
  checked: boolean
  onChange: (next: boolean) => void
}) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-2xl border border-border bg-background/50 p-4">
      <div>
        <p className="text-sm font-medium text-foreground">{label}</p>
        {description && <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={cn(
          'relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border transition-colors',
          checked ? 'border-transparent bg-[var(--brand)]' : 'border-border bg-secondary',
        )}
      >
        <span
          className={cn(
            'inline-block h-5 w-5 rounded-full bg-white shadow transition-transform',
            checked ? 'translate-x-6' : 'translate-x-1',
          )}
        />
      </button>
    </div>
  )
}

// 1. Profile & Hero Editor
export function ProfileEditor() {
  const { data, updateProfile } = usePortfolio()
  const { notify } = useSurprise()
  const p = data.profile

  const updateMetric = (id: string, key: 'label' | 'value', val: string) => {
    updateProfile({ metrics: p.metrics.map((m) => (m.id === id ? { ...m, [key]: val } : m)) })
  }

  const updateSocial = (id: string, key: 'label' | 'url', val: string) => {
    updateProfile({ socials: p.socials.map((s) => (s.id === id ? { ...s, [key]: val } : s)) })
  }

  return (
    <div className="space-y-8">
      <div className="glass-surface rounded-3xl p-6 space-y-5">
        <h3 className="text-base font-semibold text-foreground">Identity &amp; Hero Copy</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <FieldInput label="Display Name" value={p.name} onChange={(v) => updateProfile({ name: v })} />
          <FieldInput label="Monogram (2–3 chars)" value={p.monogram} onChange={(v) => updateProfile({ monogram: v.slice(0, 3) })} />
          <FieldInput label="Role / Title" value={p.role} onChange={(v) => updateProfile({ role: v })} />
          <FieldInput label="Location" value={p.location} onChange={(v) => updateProfile({ location: v })} />
          <FieldInput label="Headline Top" value={p.headlineTop} onChange={(v) => updateProfile({ headlineTop: v })} />
          <FieldInput label="Headline Accent (italic serif)" value={p.headlineAccent} onChange={(v) => updateProfile({ headlineAccent: v })} />
          <FieldInput label="Availability Badge" value={p.availability} onChange={(v) => updateProfile({ availability: v })} />
          <FieldInput label="Contact Email" type="email" value={p.email} onChange={(v) => updateProfile({ email: v })} />
        </div>
        <FieldTextarea label="Hero Tagline" value={p.tagline} onChange={(v) => updateProfile({ tagline: v })} rows={2} />
        <FieldTextarea label="About Bio" value={p.bio} onChange={(v) => updateProfile({ bio: v })} rows={3} />
        <FieldTextarea label="Manifesto Quote" value={p.manifesto} onChange={(v) => updateProfile({ manifesto: v })} rows={2} />
      </div>

      {/* Metrics editor */}
      <div className="glass-surface rounded-3xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-semibold text-foreground">Hero Metrics</h3>
          <button
            type="button"
            onClick={() => {
              updateProfile({ metrics: [...p.metrics, { id: `m-${Date.now()}`, label: 'New Metric', value: '100%' }] })
              notify('Metric added')
            }}
            className="press-feedback inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full bg-secondary px-3 text-xs font-medium text-foreground hover:bg-accent"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Add</span>
          </button>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {p.metrics.map((m) => (
            <div key={m.id} className="flex items-end gap-2 rounded-2xl border border-border bg-background/50 p-3">
              <div className="flex-1 space-y-2">
                <FieldInput label="Value" value={m.value} onChange={(v) => updateMetric(m.id, 'value', v)} />
                <FieldInput label="Label" value={m.label} onChange={(v) => updateMetric(m.id, 'label', v)} />
              </div>
              <button
                type="button"
                aria-label={`Remove metric ${m.label}`}
                onClick={() => updateProfile({ metrics: p.metrics.filter((item) => item.id !== m.id) })}
                className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-border text-muted-foreground hover:text-destructive"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Social Links editor */}
      <div className="glass-surface rounded-3xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-semibold text-foreground">Social Links</h3>
          <button
            type="button"
            onClick={() => {
              updateProfile({ socials: [...p.socials, { id: `s-${Date.now()}`, label: 'Website', url: 'https://' }] })
              notify('Social link added')
            }}
            className="press-feedback inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full bg-secondary px-3 text-xs font-medium text-foreground hover:bg-accent"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Add</span>
          </button>
        </div>
        <div className="space-y-3">
          {p.socials.map((s) => (
            <div key={s.id} className="grid grid-cols-1 gap-2 rounded-2xl border border-border bg-background/50 p-3 sm:grid-cols-[1fr_2fr_auto] sm:items-end">
              <FieldInput label="Label" value={s.label} onChange={(v) => updateSocial(s.id, 'label', v)} />
              <FieldInput label="URL" type="url" value={s.url} onChange={(v) => updateSocial(s.id, 'url', v)} />
              <button
                type="button"
                aria-label={`Remove social link ${s.label}`}
                onClick={() => updateProfile({ socials: p.socials.filter((item) => item.id !== s.id) })}
                className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-border text-muted-foreground hover:text-destructive"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

// 2. Projects / Case Studies CRUD Editor
export function ProjectsEditor() {
  const { data, upsertProject, deleteProject, duplicateProject, moveProject } = usePortfolio()
  const { notify } = useSurprise()
  const [selectedId, setSelectedId] = useState<string>(data.projects[0]?.id ?? '')

  const selected = data.projects.find((p) => p.id === selectedId) ?? data.projects[0] ?? null

  const createNew = () => {
    const newProj: ProjectItem = {
      id: `proj-${Date.now()}`,
      title: 'New Case Study',
      subtitle: 'Short outcome-driven subtitle',
      category: 'Product UX',
      year: String(new Date().getFullYear()),
      role: 'Lead Designer',
      featured: false,
      accentFrom: '#6366f1',
      accentTo: '#06b6d4',
      summary: 'Describe the project goal, audience, and your core contribution.',
      problem: 'What friction or opportunity kicked off this work?',
      approach: 'How did you research, prototype, and engineer the solution?',
      outcome: 'What measurable impact did the launch deliver?',
      tags: ['UX', 'React', 'Motion'],
      metrics: [
        { label: 'Impact', value: '+25%' },
        { label: 'Performance', value: '98' },
        { label: 'Timeline', value: '6 wks' },
      ],
    }
    upsertProject(newProj)
    setSelectedId(newProj.id)
    notify('Project created', 'Edit details on the right')
  }

  const updateSelected = (patch: Partial<ProjectItem>) => {
    if (!selected) return
    upsertProject({ ...selected, ...patch })
  }

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Left list */}
      <div className="glass-surface rounded-3xl p-5 space-y-3 lg:col-span-5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-base font-semibold text-foreground">Projects ({data.projects.length})</h3>
          <button
            type="button"
            onClick={createNew}
            className="press-feedback inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full bg-primary px-3.5 text-xs font-semibold text-primary-foreground"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>New</span>
          </button>
        </div>

        <div className="space-y-2">
          {data.projects.map((p, idx) => (
            <div
              key={p.id}
              className={cn(
                'flex items-center justify-between gap-2 rounded-2xl border p-3 transition-colors',
                selected?.id === p.id ? 'border-[var(--brand)] bg-secondary/70' : 'border-border bg-background/40',
              )}
            >
              <button
                type="button"
                onClick={() => setSelectedId(p.id)}
                className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-left"
              >
                <span
                  className="h-8 w-8 shrink-0 rounded-xl"
                  style={{ background: `linear-gradient(135deg, ${p.accentFrom}, ${p.accentTo})` }}
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-foreground">
                    {p.featured && <Star className="mr-1 inline h-3 w-3 text-amber-400" aria-hidden="true" />}
                    {p.title}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {p.category} · {p.year}
                  </p>
                </div>
              </button>

              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  aria-label={`Move ${p.title} up`}
                  disabled={idx === 0}
                  onClick={() => moveProject(p.id, -1)}
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-border text-muted-foreground hover:text-foreground disabled:opacity-30"
                >
                  <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label={`Move ${p.title} down`}
                  disabled={idx === data.projects.length - 1}
                  onClick={() => moveProject(p.id, 1)}
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-border text-muted-foreground hover:text-foreground disabled:opacity-30"
                >
                  <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Right editor */}
      <div className="glass-surface rounded-3xl p-6 lg:col-span-7">
        {!selected ? (
          <p className="text-sm text-muted-foreground">Select or create a project to edit.</p>
        ) : (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-base font-semibold text-foreground">Edit Case Study</h3>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    duplicateProject(selected.id)
                    notify('Project duplicated')
                  }}
                  className="press-feedback inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full border border-border bg-secondary px-3 text-xs font-medium text-foreground"
                >
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Duplicate</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    deleteProject(selected.id)
                    notify('Project deleted', 'Use Undo to restore')
                  }}
                  className="press-feedback inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full border border-destructive/40 px-3 text-xs font-medium text-destructive hover:bg-destructive/10"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Delete</span>
                </button>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <FieldInput label="Title" value={selected.title} onChange={(v) => updateSelected({ title: v })} />
              <FieldInput label="Subtitle" value={selected.subtitle} onChange={(v) => updateSelected({ subtitle: v })} />
              <FieldInput label="Category" value={selected.category} onChange={(v) => updateSelected({ category: v })} />
              <FieldInput label="Year" value={selected.year} onChange={(v) => updateSelected({ year: v })} />
              <FieldInput label="Your Role" value={selected.role} onChange={(v) => updateSelected({ role: v })} />
              <FieldTagsInput
                key={`${selected.id}-tags`}
                label="Tags (comma-separated or Enter)"
                value={selected.tags}
                onChange={(tags) => updateSelected({ tags })}
              />
              <FieldInput label="Gradient Start Hex" value={selected.accentFrom} onChange={(v) => updateSelected({ accentFrom: v })} />
              <FieldInput label="Gradient End Hex" value={selected.accentTo} onChange={(v) => updateSelected({ accentTo: v })} />
              <FieldInput label="Cover Image URL (optional)" value={selected.coverImage ?? ''} placeholder="/images/proj-kinetik.jpg or https://..." onChange={(v) => updateSelected({ coverImage: v || undefined })} />
              <FieldInput label="Live URL (optional)" value={selected.liveUrl ?? ''} onChange={(v) => updateSelected({ liveUrl: v || undefined })} />
              <FieldInput label="Repo URL (optional)" value={selected.repoUrl ?? ''} onChange={(v) => updateSelected({ repoUrl: v || undefined })} />
            </div>

            <ToggleRow
              label="Featured Wide Card"
              description="Spans 2 columns on desktop when it leads the Selected Work grid."
              checked={selected.featured}
              onChange={(v) => updateSelected({ featured: v })}
            />

            <FieldTextarea label="Summary" value={selected.summary} onChange={(v) => updateSelected({ summary: v })} rows={2} />
            <FieldTextarea label="Problem" value={selected.problem} onChange={(v) => updateSelected({ problem: v })} rows={2} />
            <FieldTextarea label="Approach" value={selected.approach} onChange={(v) => updateSelected({ approach: v })} rows={2} />
            <FieldTextarea label="Outcome" value={selected.outcome} onChange={(v) => updateSelected({ outcome: v })} rows={2} />
          </div>
        )}
      </div>
    </div>
  )
}

// 3. Skills CRUD Editor
export function SkillsEditor() {
  const { data, upsertSkill, deleteSkill } = usePortfolio()
  const { notify } = useSurprise()

  const addSkill = () => {
    const item: SkillItem = {
      id: `sk-${Date.now()}`,
      name: 'New Capability',
      category: 'Craft',
      level: 85,
      note: 'Short description of strength',
    }
    upsertSkill(item)
    notify('Skill added')
  }

  return (
    <div className="glass-surface rounded-3xl p-6 space-y-5">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-base font-semibold text-foreground">Capabilities ({data.skills.length})</h3>
        <button
          type="button"
          onClick={addSkill}
          className="press-feedback inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full bg-primary px-3.5 text-xs font-semibold text-primary-foreground"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Add Skill</span>
        </button>
      </div>

      <div className="space-y-3">
        {data.skills.map((s) => (
          <div key={s.id} className="grid gap-3 rounded-2xl border border-border bg-background/50 p-4 sm:grid-cols-12 sm:items-end">
            <div className="sm:col-span-4">
              <FieldInput label="Skill Name" value={s.name} onChange={(v) => upsertSkill({ ...s, name: v })} />
            </div>
            <div className="sm:col-span-2">
              <FieldInput label="Category" value={s.category} onChange={(v) => upsertSkill({ ...s, category: v })} />
            </div>
            <div className="sm:col-span-3">
              <FieldInput label="Note" value={s.note} onChange={(v) => upsertSkill({ ...s, note: v })} />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <span className="text-xs font-medium text-muted-foreground">Level: {s.level}%</span>
              <input
                type="range"
                min={10}
                max={100}
                value={s.level}
                onChange={(e) => upsertSkill({ ...s, level: Number(e.target.value) })}
                className="w-full accent-[var(--brand)]"
              />
            </div>
            <div className="sm:col-span-1">
              <button
                type="button"
                aria-label={`Delete skill ${s.name}`}
                onClick={() => deleteSkill(s.id)}
                className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-border text-muted-foreground hover:text-destructive"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

// 4. Experience Timeline CRUD Editor
export function ExperienceEditor() {
  const { data, upsertExperience, deleteExperience, moveExperience } = usePortfolio()
  const { notify } = useSurprise()

  const addRole = () => {
    const item: ExperienceItem = {
      id: `exp-${Date.now()}`,
      period: '2026 — Present',
      role: 'New Role',
      company: 'Studio Name',
      location: 'Remote',
      highlight: 'Describe key achievements and impact.',
      tags: ['Product', 'Engineering'],
    }
    upsertExperience(item)
    notify('Role added')
  }

  return (
    <div className="glass-surface rounded-3xl p-6 space-y-5">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-base font-semibold text-foreground">Experience Timeline ({data.experience.length})</h3>
        <button
          type="button"
          onClick={addRole}
          className="press-feedback inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full bg-primary px-3.5 text-xs font-semibold text-primary-foreground"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Add Role</span>
        </button>
      </div>

      <div className="space-y-4">
        {data.experience.map((item, idx) => (
          <div key={item.id} className="space-y-3 rounded-2xl border border-border bg-background/50 p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-xs text-muted-foreground">#{idx + 1} · {item.company}</span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  aria-label="Move role up"
                  disabled={idx === 0}
                  onClick={() => moveExperience(item.id, -1)}
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-border text-muted-foreground hover:text-foreground disabled:opacity-30"
                >
                  <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label="Move role down"
                  disabled={idx === data.experience.length - 1}
                  onClick={() => moveExperience(item.id, 1)}
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-border text-muted-foreground hover:text-foreground disabled:opacity-30"
                >
                  <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label={`Delete role ${item.role}`}
                  onClick={() => deleteExperience(item.id)}
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-border text-muted-foreground hover:text-destructive"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <FieldInput label="Period" value={item.period} onChange={(v) => upsertExperience({ ...item, period: v })} />
              <FieldInput label="Role" value={item.role} onChange={(v) => upsertExperience({ ...item, role: v })} />
              <FieldInput label="Company" value={item.company} onChange={(v) => upsertExperience({ ...item, company: v })} />
              <FieldInput label="Location" value={item.location} onChange={(v) => upsertExperience({ ...item, location: v })} />
            </div>
            <FieldTextarea label="Highlight" value={item.highlight} onChange={(v) => upsertExperience({ ...item, highlight: v })} rows={2} />
            <FieldTagsInput
              key={`${item.id}-tags`}
              label="Tags (comma-separated or Enter)"
              value={item.tags}
              onChange={(tags) => upsertExperience({ ...item, tags })}
            />
          </div>
        ))}
      </div>
    </div>
  )
}
