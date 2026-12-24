// Cloudflare Pages Function backed by D1 (managed SQLite).
//   GET /api/portfolio  -> public read of the live portfolio JSON
//   PUT /api/portfolio  -> requires Bearer API key matching SHA-256 hash in `api_keys`
//
// Note: This file is excluded from Vite's `src/` build and runs automatically on Cloudflare Pages.

interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement
  first<T = unknown>(): Promise<T | null>
  run(): Promise<unknown>
}

interface D1Database {
  prepare(query: string): D1PreparedStatement
}

interface Env {
  DB: D1Database
}

interface FunctionContext {
  request: Request
  env: Env
}

async function sha256Hex(value: string): Promise<string> {
  const bytes = new TextEncoder().encode(value)
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8' },
  })
}

// Public GET: returns saved portfolio JSON (or 404 so frontend can fall back to defaults)
export async function onRequestGet({ env }: FunctionContext) {
  const row = await env.DB.prepare(
    'SELECT data_json, updated_at FROM portfolio_state WHERE id = 1',
  ).first<{ data_json: string; updated_at: string }>()

  if (!row) return jsonResponse({ error: 'Not initialized' }, 404)
  return jsonResponse({ data: JSON.parse(row.data_json), updatedAt: row.updated_at })
}

// Protected PUT: verifies Bearer API key hash & scope before writing
export async function onRequestPut({ request, env }: FunctionContext) {
  const auth = request.headers.get('authorization') ?? ''
  if (!auth.startsWith('Bearer ')) {
    return jsonResponse({ error: 'Missing Bearer API key' }, 401)
  }

  const rawKey = auth.slice('Bearer '.length).trim()
  const keyHash = await sha256Hex(rawKey)

  const keyRow = await env.DB.prepare(
    `SELECT id, user_id, scope FROM api_keys
     WHERE key_hash = ? AND revoked_at IS NULL`,
  )
    .bind(keyHash)
    .first<{ id: string; user_id: string; scope: string }>()

  if (!keyRow || (keyRow.scope !== 'write' && keyRow.scope !== 'admin')) {
    return jsonResponse({ error: 'Invalid or insufficient API key' }, 403)
  }

  const payload = await request.json().catch(() => null)
  if (!payload || typeof payload !== 'object') {
    return jsonResponse({ error: 'Invalid JSON body' }, 400)
  }

  const serialized = JSON.stringify(payload)
  await env.DB.prepare(
    `INSERT INTO portfolio_state (id, slug, data_json, updated_by, updated_at)
     VALUES (1, 'main', ?, ?, datetime('now'))
     ON CONFLICT(id) DO UPDATE SET
       data_json = excluded.data_json,
       updated_by = excluded.updated_by,
       updated_at = datetime('now')`,
  )
    .bind(serialized, keyRow.user_id)
    .run()

  await env.DB.prepare("UPDATE api_keys SET last_used_at = datetime('now') WHERE id = ?")
    .bind(keyRow.id)
    .run()

  return jsonResponse({ ok: true })
}
