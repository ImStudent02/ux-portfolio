# Walkthrough: Install `web-quality-skills` for Antigravity

- **Date/Time:** 2026-12-24 16:51:58 +05:30
- **Workspace:** `d:\My B.Tech\hobbis work\UX-Portfolio`
- **Source:** `https://github.com/addyosmani/web-quality-skills`
- **Scope:** Project-level (`.agents/skills/`)

## 1. Request Summary

Install Addy Osmani's `web-quality-skills` pack for Antigravity using:

```powershell
npx skills add addyosmani/web-quality-skills
```

## 2. Installation Command

```powershell
# Install all 6 web quality skills into this project's .agents/skills/ folder
npx --yes skills add addyosmani/web-quality-skills -a antigravity -y --skill '*'
```

## 3. Security Assessment & Manual Review

| Skill | Gen | Socket | Snyk |
| :--- | :--- | :--- | :--- |
| `accessibility` | Safe | 0 alerts | Med Risk |
| `best-practices` | Safe | 0 alerts | Med Risk |
| `core-web-vitals` | Safe | 0 alerts | Med Risk |
| `performance` | Safe | 0 alerts | Med Risk |
| `seo` | Safe | 0 alerts | Med Risk |
| `web-quality-audit` | Safe | 0 alerts | **High Risk** |

Manually inspected `web-quality-audit/SKILL.md` and `web-quality-audit/scripts/analyze.sh`:
- `SKILL.md` contains standard Lighthouse / Core Web Vitals / WCAG / SEO audit instructions (references Chrome DevTools MCP tools if available).
- `scripts/analyze.sh` is a read-only HTML smoke test using `grep`, `find`, and `jq` — no network calls, no filesystem mutations, and no arbitrary command execution.

## 4. Installed Skills

All 6 skills were copied to `.agents/skills/<skill_name>/` and tracked in `skills-lock.json`:

- `accessibility` (`SKILL.md`, `references/A11Y-PATTERNS.md`, `references/WCAG.md`)
- `best-practices` (`SKILL.md`, `references/SECURITY.md`)
- `core-web-vitals` (`SKILL.md`, `references/CLS.md`, `references/INP.md`, `references/LCP.md`)
- `performance` (`SKILL.md`, `references/MEASUREMENT.md`, `references/RUM.md`)
- `seo` (`SKILL.md`, `references/STRUCTURED-DATA.md`)
- `web-quality-audit` (`SKILL.md`, `scripts/analyze.sh`)
