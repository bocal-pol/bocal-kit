# Upstream render engine (3D cartoon story)

For the "3D cartoon story" track, rendering relies on the `shorts-studio-skills` repository (MIT): three.js scene templates in Remotion, character rig, acting and camera presets, audio tools, captions, effects check gate, final render. **Nothing from it is copied into this repository**: it is cloned, pinned, into `~/.claude/vendor/` (gitignored), like `archify`.

## Installation (with the user's approval; it downloads ~a few tens of MB)

```bash
git clone --filter=blob:none https://github.com/bocal-pol/shorts-studio-skills ~/.claude/vendor/shorts-studio-skills
git -C ~/.claude/vendor/shorts-studio-skills -c advice.detachedHead=false checkout -q 63b9d9f9f1d3b43b1cd6a882bb12efff76cc15ee
```

To upgrade, change this commit **here**, then read the upstream repository log. Prerequisites: Node 20+, Python 3, ffmpeg, Remotion with `@remotion/three`; a temporary folder on a large disk (`REMOTION_TMP`) because **each Remotion bundle copies ~1.3 GB of `public/`** into the temporary folder and does not delete it.

## What we take from it

| Need | Where (in the clone) |
| --- | --- |
| Scene template to copy into the video project | `skills/cartoon-3d-short/templates/` (`rail` by default; `court`/`diorama` for lit rendering; `bridge`, `palace` for specific sets) |
| Log of silent pitfalls | `skills/cartoon-3d-short/references/lessons-summary.md` (read before the render step) |
| Acting, camera and expression presets | `skills/cartoon-3d-short/presets/` |
| Review rubric | `presets/REVIEW_RUBRIC.md` (reproduced in `references/quality.md`) |
| Captions, word timing, shot sheet, frame check, effects gate, final render | `skills/cartoon-3d-short/templates/scripts/` and `skills/captions/` |
| Minecraft voxel mode | `engines/minecraft/` — needs the textures of **the user's own copy of the game**, extracted locally; never published |

Anything that depends on a given machine (disk paths, voice service accounts) stays in the environment variables of the video project, never in a versioned file.

## Engine rules not to forget

- **Never** bare `npx remotion render`: it outputs a 2K without outlines, lens blur or color grading. Always use the engine's final render script, **after** the effects check gate (each effect is compared on/off; an effect that does not change ≥ 0.5 % of the pixels by more than 3/255 does not run: STOP).
- Final export 2K vertical 1440×2560 (scale 4/3), drafts 1080×1920; test a 10 s slice before the full render.
- Review agents receive contact sheets, never code. Style research agents start only for a **new** style reference.
- The upstream repository is third-party: clone it into a separate folder, run no script before reading it, pass paths as arguments, use `python -I` for Python scripts that read downloaded files.

## ⚠️ Fallback

Vendor absent or refused: do not fail. Deliver the script, `sources.md`, the shot sheet, the voice and the mix, and offer `animate` or `animate-lemo` for the picture.
