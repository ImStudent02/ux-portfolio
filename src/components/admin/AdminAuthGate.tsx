import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from 'react'
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  RefreshCw,
  ShieldCheck,
  Terminal,
} from 'lucide-react'

type AuthMode = 'login' | 'recover-request' | 'recover-reset'

interface SessionPayload {
  authenticated?: boolean
  email?: string
  smtpReady?: boolean
  error?: string
  message?: string
}

interface AdminAuthGateProps {
  onBackHome: () => void
  children: (session: { email: string; onLogout: () => Promise<void> }) => ReactNode
}

// Safely parse JSON from /api/auth/* responses so Vite proxy errors fail clearly
async function readJsonSafe(res: Response): Promise<SessionPayload | null> {
  const ct = res.headers.get('content-type') || ''
  if (!ct.includes('application/json')) return null
  try {
    return (await res.json()) as SessionPayload
  } catch {
    return null
  }
}

// Server-backed login & email OTP recovery gate protecting the Admin Studio route (#/admin).
// Credentials and SMTP secrets live strictly in server/auth-server.mjs + gitignored .env.
export function AdminAuthGate({ onBackHome, children }: AdminAuthGateProps) {
  const [checking, setChecking] = useState(true)
  const [serverOffline, setServerOffline] = useState(false)
  const [smtpReady, setSmtpReady] = useState(true)
  const [sessionEmail, setSessionEmail] = useState<string | null>(null)

  const [mode, setMode] = useState<AuthMode>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [code, setCode] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  // Check if the browser already holds a valid HttpOnly session cookie (manual Retry)
  const checkSession = useCallback(async () => {
    setChecking(true)
    setServerOffline(false)
    setError(null)
    try {
      const res = await fetch('/api/auth/session', { credentials: 'include' })
      const data = await readJsonSafe(res)
      if (!data) {
        setServerOffline(true)
        setSessionEmail(null)
        return
      }
      setSmtpReady(Boolean(data.smtpReady))
      setSessionEmail(data.authenticated && data.email ? data.email : null)
    } catch {
      setServerOffline(true)
      setSessionEmail(null)
    } finally {
      setChecking(false)
    }
  }, [])

  // Initial session sync on mount (state updates occur only after async fetch settles)
  useEffect(() => {
    let cancelled = false
    fetch('/api/auth/session', { credentials: 'include' })
      .then((res) => readJsonSafe(res))
      .then((data) => {
        if (cancelled) return
        if (!data) {
          setServerOffline(true)
          setSessionEmail(null)
          return
        }
        setSmtpReady(Boolean(data.smtpReady))
        setSessionEmail(data.authenticated && data.email ? data.email : null)
      })
      .catch(() => {
        if (cancelled) return
        setServerOffline(true)
        setSessionEmail(null)
      })
      .finally(() => {
        if (!cancelled) setChecking(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  // Clear HttpOnly cookie server-side and return to the Sign In screen
  const handleLogout = useCallback(async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' })
    } finally {
      setSessionEmail(null)
      setPassword('')
      setCode('')
      setNewPassword('')
      setConfirmPassword('')
      setMode('login')
      setNotice('You have been signed out safely.')
      setError(null)
    }
  }, [])

  // Submit email + password login
  const handleLogin = async (e: FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    setError(null)
    setNotice(null)
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        credentials: 'include',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })
      const data = await readJsonSafe(res)
      if (!data) {
        setServerOffline(true)
        return
      }
      if (!res.ok) {
        setError(data.error ?? 'Sign in failed.')
        return
      }
      setSessionEmail(data.email ?? email.trim().toLowerCase())
      setPassword('')
    } catch {
      setServerOffline(true)
    } finally {
      setSubmitting(false)
    }
  }

  // Step 1 of recovery: ask backend to email a 6-digit OTP via Gmail SMTP
  const handleRequestRecovery = async (e: FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    setError(null)
    setNotice(null)
    try {
      const res = await fetch('/api/auth/request-recovery', {
        method: 'POST',
        credentials: 'include',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email }),
      })
      const data = await readJsonSafe(res)
      if (!data) {
        setServerOffline(true)
        return
      }
      if (!res.ok) {
        setError(data.error ?? 'Could not send recovery email.')
        return
      }
      setNotice(data.message ?? 'If that admin email matches, a recovery code has been sent.')
      setMode('recover-reset')
    } catch {
      setServerOffline(true)
    } finally {
      setSubmitting(false)
    }
  }

  // Step 2 of recovery: verify 6-digit OTP and save the new salted password hash
  const handleResetPassword = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setNotice(null)
    if (newPassword.length < 10) {
      setError('New password must be at least 10 characters long.')
      return
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }
    setSubmitting(true)
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        credentials: 'include',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email, code, newPassword }),
      })
      const data = await readJsonSafe(res)
      if (!data) {
        setServerOffline(true)
        return
      }
      if (!res.ok) {
        setError(data.error ?? 'Could not reset password.')
        return
      }
      setSessionEmail(data.email ?? email.trim().toLowerCase())
      setCode('')
      setNewPassword('')
      setConfirmPassword('')
    } catch {
      setServerOffline(true)
    } finally {
      setSubmitting(false)
    }
  }

  // Authenticated: mount the Admin Studio with live session info and Sign Out handler
  if (sessionEmail) {
    return <>{children({ email: sessionEmail, onLogout: handleLogout })}</>
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="glass-surface card-luxury w-full max-w-md rounded-3xl p-6 sm:p-8 space-y-6">
        {/* Top bar */}
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBackHome}
            className="press-feedback inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full border border-border bg-secondary/70 px-3 text-xs font-medium text-foreground hover:border-[var(--brand)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Live Site</span>
          </button>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background/60 px-3 py-1 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
            <ShieldCheck className="h-3.5 w-3.5" style={{ color: 'var(--brand)' }} aria-hidden="true" />
            Protected Route
          </span>
        </div>

        {/* Heading */}
        <div className="space-y-1.5">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            {mode === 'login' && (
              <>
                Admin <span className="text-gradient-brand">Sign In</span>
              </>
            )}
            {mode === 'recover-request' && (
              <>
                Recover <span className="text-gradient-brand">Access</span>
              </>
            )}
            {mode === 'recover-reset' && (
              <>
                Set New <span className="text-gradient-brand">Password</span>
              </>
            )}
          </h1>
          <p className="text-sm text-muted-foreground">
            {mode === 'login' && 'Sign in with your admin email and password to open Admin Studio.'}
            {mode === 'recover-request' && 'We will send a 6-digit recovery code to the configured admin inbox.'}
            {mode === 'recover-reset' && 'Enter the 6-digit code from your email and choose a new password.'}
          </p>
        </div>

        {/* Loading session state */}
        {checking && (
          <div className="flex items-center gap-2.5 rounded-2xl border border-border bg-background/50 p-4 text-sm text-muted-foreground">
            <RefreshCw className="h-4 w-4 animate-spin" aria-hidden="true" />
            <span>Checking admin session…</span>
          </div>
        )}

        {/* Offline backend warning */}
        {!checking && serverOffline && (
          <div role="alert" className="space-y-3 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 text-xs text-foreground">
            <div className="flex items-start gap-2.5">
              <Terminal className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
              <div className="space-y-1">
                <p className="font-semibold">Auth server is offline</p>
                <p className="text-muted-foreground">
                  Run <code className="rounded bg-background/80 px-1.5 py-0.5 font-mono text-foreground">npm run auth</code>{' '}
                  in a second terminal alongside{' '}
                  <code className="rounded bg-background/80 px-1.5 py-0.5 font-mono text-foreground">npm run dev</code>{' '}
                  or <code className="rounded bg-background/80 px-1.5 py-0.5 font-mono text-foreground">npm start</code>.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void checkSession()}
              className="press-feedback inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full border border-border bg-secondary px-3.5 text-xs font-medium text-foreground"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Retry Connection</span>
            </button>
          </div>
        )}

        {/* Alerts */}
        {notice && (
          <div role="status" className="flex items-start gap-2 rounded-2xl border border-emerald-500/35 bg-emerald-500/10 p-3 text-xs text-foreground">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
            <span>{notice}</span>
          </div>
        )}
        {error && (
          <div role="alert" className="rounded-2xl border border-destructive/40 bg-destructive/10 p-3 text-xs font-medium text-destructive">
            {error}
          </div>
        )}

        {/* Mode 1: Sign In */}
        {!checking && !serverOffline && mode === 'login' && (
          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="admin-login-email" className="text-xs font-medium text-muted-foreground">
                Admin Email
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                <input
                  id="admin-login-email"
                  type="email"
                  required
                  autoComplete="username"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@example.com"
                  className="h-11 w-full rounded-2xl border border-input bg-background/80 pr-4 pl-10 text-sm text-foreground focus:border-[var(--brand)] focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="admin-login-password" className="text-xs font-medium text-muted-foreground">
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                <input
                  id="admin-login-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="h-11 w-full rounded-2xl border border-input bg-background/80 pr-11 pl-10 text-sm text-foreground focus:border-[var(--brand)] focus:outline-none"
                />
                <button
                  type="button"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute top-1/2 right-2 flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-xl text-muted-foreground hover:text-foreground"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="press-feedback inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-primary text-sm font-semibold text-primary-foreground disabled:opacity-50"
            >
              <KeyRound className="h-4 w-4" aria-hidden="true" />
              <span>{submitting ? 'Signing in…' : 'Sign In to Admin Studio'}</span>
            </button>

            <div className="text-center">
              <button
                type="button"
                onClick={() => {
                  setMode('recover-request')
                  setError(null)
                  setNotice(null)
                }}
                className="cursor-pointer text-xs font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
              >
                Forgot password? Recover via email code
              </button>
            </div>
          </form>
        )}

        {/* Mode 2: Request Recovery OTP */}
        {!checking && !serverOffline && mode === 'recover-request' && (
          <form onSubmit={handleRequestRecovery} className="space-y-4">
            {!smtpReady && (
              <div role="alert" className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-foreground">
                Gmail SMTP is not configured yet. Add <code className="font-mono">SMTP_PASS</code> in your local{' '}
                <code className="font-mono">.env</code> and restart <code className="font-mono">npm run auth</code>.
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="admin-recover-email" className="text-xs font-medium text-muted-foreground">
                Admin Email
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                <input
                  id="admin-recover-email"
                  type="email"
                  required
                  autoComplete="username"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@example.com"
                  className="h-11 w-full rounded-2xl border border-input bg-background/80 pr-4 pl-10 text-sm text-foreground focus:border-[var(--brand)] focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || !smtpReady}
              className="press-feedback inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-primary text-sm font-semibold text-primary-foreground disabled:opacity-50"
            >
              <Mail className="h-4 w-4" aria-hidden="true" />
              <span>{submitting ? 'Sending code…' : 'Send 6-Digit Recovery Code'}</span>
            </button>

            <div className="flex items-center justify-between text-xs">
              <button
                type="button"
                onClick={() => {
                  setMode('login')
                  setError(null)
                }}
                className="cursor-pointer text-muted-foreground hover:text-foreground"
              >
                ← Back to Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('recover-reset')
                  setError(null)
                }}
                className="cursor-pointer text-muted-foreground hover:text-foreground"
              >
                Already have a code?
              </button>
            </div>
          </form>
        )}

        {/* Mode 3: Verify OTP & Reset Password */}
        {!checking && !serverOffline && mode === 'recover-reset' && (
          <form onSubmit={handleResetPassword} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="admin-reset-email" className="text-xs font-medium text-muted-foreground">
                Admin Email
              </label>
              <input
                id="admin-reset-email"
                type="email"
                required
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-11 w-full rounded-2xl border border-input bg-background/80 px-4 text-sm text-foreground focus:border-[var(--brand)] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="admin-reset-code" className="text-xs font-medium text-muted-foreground">
                6-Digit Recovery Code
              </label>
              <input
                id="admin-reset-code"
                type="text"
                inputMode="numeric"
                required
                autoComplete="one-time-code"
                maxLength={8}
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="123456"
                className="h-11 w-full rounded-2xl border border-input bg-background/80 px-4 font-mono text-base tracking-[0.25em] text-foreground focus:border-[var(--brand)] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="admin-new-password" className="text-xs font-medium text-muted-foreground">
                New Password (10+ characters)
              </label>
              <input
                id="admin-new-password"
                type={showPassword ? 'text' : 'password'}
                required
                minLength={10}
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Create a strong password"
                className="h-11 w-full rounded-2xl border border-input bg-background/80 px-4 text-sm text-foreground focus:border-[var(--brand)] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="admin-confirm-password" className="text-xs font-medium text-muted-foreground">
                Confirm New Password
              </label>
              <input
                id="admin-confirm-password"
                type={showPassword ? 'text' : 'password'}
                required
                minLength={10}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repeat new password"
                className="h-11 w-full rounded-2xl border border-input bg-background/80 px-4 text-sm text-foreground focus:border-[var(--brand)] focus:outline-none"
              />
            </div>

            <label className="flex cursor-pointer items-center gap-2 text-xs text-muted-foreground">
              <input
                type="checkbox"
                checked={showPassword}
                onChange={(e) => setShowPassword(e.target.checked)}
                className="rounded border-input"
              />
              <span>Show passwords</span>
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="press-feedback inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-primary text-sm font-semibold text-primary-foreground disabled:opacity-50"
            >
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              <span>{submitting ? 'Updating password…' : 'Reset Password & Sign In'}</span>
            </button>

            <div className="flex items-center justify-between text-xs">
              <button
                type="button"
                onClick={() => {
                  setMode('login')
                  setError(null)
                }}
                className="cursor-pointer text-muted-foreground hover:text-foreground"
              >
                ← Back to Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('recover-request')
                  setError(null)
                }}
                className="cursor-pointer text-muted-foreground hover:text-foreground"
              >
                Resend code
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
