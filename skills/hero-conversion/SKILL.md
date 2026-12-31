---
name: hero-conversion
description: "Audits and rewrites a landing page or home page so more visitors take action, starting with the hero (what shows before scrolling): the 5-second test, 4 mandatory hero elements (headline, button, proof, image), the rest of the page in conversion order. Auto-invoke on: optimize a landing page, improve a hero, conversion rate, catchy headline, CTA button, a home page that does not convert, rewrite the hero."
model: claude-sonnet-5-5
user-invocable: true
type: domaine
priority: high
scope: frontend
dependencies: []
conflicts: []
argument-hint: "[url|static] [page or hero to optimize]"
---

# Hero Conversion — A hero understood in 5 seconds

A landing page that does not convert almost always has the same flaw: the hero (everything shown
before scrolling) does not answer, at a glance, three questions — what is being sold, what's in it
for me, where do I click. This skill audits an existing page or a brief against that test, then
rewrites the hero and prioritizes fixes for the rest of the page, never inventing social proof.

> **Boundary with `golden-layout`**: `golden-layout` composes the hero's **geometry** (golden
> spiral, 61.8/38.2 split, where the eye lands); this skill decides **what is said** inside that
> geometry (headline, button, proof, image) and whether the content converts.
> **Boundary with `scroll-pages`**: `scroll-pages` designs a showcase page's **scroll moment**
> (camera, parallax); this skill checks that the static hero itself converts before the visitor
> ever scrolls.
> **Boundary with `antialgorithm`**: a headline or tagline still open (no brand constraint) goes
> through `antialgorithm` (mode `text`) to avoid the most average headline; this skill then judges
> the variants against the 5-second test and picks one.
> **Boundary with `ux-writer`**: `ux-writer` holds the brand voice and glossary; this skill reuses
> that voice, it does not invent a new one.
> **Boundary with `ux-details-audit`**: `ux-details-audit` measures rendering defects (edges,
> overflow, touch targets) on any interface; this skill judges the **persuasive content** of an
> entry page specifically, not its pixel-perfection.
> **Boundary with `footer-design`**: the footer stays with `footer-design`; this skill stops at
> the repeated CTA button at the bottom of the page.

## Optional input (if invoked from `design-agent`, `frontend-agent`, `taste`, `team-dev`)

If `DESIGN.md`, `PRODUCT.md` (target audience, brand voice) and the Surface-mode are already
known: don't ask again, use them as style and tone constraints. **Skip memorization**: no write
outside the project. Return: the audit table, the 3 proposed headlines, the rewritten hero, the 3
priority changes.

## When to use it, when not to

- **Yes**: **Persuade** surfaces first (landing, product page, sales page) — and any other
  surface with an entry hero (**Experience** home page, portfolio).
- **No**: back-office, dashboard (**Operate**), documentation (**Read**) — no persuasive "hero" to
  audit there.
- Never promise a percentage of extra sales: this skill improves clarity and proof, it does not
  quantify a business outcome it cannot guarantee.

## Honesty rules (non-negotiable)

- **Invent nothing**: no fake reviews, fake star ratings, fake customer counts, fake logos, fake
  urgency (countdown with no real deadline). If a real proof point is missing, ask for it or leave
  an explicit placeholder (`[your customer count]`, `[your average rating]`).
- **Every promise must be verifiable**: before writing a deadline or an outcome ("in one hour",
  "no commitment"), ask whether the business actually delivers on it; otherwise soften or drop it.
- **Never a percentage of extra sales** promised by the rewritten copy.
- **Keep the site's palette, typography and tone** (`DESIGN.md`/`golden-palette` if present).
- **Never edit a file before showing the proposals and getting explicit agreement.**

## 1. Understand

Look at the page: project code, link, or a screenshot — on phone (390 px) and desktop (1440 px).
If nothing is accessible, ask for two screenshots (mobile + desktop) rather than auditing blind.

Then ask, **in a single pass**, only what the page does not already say:

1. What is being sold, and to whom?
2. What is the single action the visitor must take?
3. What do customers say most often, both positive and as hesitation?
4. What real proof exists (reviews, rating, customer count, photos, measured results)?

**Facts** observable in the code or screenshot (current text, presence of a button, section
order) are never asked: they are read.

## 2. The 5-second test

Looking only at what shows before scrolling (the hero), answer cold:

- What is being sold?
- What's in it for me?
- Where do I click?

A vague answer to any of the three is the first problem to fix, before any other audit.

## 3. The 4 mandatory hero elements

Rate each **OK**, **needs work**, or **missing**, quoting the page's exact current text.

1. **The headline states the payoff.** A concrete result, with a deadline, place or audience when
   true — never "Welcome to our site", but "Build your first course in one hour". A subline
   explains how. The headline is understood without knowing the brand.
2. **One single primary button, stating what happens on click.** Never "Learn more", but "Build my
   course". Visible at first glance (Hick's Law, ADR 0068: one dominant CTA). Next to it, a short
   line removing the biggest hesitation ("Free sign-up", "No commitment") — only if true.
3. **Proof, near the button.** A real rating with its source, a real customer count, a short
   review with a first name. Never invented (see Honesty rules).
4. **An image that shows the result.** The product in use, the real work, the real team — never a
   stock photo interchangeable with any other site's.

On phone: the headline and button are visible without scrolling, and the text reads without
zooming.

## 4. The rest of the page, in conversion order

Check, in this order:

- The customer's problem, in their own words (gathered in step 1).
- How it works, in 3 steps maximum.
- Reviews that each answer one specific hesitation, not generic reviews.
- The price, or at least how it's calculated.
- Real customer questions (FAQ), with short answers.
- The same primary button, repeated at the bottom of the page.
- The form: only indispensable fields (Lazy Principle, ADR 0013), one question at a time if
  possible, the most sensitive field (phone) last.
- Perceived speed: compressed images, nothing that causes a visual shift while loading
  (`fix-layout-shift` if a CLS is measured).

Propose removing anything that serves none of these functions.

## 5. Deliverables

1. **The verdict**, in two sentences.
2. **A table**: element / today (exact quote) / problem / proposal.
3. **3 replacement headlines**, with the preferred one flagged and why (if the headline is still
   an open creative choice, generate them with `antialgorithm` mode `text` rather than by hand).
4. **The full rewritten hero**: headline, subline, button, reassurance line, proof to show, image
   to use.
5. **The 3 changes to make first**, from most to least profitable.

Then explicitly ask: "Apply this to the site?". If yes and the code is accessible: apply the
changes via `frontend-agent`, verify on phone and desktop that nothing is broken and the button
works. Otherwise, deliver the copy ready to paste.

Close with a reminder of the test: show the hero for 5 seconds to someone who does not know the
business, hide it, ask what it sells.

## Agent obligations

- **design-agent** (Phase 4b-0): on any Persuade surface or Experience home page, call the Skill
  tool with `hero-conversion` after `scroll-pages`/`golden-layout`, so the hero's content (not
  just its mechanics and geometry) is judged before building.
- **frontend-agent**: ships the copy and structure validated by this skill; never rewrites a
  headline, button or proof on its own initiative without going through this skill or
  `antialgorithm`.
- **ux-writer**: supplies the brand voice this skill must respect in its rewrites.

## Source

Method adapted from a community landing-page audit skill (prompt supplied by the user,
2026-12-30), reworded to this repository's conventions (boundaries, Optional input, Skip
memorization, references to existing ADRs: Hick's Law 0068, Lazy Principle 0013,
`fix-layout-shift`).
