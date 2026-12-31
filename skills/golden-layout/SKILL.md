---
name: golden-layout
description: "Sets the proportions of a page with the golden ratio and the Fibonacci sequence: spacing, radius and gutters in Fibonacci terms, type scale of ratio √φ, line height φ, containers 610 / 987 / 1597 px, columns 8 / 5 / 3, text-media split 61.8 / 38.2, section heights 61.8 / 100 / 161.8 svh, and for a landing page the golden spiral (golden rectangle, successive squares, eye of the spiral) that places the title, the media and the CTA. Deterministic script and an SVG check overlay. Auto-invoke on: golden ratio, Fibonacci, spiral, page proportions, grid, spacing, type scale, landing page layout, hero composition, vertical rhythm."
model: claude-sonnet-5-5
user-invocable: true
type: domain
priority: high
scope: frontend
dependencies: []
conflicts: []
argument-hint: "[width px] [--portrait] [md|css|tailwind|json|svg]"
---

# Golden Layout — Page proportions from φ and Fibonacci

The skill sets the **proportions** of a page: spacing, type, grid, block split, section heights and, for a landing page, the **golden spiral** that organizes the composition. A deterministic script does the calculation. The model does not compute proportions by hand: it runs the script and uses its output.

> **Boundaries.** `golden-palette` gives the **colors** and their 61.8 / 23.6 / 14.6 split; `golden-layout` gives the **geometry**. `design-system` stores the values in its tokens. `scroll-pages` chooses the scroll mechanics; this skill sets the proportions of each section. `antialgorithm` stops the average choice: the golden skeleton is fixed, the variety comes from the spiral orientation, the start side and the content (see "Avoid the same skeleton everywhere").

## Optional input (when called from `design-agent`, `ux-designer`, `design-system`, `taste`, `scroll-pages` or `frontend-agent`)

If the reference width, the Surface-mode and `DESIGN.md` are given: start at Phase 2. If not: start at Phase 1. Return the token block of Phase 3. The caller adds it to `DESIGN.md`.

## The rules

**Hard rules** (all surfaces): take the values from the table. Never "about right".

| Element | Rule | Values |
|---|---|---|
| Spacing, margins, padding | Fibonacci terms | 2 · 3 · 5 · 8 · 13 · 21 · 34 · 55 · 89 · 144 · 233 · 377 px |
| Border radius | Fibonacci | 3 · 5 · 8 · 13 px |
| Gutters | Fibonacci by screen | desktop 34, tablet 21, mobile 13 px |
| Columns | Fibonacci | 8 (desktop), 5 (tablet), 3 (mobile) |
| Container width | Fibonacci | read 610, app 987, wide 1597 px |
| Text | ratio √φ ≈ 1.272 from the base size | 16 → 20.4 → 25.9 → 32.9 → 41.9 → 53.3 → 67.8 px |
| Line height | φ for body, 1 + φ⁻³ for a heading, 1 + φ⁻⁴ for a display heading | 1.618 · 1.236 · 1.146 |
| Two-block split (text / media, list / detail) | ratio φ | `grid-template-columns: 1.618fr 1fr` (61.8 / 38.2 %); on an 8-column grid: 5 + 3 |
| Section height | one of three | 61.8 svh · 100 svh · 161.8 svh |
| Vertical rhythm between sections | Fibonacci | 89 px (mobile 55), 144 px on large screens |

The text ratio is √φ, not φ. φ itself gives steps too large for reading (16 → 26 → 42 → 68 → 110 px). The body keeps line height φ, which works for a text column 610 px wide (about 66 characters per line).

**By Surface-mode** (CLAUDE.md "Surface taxonomy"):

| Mode | Hard rules | Spiral |
|---|---|---|
| **Persuade** (landing, showcase) | all | yes: hero and key blocks |
| **Experience** (game, onboarding) | all | yes: entry and transition screens |
| **Operate** (back-office, dashboards) | spacing, radius, gutters, columns, type; density wins over the 61.8 / 38.2 split | no |
| **Read** (documentation, article) | read container 610, type, line height φ, spacing | no |

## The golden spiral on a landing page

The spiral is a **composition guide**, not a decoration to draw. The script builds a golden rectangle at the page width (1440 × 890 on desktop, a portrait 390 × 631 on mobile). It removes one square per step (left, top, right, bottom) and computes the **eye** of the spiral, the limit point where the gaze rests (at 72.4 % of the width and of the height on desktop).

