// Minimal, robust Admin Auth & Gmail OTP Recovery server.
// Runs server-side ONLY so SMTP app passwords & session secrets never reach the browser.
//
// Endpoints:
//   GET  /api/auth/session           -> check active HttpOnly session cookie
//   POST /api/auth/login             -> verify email + password (scrypt + timingSafeEqual)
//   POST /api/auth/logout            -> clear HttpOnly session cookie
//   POST /api/auth/request-recovery  -> email 6-digit OTP to ADMIN_EMAIL via Gmail SMTP
//   POST /api/auth/reset-password    -> verify OTP + update salted scrypt password hash

import crypto from 'node:crypto'
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import nodemailer from 'nodemailer'

const ROOT = path.resolve(import.meta.dirname, '..')
const ENV_PATH = path.join(ROOT, '.env')
const DATA_DIR = path.join(import.meta.dirname, 'data')
const AUTH_FILE = path.join(DATA_DIR, 'admin-auth.json')
const COOKIE_NAME = 'uxp_admin_session'

// Lightweight .env loader (no extra dependency needed)
function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return
  const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/)
  for (const raw of lines) {
    const line = raw.trim()
    if (!line || line.startsWith('#')) continue
    const eq = line.indexOf('=')
    if (eq === -1) continue
    const key = line.slice(0, eq).trim()
    let val = line.slice(eq + 1).trim()
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1)
    }
    if (!(key in process.env)) process.env[key] = val
  }
}

loadEnvFile(ENV_PATH)

const PORT = Number(process.env.AUTH_PORT || 8787)
const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || '').trim().toLowerCase()
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex')
const SMTP_USER = (process.env.SMTP_USER || '').trim()
const SMTP_PASS = (process.env.SMTP_PASS || '').replace(/\s+/g, '')
const INITIAL_PASSWORD = process.env.ADMIN_INITIAL_PASSWORD || ''

if (!ADMIN_EMAIL) {
  console.error('[auth] Missing ADMIN_EMAIL in .env')
  process.exit(1)
}

// Hash password using salted scrypt (OWASP-recommended KDF built into Node)
function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex')
  const derived = crypto.scryptSync(password, salt, 64).toString('hex')
  return `${salt}:${derived}`
}

// Verify password in constant time to resist timing attacks
function verifyPassword(password, storedHash) {
  if (!password || !storedHash || !storedHash.includes(':')) return false
  const [salt, keyHex] = storedHash.split(':')
  const derived = crypto.scryptSync(password, salt, 64)
  const expected = Buffer.from(keyHex, 'hex')
  if (derived.length !== expected.length) return false
  return crypto.timingSafeEqual(derived, expected)
}

// SHA-256 helper for hashing one-time recovery OTPs in memory
function sha256(value) {
  return crypto.createHash('sha256').update(value).digest('hex')
}

// Load or initialize the hashed password file (never stores plaintext password)
function loadAuthState() {
  if (fs.existsSync(AUTH_FILE)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(AUTH_FILE, 'utf8'))
      if (parsed?.passwordHash) return parsed
    } catch {
      // fall through to bootstrap
    }
  }
  const state = {
    email: ADMIN_EMAIL,
    passwordHash: INITIAL_PASSWORD ? hashPassword(INITIAL_PASSWORD) : '',
    updatedAt: new Date().toISOString(),
  }
  fs.mkdirSync(DATA_DIR, { recursive: true })
  fs.writeFileSync(AUTH_FILE, JSON.stringify(state, null, 2))
  return state
}

function saveAuthState(state) {
  fs.mkdirSync(DATA_DIR, { recursive: true })
  fs.writeFileSync(AUTH_FILE, JSON.stringify(state, null, 2))
}

let authState = loadAuthState()

// In-memory recovery OTP store (expires in 10 min, max 5 guesses, 60s send cooldown)
let recoveryState = null // { codeHash, expiresAt, attempts, lastSentAt }
let lastSentAt = 0

// Signed HttpOnly session cookie helpers (HMAC-SHA256)
function createSessionToken(email) {
  const payload = Buffer.from(
    JSON.stringify({ email, exp: Date.now() + 1000 * 60 * 60 * 24 * 7 }),
  ).toString('base64url')
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url')
  return `${payload}.${sig}`
}

