# Synced captions (separate clip)

Adapted from the `captions` skill (shorts-studio-skills, MIT). The editor reworks captions in editing software: they are **never burned into** the film. Deliver a separate clip on **pure green #00FF00**, same dimensions, frame rate and frame count as the film, to be keyed out (Keylight), plus an optional ProRes 4444 `.mov` with alpha.

## Starting style (adjust per project)

- Centered horizontally. The middle of the capitals sits at **71.5 % of the height** (below the character's chest). The middle of the capitals is the anchor: a comma or a Q never moves the caption.
- White, **CAPITALS**, heavy font (Arial Black by default; replace with the project font), **3.2 % of the height** (82 px at 2560); black outline; **hard black drop shadow** down and to the right. The shadow is solid on purpose: a soft or semi-transparent shadow gives a gray-green fringe when keyed.
- **The punctuation of the script is kept** (option to remove . , ; : at the end).
- **2 to 3 words at most** per caption. Never across a sentence, a comma or a pause of the voice. Never ending on a link word (the, of, with…). Never splitting a proper noun. Avoid single words.
- Appears on the frame where the first word is spoken (a small 5-frame bounce 0.85 → 1.06 → 1), holds until the next one. After a pause of the voice, it leaves 0.25 s after its last word.

## Shorts safe zone (hold it at the bounce peak, 1.06)

Top: 8 % of the height. Right: 16 % of the width (action buttons). Bottom: 25 % of the height (title, channel, music). Maximum caption width: 0.68 of the frame. A single word that is too long is shrunk. **Never deliver with a zone warning**: lower the size or raise the position a little.

## Procedure

1. Word timing: `words.json` of the voice, the same as for the film (the voice of the final starts at 0 s).
2. **10 s test** first (unless a full render is requested): green captions + alpha + list of captions with their times + zone check + a preview of film + keyed captions to verify.
3. Check: extract the frames of the widest captions with the safe zones drawn in red, assemble them into a sheet and look at it. Look at a full-resolution crop for the green fringe. Send the user the preview, the green clip and the list.
4. Full render with the exact duration of the film (frame count checked with `ffprobe -count_packets`).

## Settings

Vertical position (0.715), size (0.032), maximum width (0.68), font, max words (3), gap that breaks a sentence (0.30 s), hold (0.25 s), frame lead, no bounce, keep case, remove final punctuation, alpha. Read the final list again to find split names. Adjust the gap if a short pause causes an unwanted break. The caption render engine is in the upstream repository (`references/upstream-engine.md`). `captions.json` lists the text and the in/out of each caption so you can rebuild them as text layers.

Captions are burned into the film only if the user expressly asks (then they follow the same zone rules).
