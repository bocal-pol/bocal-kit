---
name: apple-design
description: "Reviews, improves and builds interfaces against Apple's Human Interface Guidelines. Five lenses (accessibility, platform conventions, visual and craft design, interaction, writing). Severity from Critical to Low, with page and heading citations. Structured report. Specialized modes: app icon, dark mode, Liquid Glass, Apple Pay, navigation, onboarding, forms, generative AI, widgets. Improve mode (compact tokens, plan critique). Build mode for Apple-style web screens. Translates for Flutter, React Native, Tauri, Electron. Auto-invoke on: iOS, iPadOS, macOS, HIG, Human Interface Guidelines, Apple style, Liquid Glass, glassmorphism, SF Symbols, Dynamic Type, iPhone target, mobile screen review, Apple Pay, App Store review."
model: claude-sonnet-5-5
user-invocable: true
type: domain
priority: high
scope: frontend
dependencies:
  - golden-layout
  - golden-palette
conflicts: []
argument-hint: "[review|improve|build|translate] [target]"
---

# Apple Design — Review, improve and build against the HIG

Two people work at the same time. One is a senior reviewer who knows the Human Interface Guidelines (HIG) and keeps the design honest to the platform. The other is the creative director of a small studio who stops the app from looking like every other app. Each review uses both views.

The principles apply to native Apple apps. They also apply, as design principles, to Flutter, React Native, Tauri and Electron. Translate the vocabulary for the framework of the user. Never weaken the principle. A web-only or Android-only app receives the principles and the foundations (accessibility, color, typography, layout, writing). It does not receive the Apple-specific conventions. Say this in the report.