function verifySessionToken(token) {
  if (!token || !token.includes('.')) return null
  const [payload, sig] = token.split('.')
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url')
  const a = Buffer.from(sig)
  const b = Buffer.from(expectedSig)
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'))
    if (!data?.exp || Date.now() > data.exp) return null
    return data
  } catch {
    return null
  }
}

function parseCookies(header = '') {
  const out = {}
  for (const part of header.split(';')) {
    const idx = part.indexOf('=')
    if (idx === -1) continue
    out[part.slice(0, idx).trim()] = decodeURIComponent(part.slice(idx + 1).trim())
  }
  return out
}

function sendJson(res, status, body, extraHeaders = {}) {
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    ...extraHeaders,
  })
  res.end(JSON.stringify(body))
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let body = ''
    req.on('data', (chunk) => {
      body += chunk
      if (body.length > 64_000) {
        req.destroy()
        reject(new Error('Body too large'))
      }
    })
    req.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {})
      } catch {
        reject(new Error('Invalid JSON'))
      }
    })
    req.on('error', reject)
  })
}

// Configure Gmail SMTP transporter lazily
const mailer =
  SMTP_USER && SMTP_PASS
    ? nodemailer.createTransport({
        service: 'gmail',
        auth: { user: SMTP_USER, pass: SMTP_PASS },
      })
    : null

