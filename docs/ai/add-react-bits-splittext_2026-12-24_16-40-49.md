# Walkthrough: Scaffold Vite + React + TS + Tailwind + shadcn & Add React Bits SplitText

- **Date/Time:** 2026-12-24 16:40:49 +05:30
- **Workspace:** `d:\My B.Tech\hobbis work\UX-Portfolio`
- **Requested command:** `npx shadcn@latest add @react-bits/SplitText-TS-TW`

## 1. Context & Decision

When the command was requested, `UX-Portfolio` had no React/TypeScript/Tailwind app yet (`package.json` and `components.json` were missing). Checking the registry (`https://reactbits.dev/r/SplitText-TS-TW.json`) confirmed `@react-bits/SplitText-TS-TW` is a `registry:component` depending on `gsap@^3.13.0` and `@gsap/react@^2.1.2`.

Asked the user how to proceed; the user chose:
> **(Recommended) Scaffold a Vite + React + TypeScript + Tailwind + shadcn project here, then install SplitText**

## 2. Steps Performed

1. **Scaffolded Vite + React + TypeScript (`create-vite v9.4.2`)** in a scratch folder and copied template files into `UX-Portfolio` so `.git/`, `.agents/`, `docs/`, and `skills-lock.json` remained untouched.
2. **Configured project & Tailwind CSS v4:**
   - Renamed package to `ux-portfolio` in `package.json`.
   - Installed dependencies (`npm install`) and Tailwind CSS v4 (`npm install tailwindcss @tailwindcss/vite`), 0 vulnerabilities.
   - Added `@/* -> ./src/*` path alias to `tsconfig.json`, `tsconfig.app.json`, and `vite.config.ts`.
   - Updated `vite.config.ts` to use `import.meta.dirname` (removes Vite 8 native config warning).
   - Replaced `src/index.css` with `@import "tailwindcss";`.
3. **Initialized shadcn/ui:**
   ```powershell
   npx --yes shadcn@latest init -t vite -b base -p nova -y --no-monorepo
   ```
   Created `components.json`, `src/components/ui/button.tsx`, `src/lib/utils.ts`, and updated `src/index.css` with Tailwind v4 theme variables.
4. **Registered `@react-bits` in `components.json`:**
   ```json
   "registries": {
     "@react-bits": "https://reactbits.dev/r/{name}.json"
   }
   ```
5. **Installed `@react-bits/SplitText-TS-TW`:**
   ```powershell
   npx --yes shadcn@latest add @react-bits/SplitText-TS-TW -y
   ```
   Installed `gsap` (`^3.15.1`) and `@gsap/react` (`^2.1.2`), and created `src/components/SplitText.tsx`.
6. **Wired minimal demo in `src/App.tsx`** rendering `<SplitText text="UX Portfolio" tag="h1" ... />` with `trigger="load"` and `effect="rise"`.

## 3. Verification

- **`npm run build` (`tsc -b && vite build`):** Passed cleanly in `408ms` with **0 errors and 0 warnings**.
  - `dist/index.html` `0.45 kB`
  - `dist/assets/index-AR57CENX.css` `26.25 kB`
  - `dist/assets/index-hF2sJBbd.js` `346.68 kB`
- **`npm run lint` (`oxlint`):** **0 errors**, 1 pre-existing warning inside shadcn-generated `src/components/ui/button.tsx` (`react(only-export-components)` for `buttonVariants`).

## 4. Notes

- Next step to preview in browser: run `npm run dev` from `UX-Portfolio`.
- Installed component is ready to import anywhere via `import SplitText from '@/components/SplitText'`.
- Key files touched:
  - `package.json`
  - `tsconfig.json`, `tsconfig.app.json`, `vite.config.ts`
  - `components.json`
  - `src/index.css`, `src/App.tsx`
  - `src/components/SplitText.tsx` (added by shadcn)
  - `src/components/ui/button.tsx`, `src/lib/utils.ts` (added by shadcn)
