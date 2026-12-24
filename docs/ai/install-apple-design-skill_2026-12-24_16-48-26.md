# Walkthrough: Install `apple-design` Skill for Antigravity

- **Date/Time:** 2026-12-24 16:48:26 +05:30
- **Workspace:** `d:\My B.Tech\hobbis work\UX-Portfolio`
- **Source:** `https://github.com/emilkowalski/skills`
- **Skill:** `apple-design`
- **Scope:** Project-level (`.agents/skills/apple-design/`)

## 1. Request Summary

Install the `apple-design` skill from `emilkowalski/skills` for Antigravity using:

```powershell
npx skills add https://github.com/emilkowalski/skills --skill apple-design
```

## 2. Installation Command

```powershell
# Install only the apple-design skill into this project's .agents/skills/ folder
npx --yes skills add https://github.com/emilkowalski/skills --skill apple-design -a antigravity -y
```

## 3. Security Assessment Reported by `skills` CLI

- **Gen:** Safe
- **Socket:** 0 alerts
- **Snyk:** Low Risk

## 4. Verification

- Skill copied to `.agents/skills/apple-design/SKILL.md` and tracked in `skills-lock.json`.
- Confirmed `SKILL.md` exists with valid YAML frontmatter.
