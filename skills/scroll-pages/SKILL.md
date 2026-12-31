---
name: scroll-pages
description: "Builds showcase pages and landing pages whose scroll does something: a film driven by the mouse wheel, a parallax layered scene, a path that draws itself, a horizontal strip, a looping video hero. Provides the single scroll loop, eight proven code patterns, the motion and scroll values, and a checkpoint capture (desktop and phone) to check the whole page, not only the top. Auto-invoke on: showcase page, landing page, hero, product page, portfolio, scrollytelling, scroll animation, parallax, scroll film, pinned section, one-page site, landing redesign."
model: claude-sonnet-5-5
user-invocable: true
type: domain
priority: high
scope: frontend
dependencies: []
conflicts: []
argument-hint: "[brief | url to improve | hero | section]"
---

# scroll-pages — Showcase pages whose scroll plays a scene

Most generated pages scroll like a document: stacked sections, elements that fade in. The pages people remember have **one moment that the scroll plays**: a camera that moves forward, a scene that opens, a path that draws itself. This skill builds such pages from proven code patterns, then **checks them at regular points along the scroll**, on desktop and phone.

> **Boundaries.** `scroll-pages` designs the **mechanics and the layout** of a scrolling page. Color comes from `golden-palette`, icons from `icon-design`, the footer from `footer-design`, open creative choices from `antialgorithm`, accessibility points from `accessibility-lead`, the web platform from `modern-web-guidance`. The final visual check stays with `ux-details-audit`, `impeccable` and `slop-score`.

## Optional input (if invoked from `design-agent`, `ux-designer`, `taste`, `frontend-agent`, `team-dev`)

If `DESIGN.md`, `PRODUCT.md`, the palette (`golden-palette`) and the Surface-mode are passed in: do not ask for them again, start at Phase 2. Otherwise, read these files at the project root before Phase 1. Return: the chosen scroll moment, the files created, the `report.json` of the capture and the key captures. **Skip memorization**: no write outside the project.

## When to use it, when not

- **Yes**: surface in **Persuade** mode (landing, showcase, product, portfolio) or **Experience** mode (brand site, launch). One page, one hero or one section.
- **No**: back-office, dashboard, business form (**Operate**), documentation (**Read**). There, a spectacular scroll harms the task; keep `taste` and `ux-designer`.
- A payment, sign-up or legal page is never "scrollytold": the funnel stays plain (Hick, ADR 0068; mandatory baseline).

## Phase 1 — Set the brief

Decide fast and say it in one line, without a round of questions:

- **Who and what**: the company or person, and the visitor the page must convince.
- **The scroll moment in one sentence**: "scrolling flies the camera from the shop window to the watch on the counter". If there is none, propose one. This is an **open creative choice**: call the Skill tool with `antialgorithm` (mode `idea` or `visual`) so the page does not fall back on the most common moment (zoom on the product, fade-in reveal).
- **Mood** in three words; **scope**: full page unless a hero or a section is requested.
- **Where it goes**: existing project (build in its stack); otherwise a new Vite + React project; with no build and no Node (claude.ai): one `index.html` with the patterns.

Ask only what cannot be invented and what blocks the work (the real name of a real company). Never use fake prices, fake reviews or fake customer figures for a real company: use a placeholder marker.

## Phase 2 — Frame with the repo rules

Before the code, check what is decided elsewhere (do not reinvent it):

| Subject | Source |
| --- | --- |
| Palette, typography, tokens | `DESIGN.md` + `golden-palette` (the background color is the theme color, not the "ink black" of another project) |
| Proportions, grid, hero spiral | `golden-layout`: spacing in Fibonacci terms, type in ratio √φ, section heights 61.8 / 100 / 161.8 svh, golden spiral of the key screen |
| Icons | own family (`icon-design`), Lucide as fallback |
| Footer | `footer-design`: the page does not end on a lone copyright |
| Web platform | `modern-web-guidance` before writing CSS or client JS |
| Cookies | granular banner and conditional third-party scripts (CLAUDE.md "Cookie policy"); no scroll library loaded from a third-party CDN before consent without need: host it locally |
| Perceived performance | reaction < 100 ms, visible progress on long tasks (ADR 0071) |
| One main action per screen | Hick's law (ADR 0068) |
| Accessibility | WCAG 2.1 AA, `prefers-reduced-motion` respected, content readable without JavaScript |