| Spiral zone | What goes there |
|---|---|
| Large square (step 1, 61.8 % of the width) | the main media or the title: what carries the message |
| Remaining rectangle (38.2 %) | secondary text, proof (logos, key figure) |
| Square 2 and next | blocks of decreasing importance: subtitle, **main CTA**, secondary link |
| Eye of the spiral | the **main CTA** or the focal point of the media: one element only (Hick's law, ADR 0068) |

Spiral rules:

1. **One spiral per key screen**, not per section: the hero first, then optionally a demonstration block or the closing call to action. A whole page in spiral is unreadable.
2. **Mobile rotates the rectangle**: `--width 390 --portrait` gives a vertical golden rectangle, the spiral starts at the top. Do not stack the desktop layout.
3. **Squares are zones, not frames**: they set where the content and its margins go, never a visible border.
4. **The SVG overlay is a check tool**, never shipped in the public page.

### Avoid the same skeleton everywhere

Every landing page with a left spiral, media on the left and the CTA at the bottom right looks the same. `antialgorithm` sets the variety without breaking the proportions: **start side** (`left`, `top`, `right`, `bottom`), **direction** (clockwise or counterclockwise, by mirror), **what fills the large square** (media, title, figure, product), **the background**. The proportions stay golden; the arrangement changes from project to project.

## Workflow

### Phase 1 — Read the context (read, do not ask)

Read `DESIGN.md` (base size, content width, Surface-mode) and `PRODUCT.md`. Ask one question (`AskUserQuestion`) only if the Surface-mode is missing: it decides if the spiral applies. Do not ask for the reference width: 1440 px desktop, 390 px mobile.

### Phase 2 — Calculate

```bash
node ~/.claude/skills/golden-layout/scripts/golden-layout.mjs --width 1440 --format md
node ~/.claude/skills/golden-layout/scripts/golden-layout.mjs --width 390 --portrait --format md
```

Formats: `md` (report: spacing, type, grid, spiral squares, eye), `css` (`:root` variables and responsive grid), `tailwind` (theme extension), `json`, `svg` (check overlay). Exit code 0 = success; 2 = invalid argument. **⚠️ Fallback**: if Node is not available → show `⚠️ script unavailable — apply the proportions from the table, spiral not verified` and use the values of the table above. Do not declare the layout verified.

### Phase 3 — Deliver

1. **Tokens in `DESIGN.md`**: spacing, type, line height, containers, columns, golden split (`css` or `tailwind` output).
2. **Composition plan** (Persuade and Experience): for each key screen, the table of squares with what fills each one, the eye position and the element placed there.
3. **Mobile**: the portrait plan, separate.

### Phase 4 — Verify

1. **Overlay**: generate the SVG (`--format svg`), lay it over the hero capture (capture tool of `scroll-pages`) and check that the media and the CTA fall in their zones.
2. **Measured ratios**: for each key pair (text width and media width, hero height and next block), measure in the browser (`getBoundingClientRect`), then check:

```bash
node ~/.claude/skills/golden-layout/scripts/golden-layout.mjs check <a> <b> --tol 0.03
```

Exit code 0 = ratio equals φ within 3 %; 1 = out of tolerance: fix the CSS, not the tolerance.
3. **Spacing**: `Grep` the `padding`, `margin` and `gap` values of the produced code. A value outside the Fibonacci sequence is justified in writing or replaced.
4. If the script changed: `node --test ~/.claude/skills/golden-layout/scripts/test/golden-layout.test.mjs`.
5. Call the Skill tool with `accessibility-lead` for the full audit. **⚠️ Fallback**: if unavailable → show `⚠️ accessibility-lead unavailable — manual WCAG 2.1 AA check required`. Line height φ and a 610 px container help reading; they do not replace the audit.

## What the golden ratio does not guarantee

φ and Fibonacci give coherent proportions. They do not give a good message or good taste. An existing brand guide that sets its own spacing keeps the guide: apply only the split ratios and the line height. A third-party component (field, calendar) keeps its size; the space around it follows the sequence.

## Skip memorization

Proportions are project deliverables, not memories: write nothing to `~/.claude/memory/`.
