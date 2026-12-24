# Walkthrough: Install Three.js Skills for Antigravity

- **Date/Time:** 2026-12-24 16:44:41 +05:30
- **Workspace:** `d:\My B.Tech\hobbis work\UX-Portfolio`
- **Source:** `https://github.com/cloudai-x/threejs-skills`
- **Scope:** Project-level (`.agents/skills/`)

## 1. Request Summary

Install the Three.js skills repository for Antigravity using:

```powershell
npx skills add cloudai-x/threejs-skills
```

## 2. Steps Performed

1. Listed available skills without installing:
   ```powershell
   npx --yes skills add cloudai-x/threejs-skills --list
   ```
   Found **18 skills**.
2. Installed all 18 skills non-interactively for Antigravity:
   ```powershell
   # Install all 18 Three.js skills into this project's .agents/skills/ folder
   npx --yes skills add cloudai-x/threejs-skills -a antigravity -y --skill '*'
   ```

## 3. Security Assessment Reported by `skills` CLI

- **Gen:** Safe (all 18)
- **Socket:** 0 alerts (all 18)
- **Snyk:** Low Risk (17 skills), **Med Risk** (`threejs-loaders`)

## 4. Installed Skills

All 18 skills were copied to `.agents/skills/<skill_name>/`:

- `threejs-animation`
- `threejs-asset-pipeline`
- `threejs-audio`
- `threejs-exporters`
- `threejs-fundamentals`
- `threejs-geometry`
- `threejs-interaction`
- `threejs-labels`
- `threejs-lighting`
- `threejs-loaders` *(Snyk: Med Risk; Gen: Safe; Socket: 0 alerts)*
- `threejs-materials`
- `threejs-performance`
- `threejs-physics`
- `threejs-postprocessing`
- `threejs-react-three-fiber`
- `threejs-shaders`
- `threejs-textures`
- `threejs-webxr`
