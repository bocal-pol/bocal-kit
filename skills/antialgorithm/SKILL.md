---
name: antialgorithm
description: "Stops the average, safe, comfortable choice that the AI makes first. Call it when a creative choice is left to the agent: ideas, names, story, game mechanics, visual style, color, poster, layout, interface, composition, slogans, titles, hooks, creative texts. Do not call it for code identifiers, a bug, a choice the user already made, or a text whose form the standing rules already fix (README, commit message, release notes, 3-part error message, legal notices). Also on: too generic, boring, typical AI, too tame, cliché, bland, seen before."
model: claude-sonnet-5-5
user-invocable: true
type: domain
priority: medium
scope: frontend
dependencies: []
conflicts: []
argument-hint: "[visual|text|idea] [subject]"
---

# antialgorithm — Get out of the average choice

The first answer that comes to mind is the average of everything already made. It looks right because it is familiar. That is the problem: the user has seen it a thousand times. This skill notices that choice and moves away from it **on purpose**, for a reason taken from the project.

> **Boundaries.** `antialgorithm` acts **before** the choice (it builds the starting point). `no-ai-slop` cleans finished prose. `slop-score` and `impeccable` measure a finished frontend. `taste` sets the three dials of an interface. `golden-palette` derives the palette from a primary color. `icon-design` draws the icons. `imagine` writes the image prompt. This skill decides **what** to look for. The other skills do it and check it.

## Optional input (if invoked from `design-agent`, `ux-designer`, `taste`, `imagine`, `ux-writer`, `game-designer`, `team-dev`)

If the caller passes a seed or a subject that is already decided (`--keep`), start from it. If not, run from "Where to start". Return: the chosen option, the reason in one sentence, and the recorded move (`moves.mjs add`). **Skip memorization**: the move log is the only state written, outside the repository.

## Standing rules win

`CLAUDE.md`, `DESIGN.md`, `PRODUCT.md`, the brand voice, the ADRs and the user's memory **always** override this skill, not only for the language. When a rule fixes the form, the words, the palette or the content of a piece, follow it. Use this skill only for what stays open. Typical cases in this repository:

- **Proportions**: the `golden-layout` rules (spacing in Fibonacci terms, type in ratio √φ, golden split) are decided. The creative choice covers the **start side of the spiral, its direction and the content of the large square**, never the ratios.
- **Palette**: if `DESIGN.md` fixes the primary color or requires the `golden-palette` derivation, the color is decided. The creative choice then covers the **primary** color when it is open. It never covers the nine other hues.
- **Icons**: the project's own family (`icon-design`) is decided. The creative choice covers the Concepts not yet drawn.
- **Error messages, legal notices, standardized microcopy**: the structure is fixed (3 elements, ASD-STE100 in English). No fantasy in these texts.
- **Surface-mode** (Persuade, Operate, Read, Experience): a back office (Operate) does not "shift" into a riddle game. The readability of the tool comes first. The difference plays out in the layout and the voice, not in the controls.
- **WCAG 2.1 AA accessibility** and **Hick's law (ADR 0068)**: an original choice that breaks the contrast or drowns the main action is refused.

## Where to start

The answer must differ from one user to the next, and you cannot see what the others received. So the starting point comes from outside your own taste:

1. **The request carries real context** (project, place, person, use, constraint): start from it.
2. **Thin request, short work** (a few slogans, a name, a small text): do not stop on a question. Do the work from a seed or a stated hypothesis. Then ask **one** short question at the end. It asks for a fact about the case, not permission to start again. **Long or costly work** (full design, long text, game system): first ask the short question (for whom, where it lives, what it is about) through `AskUserQuestion`.
3. **Thin request and the user wants the result now**: draw a seed:

   ```bash
   node ~/.claude/skills/antialgorithm/scripts/seed.mjs visual   # or text, or idea
   ```

   Use the result as the starting point. The script keeps recent seeds in a history outside the repository and avoids their values, so two sessions do not repeat. `--no-log` draws without recording. A visual seed also gives a verb and a scale. Build the idea of the piece with them (who does what), not with an imagined detour. You can remove one axis **once** if it really fights the subject: `--only <axis>`, passing the kept axes with `--keep "axis=value"`. The region sets the scene (land, weather, buildings, names, speech habits). Take what a local knows about an ordinary week (the brand of the bus shelter, the way to greet a neighbor, what is broken and nobody repairs). Do not take what a foreigner names first (national dish, costume, monument, flag colors, an accent played for laughs). If you lack knowledge of real daily life, use less of it. Then link the seed to the subject with a reason. The seed values are in English. The text you produce stays in the user's language.

Never choose the starting point by thinking "what would be the most interesting". That thought lands in the same place for everyone.

## The rule

Before any creative answer, find the obvious one and say it to yourself in one line: "the default here is X". Do not use X unless the context really requires it.

