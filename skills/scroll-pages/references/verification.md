# Check the page

A scroll page can be perfect at the top and broken three screens down. Check it where it changes: run the checkpoint script, then **look at each image** it takes. Adapted from `checks.md` (scrolltide/ai-studio-skill, MIT © 2026 Scrolltide).

```bash
# dev server running
node ~/.claude/skills/scroll-pages/scripts/scrollshot.mjs http://localhost:5173 shots
# build folder, served by the script
node ~/.claude/skills/scroll-pages/scripts/scrollshot.mjs dist shots --reduced
# a single file
node ~/.claude/skills/scroll-pages/scripts/scrollshot.mjs index.html shots
```

Run it from the project folder (it finds the project Playwright there). The script writes `desktop-first-paint.png`, `desktop-000.png` … `desktop-100.png`, `mobile-000.png` … `mobile-100.png`, the same `reduced-` set with `--reduced`, and `report.json`, and prints what blocks. Long films: `--stops 0,10,20,…,100`. Exit code 1 if something blocks. Without a browser: say so and check the code against the lists below; **never say that a page was checked visually if it was not.**

## 1. Blocking: fix everything

- Script or console errors, failed requests, HTTP errors, broken images.
- Video that never became playable; page that scrolls sideways at one of the two widths.
- `<h1>` that fell back to a system font because no web font loaded; first paint that flashes white on a dark page (no background color on `html`/`body`).
- `npm run build` (and `lint`) not clean; placeholder text left ("Lorem", "Your title", "Feature 1").
- Media served from another host (the report lists them): host it locally.

## 2. The scroll: look at each checkpoint

Open the captures in order, desktop then mobile, and answer for each one:

- **Did anything change since the previous one?** The report marks identical neighbors. In a pinned stage, this means a stuck stage (section not pinned, loop stopped, images not loaded).
- **Is the subject in the frame?** Especially on phone: the portrait crop, the focal point and `object-position` exist for this.
- **Is every visible line readable?** Over the film or the layers, at both widths; nothing cut by the window or the pinned box.
- **Do the highlights hold?** If a text or card belongs to a highlight, at least one checkpoint must catch it whole; otherwise add stops in that window (`--stops 30,33,36`).
- **Does the stage pass the relay cleanly?** No empty band, seam or color jump after a pinned stage.
- **Reduced motion (`reduced-*.png`)**: every block that should be visible is visible; nothing waits for an entrance that never plays.

## 3. Style: fix the three worst gaps

Hold the page against `references/house-defaults.md` and the project `DESIGN.md`, then fix the three things a visitor would see first: more than one accent hue or glows on cards; titles too small or too loose; a pure `#000`/`#fff` where the theme has a tint; two things that move for attention in the same screen; default curves (`ease`, `linear`) on entrances; vague text where a figure or a name would do the work.

## 4. Checks specific to this repo

- Consent banner present; withdrawing consent really disables the non-essential scripts (Network tab, or Playwright MCP `storage`).
- One main action per screen; designed footer (`footer-design`), legal links and "Cookie management".
- WCAG 2.1 AA audit reported by `accessibility-lead`; palette contrast guaranteed by `golden-palette`.
- "Slop" measure: `slop-score` before/after if it is a redesign.

## 5. Do another pass, then report

Run the script again after the fixes and look again: one more pass is normal. If a blocker remains after the second pass, say exactly which one and why, without going in circles; if the fix is out of reach (missing media, font to license), tell the user what would unblock it.

**Report**: the checkpoints looked at and the desktop and mobile capture that best show the scroll moment; what the script flagged and what changed for each point; what could not be checked, and why.