## Phase 3 — Choose a pattern, run it first

Open `patterns/INDEX.md`, then **one** pattern that matches the scroll moment. All patterns rest on `patterns/engine.md` (read it first): one `requestAnimationFrame` loop, Lenis, each section reads its progress and writes its styles directly, never through framework state.

| Pattern | When |
| --- | --- |
| `patterns/film.md` | play a camera move, a turn, a reveal with the wheel (image sequence, speed ramps) |
| `patterns/layers.md` | scene with depth cut from one single render |
| `patterns/drawn.md` | path, timeline, process with an order |
| `patterns/reel.md` | 3 to 6 images or cards that slide sideways |
| `patterns/type.md` | big word fitted to the width, title that resolves, live readouts, shuffled nav |
| `patterns/reveals.md` | sections off stage: never a blank page |
| `patterns/video-hero.md` | one screen with an ambient looping film |

The full builds of the Scrolltide library are **not** included (proprietary licence, redistribution forbidden): if the project already has them (upstream skill installed separately), use them as a base **in place**, otherwise start from the patterns. The build names quoted in `patterns/INDEX.md` are landmarks, not files.

Run the pattern as it is before changing it: anything that breaks afterwards is then a change of your own. `npm run build` (and `lint` if it exists) must be clean. In an existing project, port only what is needed, keep **one** scroll loop (Next.js: client components `'use client'`). Look at the base once (`scrollshot.mjs` or browser) before changing anything.

## Phase 4 — Make it your own

Keep the structure, the scroll moment, the timing and the level of detail. Change everything that makes it the page of someone else:

- **Words**: all the content in one file (`content.ts`), fully rewritten; a figure with a unit, a real place, a real promise instead of an adjective; buttons that say what happens. Open creative texts: `antialgorithm`, then `ux-writer` for standard microcopy.
- **Look**: tokens from `DESIGN.md` / `golden-palette`, `references/house-defaults.md` for motion and scroll lengths.
- **Media**, in this order: the user's photos, videos or renders; generated media if a tool exists (`imagine`, `animate`) in two crops (landscape `d`, portrait `m`); otherwise marked "provisional"; otherwise a typographic page. Never gray rectangles where media should be.
- **Cut** the sections that the brief does not require. Do not add any.

## Phase 5 — Check along the whole scroll

Follow `references/verification.md`: run `scripts/scrollshot.mjs`, open **each** desktop and mobile capture, fix everything that blocks and every failed checkpoint, fix the **three** worst style gaps, do another pass. Without a browser, say so: never claim a visual check that was not done. Complete with the cookie audit (withdrawing consent really disables the scripts) and `accessibility-lead`.

## Phase 6 — Deliver

Where the files are and how to run them; three captures (desktop top, peak of the scroll moment, one phone view); two lines (starting pattern, what changed); what remains to replace before going live (provisional media, fictional facts, forms without a back end).

## Other requests

- **"Improve my page"**: run the capture on it first, find its scroll moment or its absence, rebuild the weakest part around a pattern, show before/after.
- **"Add a section"**: reuse the tokens and typography of the page; one pattern per section.

## ⚠️ Fallback

- Playwright missing: `npm i -D playwright && npx playwright install chromium` (the script falls back to an installed Chrome or Edge); otherwise use the repo Playwright MCP for manual captures at the same percentages.
- No browser: check the code against `references/verification.md` and state that no visual check took place.

## Files

- `patterns/*.md`: code patterns (English, MIT, see `LICENSE`).
- `references/house-defaults.md`: motion, scroll and media values; `references/verification.md`: check method.
- `scripts/scrollshot.mjs`: checkpoint captures + report; test: `node --test scripts/test/scrollshot.test.mjs`.
