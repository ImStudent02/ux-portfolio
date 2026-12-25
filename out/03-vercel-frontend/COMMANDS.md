# 03 — Vercel (Frontend)

Deploy the static Vite site (`dist/`) to Vercel (free Hobby plan).

## Option A: Git Integration (Recommended)
1. Go to **Vercel Dashboard → Add New → Project** → import **`ImStudent02/ux-portfolio`**.
2. Configure:
   - **Framework Preset:** `Vite`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
3. After creating the project, open **Settings → Git → Production Branch** and set it to **`develop`** (until you merge a release to `master`).
4. Click **Deploy**.

## Option B: Direct CLI Deploy (From This Folder)
```bash
cd out/03-vercel-frontend/dist
npx vercel login
npx vercel --prod
```

## Notes
- No `vercel.json` rewrite is required because this app uses a hash router (`#/...`).
- **Backend note:** Vercel does **not** run `server/auth-server.mjs`. For serverless SQLite on Vercel, use **Turso (libSQL)** with `../02-cloudflare-functions-d1-backend/db/schema.sql`, or host `../04-node-auth-server/` separately.
