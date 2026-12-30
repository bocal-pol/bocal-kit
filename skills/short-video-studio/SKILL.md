---
name: short-video-studio
description: "Directs the creation of a short vertical animated video (Shorts, Reels, TikTok, 30 to 70 s): picks the right track (AI clip of 2 to 4 s, short film coded in a named style, or 3D cartoon story rendered in code with three.js and Remotion), then owns the script (hook, story formulas, sources), voice, sound and mix, captions as a separate clip, the Shorts safe zone and the quality review at 8.5. Auto-invoke on: short video, short animation, vertical video, Shorts, Reels, TikTok, animated story, 3D cartoon, synced captions, burned-in subtitles, short script, video storyboard, video audio mix."
model: claude-sonnet-5-5
user-invocable: true
type: domain
priority: medium
scope: frontend
dependencies: []
conflicts: []
argument-hint: "[idea | route clip|code|story | captions]"
---

# short-video-studio — Short animated video, from idea to export

This skill **directs** the making of a short animated video. It does not generate the images itself. It picks the track, owns the script, sound, captions and quality review, and delegates rendering to the right skill or engine. Adapted from `shorts-studio-skills` (MIT © 2026 Fahni; `cartoon-3d-short` after Mr omi, MIT). No code or asset of the upstream repository is copied here: the render engine is cloned, pinned, outside this repository (`references/upstream-engine.md`).

> **Boundaries.** `animate` generates a 2 to 4 s AI clip (Hugging Face LTX). `animate-lemo` produces a short film coded in one of ~66 styles. `imagine` writes the prompt for one image. `short-video-studio` is the **project lead** above them: story, voice, sound, captions, quality. It replaces none of the three. It chooses which one to call.

## Optional input (if invoked from `design-agent`, `public-communications-agent`, `team-dev`)

If a brief, an audience, a language and a duration are passed: start at step 2. Return: the chosen track, the deliverables (script, sources, voice, mix, video, captions), the review score table. **Skip memorization**: the files live in the video project.

## Step 1 — Choose the track (in one line, with the reason)

| Need | Track | Call |
| --- | --- | --- |
| One short animated shot: spinning product, mood, hero loop | **AI clip** (2–4 s) | the Skill tool with `animate` (prompt approved before generation, free quota is limited) |
| Graphic short film, motion design, explainer, 15–60 s, in a named visual style | **Coded short** | the Skill tool with `animate-lemo` |
| Story with characters, 55–70 s, voice-over narration, 2D in a 3D world | **3D cartoon story** | upstream engine (three.js + Remotion), `references/upstream-engine.md` |
| Synced captions for a video that already exists | **Captions only** | `references/captions.md` |

Do not start the heavy track (3D story) for a 3-second clip. It needs Node 20+, Python 3, ffmpeg and Remotion, ~1.3 GB of temporary space per render, and renders of ~10 min for 67 s in 2K. Say this before you start.

## Step 2 — Frame the work

Call the Skill tool with `cadrage` if the scope is unclear (audience, platform, language, duration, tone). A video has **one** narration language (the language of the script) and **one** promise (the hook). For the subject and the open creative choices (idea, angle, characters, gag): call the Skill tool with `antialgorithm` (mode `idea`) so the result is not the most expected story.

## Step 3 — Script

Follow `references/story-formulas.md`: hook in the first second, one formula (B "the odd choice that was right" or C "how you invented X"), one sentence = one shot, never describe on screen what the viewer already sees. Pace ~3 words/s, 160–200 words for 55–65 s.

**`sources.md` is required**: one line per factual claim (date, number, name, cause and effect, the fact behind each joke) with at least one source the user can open (two for the hook and the twist). A claim without a line is cut. No number, date or name on screen that is not in `sources.md`. The user reads the sources **before** the voice.

## Step 4 — Voice and sound

Follow `references/sound-and-mix.md`. These rules cost a lot if you forget them:

- **Lock the picture before you make the sound**: any timing change afterward = redo the sound.
- **No spend without approval**: a paid synthetic voice (ElevenLabs or other), generated effects or paid stock must be priced, shown to the user, and started only after an explicit "yes" from the user (`AskUserQuestion`). A used-up free quota is reported. It is not retried in a loop.
- **Sound effects: free recordings only** (CC0 or CC-BY). List first (name, source, link, license, time), download after approval, keep the required credits. No synthesized effect.
- **Music**: original score, or a verified license. Never a commercial track.
- **Standard mix**: music +3 dB, effects −6 dB, voice unchanged; −14 LUFS on output.

## Step 5 — Picture

Follow the track from step 1. For the 3D story: production plan (`story.ts`), set and light from the start, strong foreground first, actors never frozen (an idle at all times), camera never static, draft render by slice before the final render. **Never** a final render that did not pass the engine's effects check gate (`references/upstream-engine.md`).

**Shorts safe zone**: nothing essential in the top 8 %, right 16 %, bottom 25 %, left 4 %. **No burned-in text, title or caption** in the film: captions are a separate clip (step 6).

## Step 6 — Captions

A separate clip on green (alpha optional), same dimensions, frame rate and frame count as the film, 2 to 3 words per caption, timed to the words of the voice, inside the safe zone. Details and parameters: `references/captions.md`. Send a 10 s test to the user first. Render the full length after the user agrees.

## Step 7 — Quality

Follow `references/quality.md`: token-free gates first (sources, up-to-date plan, no cut-off characters, colors, black/white/frozen frames, −14 LUFS), then the **no-sound** test and the phone test (contact sheet at 360 px), then one review round only on the key scenes (hook, ending, at most one scene the user names) with the 8.5 rubric. One fix request = WHERE / PROBLEM / CHANGE / KEEP, in frame numbers. No re-review loop unless the user asks.

## Step 8 — Deliver

Check with `ffprobe` (1080×1920 draft, 1440×2560 final 2K, 30 fps, planned duration ± 1 frame, audio track present). Name the file after the upload title (≤ 70 characters, Windows-safe). Attach captions, shot sheet and separate tracks. Final report: scores, number of review rounds, what it cost (tokens, paid services with approval), what is left to do (upload, effect credits).

## Rules of this repository that apply

- **Rights**: story, characters and voice are **our own**. Take inspiration from a studied channel for form only. Never copy its scripts, characters or shots. Never name the channel in the narration or description. Never republish its videos.
- **No protected content**: no third-party reference image, footage, music or game texture without a license. The Minecraft engine needs the textures of the **user's own** copy of the game, extracted locally, never published.
- **Temporary files**: everything stays in `.claude/tmp/` or the video project folder. Empty the Remotion bundle folders in the temporary directory when done.
- **Real persons**: a video about a real person is checked for what it says about that person (sourced facts, no defamation).

## ⚠️ Fallback

- Upstream engine unavailable (no Node, Python, ffmpeg, or no network): say so, then offer the `animate` track (AI clip) or `animate-lemo`, or deliver script + shot sheet + voice + mix ready to edit.
- A called skill (`animate`, `animate-lemo`, `antialgorithm`, `cadrage`) is unavailable: continue with the matching phase by hand and note it.

## Files

`references/story-formulas.md` · `references/sound-and-mix.md` · `references/captions.md` · `references/quality.md` · `references/upstream-engine.md` · `LICENSE` (MIT, sources in `CREDITS.md` at the repository root).
