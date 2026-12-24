# Portfolio Architecture (Key Info)

- **State & persistence:** `src/store/portfolioStore.tsx` — React Context backed by `localStorage` (`ux_portfolio_data_v1`), 15-step undo stack, and portable JSON import/export. Swap storage adapter here to connect a backend (e.g., Supabase/REST).
- **Schema:** `src/types/portfolio.ts` (`PortfolioData`, `ProjectItem`, `MotionSettings`, `SectionConfig`, `ThemeId`).
- **Themes:** 5 palettes (`obsidian`, `porcelain`, `cobalt`, `terracotta`, `emerald`) defined as CSS custom properties in `src/index.css` + Three.js color metadata in `src/data/themes.ts`.
- **Surprise Engine:** `src/motion/surpriseEngine.ts` + `SurpriseProvider.tsx` — non-repeating random pools for click bursts (7), theme transitions (5), scroll reveals (6), view/modal transitions (5), and `SplitText` modes (7). Respects `prefers-reduced-motion`.
- **3D Stage:** `src/components/three/KineticStage.tsx` — lazy-loaded Three.js WebGL sculpture using `THREE.Timer`, `setAnimationLoop`, capped DPR (`<= 2`), pointer/scroll parallax, theme color lerping, and click shockwaves.
- **Admin Studio:** `#admin` route (`src/components/admin/AdminStudio.tsx` + `AdminEditors.tsx`), lazy-loaded. Live CRUD, single-pointer reordering, section visibility toggles, theme/motion tuning, JSON backup/restore.
- **Routing:** Hash-based (`/` ↔ `#admin`) for zero-config static hosting.
- **Git Flow:** `master` (release tags) ← `develop` ← `feat/*` (`--no-ff` merges).
