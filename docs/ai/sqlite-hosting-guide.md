# SQLite Hosting Guide (Cloudflare Pages & Vercel)

A plain local `.db` file **does not persist** on Vercel Serverless or Cloudflare Pages because their filesystems are ephemeral/read-only. Use the same SQLite schema (`db/schema.sql`) on an edge SQLite service instead:

| Host | Recommended SQLite DB | File Storage |
| --- | --- | --- |
| **Cloudflare Pages** | **Cloudflare D1** (native managed SQLite) | **Cloudflare R2** |
| **Vercel** | **Turso (libSQL)** (distributed SQLite over HTTP) | **Vercel Blob** |
| **Local Dev** | Local SQLite / D1 emulator (`wrangler pages dev`) | `public/images/` |

## Setup: Cloudflare Pages + D1

1. Create D1 DB and paste its ID into `wrangler.toml`:
   ```powershell
   npx wrangler d1 create ux-portfolio-db
   ```
2. Apply schema & seed:
   ```powershell
   npx wrangler d1 execute ux-portfolio-db --remote --file=./db/schema.sql
   npx wrangler d1 execute ux-portfolio-db --remote --file=./db/seed.sql
   ```
3. Build & deploy (`functions/api/portfolio.ts` runs automatically at `/api/portfolio`):
   ```powershell
   npm run build
   npx wrangler pages deploy dist
   ```

## Security Rules

- Never store raw API keys or plaintext passwords in `api_keys` or `users` — store only SHA-256 `key_hash` + short `key_prefix`.
- Use `#/admin` → **Keys & DB** to generate a random `uxp_...` key locally and copy the exact SQL `INSERT` with only the hash.
- Keep `TURSO_AUTH_TOKEN` / Cloudflare bindings in server env vars, never prefixed with `VITE_`.
