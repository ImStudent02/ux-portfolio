# UX Portfolio — Interactive Surprise House & Admin Studio

An open, shareable, dynamically scalable UX & creative engineering portfolio powered by **React**, **TypeScript**, **Tailwind CSS v4**, **shadcn/ui**, **GSAP**, and **Three.js**.

Built to be studied, remixed, and shared — every primitive, animation engine, theme palette, and Admin Studio editor is clean and modular.

## Highlights

- **Dynamic Admin Studio (`#admin`)** — Live CRUD for Profile, Hero Metrics, Social Links, Case Studies (create/edit/duplicate/delete/reorder), Capabilities, Experience Timeline, Section Order & Visibility, Theme & Motion controls, Undo stack, and JSON Import/Export/Reset.
- **Non-Repeating Surprise Motion Engine** — Every click anywhere fires a randomized, physically smooth canvas burst (7 effects), theme switches play randomized wipe transitions (5 transitions), sections enter with varied ScrollTrigger presets (6 presets), and the hero `SplitText` headline shuffles live (7 effects) — never repeating back-to-back.
- **Interactive Three.js Stage** — Lazy-loaded WebGL kinetic sculpture (`THREE.Timer`, `setAnimationLoop`, capped DPR, ACESFilmic tone mapping) that smoothly lerps theme colors and responds to pointer motion, scroll depth, and click shockwaves.
- **5 Curated Themes** — Obsidian, Porcelain, Blueprint, Terracotta, and Emerald with animated transitions and WCAG AA contrast tokens.
- **Accessibility & Performance** — Skip link, keyboard-accessible dialogs and single-pointer reorder controls, `aria-live` announcements, `prefers-reduced-motion` / `prefers-reduced-transparency` / `prefers-contrast: more` support, SEO metadata + JSON-LD, and code-split `KineticStage` & `AdminStudio`.

## Quick Start

```bash
npm install
npm run dev      # Terminal 1: frontend (http://localhost:5173/)
npm run auth     # Terminal 2: Admin login & Gmail OTP recovery server (127.0.0.1:8787)
```

Copy `.env.example` to `.env` and fill in `ADMIN_EMAIL`, `ADMIN_INITIAL_PASSWORD`, `SESSION_SECRET`, `SMTP_USER`, and `SMTP_PASS` (Gmail App Password). Never commit `.env` or prefix secrets with `VITE_`.

Visit `http://localhost:5173/` for the live portfolio or `http://localhost:5173/#/admin` for the protected Admin Studio.

## Scripts

```bash
npm run dev      # Start Vite dev server
npm run auth     # Start Admin Auth & Gmail OTP recovery server
npm run start    # Preview built app locally (after npm run build)
npm run build    # Type-check and build production bundle
npm run lint     # Run Oxlint checks
npm run preview  # Preview built app locally
```

## Reusable Modules

| Path | Purpose |
| --- | --- |
| `src/types/portfolio.ts` | Complete typed schema for portfolio data, themes, and motion settings |
| `src/store/portfolioStore.tsx` | Reactive Context store with `localStorage` persistence, Undo, and JSON import/export |
| `src/motion/surpriseEngine.ts` | Non-repeating random effect picker & shape generators |
| `src/motion/SurpriseProvider.tsx` | Global click-surprise canvas, animated theme curtains, and live toast region |
| `src/components/three/KineticStage.tsx` | Reusable interactive Three.js hero sculpture |
| `src/components/ui/MotionPrimitives.tsx` | `MagneticButton`, `GlassCard`, `SurpriseReveal`, `SectionHeader`, `ThemeOrbPicker`, `SurpriseCounterPill` |
| `src/components/SplitText.tsx` | GSAP SplitText component (installed via `@react-bits/SplitText-TS-TW`) |
| `src/components/admin/` | Full dynamic Admin Studio (`AdminStudio.tsx`, `AdminEditors.tsx`) |

## Git Flow

- `master` — Stable release snapshots (tagged, e.g. `v1.0.0`)
- `develop` — Integration branch
- `feat/*` — Isolated feature branches merged via `--no-ff` for clear history and easy rollbacks:
  - `feat/foundation`
  - `feat/motion-engine`
  - `feat/threejs-and-ui`
  - `feat/portfolio-experience`
  - `feat/admin-studio`
  - `feat/quality-polish`

## License

MIT — feel free to use, adapt, and share openly.
