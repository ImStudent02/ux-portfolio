# Walkthrough: Install GSAP Skills for Antigravity

- **Date/Time:** 2026-12-24 16:32:40 +05:30
- **Workspace:** `d:\My B.Tech\hobbis work\UX-Portfolio`
- **Source:** `https://github.com/greensock/gsap-skills`
- **Scope:** Project-level (`.agents/skills/`)

## 1. Request Summary

Install the official GreenSock GSAP skills package for Antigravity using:

```powershell
npx skills add https://github.com/greensock/gsap-skills
```

## 2. Pre-Checks

1. Read Antigravity's customization documentation (`agy-customizations/SKILL.md` and `docs/skills.md`) to confirm skill discovery paths:
   - **Workspace (project-level):** `.agents/skills/<skill_name>/SKILL.md`
   - **Global (machine-level):** `~/.gemini/config/`
2. Verified the workspace contents and tooling:
   - `UX-Portfolio` contained only `.git/` (no `docs/ai/` or `.agents/` yet, and no Python venv since there is no Python project).
   - Node.js `v22.14.0`, npm/npx `10.9.2`, Git `2.45.1.windows.1`.
3. Checked CLI flags and listed available skills without installing:
   ```powershell
   npx --yes skills --help
   npx --yes skills add https://github.com/greensock/gsap-skills --list
   ```
   The CLI detected `antigravity` and found **8 skills** in `greensock/gsap-skills`.

## 3. Installation Command

Ran the non-interactive install targeting Antigravity and all 8 skills:

```powershell
# Install all 8 GSAP skills into this project's .agents/skills/ folder for Antigravity
npx --yes skills add https://github.com/greensock/gsap-skills -a antigravity -y --skill '*'
```

### Security Assessment Reported by `skills` CLI

All 8 skills reported:
- **Gen:** Safe
- **Socket:** 0 alerts
- **Snyk:** Low Risk

## 4. Installed Skills

All 8 skills were copied to `.agents/skills/<skill_name>/SKILL.md` and tracked in `skills-lock.json` (`version: 1`, `sourceType: "github"`):

| Skill | Path | Purpose |
| :--- | :--- | :--- |
| `gsap-core` | `.agents/skills/gsap-core/SKILL.md` | Core API (`to`, `from`, `fromTo`, easing, duration, stagger, defaults, `matchMedia`) |
| `gsap-frameworks` | `.agents/skills/gsap-frameworks/SKILL.md` | Vue, Svelte, Nuxt, SvelteKit lifecycle, scoping, and cleanup |
| `gsap-performance` | `.agents/skills/gsap-performance/SKILL.md` | Smooth 60fps animations, transforms, `will-change`, batching, avoiding layout thrashing |
| `gsap-plugins` | `.agents/skills/gsap-plugins/SKILL.md` | Plugin registration, ScrollToPlugin, ScrollSmoother, Flip, Draggable, SplitText, SVG, CustomEase, GSDevTools, etc. |
| `gsap-react` | `.agents/skills/gsap-react/SKILL.md` | React / Next.js `useGSAP` hook, refs, `gsap.context()`, cleanup |
| `gsap-scrolltrigger` | `.agents/skills/gsap-scrolltrigger/SKILL.md` | Scroll-linked animations, pinning, scrub, triggers, parallax |
| `gsap-timeline` | `.agents/skills/gsap-timeline/SKILL.md` | `gsap.timeline()`, position parameter, nesting, playback choreography |
| `gsap-utils` | `.agents/skills/gsap-utils/SKILL.md` | `gsap.utils` helpers (`clamp`, `mapRange`, `normalize`, `interpolate`, `random`, `snap`, `toArray`, `wrap`, `pipe`) |

## 5. Verification

Verified:
1. Directory structure under `d:\My B.Tech\hobbis work\UX-Portfolio\.agents\skills\` contains all 8 skill folders, each with a `SKILL.md`.
2. Every `SKILL.md` contains valid YAML frontmatter with `name`, `description`, and `license: MIT`.
3. `skills-lock.json` was created at the workspace root with hashes for all 8 skills.
4. `npx --yes skills list` confirmed all 8 skills are registered as Project Skills (visible to Antigravity, Codex, Gemini CLI, and GitHub Copilot).

## 6. Notes

- These skills are installed at the **project level** inside `UX-Portfolio`, matching Antigravity's workspace discovery path (`.agents/skills/*/SKILL.md`).
- If you also want them available globally across all projects on this machine, they can be installed globally (verify target path matches `~/.gemini/config/skills/`).