// Simple in-memory login rate limiter (max 8 attempts / 10 min per IP)
const loginAttempts = new Map()
function checkRateLimit(ip) {
  const now = Date.now()
  const entry = loginAttempts.get(ip) || { count: 0, resetAt: now + 10 * 60_000 }
  if (now > entry.resetAt) {
    entry.count = 0
    entry.resetAt = now + 10 * 60_000
  }
  entry.count += 1
  loginAttempts.set(ip, entry)
  return entry.count <= 8
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://${req.headers.host || '127.0.0.1'}`)
  const pathname = url.pathname

  try {
    if (pathname === '/api/auth/session' && req.method === 'GET') {
      const cookies = parseCookies(req.headers.cookie)
      const session = verifySessionToken(cookies[COOKIE_NAME])
      return sendJson(res, 200, {
        authenticated: Boolean(session),
        email: session ? session.email : undefined,
        smtpReady: Boolean(mailer),
      })
    }

    if (pathname === '/api/auth/login' && req.method === 'POST') {
      const ip = req.socket.remoteAddress || 'local'
      if (!checkRateLimit(ip)) {
        return sendJson(res, 429, { error: 'Too many login attempts. Please wait a few minutes.' })
      }
      const { email, password } = await readJsonBody(req)
      const cleanEmail = String(email || '').trim().toLowerCase()
      if (cleanEmail !== ADMIN_EMAIL || !verifyPassword(String(password || ''), authState.passwordHash)) {
        return sendJson(res, 401, { error: 'Invalid email or password.' })
      }
      loginAttempts.delete(ip)
      const token = createSessionToken(ADMIN_EMAIL)
      return sendJson(
        res,
        200,
        { ok: true, email: ADMIN_EMAIL },
        {
          'set-cookie': `${COOKIE_NAME}=${encodeURIComponent(token)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${60 * 60 * 24 * 7}`,
        },
      )
    }

    if (pathname === '/api/auth/logout' && req.method === 'POST') {
      return sendJson(
        res,
        200,
        { ok: true },
        { 'set-cookie': `${COOKIE_NAME}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0` },
      )
    }

    if (pathname === '/api/auth/request-recovery' && req.method === 'POST') {
      const { email } = await readJsonBody(req)
      const cleanEmail = String(email || '').trim().toLowerCase()
      if (!mailer) {
        return sendJson(res, 503, { error: 'Gmail SMTP is not configured in .env.' })
      }
      const now = Date.now()
      if (now - lastSentAt < 60_000) {
        const wait = Math.ceil((60_000 - (now - lastSentAt)) / 1000)
        return sendJson(res, 429, { error: `Please wait ${wait}s before requesting another code.` })
      }
      // Always reply generically for unknown emails to avoid account enumeration
      if (cleanEmail !== ADMIN_EMAIL) {
        lastSentAt = now
        return sendJson(res, 200, { ok: true, message: 'If that admin email matches, a recovery code has been sent.' })
      }

      const code = String(crypto.randomInt(100000, 999999))
      const prevRecovery = recoveryState
      recoveryState = {
        codeHash: sha256(code),
        expiresAt: now + 10 * 60_000,
        attempts: 0,
      }
      lastSentAt = now

      try {
        await mailer.sendMail({
          from: `"UX Portfolio Admin" <${SMTP_USER}>`,
          to: ADMIN_EMAIL,
          subject: 'Your Admin Password Recovery Code',
          text: `Your 6-digit password recovery code is: ${code}\n\nIt expires in 10 minutes. If you did not request this, ignore this email.`,
          html: `
            <div style="font-family: system-ui, sans-serif; max-width: 480px; margin: auto; padding: 24px; background: #0b0e16; color: #f8fafc; border-radius: 16px;">
              <p style="font-size: 12px; letter-spacing: 0.16em; text-transform: uppercase; color: #7dd3fc;">UX Portfolio // Admin Recovery</p>
              <h2 style="margin: 8px 0 12px;">Password Recovery Code</h2>
              <p style="font-size: 14px; color: #cbd5e1;">Use this 6-digit code to set a new Admin Studio password:</p>
              <div style="margin: 20px 0; padding: 16px; background: #141a2b; border: 1px solid #38bdf8; border-radius: 12px; text-align: center; font-size: 30px; font-weight: 700; letter-spacing: 0.35em; color: #7dd3fc;">
                ${code}
              </div>
              <p style="font-size: 12px; color: #94a3b8;">Expires in 10 minutes. If you didn't request this, you can safely ignore this email.</p>
            </div>
          `,
        })
      } catch (mailErr) {
        // Roll back cooldown/code if SMTP fails so user can retry immediately after fixing config
        recoveryState = prevRecovery
        lastSentAt = 0
        throw mailErr
      }

      return sendJson(res, 200, { ok: true, message: 'If that admin email matches, a recovery code has been sent.' })
    }

    if (pathname === '/api/auth/reset-password' && req.method === 'POST') {
      const { email, code, newPassword } = await readJsonBody(req)
      const cleanEmail = String(email || '').trim().toLowerCase()
      const cleanCode = String(code || '').replace(/\s+/g, '')
      const pass = String(newPassword || '')

      if (!recoveryState || Date.now() > recoveryState.expiresAt) {
        return sendJson(res, 400, { error: 'No active recovery code. Request a new one.' })
      }
      if (pass.length < 10) {
        return sendJson(res, 400, { error: 'Password must be at least 10 characters long.' })
      }
      if (recoveryState.attempts >= 5) {
        recoveryState = null
        return sendJson(res, 429, { error: 'Too many invalid codes. Request a new one.' })
      }
      recoveryState.attempts += 1

      // Compare OTP SHA-256 hashes in constant time
      const candidateHash = Buffer.from(sha256(cleanCode), 'hex')
      const expectedHash = Buffer.from(recoveryState.codeHash, 'hex')
      const codeMatches =
        candidateHash.length === expectedHash.length && crypto.timingSafeEqual(candidateHash, expectedHash)

      if (cleanEmail !== ADMIN_EMAIL || !codeMatches) {
        return sendJson(res, 400, { error: 'Invalid recovery code or email.' })
      }

      authState = {
        email: ADMIN_EMAIL,
        passwordHash: hashPassword(pass),
        updatedAt: new Date().toISOString(),
      }
      saveAuthState(authState)
      recoveryState = null

      const token = createSessionToken(ADMIN_EMAIL)
      return sendJson(
        res,
        200,
        { ok: true, email: ADMIN_EMAIL },
        {
          'set-cookie': `${COOKIE_NAME}=${encodeURIComponent(token)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${60 * 60 * 24 * 7}`,
        },
      )
    }

    return sendJson(res, 404, { error: 'Not found' })
  } catch (err) {
    console.error('[auth] Request error:', err instanceof Error ? err.message : err)
    return sendJson(res, 500, { error: 'Authentication server error.' })
  }
})

server.listen(PORT, '127.0.0.1', () => {
  console.log(`[auth] Admin Auth server running at http://127.0.0.1:${PORT}`)
  console.log(`[auth] Admin email: ${ADMIN_EMAIL} | Gmail SMTP: ${mailer ? 'ready' : 'not configured'}`)
})
