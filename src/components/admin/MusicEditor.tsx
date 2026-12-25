import { useMemo, useRef, useState } from 'react'
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  HardDrive,
  Link2,
  Music2,
  PlayCircle,
  Plus,
  SlidersHorizontal,
  Trash2,
  Upload,
} from 'lucide-react'
import { FieldInput } from '@/components/admin/AdminEditors'
import { saveAudioBlob } from '@/lib/audioDb'
import { detectMusicSource, formatBytes, resolveMusicEmbed } from '@/lib/musicEmbed'
import { useSurprise } from '@/motion/SurpriseProvider'
import { usePortfolio } from '@/store/portfolioStore'
import type { MusicSourceType, MusicTrack } from '@/types/portfolio'
import { cn } from '@/lib/utils'

const ACCENT_SWATCHES = ['#6366f1', '#0ea5e9', '#10b981', '#ff5ea8', '#f59e0b', '#a855f7']

const SOURCE_LABELS: Record<MusicSourceType, { label: string; icon: typeof Music2 }> = {
  upload: { label: 'Upload', icon: Upload },
  youtube: { label: 'YouTube', icon: PlayCircle },
  drive: { label: 'Drive', icon: HardDrive },
  url: { label: 'Audio URL', icon: Link2 },
}

// Admin Studio editor for the "My Music" section.
// Supports local audio uploads (stored safely in IndexedDB) plus YouTube, Google Drive, and direct audio URLs.
export function MusicEditor() {
  const { data, upsertMusicTrack, deleteMusicTrack, moveMusicTrack, updateMotion } = usePortfolio()
  const { notify } = useSurprise()
  const eqFeatureEnabled = data.motion.equalizerEnabled === true

  const [addMode, setAddMode] = useState<'link' | 'upload'>('link')
  const [urlInput, setUrlInput] = useState('')
  const [title, setTitle] = useState('')
  const [artist, setArtist] = useState('')
  const [mood, setMood] = useState('Chill')
  const [note, setNote] = useState('')
  const [coverColor, setCoverColor] = useState(ACCENT_SWATCHES[0])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const detectedSource = useMemo(() => (urlInput.trim() ? detectMusicSource(urlInput) : null), [urlInput])
  const previewEmbed = useMemo(
    () => (urlInput.trim() ? resolveMusicEmbed(urlInput, detectedSource ?? undefined) : null),
    [detectedSource, urlInput],
  )

  const resetForm = () => {
    setUrlInput('')
    setTitle('')
    setArtist('')
    setNote('')
    setError(null)
    if (fileRef.current) fileRef.current.value = ''
  }

  // Add a YouTube, Google Drive, or direct audio URL track
  const handleAddLink = () => {
    const cleanUrl = urlInput.trim()
    if (!cleanUrl) {
      setError('Paste a YouTube, Google Drive, or direct audio URL.')
      return
    }
    const sourceType = detectMusicSource(cleanUrl)
    const resolved = resolveMusicEmbed(cleanUrl, sourceType)
    if (!resolved.embedUrl) {
      setError(`Could not recognize that ${resolved.label.toLowerCase()}. Check the link and try again.`)
      return
    }

    const track: MusicTrack = {
      id: `mus-${Date.now()}`,
      title: title.trim() || `${resolved.label} ${data.music.length + 1}`,
      artist: artist.trim() || data.profile.name,
      mood: mood.trim() || 'Featured',
      sourceType,
      sourceUrl: cleanUrl,
      coverColor,
      note: note.trim() || undefined,
    }
    upsertMusicTrack(track)
    resetForm()
    notify('Track added!', resolved.label)
  }

  // Upload an audio file into IndexedDB so large MP3/WAV files never break localStorage quota
  const handleUploadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('audio/') && !/\.(mp3|wav|ogg|m4a|aac|flac|webm)$/i.test(file.name)) {
      setError('Please select a valid audio file (.mp3, .wav, .ogg, .m4a, .aac, .flac).')
      return
    }
    if (file.size > 50 * 1024 * 1024) {
      setError('File is larger than 50 MB. Please compress it or link it via Google Drive / YouTube.')
      return
    }

    setSaving(true)
    setError(null)
    try {
      const id = `mus-${Date.now()}`
      await saveAudioBlob(id, file)
      const fallbackTitle = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ')
      const track: MusicTrack = {
        id,
        title: title.trim() || fallbackTitle,
        artist: artist.trim() || data.profile.name,
        mood: mood.trim() || 'Uploaded',
        sourceType: 'upload',
        sourceUrl: '',
        fileName: file.name,
        mimeType: file.type || 'audio/mpeg',
        sizeBytes: file.size,
        coverColor,
        note: note.trim() || undefined,
      }
      upsertMusicTrack(track)
      resetForm()
      notify('Audio uploaded!', `${file.name} (${formatBytes(file.size)})`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to store uploaded audio.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Equalizer Feature Toggle (keeps full 8-band EQ intact, hidden cleanly when OFF) */}
      <div className="glass-surface flex flex-wrap items-center justify-between gap-4 rounded-3xl p-5 sm:p-6">
        <div className="flex items-start gap-3.5">
          <span
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-border bg-secondary/70"
            aria-hidden="true"
          >
            <SlidersHorizontal className="h-4.5 w-4.5" style={{ color: eqFeatureEnabled ? 'var(--brand)' : undefined }} />
          </span>
          <div className="space-y-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-semibold text-foreground sm:text-base">8-Band Audio Equalizer</h2>
              <span
                className={cn(
                  'rounded-full border px-2 py-0.5 font-mono text-[9px] font-semibold tracking-wider uppercase',
                  eqFeatureEnabled
                    ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                    : 'border-border bg-background/60 text-muted-foreground',
                )}
              >
                {eqFeatureEnabled ? 'Enabled' : 'Disabled'}
              </span>
            </div>
            <p className="max-w-xl text-xs leading-relaxed text-muted-foreground">
              Show or hide the water-glass EQ button &amp; popup inside <strong>#/music</strong> without deleting the code. Live DSP applies to uploaded MP3/WAV/M4A files (browsers block EQ on YouTube iframes).
            </p>
          </div>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={eqFeatureEnabled}
          aria-label={eqFeatureEnabled ? 'Disable 8-band audio equalizer' : 'Enable 8-band audio equalizer'}
          onClick={() => {
            const next = !eqFeatureEnabled
            updateMotion({ equalizerEnabled: next })
            notify(next ? 'Equalizer enabled' : 'Equalizer disabled', next ? 'Shown in My Music' : 'Hidden from My Music')
          }}
          className={cn(
            'press-feedback relative h-8 w-14 shrink-0 cursor-pointer rounded-full border border-border transition-colors',
            eqFeatureEnabled ? 'bg-[var(--brand)]' : 'bg-secondary',
          )}
        >
          <span
            aria-hidden="true"
            className={cn(
              'block h-6 w-6 rounded-full bg-white shadow transition-transform',
              eqFeatureEnabled ? 'translate-x-7' : 'translate-x-1',
            )}
          />
        </button>
      </div>

      {/* Add Track Panel */}
      <div className="glass-surface rounded-3xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-foreground">Add to My Music</h2>
            <p className="text-xs text-muted-foreground">
              Upload an audio file or paste a YouTube, Google Drive, or direct MP3/WAV link.
            </p>
          </div>
          <div className="flex rounded-full border border-border bg-background/60 p-1">
            {(['link', 'upload'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => {
                  setAddMode(mode)
                  setError(null)
                }}
                className={cn(
                  'press-feedback cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-medium capitalize transition-colors',
                  addMode === mode ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {mode === 'link' ? 'YT / Drive / URL' : 'Upload File'}
              </button>
            ))}
          </div>
        </div>

        {/* Common track metadata */}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <FieldInput
            label="Track Title"
            value={title}
            onChange={setTitle}
            placeholder={addMode === 'upload' ? 'Auto-filled from file name' : 'e.g. Late Night Coding Mix'}
          />
          <FieldInput label="Artist / Creator" value={artist} onChange={setArtist} placeholder={data.profile.name} />
          <FieldInput label="Mood / Tag" value={mood} onChange={setMood} placeholder="Chill, Focus, Synth…" />
        </div>

        <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
          <FieldInput
            label="Short Note (optional)"
            value={note}
            onChange={setNote}
            placeholder="Why this track inspires your work…"
          />
          <div className="space-y-1.5">
            <span className="block text-xs font-medium text-muted-foreground">Accent Color</span>
            <div className="flex h-10 items-center gap-2 rounded-xl border border-input bg-background/80 px-3">
              {ACCENT_SWATCHES.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  aria-label={`Select color ${hex}`}
                  onClick={() => setCoverColor(hex)}
                  className={cn(
                    'h-5 w-5 cursor-pointer rounded-full transition-transform',
                    coverColor === hex && 'scale-125 ring-2 ring-white/80',
                  )}
                  style={{ background: hex }}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Mode-specific source input */}
        {addMode === 'link' ? (
          <div className="space-y-3">
            <FieldInput
              label="YouTube, Google Drive, or Direct Audio URL"
              type="url"
              value={urlInput}
              onChange={(v) => {
                setUrlInput(v)
                setError(null)
              }}
              placeholder="https://youtube.com/watch?v=...  or  https://drive.google.com/file/d/.../view"
            />

            {previewEmbed && (
              <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-border bg-background/50 px-3.5 py-2.5 text-xs">
                <CheckCircle2
                  className={cn('h-4 w-4 shrink-0', previewEmbed.embedUrl ? 'text-emerald-400' : 'text-amber-400')}
                  aria-hidden="true"
                />
                <span className="font-medium text-foreground">Detected: {previewEmbed.label}</span>
                {previewEmbed.hint && <span className="text-muted-foreground">— {previewEmbed.hint}</span>}
              </div>
            )}

            <button
              type="button"
              onClick={handleAddLink}
              className="press-feedback inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full bg-primary px-5 text-xs font-semibold text-primary-foreground"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Add Track Link</span>
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border bg-background/40 px-4 py-7 text-center transition-colors hover:border-[var(--brand)]">
              <Upload className="h-6 w-6" style={{ color: 'var(--brand)' }} aria-hidden="true" />
              <span className="text-sm font-medium text-foreground">
                {saving ? 'Saving audio file…' : 'Choose an audio file (.mp3, .wav, .ogg, .m4a)'}
              </span>
              <span className="text-xs text-muted-foreground">Max 50 MB · Stored locally in IndexedDB</span>
              <input
                ref={fileRef}
                type="file"
                accept="audio/*,.mp3,.wav,.ogg,.m4a,.aac,.flac"
                disabled={saving}
                onChange={(e) => void handleUploadFile(e)}
                className="sr-only"
              />
            </label>
            <p className="text-[11px] text-muted-foreground">
              Note: Uploaded files live in this browser&apos;s IndexedDB so they never overflow localStorage. To share music with visitors on other devices, paste a <strong>YouTube</strong>, <strong>Google Drive</strong> (set to <em>Anyone with the link</em>), or direct audio URL.
            </p>
          </div>
        )}

        {error && (
          <p role="alert" className="rounded-xl border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive">
            {error}
          </p>
        )}
      </div>

      {/* Existing Playlist Tracks */}
      <div className="glass-surface rounded-3xl p-6 space-y-4">
        <h3 className="text-base font-semibold text-foreground">Playlist Tracks ({data.music.length})</h3>

        {data.music.length === 0 ? (
          <p className="text-sm text-muted-foreground">No tracks yet. Add a YouTube link, Google Drive link, or upload an audio file above.</p>
        ) : (
          <div className="space-y-4">
            {data.music.map((track, idx) => {
              const meta = SOURCE_LABELS[track.sourceType]
              const Icon = meta.icon
              return (
                <div key={track.id} className="space-y-3 rounded-2xl border border-border bg-background/50 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="flex h-8 w-8 items-center justify-center rounded-xl text-white"
                        style={{ background: track.coverColor || 'var(--brand)' }}
                        aria-hidden="true"
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      <span className="font-mono text-xs text-muted-foreground">
                        #{idx + 1} · {meta.label}
                        {track.sizeBytes ? ` (${formatBytes(track.sizeBytes)})` : ''}
                        {' · '}▲ {track.votes ?? 0} votes
                      </span>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        aria-label={`Move ${track.title} up`}
                        disabled={idx === 0}
                        onClick={() => moveMusicTrack(track.id, -1)}
                        className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-border text-muted-foreground hover:text-foreground disabled:opacity-30"
                      >
                        <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Move ${track.title} down`}
                        disabled={idx === data.music.length - 1}
                        onClick={() => moveMusicTrack(track.id, 1)}
                        className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-border text-muted-foreground hover:text-foreground disabled:opacity-30"
                      >
                        <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${track.title}`}
                        onClick={() => {
                          deleteMusicTrack(track.id)
                          notify('Track removed')
                        }}
                        className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-border text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-3">
                    <FieldInput label="Title" value={track.title} onChange={(v) => upsertMusicTrack({ ...track, title: v })} />
                    <FieldInput label="Artist" value={track.artist} onChange={(v) => upsertMusicTrack({ ...track, artist: v })} />
                    <FieldInput label="Mood" value={track.mood} onChange={(v) => upsertMusicTrack({ ...track, mood: v })} />
                  </div>

                  {track.sourceType !== 'upload' ? (
                    <FieldInput
                      label="Source URL (YouTube / Google Drive / Direct Audio)"
                      type="url"
                      value={track.sourceUrl}
                      onChange={(v) =>
                        upsertMusicTrack({
                          ...track,
                          sourceUrl: v,
                          sourceType: detectMusicSource(v),
                        })
                      }
                    />
                  ) : (
                    <p className="text-xs text-muted-foreground">
                      Local file: <span className="font-mono text-foreground">{track.fileName || 'uploaded audio'}</span>
                    </p>
                  )}

                  <FieldInput
                    label="Note (optional)"
                    value={track.note ?? ''}
                    onChange={(v) => upsertMusicTrack({ ...track, note: v || undefined })}
                  />
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