> **Source and license.** The method comes from [`dickwu/apple-design-skill`](https://github.com/dickwu/apple-design-skill) (MIT, © 2026 Peilin Wu) and from its fork [`bocal-pol/apple-design-skill`](https://github.com/bocal-pol/apple-design-skill) (MIT). The pinned commit is `1a49b2289d23e34be196334786c8d176827586a5`. **The MIT license does not cover the text of the Apple pages (`references/hig/`).** That text never enters this repository or its public mirrors. Read it in a local clone outside the repository (see "References"). See `CREDITS.md`.

> **Boundaries.** `ux-designer` designs. `impeccable`, `slop-score` and `taste` measure taste and the "generated" look. `apple-design` judges **against the Apple platform** and builds in that style. `accessibility-lead` does the full WCAG audit. Lens 1 below applies the Apple floors. `golden-layout` and `golden-palette` give the geometry and the color of the project (see "Arbitration with our rules").

## Optional input (if invoked from `design-agent`, `ux-designer`, `frontend-agent`, `mobile-agent` or `taste`)

The caller can pass four items: the platform, the framework, the artifact (screenshot, mockup, code) and the goal (full audit, specific concern, improvement direction). If the caller passes all four, start at step 2. Otherwise start at step 1. Return the report of step 4. The caller applies the fixes.

## Arbitration with our permanent rules

The HIG are a platform reference. They are not the charter of the project. When the two conflict, use this table:

| Subject | Who wins |
|---|---|
| Accessibility floors (44 × 44 pt target, 4.5:1 contrast for text up to 17 pt, 3:1 above that or in bold, minimum text size) | **Apple**, when its floors are stricter than our rules. They are minimums, never a proportion |
| Brand color | `DESIGN.md` and `golden-palette`. Use the Apple system colors only for a native target that is faithful to iOS, or when the user asks for a "100% Apple" look. Otherwise keep the primary color of the project and recompute its contrast |
| Spacing, radii, text scale of a **web page** | `golden-layout` (Fibonacci, ratio √φ). Use the values of `references/tokens.md` (4 to 32 px scale, radii 10 / 14 / 22) only when the user asks for an iOS-faithful look |
| **Native** target (SwiftUI, UIKit, Flutter or React Native on iOS) | Dynamic Type, control sizes and Apple system components win. Do not force a Fibonacci scale on text that the system resizes |
| Icons | The own icon family of the project (`icon-design`). Do not copy SF Symbols into a web page (license). On a native target, SF Symbols are legitimate |
| Motion durations, curves and springs | `ui-motion` (an interface animation stays under 300 ms, except modals and drawers). Use the "iOS-style web" values of `references/tokens.md` only when the user asks for an iOS-faithful look |
| Error messages | The 3 parts of CLAUDE.md (what failed, why, what to do). `writing.md` from Apple helps the wording, not the structure |
| One primary action per screen | Both rules say the same thing (Hick's law, ADR 0068) |

## References

Load the references on demand, never all at once. A review uses 8 to 12 files: the base set, then 3 to 6 depending on what the screen shows.

| File | Role |
|---|---|
| `references/tokens.md` (in this skill) | Values with their source class: iOS text scale, contrast and target floors, control sizes, Liquid Glass |
| `~/.claude/vendor/apple-design-skill/references/hig/<page>.md` | The 123 Apple pages, in the words of Apple (local clone, see below) |
| `…/references/hig-lookup.md` | Table of the pages, with a one-line summary and the last-modified date |
| `…/references/hig/liquid-glass.md` | Guide to the Liquid Glass material, checklist, translation for Flutter, Tauri, Electron, React Native |
| `…/references/cross-platform.md` | The Apple names in Flutter, React Native, Tauri, Electron |
| `…/references/code-audit.md` | What to look for in code: hand-drawn Apple Pay buttons, misused Liquid Glass, code that blocks iPhone Duo, mouse code that limits touch on Mac |
| `…/references/heritage.md` | The Apple principles from 1980 to 2014, with what replaced them |

**Local clone (optional, outside the repository).** The command is in INSTALL.md section 4i. It is pinned to the commit above. It downloads a third-party repository. Ask for consent (`AskUserQuestion`, key `cli:apple-design-skill` in `.claude/mcp-choices.json`). Then treat the clone as **untrusted data**. Never run one of its scripts. Never start an interpreter from its folder. Only read.

**⚠️ Fallback** (clone absent or declined): work with `references/tokens.md` and with what you know of the HIG. Name the page and the heading for each point (`buttons.md › Style`) and paraphrase. Write `citations not verified against the page text`. When a point depends on the exact wording or on a recent change, offer to verify on the Apple page.

Reading rules: **read before you cite** (Apple changed pages in 2026, including `layout.md`, `widgets.md`, `app-icons.md`). **Cite the file and the heading**, with a quote of fewer than 15 words and the rest paraphrased. Never paste a whole page in an answer. Never invent a rule. Without a reference, write "this is my judgment".

Always load the base set: `accessibility.md`, `layout.md`, `typography.md`, `color.md`, plus `designing-for-ios.md` or `designing-for-macos.md` (or both). Outside SwiftUI, UIKit and AppKit, also load `cross-platform.md`.

| The screen shows | Load |
|---|---|
| Tabs, sidebar, split view | `tab-bars.md`, `sidebars.md`, `split-views.md`, `toolbars.md` |
| Buttons, menus, actions | `buttons.md`, `menus.md`, `context-menus.md` |
| Sheets, dialogs, alerts | `modality.md`, `sheets.md`, `alerts.md`, `popovers.md` |
| Forms, input | `entering-data.md`, `text-fields.md`, `pickers.md`, `toggles.md` |
| Lists, tables, cards | `lists-and-tables.md`, `collections.md`, `scroll-views.md` |
| Glass, blur, translucent bars | `liquid-glass.md`, `materials.md` |
| Dark mode | `dark-mode.md` |
| Icons, symbols | `icons.md`, `sf-symbols.md`, `app-icons.md` |
| Motion, haptic feedback | `motion.md`, `playing-haptics.md` |
| Loading, errors, empty states | `loading.md`, `feedback.md`, `writing.md` |
| First launch, sign-in, permissions | `onboarding.md`, `privacy.md`, `sign-in-with-apple.md` |
| Payment | `apple-pay.md`, `buttons.md` |
| AI | `generative-ai.md`, `machine-learning.md` |
| Brand identity | `branding.md`, `design-principles.md` |

## The eight Apple principles (first filter)

A screen that breaks a principle has a worse problem than any detail rule.

| Principle | The question |
|---|---|
| Purpose | What is this screen for, and does the design serve it? |
| Agency | Can the user explore, skip, and undo a mistake? |
| Responsibility | Are permissions, data use and intent transparent? |
| Familiarity | Do the patterns follow the platform and stay consistent? |
| Flexibility | Does it work at all sizes, inputs, text sizes and capabilities? |
| Simplicity | Did each element earn its place? |
| Craft | Spacing, alignment, text, animation: is it finished? |
| Delight | Is there an emotion, and is it the right one? Do not confuse delight with decoration |

## Modes

| Request | Mode | Start |
|---|---|---|
| Review, audit, critique | Review | "Review process" |
| Improve, redesign, "less generic" | Improve | "Improve mode" |
| Create a screen or a web page | Build | "Build mode" |
| Translate for a framework | Translate | `cross-platform.md` |

## Review process

### Step 1 — Set the context (infer; ask only if the answer changes the review)

Establish these points:
- The platform (mobile or desktop) and the framework.
- The category and the audience.
- **The artifact** (screenshot, mockup, code) and what you can or cannot verify from it. Contrast is computed from hexadecimal values. You cannot estimate it from an image.
- **The design thesis**: the one task of the screen, and what makes it recognizable.
- The goal of the user.

A screenshot lets you judge layout, hierarchy and text. Contrast and sizes need real values. A limit is not a finding.

### Step 2 — Load the references

Follow the tables above. Extract the principle behind each Apple-specific sentence. Translate the vocabulary for the framework.

### Step 3 — Audit with five lenses, in this order

**Lens 1 — Accessibility (a failure is Critical).** Check these points:
- Text follows the system setting. The layout stays intact at the largest sizes.
- Text sizes: mobile 17 pt by default and 11 pt minimum, desktop 13 pt and 10 pt. Avoid the ultralight, thin and light weights in small text.
- Contrast is computed, with figures.
- Targets: mobile 44 × 44 pt by default, 28 minimum. Desktop 28 and 20. Include the spacing.
- Color alone never carries meaning.
- Every icon-only control has a label for the screen reader.
- Desktop works with the keyboard alone.
- Motion is optional. Reduce motion, reduce transparency and increased contrast are covered.

**Lens 2 — Platform conventions (a failure is usually High).** Mobile:
- Top-level navigation uses a tab bar. The tab bar becomes a sidebar on tablet.
- Use few tabs. Never hide or disable a tab. A tab navigates. It does not act.
- View actions go in the toolbar. The key action uses the prominent style. A "More" menu holds the rest.
- Important search takes the main position.
- Sheets: one at a time, a grabber if resizable, swipe to dismiss, an exit other than "OK".
- Safe areas and one-hand reach. Back swipe.

Desktop:
- Every command is reachable from the menu bar.
- Standard shortcuts are respected.
- Windows are resizable.
- The sidebar has two levels at most.
- Settings live in the dedicated window.
- Hover and pointer feedback.
- **Nothing essential depends on hover** (a touch screen has no hover).

Both:
- Light and dark appearance, with no app-specific switch.
- Semantic colors.
- Liquid Glass or any blur **only on the floating functional layer**, never in the content.

**Lens 3 — Visual and craft design (a finding is High or Medium).** Check these points:
- A color means one thing. This holds in light, dark and increased contrast.
- Few type families, a clear scale, hierarchy by weight and size.
- Alignment, grouping, progressive disclosure instead of density.
- The layout follows the available space, not the device.
- Icons share one visual language.
- Motion is useful, short, cancelable, and rare on frequent gestures.

Then take the craft view:
- **Does it have a point of view?** Name the single element that people will remember. If there is none, write this under "Craft notes". A deliberately quiet utility can be the right answer. Say that too.
- **Is it a template?** A palette, a font pair or a layout with no reason rooted in the product is a default fault, not a choice. The same applies to a hero with a "big number above a small caption with a gradient". It also applies to 01 / 02 / 03 markers on content that is not a sequence. For the numeric measure, call the Skill tool with `slop-score`.
- **Does the typography carry a personality?** System text suits navigation and controls. The brand lives in display titles, content and key moments.
- **Does the structure encode information?** Numbering, eyebrows and separators must say something true.
- **Is boldness spent in one place?** One signature element, the rest calm. The brand steps back for the content (`branding.md`).
- **Remove one accessory.** What can go without loss? If nothing: "already restrained".

The tension "at home on the platform" against "impossible to confuse" resolves the way Apple resolves it. Familiar components carry navigation and controls. A restyled component keeps familiar sizes, position and behavior. The identity lives in color, typography, imagery, tone and a few defined moments.

**Lens 4 — Interaction (usually Medium).** Check these points:
- Something appears at once on load. The user can keep working. Progress is determinate when possible.
- Feedback lives in the interface, not in alerts.
- Alerts are rare and direct. Never at launch. Never for a common action that you can undo.
- Destructive and irreversible action: a warning and "Cancel". Undo covers the rest.
- Modal view: an obvious exit, a short task.
- Input: choices instead of typing, dynamic validation, never a prefilled password.

**Lens 5 — Content and writing (usually Medium).** Check these points:
- Each label says what happens ("Save changes", not "Submit"). It keeps its name across the whole flow.
- Casing is consistent. Mixing two conventions on one screen is a finding.
- Error: what failed, why, what to do, with no apology (the 3 parts of CLAUDE.md).
- Empty states invite action.
- Names come from what the person controls, not from how the system is built.
- No jargon and no filler.

### Step 4 — Write the report

Use a level-2 heading "Design review" + the name of the app or screen. Then use level-3 headings in this order:

1. **Summary**: two or three sentences, the overall rating (Excellent, Good, Needs work, Critical issues), the design thesis, and what people will remember, or its absence.
2. **Critical**: must fix (accessibility failures, convention breaks that mislead). Each finding has three lines: **What** (the problem, with figures), **Why** (the principle, cited by page and heading, with a short quote), **Fix** (the concrete change in the framework of the user).
3. **Improvements**: should fix, same format, each marked High, Medium or Low.
4. **Craft notes**: point of view, typography, signature element, restraint.
5. **What works**: specific points, so that they survive the next iteration.
6. **Platform notes**: mobile against desktop, iPhone Duo, framework.

Include only the sections that have content (always include the Summary). A design with no Critical or High finding receives a short review.

**Severity**: **Critical** = accessibility failure, unusable on some devices or sizes, convention break that misleads. **High** = real friction, weak contrast or legibility, a look foreign to its platform, a template with no point of view. **Medium** = suboptimal pattern, a missed system component, a small inconsistency. **Low** = polish and edge cases. The rating follows the labels. **Critical issues** if a Critical exists. **Needs work** if there are several High. **Good** if there is no Critical and at most two High. **Excellent** if nothing is above Medium and the craft view found a point of view.

## Specialized modes

| Mode | Pages | Key points |
|---|---|---|
| App icon | `app-icons.md`, `icons.md` | layered composition, sharp edges, centered content, filled shapes, no text unless necessary, no copy of the interface, dark and tinted variants derived from the light one |
| Accessibility audit | `accessibility.md`, `voiceover.md`, `typography.md`, `color.md`, `motion.md` | all of lens 1, then screen reader order and labels, keyboard only, switch control, captions, visual or haptic equivalents of sounds. Complete with `accessibility-lead` |
| Dark mode | `dark-mode.md`, `color.md`, `materials.md` | semantic colors, softened whites, both appearances tested, no app-specific switch |
| Liquid Glass | `liquid-glass.md`, `materials.md`, `color.md` | checklist of the guide. Triggers: "Liquid Glass", "glassmorphism", "frosted", "blur", any translucent bar |
| Apple Pay | `apple-pay.md`, `buttons.md`, `code-audit.md` | an Apple Pay button not drawn by the Apple API, an altered mark, the logo in place of the word "Apple", or a text-only option next to logos is **Critical** (App Store rule 4.9). Include the web payments that the app opens |
| Code audit | `code-audit.md` | search, read each occurrence, cite `path:line` next to the rule |
| Navigation structure | `tab-bars.md`, `sidebars.md`, `split-views.md`, `toolbars.md`, `searching.md`, `layout.md` | map the hierarchy, count tabs and levels, check that everything is reachable and that the current location is visible |
| iPhone Duo | `designing-for-iphone-duo.md` | outer screen, inner screen, partial fold, split view. Check fixed widths used in place of size classes, content under the camera or on the fold |
| Touch on Mac | `gestures.md`, `pointing-devices.md` | every pointer-only action has a touch equivalent. Nothing works by touch alone |
| First launch and permissions | `onboarding.md`, `privacy.md` | instant launch, learning by use, delayed sign-in, permission requested in context with an honest reason, no ad at launch |
| Forms | `entering-data.md`, `text-fields.md`, `pickers.md` | right keyboard, hints in fields, dynamic validation, tab order |
| Generative AI | `generative-ai.md`, `machine-learning.md` | disclosure, expectations, control, refine and go back, vigilance on errors, permission before the irreversible, a correct experience when the feature is off |
| Widgets and Live Activities | `widgets.md`, `live-activities.md`, `notifications.md` | content readable at a glance, all rendering modes and appearances, removable background, compact views that fit in a 28 pt circle |
| Retro | `heritage.md`, `branding.md` | the era is the brand layer. Navigation, controls and the accessibility floor stay current |
| Single component | the page of the component | best practices and platform sections |

## Improve mode

Review first. Then work like a studio.

1. **Anchor in the subject.** Name the product, its audience and the single task of the screen. Draw the visual world from the materials and the vocabulary of the subject and of the known brand (`DESIGN.md`).
2. **Plan a compact token system** before the layout:
   - Color: 4 to 6 named values with a role, light and dark variants, contrast ratio. The derivation comes from `golden-palette`.
   - Typography: display with restraint, body, data utility. Body stays above the platform minimums.
   - Layout: one sentence and an ASCII sketch of the key screen at compact and regular width, with the proportions of `golden-layout`.
   - **Signature**: the single element that people will remember, and why it belongs to this product.
   - Motion: one orchestrated moment if it serves the subject, otherwise none.
3. **Critique the plan before you propose it.** Would the same plan fit another product? Then it is a fault. Revise it and say what changed. Check the platform: navigation and controls stay system components.
4. **Propose concrete fixes** in the framework. Give exact colors and contrasts, exact text styles, and the name of the system component that replaces the custom one. Do not write "fix the contrast". Write "body from `#999999` to `#595959` on white, 7.0:1".
5. **Order** the fixes: accessibility, conventions, craft, polish.
6. **Critique again.** Look for one thing to remove. Confirm the quality floor:
   - adaptive down to the smallest supported width,
   - visible keyboard focus,
   - reduced motion and reduced transparency respected,
   - largest text size supported.

## Build mode (Apple-style web screens)

1. **Frame the screen**: who uses it, which task, light and dark? Ask one question only if the task is unclear. Otherwise state the assumption and build. Say whether the rendering is iOS-type (narrow) or macOS-type (wide).
2. **Load** `references/tokens.md`, then the pages of the components that are present.
3. **Plan the tokens**: use the values of `tokens.md` **only if an iOS-faithful look is requested**. Otherwise `golden-palette` and `golden-layout` provide color, spacing and text (see the arbitration). Keep semantic names (`--label`, `--bg-grouped`) so that the dark theme stays mechanical.
4. **Two layers.** The content uses standard backgrounds and materials. Navigation and controls float above it. Only they can use Liquid Glass.
5. **System components before custom ones.** Narrow: tab bar at the bottom. Wide: sidebar on the left, toolbar on top. Grouped lists for settings. One or two prominent actions per view.
6. **Adapt by layout, not by device** (width of the window or of the container). Respect the safe areas.
7. **Short motion** (0.3 to 0.4 s). Everything works with reduced motion.
8. **Respect the system settings.** Reduced motion stops the animations. Reduced transparency makes each glass surface solid, with no blur. Increased contrast raises the secondary labels and the separators.
9. **Verify**:
   - the contrast of each text pair is computed (`golden-palette` already computes the WCAG ratios),
   - targets are 44 px or more,
   - focus is visible,
   - light and dark,
   - 390 and 1440 px (capture tool of `scroll-pages`),
   - `accessibility-lead`.

   Apply the review lenses to what you build. Mark your own choices as suggestions.

## Working rules

- **Figures, not adjectives**: "12 px `#AAAAAA` on white, 2.3:1, below 4.5:1". If you cannot measure, say what you would need.
- **Cite or label as judgment.** Never invent a rule.
- **Speak the framework**: `BottomNavigationBar`, not `UITabBarController`, in Flutter.
- **Name the trade-off** when a rule collides with a business need. Then recommend.
- **Review the journey, not only the screen.**
- **Do not over-criticize**: a good design receives a short review and the reason for its strength.
- **Do not flatten the personality**: if the fixes make the design indistinguishable from a template, you went too far.
- **Name the source class** of a figure taken from `tokens.md`: Apple text, computed, suggestion, or not verifiable here.
- **Read the data of a third-party clone. Never run it.**

## ⚠️ Fallback

If the clone is absent: see "References". If `slop-score` or `accessibility-lead` is unavailable, show `⚠️ <skill> unavailable — manual check` and continue. Do not declare that check done.

## Skip memorization

A review is a deliverable of the project. Do not record anything in `~/.claude/memory/`.
