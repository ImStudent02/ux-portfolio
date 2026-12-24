import { useState } from 'react'
import { Check, Copy, Database, KeyRound, ShieldCheck } from 'lucide-react'
import { generateApiKey } from '@/lib/security'
import { useSurprise } from '@/motion/SurpriseProvider'

interface GeneratedKey {
  id: string
  label: string
  scope: 'read' | 'write' | 'admin'
  prefix: string
  hash: string
  rawKey: string
  createdAt: string
}

// Admin Studio helper for generating real Web Crypto API keys (hashed via SHA-256)
// and ready-to-run SQLite/D1/Turso INSERT statements. No raw secrets are ever persisted in DB.
export function KeysDbPanel() {
  const { notify } = useSurprise()
  const [label, setLabel] = useState('portfolio-publisher')
  const [scope, setScope] = useState<'read' | 'write' | 'admin'>('write')
  const [latest, setLatest] = useState<GeneratedKey | null>(null)
  const [copiedField, setCopiedField] = useState<'key' | 'sql' | null>(null)

  const createKey = async () => {
    const cleanLabel = label.trim() || 'api-key'
    const { rawKey, keyPrefix, keyHash } = await generateApiKey()
    setLatest({
      id: `key-${Date.now()}`,
      label: cleanLabel,
      scope,
      prefix: keyPrefix,
      hash: keyHash,
      rawKey,
      createdAt: new Date().toISOString(),
    })
    notify('API key generated!', 'Copy the key & SQL now')
  }

  const sqlInsert = latest
    ? `INSERT INTO api_keys (id, user_id, label, key_hash, key_prefix, scope)\nVALUES ('${latest.id}', '<USER_ID>', '${latest.label.replace(/'/g, "''")}', '${latest.hash}', '${latest.prefix}', '${latest.scope}');`
    : ''

  const copyText = async (value: string, field: 'key' | 'sql') => {
    try {
      await navigator.clipboard.writeText(value)
      setCopiedField(field)
      notify(field === 'key' ? 'Raw API key copied' : 'SQL INSERT copied')
      window.setTimeout(() => setCopiedField(null), 1800)
    } catch {
      notify('Copy unavailable')
    }
  }

  return (
    <div className="space-y-6">
      {/* Architecture honesty banner */}
      <div className="glass-surface rounded-3xl p-6 space-y-4">
        <div className="flex items-start gap-3">
          <Database className="mt-0.5 h-5 w-5 shrink-0" style={{ color: 'var(--brand)' }} aria-hidden="true" />
          <div>
            <h2 className="text-base font-semibold text-foreground">SQLite on Edge Hosting (D1 &amp; Turso)</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Plain local <code>.db</code> files do not persist on Vercel or Cloudflare Pages. Use the shared schema in{' '}
              <code>db/schema.sql</code> with <strong>Cloudflare D1</strong> (for Cloudflare Pages) or{' '}
              <strong>Turso / libSQL</strong> (for Vercel), and store uploaded binaries in R2 / Vercel Blob.
            </p>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl border border-border bg-background/50 p-4">
            <p className="font-mono text-[10px] uppercase tracking-widest" style={{ color: 'var(--brand)' }}>
              Cloudflare Pages
            </p>
            <p className="mt-1 text-sm font-semibold text-foreground">D1 (Managed SQLite) + R2</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Ready-to-deploy API included at <code>functions/api/portfolio.ts</code> + <code>wrangler.toml</code>.
            </p>
          </div>

          <div className="rounded-2xl border border-border bg-background/50 p-4">
            <p className="font-mono text-[10px] uppercase tracking-widest" style={{ color: 'var(--brand)' }}>
              Vercel
            </p>
            <p className="mt-1 text-sm font-semibold text-foreground">Turso (libSQL SQLite) + Blob</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Same <code>db/schema.sql</code> tables over HTTP — keep tokens in server env vars only (never <code>VITE_</code>).
            </p>
          </div>
        </div>
      </div>

      {/* Secure API Key Generator */}
      <div className="glass-surface rounded-3xl p-6 space-y-5">
        <div className="flex items-start gap-3">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0" style={{ color: 'var(--brand)' }} aria-hidden="true" />
          <div>
            <h2 className="text-base font-semibold text-foreground">API Key &amp; SHA-256 Hash Generator</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Generates a cryptographic key locally in your browser. Only the SHA-256 hash goes into SQLite/D1/Turso.
            </p>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-[2fr_1fr_auto] sm:items-end">
          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-muted-foreground">Key Label</span>
            <input
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              className="w-full rounded-xl border border-input bg-background/80 px-3.5 py-2.5 text-sm text-foreground focus:border-[var(--brand)] focus:outline-none"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-muted-foreground">Scope</span>
            <select
              value={scope}
              onChange={(e) => setScope(e.target.value as 'read' | 'write' | 'admin')}
              className="w-full rounded-xl border border-input bg-background/80 px-3.5 py-2.5 text-sm text-foreground focus:border-[var(--brand)] focus:outline-none"
            >
              <option value="read">read</option>
              <option value="write">write</option>
              <option value="admin">admin</option>
            </select>
          </label>

          <button
            type="button"
            onClick={createKey}
            className="press-feedback inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full bg-primary px-5 text-xs font-semibold text-primary-foreground"
          >
            <KeyRound className="h-4 w-4" aria-hidden="true" />
            <span>Generate Key</span>
          </button>
        </div>

        {latest && (
          <div className="space-y-4 rounded-2xl border border-[var(--brand)]/40 bg-background/65 p-5">
            <div>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <span className="font-mono text-[10px] uppercase tracking-widest" style={{ color: 'var(--brand)' }}>
                  Raw API Key (shown once — save safely!)
                </span>
                <button
                  type="button"
                  onClick={() => copyText(latest.rawKey, 'key')}
                  className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-full bg-secondary px-2.5 font-mono text-[10px] text-foreground"
                >
                  {copiedField === 'key' ? <Check className="h-3 w-3" aria-hidden="true" /> : <Copy className="h-3 w-3" aria-hidden="true" />}
                  <span>{copiedField === 'key' ? 'Copied' : 'Copy Key'}</span>
                </button>
              </div>
              <code className="block overflow-x-auto rounded-xl bg-black/50 p-3 font-mono text-xs text-slate-100">
                {latest.rawKey}
              </code>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <span className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                  Safe SQL INSERT (SHA-256 hash only)
                </span>
                <button
                  type="button"
                  onClick={() => copyText(sqlInsert, 'sql')}
                  className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-full bg-secondary px-2.5 font-mono text-[10px] text-foreground"
                >
                  {copiedField === 'sql' ? <Check className="h-3 w-3" aria-hidden="true" /> : <Copy className="h-3 w-3" aria-hidden="true" />}
                  <span>{copiedField === 'sql' ? 'Copied' : 'Copy SQL'}</span>
                </button>
              </div>
              <pre className="overflow-x-auto rounded-xl bg-black/50 p-3 font-mono text-[11px] leading-relaxed text-slate-100">
                <code>{sqlInsert}</code>
              </pre>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
