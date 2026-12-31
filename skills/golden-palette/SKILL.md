---
name: golden-palette
description: "Derive the full color palette of a site from one primary color with the golden ratio: secondary and accent by golden angle (137.5°) in OKLCH, tinted neutrals on a φ-ratio scale, hover/active states, status colors, 61.8 / 23.6 / 14.6 surface split, light and dark themes, WCAG contrast checked by script. Auto-invoke on: palette, site colors, primary color, golden ratio, golden proportion, color scheme, color tokens, color harmony, light and dark theme, choose the colors of a layout."
model: claude-sonnet-5-5
user-invocable: true
type: domain
priority: high
scope: frontend
dependencies: []
conflicts: []
argument-hint: "[#RRGGBB primary] [md|css|tailwind|json]"
---

# Golden Palette — The whole palette from one color and φ

From **one primary color**, the skill computes the colors of a layout (brand, neutrals, states, statuses, light and dark) with fixed operations on the golden ratio φ = (1 + √5) / 2 ≈ 1.618. A deterministic script does the calculation: the model does not compute colors by itself. It runs the script and uses its output.

> **Boundary with `design-system`**: `golden-palette` produces the color **values**; `design-system` puts them in its three-level tokens. **With `design-dna`**: the DNA extracts the palette of an existing site; this skill builds a new palette from a primary color. **With `taste`**: the chosen style sets the dials, this skill supplies the colors. **With `accessibility-lead`**: the script guarantees the contrast ratios, the full audit stays with `accessibility-lead`.

## Optional input (if invoked from `design-agent`, `design-system`, `design-dna` or `taste`)

If the primary color (hex) is passed in: start at Phase 2. Otherwise: run from Phase 1. Return the Phase 3 token block; the caller merges it into `DESIGN.md`.

## Derivation rules

All operations come from φ. They are coded in `scripts/golden-palette.mjs` and are not improvised.

| Element | Operation | Result |
|---|---|---|
| Secondary | hue = primary + 137.5° (golden angle, 360 / φ²), chroma × φ⁻¹ | supporting color, never loud |
| Accent | hue = primary + 2 × 137.5° (≈ 275°), chroma of the primary | maximum hue contrast with the two others, for the CTA and highlights |
| Neutrals | 7 lightness steps (`bg`, `surface`, `surface-2`, `border`, `border-strong`, `text-muted`, `text`), each gap φ times the previous one; tinted with the primary hue, chroma × φ⁻³ (capped at 0.02) | tight scale near the background, wide toward the text; light starts at the top, dark starts at the bottom |
| States | `primary-hover` = lightness ∓ φ⁻⁶, `primary-active` = ∓ φ⁻⁵ | darker in light mode, lighter in dark mode |
| Statuses | `success` 145°, `warning` 85°, `error` 25° (conventional semantic hues), chroma bounded 0.12 to 0.19 | recognizable without depending on the brand |
| Screen split | 1/φ = **61.8 %** neutral · 1/φ³ = **23.6 %** primary and secondary · 1/φ⁴ = **14.6 %** accent | the sum is 100 % |

**Contrast guard.** The hue of the primary is never changed. Only the lightness moves (steps of 0.005) until the limits hold: text and brand colors ≥ 4.5:1 on the background, secondary and accent ≥ 3:1 on the background, text on a brand color (white or the darkest color of the mode) ≥ 4.5:1. Each adjustment is reported. If no lightness works (white or near-neutral primary), the script exits with code 1: ask for another primary color, do not deliver the palette.

## Workflow

### Phase 1 — Get the primary color (read, do not ask)

Read `DESIGN.md`: does it hold a primary color? If not, look in the code (`Grep` for `--color-primary`, `tailwind.config`, logo). Ask one question (`AskUserQuestion`), and only if nothing gives it: **the brand primary color, as hex**. Never invent one for a project that already has an identity.

### Phase 2 — Compute

```bash
node ~/.claude/skills/golden-palette/scripts/golden-palette.mjs "#RRGGBB" --format md
```

Formats: `md` (full report with tokens and contrast, default), `css` (`:root`, `[data-theme="dark"]` and `prefers-color-scheme` variables), `tailwind` (config that reads the variables), `json` (for another tool). Exit code 0 = everything passes; 1 = contrast not reached; 2 = invalid argument. **⚠️ Fallback**: if Node is unavailable → display `⚠️ script unavailable — palette to compute by hand, contrast not checked` and apply the table above; do not declare the palette verified.

### Phase 3 — Deliver

1. **Tokens in `DESIGN.md`**: light + dark table (hex and OKLCH), primary kept per mode, 61.8 / 23.6 / 14.6 split, lightness adjustments.
2. **CSS variables** (`--format css`) and, if the project uses Tailwind, the config (`--format tailwind`).
3. **Contrast report**: paste the script table; every row must read `OK`.
4. **Usage**: a screen is about 62 % neutrals (`bg`, `surface`), 24 % primary and secondary (brand zones, titles, active elements), 15 % accent (one main CTA per screen, see Hick's law, ADR 0068). The accent is never used for body text.

### Phase 4 — Verify

- Run `node --test ~/.claude/skills/golden-palette/scripts/test/golden-palette.test.mjs` if the script changed.
- When a rendering exists: call the Skill tool with `accessibility-lead` for the full audit. **⚠️ Fallback**: if unavailable → display `⚠️ accessibility-lead unavailable — manual WCAG 2.1 AA check required`; the script report covers color pairs only, not focus state or text size.

## What the golden ratio does not guarantee

φ gives consistent proportions, not taste: judge the result by eye in context (surface mode, sector, brand). For a brand whose secondary color is fixed (existing guidelines), keep the guidelines and apply this skill to the neutrals, the states and the contrast only.

## Skip memory

Palettes are project deliverables, not memories: write nothing to `~/.claude/memory/`.
