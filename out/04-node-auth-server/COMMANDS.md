# 04 — Standalone Node Auth & Gmail OTP Server *(Optional)*

`server/auth-server.mjs` uses Node `http`, `fs` (`server/data/admin-auth.json`), and `nodemailer` (Gmail SMTP).
**Neither Cloudflare Pages nor Vercel runs this automatically.** Host it on a persistent Node service (Railway, Render, Fly.io, or a VPS) if you want remote `#/admin` login + Gmail OTP recovery.

## 1. Local Setup & Secret Generation
```bash
cd out/04-node-auth-server
npm install
```
Copy `.env.example` to `.env` (never commit `.env`!) and generate a strong `SESSION_SECRET`:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

## 2. Required Environment Variables (Set in Your Host's Secrets Panel)
| Variable | Purpose |
| --- | --- |
| `AUTH_PORT` | Listening port (defaults to `8787`; many hosts set `PORT`, so map `AUTH_PORT` accordingly) |
| `ADMIN_EMAIL` | Admin login & OTP recovery email address |
| `ADMIN_INITIAL_PASSWORD` | Strong starter password (12+ chars) — hashed with salted `scrypt` on first boot |
| `SESSION_SECRET` | 64-hex-char HMAC-SHA256 cookie signing secret |
| `SMTP_USER` | Gmail sender address for OTP recovery emails |
| `SMTP_PASS` | 16-char Gmail **App Password** (not your normal account password) |

> Never prefix any of these with `VITE_`.

## 3. Start Command
```bash
npm start
```

## 4. Persistent Disk Warning
- `server/auth-server.mjs` writes the hashed password to `server/data/admin-auth.json`.
- Mount a **persistent volume** at `server/data` on Railway/Render/Fly.io so password resets survive restarts.

## 5. Free Alternative Without Hosting Node
Instead of hosting this server separately, you can put free **Cloudflare Zero Trust Access** in front of your `#/admin` path inside Cloudflare Dashboard — no SMTP server or persistent disk required.
