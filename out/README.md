# Deployment Bundle (`out/`)

Everything in this folder is organized **by service** and contains **zero real secrets** (only `.env.example` templates). `out/` is added to `.gitignore` so it won't be committed accidentally.

> [!IMPORTANT]
> **Branch:** Your latest code (Music Room, Admin EQ toggle, contextual transitions, 2D editorial choreography, Lighthouse fixes) is on **`develop`** (`5763683`). Set `develop` as the Production Branch on Cloudflare Pages or Vercel until you merge a release to `master`.

| Folder | Service | Cost (Starter) | What's Inside |
| --- | --- | --- | --- |
| [01-cloudflare-pages-frontend](./01-cloudflare-pages-frontend/COMMANDS.md) | Cloudflare Pages (static frontend) | Free (unlimited bandwidth) | Fresh built `dist/`, ready-to-run `wrangler.toml` (D1 placeholder commented out), deploy commands |
| [02-cloudflare-functions-d1-backend](./02-cloudflare-functions-d1-backend/COMMANDS.md) | Cloudflare Pages Functions + D1 (SQLite) + optional R2 | Free (100k API req/day, 500 MB DB, 10 GB R2*) | `functions/api/portfolio.ts`, `db/schema.sql`, `db/seed.sql`, `wrangler.toml`, `.env.example`, setup commands |
| [03-vercel-frontend](./03-vercel-frontend/COMMANDS.md) | Vercel (static frontend) | Free (Hobby) | Fresh built `dist/`, `.env.example`, CLI & Dashboard steps |
| [04-node-auth-server](./04-node-auth-server/COMMANDS.md) | Standalone Node Auth + Gmail OTP Server *(optional)* | Host on Railway / Render / Fly.io / VPS | `server/auth-server.mjs`, minimal `package.json`, `.env.example`, start & secret commands |

\* *Cloudflare R2 requires a card on file even when staying inside the free allowance.*

## Fastest Path (Live in ~2 Minutes)
1. Open **`01-cloudflare-pages-frontend/`** and follow `COMMANDS.md` — deploys the full public site (`#/`, `#/work`, `#/lab`, `#/music`, `#/about`, `#/contact`) to Cloudflare Pages for free.
2. When you want shared live database storage (`/api/portfolio`), add **`02-cloudflare-functions-d1-backend/`** to the same Cloudflare Pages project.
3. For remote `#/admin` login/Gmail OTP, either deploy **`04-node-auth-server/`** separately or put free **Cloudflare Access** in front of `#/admin`.

## Security Checklist
- Never copy or commit your real `.env` file or `server/data/admin-auth.json`.
- Never prefix secrets (`ADMIN_INITIAL_PASSWORD`, `SESSION_SECRET`, `SMTP_PASS`, `TURSO_AUTH_TOKEN`) with `VITE_`.
- Always enter secrets in your host's encrypted **Environment Variables / Secrets** settings.