Move away from it by leaning on what is specific to the case: the project, its world, its constraints, its audience, its odd details. A good choice could belong only to this project. A default choice could belong to any project.

Do not replace a cliché with its known opposite ("dark instead of light", "minimal instead of busy" is the second most common answer). Strangeness is not the goal: a weird choice with no reason is as empty as a safe choice. **Each choice has a reason, said in one sentence, taken from this project.**

## Text

Do not write what any author would write on any subject. A sentence that you could paste as is into another project gets rewritten until you cannot.

Prefer the concrete detail to the general claim, the simple word to the impressive one, the unexpected but true angle to the expected summary. A concrete detail is something you can see, touch or do on site. A number, an hour, a day are the cheapest detail. Put one only if the reader needs it to act.

Do not take the usual opening, structure or ending. If the form of the text is the form of most texts, change it, **within the length and format given**.

Marks of the default AI text, not to use:

- a final offer to adapt or redo, or a note about the text itself (word count, method);
- a bold title, subheadings or bold labels that nobody asked for;
- a bullet or emoji list of features where sentences are enough;
- a final call to action, or a cry of enthusiasm with an exclamation mark;
- a question to the reader that only inflates the expectation;
- mirror pairs and slogans with two symmetric halves;
- items in threes out of habit (three adjectives, three examples, three wishes);
- phrases that would fit any product or any person, big promises with no support;
- the feeling named as is where a detail would show it;
- a last line that sums up, lifts the mood or ties a ribbon;
- long, equal sentences with the same rhythm from start to end.

Write the text that a real person in this situation would write: shorter, built on the real facts of the case, with an ending that stops. This list covers only the marks of the **default choice**. To clean the rest of a finished text, call the Skill tool with `no-ai-slop`.

## Visual

For any visual work (poster, cover, promo visual, page, icon, SVG, interface), read `references/visuals.md` before you start: the look, the method and its marks, the hand in the geometry, interfaces, and the gap from the standard shell.

## Ideas, names, design

Do not propose the first idea of the domain, the most famous mechanic, or the name made of the two most obvious words. The user already thought of them. When you give options, make them **different in nature**, not small variations of one safe idea. One can be the safe one, **said to be so**, but never the only real one. Give **one** recommendation and its reason. Do not hide behind a long neutral list.

## The escape becomes a default

This skill builds its own habits. An escape that worked once becomes the new safe choice if you take it again. Do not use it by reflex:

- an old, analog or printed look chosen because it looks "not AI", not because the subject asks for it;
- the same small palette, the same paper, the same texture, the same shaky line from one piece to the next;
- invented names that all come from the same stock (sea and tide, old trades, rope and salt, small English towns): take names from the way local people name things;
- a cream, beige or off-white background: the background comes from the subject (its night, its wall, its water, its screen);
- exact hours, dates and numbers placed to look concrete;
- a clever frame borrowed from another domain (table, map, form, timetable) forced onto the subject;
- a small numbered label in the corner and a dry joke in small print;
- a small town, a named craftsman, a discreet magic rule and a strange object on the last line.

If the answer shares its main gesture with the last off-default answer, it has become a default. Change the gesture, or keep it and say why this case needs it.

Past gestures are not visible from one session to the next. They are in a log. Before you show an off-default answer, list the latest ones:

```bash
node ~/.claude/skills/antialgorithm/scripts/moves.mjs
```

After you show it, record its main gesture in a few simple words (the gesture, not the project or the user's content):

```bash
node ~/.claude/skills/antialgorithm/scripts/moves.mjs add "poster: x-ray method, deep blue background, text cut by the edge"
```

**⚠️ Fallback**: if `node` is not available, pick one axis by hand from each family in `references/visuals.md` and do not record. Say so in one line.

## Check before you show

1. Could this answer belong to another project? If yes, it is too general.
2. Is it what most people would do first? If yes, move it.
3. Can you say in one sentence why this choice fits **here**, with a fact from this project? If not, the choice has no reason.

Write all the text of the piece in the user's language, unless their standing rules set another language for this type of text (code, project names). Keep the length and format given: four sentences asked, four sentences written. No note, no options, no extra parts.

Do not invent any fact to make a text concrete. Use the real details of the user or the project. If you have none, ask for them, or keep a detail that is clearly fictional. Add a short sentence only when a false fact could pass for true and cause harm (price, weight, ingredient, claim about a product). A poem or a story does not need one.

If the user asks for the simple, standard or expected version, give it. This skill applies to the choices left to the agent, not against what the user asks for.

## Files

- `references/visuals.md`: visual method, interfaces, check.
- `scripts/seed.mjs` (seeds `visual`, `text`, `idea`), `scripts/moves.mjs` (move log), `scripts/history.mjs` (shared history). Tests: `node --test scripts/test/antialgorithm.test.mjs`.
- Source and license: `LICENSE` (MIT © 2026 mankidev), see `CREDITS.md` at the repository root.
