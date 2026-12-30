---
name: logo-design
description: "Professional logo and figurative mark design, from brief to delivery files: discovery, mark type (logotype, monogram, lettermark, figurative, abstract, emblem, mascot, combination), clean geometric SVG construction, optical corrections, color and type, testing (16px, one color, reversed, shelf test), presentation, delivery variants and brand guidelines. Includes a library of 1400+ real logo SVGs classified by type, technique, geometry and industry, plus SVG audit, presentation board and export scripts. Auto-invoke on: logo, logotype, figurative mark, monogram, symbol, app icon, favicon to design, redesign, refresh, critique or compare; logo ideas or concepts; brand brief, guidelines, lockups, identity system; any mention of creating a brand for a new company, product, app or project — even without the word 'logo'."
model: claude-sonnet-5-5
user-invocable: true
type: domaine
priority: high
scope: frontend
dependencies: []
conflicts: []
argument-hint: "[app or brand] [brief | mockups folder]"
---

# Logo Design — An identifier, not an explanation

A logo is an **identifier, not an explanation**: a simple, distinctive, relevant mark that holds up
at 16 px and on a building, in one color, for decades. The job: find one clear idea, build it with
care, prove it works, present it so it is judged on the right criteria.

> **Source and license.** Method and tooling adapted from
> [`kaankiziltug/logo-design-skill`](https://github.com/kaankiziltug/logo-design-skill) (MIT), via
> the fork [`bocal-pol/logo-design-skill`](https://github.com/bocal-pol/logo-design-skill), pinned
> commit `9e92d677c1c4b971c13f492d62d81a3de7d27442`. See `CREDITS.md`. The reference library
> (`assets/library/`) holds real logos: **study only, never trace** (the source skill says this
> itself).

> **Boundaries.** `icon-design` draws the project's own **interface icon family**; this skill draws
> the **application's or company's logo** itself — a logo can then feed a favicon/app-icon variant
> via `export_variants.py`. `brand-brief` produces the brand brief (audience, adjectives,
> competitors); this skill consumes it as input. `golden-palette` fixes the palette of the **rest
> of the product** from a primary color; a logo picks its own color first (§Phase 7 below), which
> can then become that primary. `antialgorithm` is not called here: the method (category clichés to
> avoid, concept longlist, distinction score) already plays that role, stricter and logo-specific.

## Optional input (when invoked from `design-agent`, `project-bootstrap-agent`, `team-dev`)

If the app name, a description, a palette or existing mockups (`DESIGN.md`, `canvas.json`, `.dc.html`
files) are passed in: read them instead of asking the discovery questions again (Phase 1), derive
brand adjectives and palette from them if already fixed. **Skip memory**: a logo is a project
deliverable, nothing gets logged to `~/.claude/memory/`. Return: the final SVG's path, the exported
variants, a PNG preview.

## Which mode?

| The request | Mode | Start at |
|---|---|---|
| A new logo | **Design** (below) | Phase 1 |
| Feedback on an existing logo | **Critique** | the clone's `references/critique.md` |
| Modernize/replace a logo | **Redesign** | the clone's `references/redesign.md`, then the Design phases |
| Guidelines, sub-brands, patterns, motion | **System** | the clone's `references/identity-system.md` |
| Favicon/app icon/variants from an existing mark | **Variants** | the clone's `scripts/export_variants.py` |

**Fast track** (result wanted right away, or little information given, or batch processing with no
user available at each step — see the team-dev note below): ask at most five questions in one
message (the clone's `references/discovery-brief.md` §2), or skip them entirely, state the
assumptions, and go straight to three concepts.

**Checkpoint — show the logos before building the rest.** Every Design or Redesign pauses after
the concepts are built and tested (Phase 6): show the concept preview, one line per concept plus the
recommendation, then *propose* the full kit and wait for the answer. Skip this checkpoint only if
the user explicitly says not to stop (\"don't ask, just deliver everything\"), or in a batch run with
no user available to answer each time (team-dev --full at scale): there, pick the top-scored concept
yourself, build the kit, and flag it clearly in the report as not validated by a human, open to
revision on request.

## Skill tools

Dependency-free Python 3 scripts, in `skills/logo-design/scripts/` of the clone
(`~/.claude/vendor/logo-design-skill/skills/logo-design/scripts/`). On Windows, use `python`
(`python3` is often the Microsoft Store stub). Example:
`python <clone-path>/skills/logo-design/scripts/render_png.py logo.svg`.

| Script | For |
|---|---|
| `concept_sheet.py` | Single concept-preview image (mark, lockup, 64/32/16px sizes, name, one-line idea, recommendation) — what gets shown at the checkpoint |
| `search_library.py` | Find reference logos by `--type`, `--technique`, `--geometry`, `--subject`, `--industry`, `--color`, `--mood`... ; `--summary` gives a category's conventions |
| `svg_audit.py` | Check an SVG: live text, rasters, filters, color count, gradients, strokes, rough angles, too-small details, centering, complexity vs. the library |
| `preview_sheet.py` | HTML test sheet: size scale, 16/32px pixel test, backgrounds, one color, blur (squint test), mirror/rotation, favicon/app icon/header/card contexts, shelf test against competitors |
| `presentation_board.py` | Client presentation board (brief, each concept with its rationale + industry-specific mockups) from a JSON spec (the clone's `templates/presentation-spec.example.json`) |
| `render_png.py` | SVG → PNG render at precise sizes (to actually look at your own work and for delivery); HTML sheet/board capture (Chrome); builds `favicon.ico` |
| `export_variants.py` | Black, white, mono-brand, square, favicon and app-icon variants; `--web-icons` = favicon.ico + PNG icon set + webmanifest |

**Always look at the result.** Drawing SVG blind is pointless. After writing or changing a logo,
render it to PNG and open the image with the `Read` tool to actually look at it.

## Design sequence

### 1. Discovery → brief

Learn: exact name, business, audience, 3-5 brand adjectives, competitors, constraints (colors,
brand equity, where it must work), decision maker. Write a short brief (template in the clone's
`references/discovery-brief.md` §5) and list the assumptions made. Adjectives are the most valuable
input: they become visual cues.

### 2. Research and strategy

1. Look at what the category looks like, to avoid blending in:
   `search_library.py --industry <close-match> --summary`.
2. Explicitly list the category's **clichés** (fintech: blue, upward arrows, shields, globes;
   coffee: beans, steam, cups) — treat them as off-limits unless given a genuinely new twist.
3. **Word map** (the clone's `references/discovery-brief.md` §6): name, offer, adjectives, promise
   → nouns, metaphors, opposites; circle the intersections.
4. Pick candidate **mark types** (the clone's `references/mark-types.md` §12). Explore at least two
   different types.

### 3. Concepts

- Write **8-12 one-sentence concepts**, spread across several mark types. Each with a twist of its
  own; a sentence that could describe a competitor's logo isn't a concept.
- Score quickly (clarity of idea, distinction, simplicity, relevance, small-size legibility) and
  keep the **three strongest and most different**.
- Before building, search the library for the same subject/technique so as not to recreate an
  existing mark (`search_library.py --subject <subject>`).
- Stay light: sentences are cheap, builds are expensive. Only build the three kept.

### 4. Build in SVG (black first)

- Describe the construction in words first (primitives, radii, angles, grid unit), then write the
  SVG (the clone's `references/svg-construction.md`). `viewBox="0 0 256 256"` for symbols.
- Solid black on white, no color yet. Few anchors, arcs for circular geometry, exact angles
  (0/15/30/45/60/90°), consistent stroke weights and radii, real holes (`fill-rule="evenodd"`) for
  negative space.
- Never `<text>` in a finished mark — build letters as paths.
- Keep every meaningful iteration (`concept-a-v1.svg`, `-v2.svg`...) rather than overwriting.

### 5. Test and refine (at least two passes)

```bash
python <clone>/skills/logo-design/scripts/svg_audit.py concept-a.svg concept-b.svg concept-c.svg
python <clone>/skills/logo-design/scripts/preview_sheet.py concept-a.svg concept-b.svg concept-c.svg --refs-industry <industry> -o preview.html
```

Open and look. Fix what fails, then rerun. Key points (detail in the clone's
`references/visual-techniques.md`):

- **Scale**: the idea survives at 16-24 px; otherwise simplify or add a small-size version.
- **Optical corrections**: overshoot on round/pointed shapes (~1-3%), bone effect on rounded forms,
  slightly thinned horizontals, optical centering (slightly above geometric center), thinned
  reversed version.
- **Balance**: stable, not accidentally tilted, consistent weights, near-square footprint.
- **Readings**: mirror, 180° rotation, tiny view — check for unintended shapes or meanings.
- **Distinction**: shelf test against competitors; if it feels familiar and isn't the project, it's
  someone else's.
- **Craft pass**: (1) *letter test* — does each modified letter still read as intended at first
  glance? (2) *junctions* — every place strokes meet, no notch, sliver, or accidental ink trap;
  (3) *peer test* — compare the mark to 3-4 exemplar marks from the library at the same size;
  (4) *literalness* — if the concept simply draws the product (a cup for a coffee shop), push
  further or drop it.

### 6. Show the concepts, then stop (checkpoint)

```bash
python <clone>/skills/logo-design/scripts/concept_sheet.py a-symbol.svg b-symbol.svg c-symbol.svg \
    --lockups a-lockup.svg b-lockup.svg c-lockup.svg --names "Name A" "Name B" "Name C" \
    --notes "A's one-line idea" "..." "..." --recommend 1 --greyscale -o concepts.png
```

Look at the image yourself, then show it to the user. Greyscale first (color triggers taste
debates). End with the full-kit proposal and **wait for the answer**, except in the batch fast
track above.

### 7. Build the kit (only after agreement, or in a documented batch run)

1. **Refine the chosen direction**: final geometry, optical corrections, small-size version,
   thinned reversed version.
2. **Color**: 1-2 colors where possible, category-appropriate, reproducible (HEX/RGB/CMYK),
   accessible; the one-color and greyscale versions must always still work (the clone's
   `references/color.md`).
3. **Type and lockups**: type study, custom lettering if needed, optical spacing, two type
   families max (the clone's `references/typography.md`); horizontal, stacked, symbol-only,
   logotype-only.
4. **Presentation board** with industry-specific mockups (`presentation_board.py`, spec from the
   clone's `templates/presentation-spec.example.json`).
5. **File export**:
   ```bash
   python <clone>/skills/logo-design/scripts/export_variants.py final-symbol.svg --title "Logo" \
       --mono "#HEX" --icon-bg "#HEX" --web-icons --favicon-source final-symbol-small.svg
   ```
6. **Guidelines and handoff**: compact guidelines (the clone's
   `templates/brand-guidelines-template.md`), SVG masters, handoff notes (rationale, test results,
   open points). Final checklist: the clone's `references/process.md` §7.

## Principles to keep in mind

1. **Who, what, why first** — the problem dictates the solution.
2. **Identify, don't explain** — a mark, not a service catalog.
3. **Simple, not flat** — reduce until clear, then render one detail true to the brand.
4. **Relevant, not literal** — evoke the attitude, don't draw the product.
5. **Distinct** — know the category, move away from what blends into it.
6. **Memorable** — shape and color are the first memory hooks.
7. **One idea** — explainable in one sentence; a small puzzle is fine, a riddle is not.
8. **Small and large** — 16 px and 16 m; one color; reversed; embroidered.
9. **Timeless over trendy** — build on a concept, not an effect.
10. **Foundation of a system** — never judged alone; must seed patterns, icons, motion.
11. **Craft matters** — geometry, optical corrections, spacing; the invisible details separate
    good from great.
12. **Strong, not stubborn** — defend the strategy, stay open on the details.

Further reading: the clone's `references/principles.md`.

## Red flags — fix before showing anything

- Literal clip art (a tooth for a dentist) or a category cliché with no twist.
- Generic initials in an unmodified stock font.
- More than three colors without a conceptual reason; gradients or shadows to save a weak shape.
- Details smaller than about 1/48th of the mark, thin strokes, gaps that close up at small size.
- Rough angles, lumpy curves, inconsistent stroke weights.
- Live `<text>`, embedded rasters, filters or masks in a "final" file.
- A concept that needs a paragraph to be understood.
- Anything resembling an existing logo — library logos included.

## Honesty and limits

- This skill cannot guarantee trademark clearance; recommend professional search (trademark
  databases, reverse image search).
- Font licenses must allow logo use; state which fonts are assumed and that paths must be
  vectorized.
- If the render could not be visually verified, say so — never claim an untested check.
- Library logos are their owners' registered trademarks: study only.

## Wiring into `team-dev`

Any new app bootstrapped (`--socle`) or any development going through `--iris`/`--full`
**without an existing logo** (check first in the project's design folder, e.g. `design/`,
`logo.svg`, `docs/logo*`) goes through this skill in fast track before the end of the branding
phase, auto-picking the top-scored concept if nobody is available to validate, flagged as not
human-validated in the phase report. An existing logo is never rebuilt without an explicit request.

## Reference (clone files)

| Clone file `~/.claude/vendor/logo-design-skill/skills/logo-design/` | When |
|---|---|
| `references/discovery-brief.md` | Questions, brief template, word map |
| `references/mark-types.md` | Choosing the mark type |
| `references/visual-techniques.md` | Geometry, grids, balance, optical corrections |
| `references/color.md` | Palette strategy, harmony, reproduction, accessibility |
| `references/typography.md` | Type study, custom lettering, lockups, licensing |
| `references/svg-construction.md` | Writing a clean SVG, recipes, pitfalls to avoid |
| `references/testing-checklist.md` | Test everything before presenting or delivering |
| `references/presentation-delivery.md` | Present, feedback, deliverables |
| `references/identity-system.md` | System, sub-brands, patterns, motion, guidelines |
| `references/redesign.md` | Refresh vs. redesign, brand equity audit |
| `references/critique.md` | Structured critique with a scoring grid |
| `references/library-guide.md` | What the 1400+ logo library holds |

**Local clone (outside the repo).** Command in `INSTALL.md` § 4l, pinned to the commit above. It
downloads a third-party repository whose Python scripts are meant to be **run** (not just read):
get the user's agreement (`AskUserQuestion`, key `cli:logo-design-skill` in
`.claude/mcp-choices.json`) before the very first run.

**⚠️ Fallback** (clone absent or declined): build the logo by hand following the principles and red
flags above, without the audit or render scripts; say
`⚠️ logo-design-skill (clone) not consulted — logo not script-verified`.
