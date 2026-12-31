# Default values for motion, scroll and media

Adapted from `house-style.md` (scrolltide/ai-studio-skill, MIT © 2026 Scrolltide): the author took these values from the code of their 317 published builds. **In this repo, the project rules win**: `DESIGN.md`, `golden-palette`, `icon-design` and `footer-design` set the color, the typography, the icons and the footer. This file gives only what concerns scroll, motion and media, plus shape landmarks when `DESIGN.md` is silent.

## The idea

**One scroll moment, real media, a calm background.** The whole page is organized around one thing that happens because the visitor scrolls (a camera moves forward, layers open, a path draws itself, a strip passes). The rest of the page stays still enough for that thing to read. Name it in one sentence before building; without a sentence, the page has no moment yet.

## Background and accent (when `DESIGN.md` is silent)

- The background is the stage of the media, never a decoration. Set it on `html` and `body` in the first CSS rule so that no white flash appears.
- **One accent hue per page**, on small working pieces (label, status dot, progress bar, the highlighted word, focus ring). Cards stay neutral; the richness goes to the media.
- Never a colored glow on each card, never a purple-blue gradient as the visual of the page.
- The background color comes from the project theme, derived by `golden-palette`. Do not import the author's "tinted black" or "warm paper": those are their choices, not rules.
- When a pinned stage ends, its last layer carries a flat fill of the color of the next section below it (the "apron") so that the page continues without a seam.

## Typography (landmarks)

- One or two families, three if display + text + mono for readouts. One single word in serif italic in a sans-serif title when that word does the work.
- Fluid sizes: section titles `clamp(…, 5vw, 64px)`, hero `clamp(…, 6vw, 80px)` to `clamp(…, 8vw, 104px)`.
- A brand word that must run edge to edge is **measured** (`patterns/type.md`), not guessed in `vw`.
- Letter spacing: text `-0.01em`, display `-0.02em` to `-0.04em`, mono uppercase labels `+0.08em` to `+0.2em`. Line height: display `1`, very large `0.9–0.95`, text `1.5–1.6`. Numbers that change use `tabular-nums`.

## Shape

Actions as pills (`border-radius: 999px`), cards at 28 px, technical pieces (labels, HUD frames, data chips) at 2–6 px; inside a rounded container, the inner radius is the outer radius minus the gap.

## Timed motion (entrances, hovers, states)

| Use | Curve |
| --- | --- |
| Entrances and reveals | `cubic-bezier(0.16, 1, 0.3, 1)` |
| Softer entrances | `cubic-bezier(0.22, 1, 0.36, 1)` |
| Bounces, toggles, checkmarks | `cubic-bezier(0.34, 1.56, 0.64, 1)` |
| Card swap | `cubic-bezier(0.2, 0.7, 0.1, 1)` |
| Sheets and state changes | `cubic-bezier(0.65, 0, 0.35, 1)` |

Durations: **200 ms** hovers; **250–400 ms** interface states; **600–800 ms** entrances; **1.2–1.6 s** large reveals. Motion driven by scroll is **not timed**: it is arithmetic on the progress (`patterns/engine.md`). Never a CSS transition on a property that the scroll writes at each frame.

## Scroll

- **One rAF loop** runs the page (Lenis advances with `lerp: 0.09`, each section reads its progress and writes its styles). No framework state during the scroll; no two scroll libraries.
- **Stage lengths**: a full film ≈ **600vh**; a pinned highlight **200–450vh**. Use `svh` so that mobile browser bars do not resize the stage on the way.
- **Frames, not video, to scrub**: a decoded frame is an array index; writing `currentTime` at each tick produces asynchronous seeks that jump (`patterns/film.md`). **Speed ramp**: monotone curve between progress and film time (flat steps on highlights, steep slopes to travel).
- **Only one heavy thing per screen**: a frame film, a WebGL scene or a layered stage, not two at once.
- **Never scroll-jacking**: the Lenis smoothing is the only change to the scroll.

## Media

- **Download, never hotlink**: all media lives in the project `public/` and ships with it.
- **Two crops of everything that fills the screen**: `d` landscape and `m` portrait (`<picture>` or by ratio), so the phone gets a composition, not a crop.
- Layers cut from **one single render** to stay aligned at all formats (`patterns/layers.md`). WebP for images and layers; MP4 H.264 + WebM VP9 for loops, with a `poster`.
- Generated media is allowed; say so on the page if the brand is real.

## Always

- `prefers-reduced-motion` respected: no smoothed scroll, scroll mappings kept without smoothing, ambient loops stopped, final state of each entrance shown.
- Pointer effects off under `(hover: none)`.
- Every reveal visible **without JavaScript**: hide the targets only once the `js` class is set on `<html>`.
- No sideways scroll at 390, 768, 1280 and 1920 px width.
- Real `<title>`, `alt` on images that carry meaning, `aria-hidden` on decorative layers, visible focus.

## Never

Rainbow glows on cards, frosted glass stacked on frosted glass, blurry blobs as a visual; two scroll libraries or an animation library on top of a hand-written loop; gray rectangles in place of media (without media: typographic page); stock-photo heroes with a dark veil to read the text.
