// Tiny zero-dependency Web Crypto helpers.
// Works identically in browsers, Cloudflare Workers, and Vercel Edge functions.

// Converts raw bytes into a lowercase hex string
function toHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

// Hashes an API key or secret token with SHA-256 (store ONLY the hash in SQLite/D1/Turso)
export async function sha256Hex(value: string): Promise<string> {
  const bytes = new TextEncoder().encode(value)
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  return toHex(digest)
}

// Generates a cryptographically random API key ("uxp_<32 hex chars>") and returns its hash + safe prefix
export async function generateApiKey(): Promise<{ rawKey: string; keyPrefix: string; keyHash: string }> {
  const bytes = new Uint8Array(24)
  crypto.getRandomValues(bytes)
  const secret = toHex(bytes.buffer)
  const rawKey = `uxp_${secret}`
  const keyPrefix = rawKey.slice(0, 12)
  const keyHash = await sha256Hex(rawKey)
  return { rawKey, keyPrefix, keyHash }
}
