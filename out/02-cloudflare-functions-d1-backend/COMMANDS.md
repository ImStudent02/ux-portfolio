# 02 — Cloudflare Pages Functions + D1 (SQLite) + Optional R2

Adds the serverless edge API at `/api/portfolio` (`GET` public read, `PUT` Bearer API key write) to the **same** Cloudflare Pages project — free tier (**100k API req/day, 500 MB D1 DB**).

> Important: Deploy from the **project root** (or place `functions/` alongside `dist/` and `wrangler.toml`) so Wrangler bundles `functions/api/portfolio.ts` automatically.

## 1. Login to Cloudflare
```bash
npx wrangler login
```

## 2. Create D1 SQLite Database
```bash
npx wrangler d1 create ux-portfolio-db
```
Copy the printed `database_id` into **`wrangler.toml`** (replace `<YOUR_D1_DATABASE_ID>`).

## 3. Apply Schema & Starter Seed
From `out/02-cloudflare-functions-d1-backend/` (or the repo root):
```bash
npx wrangler d1 execute ux-portfolio-db --remote --file=./db/schema.sql
npx wrangler d1 execute ux-portfolio-db --remote --file=./db/seed.sql
```

## 4. Deploy Frontend + `/api/portfolio` Together
Copy `../01-cloudflare-pages-frontend/dist` here (or run from repo root after updating root `wrangler.toml`):
```bash
npm run build
npx wrangler pages deploy dist --project-name ux-portfolio
```

## 5. Generate an Admin Write API Key (Hashed Only)
1. Open your site locally at `#/admin` → **Keys & DB**.
2. Generate a random `uxp_...` key and copy the printed SQL `INSERT` (stores ONLY the SHA-256 hash in `api_keys`, never the raw key).
3. Run it against D1:
```bash
npx wrangler d1 execute ux-portfolio-db --remote --command "INSERT INTO api_keys (...) VALUES (...);"
```

## 6. Optional — Cloudflare R2 Bucket for Self-Hosted MP3s / Images
*(Required for live 8-band EQ on every track — YouTube embeds block browser EQ!)*
```bash
npx wrangler r2 bucket create ux-portfolio-media
```
Then uncomment the `[[r2_buckets]]` block in `wrangler.toml`, enable public access + CORS on the bucket, and redeploy.

## 7. Optional — Adding Secrets
```bash
npx wrangler pages secret put SESSION_SECRET --project-name ux-portfolio
```
*(Never commit secrets or prefix them with `VITE_`.)*
