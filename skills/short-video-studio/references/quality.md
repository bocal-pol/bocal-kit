# Quality of a short video

Adapted from `references/QUALITY_ASSURANCE.md` and `presets/REVIEW_RUBRIC.md` (cartoon-3d-short, shorts-studio-skills, MIT).

## Single threshold: 8.5 / 10

Each category scores ≥ 8.5, **zero critical problems** (character cut by the frame, spoiler, covered face). No second, stricter threshold.

## Token-free gates (all must pass before any agent)

1. **Sources first**: `sources.md` exists and each claim of the script has a line there. Every number, date or name on screen is there too.
2. The production plan still matches the script, the words and the takes (run again after any script or voice change).
3. No character cut by the frame edge.
4. Each visual effect is active (with/without comparison); no duplicate dependencies.
5. No black, white, frozen or "popping" frames; loudness −14 LUFS.
6. One picture per narration sentence (shot sheet).

## Tests on each draft

- **No-sound test**: watch muted, then give the sheets and the script to a fresh agent. For each sentence: (1) the picture shows what the line says, **at that moment**, not before; (2) you know who it is and what they feel without sound; (3) the subject is centered, each character is whole; (4) nothing covers a face or a key prop. Fix each "no" before the final.
- **Phone test**: a sheet 360 px wide (`ffmpeg … fps=1/3,scale=360:-1,tile=6x4`), viewed at 100 %: faces, main prop and key action are readable.

## Review (0–10 rubric, one decimal)

| # | Category | 10 means |
| --- | --- | --- |
| 1 | Camera | fast but smooth, no jerk or wall crossing; hard cuts only when intended; never static |
| 2 | Living creatures | each one breathes, walks, reacts to the hero; offset, never in phase; arrive on their word |
| 3 | Hero acting | alive, anticipation and overshoot on each move, expressions readable at Shorts size, face never covered |
| 4 | Word sync | each word shows what is said at that moment; impacts on their word (± 2 frames); no spoiler |
| 5 | Framing and safe zone | no character cut (except an intended close-up); heads outside the interface: top 8 %, right 16 %, bottom 25 %, left 4 % |
| 6 | Look | rich and lit, readable night, no clipping; **no title or text** in the picture |
| 7 | Hook strength | a viewer stops within the first 2 seconds; frame 0 already moves |

Scale: 9.5–10 broadcast quality; 9–9.4 one small defect seen frame by frame; 8–8.9 one to three defects on the second viewing; 7–7.9 visible defect; < 7 broken. **Do not inflate**: a pass with an open defect in framing or sync is a failure.

## Number of rounds

- **New project: one light round only** on the key scenes (hook ≈ first 7 seconds, ending, at most one scene the user names). A fresh reviewer scores with the rubric. Categories under 8.5 are fixed **once**. The user sees the table and the clip, with no re-review loop.
- **Full review**: only on request, at most 2 rounds per draft. If round 2 still fails, stop and report the open points.

## Fix request (to an agent or to yourself)

```
WHERE    global frames 1248–1266 (shot id)
PROBLEM  what is wrong, measured (e.g. the ball hits at 1268, the impact effect at 1262)
CHANGE   only this (e.g. the fall starts at 1254, contact at 1262, soft entry, no bounce)
KEEP     what must not move (camera, cuts, word timing, other shots)
```

Order: missing or wrong first, then readability, then timing, then visual detail. Per pass: list each problem with a timestamp, fix the **3 worst**, redo the sheet, repeat within the round limits. Render only the affected slice (± 2 s), never the whole episode. Agents never read code or whole files: they receive a sheet of at most 512 px, the frame numbers and one paragraph of context, and answer in short JSON (≤ 150 words).

## Final audit and learning loop

One final audit, once, from the final sheet and the checklist: verdict **SHIP** or **FIX** (≤ 3 points). After upload and 7 days of data (views, retention, drop-offs), note at most 3 lessons (`- [aspect] rule -> proof (video, frame, metric)`) in the observation log (`retro`), not in the video repository. A video that under-performs gives one "avoid" line.
