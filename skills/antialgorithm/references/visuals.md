# antialgorithm — visual

Read with `SKILL.md` for any piece made to be looked at: poster, cover, promo visual, layout, icon, SVG. The rules in `SKILL.md` always apply. Adapted from `visuals.md` (antialgorithm, MIT, mankidev) to the system of this repository.

Do not use the look that a tool or a model produces with no instruction. If the palette, layout, light, pose or framing are those of a bare prompt, it is the default.

Take the look from the subject: its material, its place, its era, its mood. **One strong decision leads, the rest serve it**, instead of many safe decisions that cancel each other. Do not center, balance and smooth out of habit. Balance is a choice, not a starting point.

## What this skill does not replace

- **Palette**: `golden-palette` derives the colors from a primary color. This skill helps choose the primary color when it is open (the `color` column of the seed). It does not bypass the derivation.
- **Icons**: `icon-design` sets the family. **Footer**: `footer-design`. **Interface**: `taste` (3 dials), then `impeccable` and `slop-score` as controls.
- **Pixel art and block models**: when another skill or tool controls the drawing, use this skill only for the subject, the palette and the composition.

## The finish makes the AI

You recognize an AI image by its finish, not by its subject: smooth gradients, soft glow, perfect geometry, patterns that repeat without change, sharp edges everywhere, equal spacing, one default font, the same polish on all parts. A new subject is not enough.

Take the **method** from the seed or the subject. Then make the image look as if this method made it, not a vector tool. Each method leaves its marks, and they replace the AI finish:

- **Print and paint**: few inks, colors that miss their place, uneven ink, broken edges, paper grain.
- **Screens and machines**: grid of pixels or dots, scan lines, smears and halos, faded bands, steps where a gradient lacks colors, the font that the machine owns.
- **Camera and science**: sensor grain or noise, light falloff, blur where focus or motion puts it, false colors of the instrument, a framing chosen by the camera.
- **Material and light**: seams, joints and thickness of the material, light that bends, reflects or shines as this material does.

Keep these marks **true and rare**, not a noise filter on a clean image. Some methods are clean by nature (glossy render, CAD drawing, spreadsheet chart). Keep them clean and let their light, grid and tools speak. Do not add a "hand-made" wobble when the method is not made by hand (LED, x-ray, 3D render). It is a second default on top of the first. Look at the result **at icon size**. If it reads as a flat vector drawing whatever the seed, the method is missing.

## The hand in the geometry

When the method is made by hand, the code carries the hand in the geometry, not only in the surface:

- no line is exactly straight, no curve is a clean function; points drift a little, strokes swell and thin, ends are blunt or overshoot;
- repeated marks (hatching, dots, stripes, tiles) change in spacing, length and angle;
- shapes sit a little off the grid and a little shifted from each other; flat fills do not exactly meet their outline;
- letters are not a system font in a perfect row: draw them, cut them, stamp them, or at least break their edges, and let the baseline and spacing move;
- the layout is set by eye, not locked on equal columns and gutters.

Coordinates typed by hand give clean marks. **Generate the marks of the method with a short script** instead of writing them one by one. Stop at the number that the eye needs (an SVG stays under ~200 KB). This technique applies only to methods made by hand (engraving, painting, cut paper, stamp, chalk, ink). The `rough.py` script of the source is not carried over here: generate the wobble in the script of the piece.

## What must work stays whole

A default can change the look. It can never stop the piece from doing its job. Find what the piece needs: the information to read, what you must press, the shape to recognize, the detail to find. These parts stay **whole, clear and in place**: never cut by an edge, covered, broken by the texture or lost in the style. Roughness belongs to the rest. The text is part of the image, not labels laid on top. Choose the font for the method and the subject. Let it be cut, pressed, tight or turned when that serves the piece. **Remove what has no job**: a decorative shape, glow, frame or icon that only fills space is the sign of the default.

## Interfaces

An app screen, dashboard, web page or game HUD has a default shell that gives it away faster than its colors: top bar with search, bell and avatar, sidebar, row of number cards, rounded panels in a grid, pills, progress bars, one table and one accent on a dark or white background. A new subject poured into this shell is still a template. Change **all three layers**:

1. **The layout comes from the subject.** Find the one question that the user opens the screen for. Make the whole page the shape of the answer (a timetable app can be the day itself, one pixel per minute across the full width; a tool about a place can be the place). Cards, tables and panels come back only if the case needs them.
2. **A method that carries the data.** Take it from the visual seed or the subject. Let its physics show the states: light and dark, ink and paper, worn and new, on and off. If a state can take any other color without losing its meaning, the method is only paint.
3. **Typography and color at poster scale.** One huge stacked statement and huge markers beside small, exact data. Take the colors from a place at a given hour or from the material of the subject. Make them mean something (the hour, the zone, the state) instead of one accent on gray. Here the primary color goes through `golden-palette`.

The method can own the surface, the background and the large shapes. **It never owns the parts that work**: data aligns on its axis, labels fit in their zone, buttons are simple and pressable, small text stays readable on what is behind it. Roughness, texture and silhouettes go behind or under the data, never through it.

When the subject is already fixed (by the user or an idea seed), draw a visual seed and keep the axes of the subject with `--keep`, so that only the look is drawn.

If a standing rule limits the look (an interface in gray only, for example), follow it. If the result comes out flat, say which rule shaped it. Lift it for one piece only if the user asks for what it forbids, and say so.

## Check a visual piece

Render the image at full size **and** at icon size, then look at it: text that leaves an edge, is covered by a shape, is too small or has too little contrast. Fix, look again. For a web page, use the Playwright capture (`scroll-pages`: `scrollshot.mjs`) or `ux-details-audit`, then `slop-score` to measure. Text traced as paths, or text that overflows its own box, is visible only by eye. The `check.py` script check of the source (numpy, Pillow, rsvg) is not carried over: its system dependencies are heavy, and the browser capture sees the same thing.
