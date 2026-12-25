# 01 — Cloudflare Pages (Frontend)

Deploy the compiled static Vite site (`dist/`) to Cloudflare Pages for free (unlimited bandwidth).

## Option A: Git Integration (Recommended — auto-deploys on push)
1. Open **Cloudflare Dashboard → Workers & Pages → Create → Pages → Connect to Git**.
2. Select **`ImStudent02/ux-portfolio`**.
3. Use these exact settings:
   - **Production branch:** `develop`
   - **Framework preset:** `Vite`
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
4. Click **Save and Deploy**.

> **Environment variables needed?** None for static frontend mode. Never add secrets prefixed with `VITE_`.

## Option B: Direct CLI Deploy (From This Folder)
```bash
cd out/01-cloudflare-pages-frontend
npx wrangler login
npx wrangler pages project create ux-portfolio --production-branch develop
npx wrangler pages deploy dist --project-name ux-portfolio
```

## Notes
- All public routes (`#/`, `#/work`, `#/work/:id`, `#/lab`, `#/music`, `#/about`, `#/contact`) work immediately.
- `public/robots.txt` is already included inside `dist/robots.txt`.
- To add the serverless D1 backend API to this same project, continue to `../02-cloudflare-functions-d1-backend/COMMANDS.md`.
