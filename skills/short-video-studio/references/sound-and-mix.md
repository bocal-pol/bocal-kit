# Voice, effects, music and mix

Adapted from `references/AUDIO.md` (cartoon-3d-short, shorts-studio-skills, MIT).

## Voice

1. One voice, **one tone only, flowing without pause**. Language = the language of the script (a `Language:` line at the start, otherwise the user's language).
2. If the voice is synthetic and paid: price it, show it to the user, generate only after explicit approval. Listen to a free test first.
3. Word-by-word timing (`words.json`): speech recognition with word timestamps aligned to the spelling of the script, then **hand correction**. The film and the captions are timed on it.

## Sound effects

- **Free recordings only** (CC0 or CC-BY). List first: name, source, link, license, time where it lands. Download after approval. Keep the CC-BY credits for the description.
- An effect **only where something physical happens**; the same "whoosh" at most twice in the short.
- **Peak on the contact frame**: a recording with a soft attack sounds late. Find the first value above 50 % of the clip peak and start the clip earlier by that offset, so the peak lands **on** the contact frame.
- List of cues in frames (`cues.md`): each effect next to the picture event, with the same global frame (`BALL FALLS 1254 metal`, `FROG HIT 1262 clink`).

## Music

Original score ducked under the voice. **It resolves on the last frame** (last chord or hit on the last frame or the end of the last word), never cut mid-phrase or ended early. At the twist, the music can drop for ~15–20 frames to carry the moment (the music only; the voice continues, with no pause).

## Standard mix

**Music +3 dB, effects −6 dB, voice unchanged.** No per-short adjustment. Output `mix.wav` 48 kHz at the exact duration; separate tracks (voice, music, effects) and `cues.md`. Target loudness **−14 LUFS**.

## Work order

Lock the picture timing **before** you make the sound. Any timing change afterward = redo the sound. Cues are in frames, not in seconds.
