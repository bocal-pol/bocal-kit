# Reference values — apple-design

Each value has its source class. Check this file before you state a figure. The values come from `bocal-pol/apple-design-skill` (MIT, © 2026 Peilin Wu). He verified them against the HIG pages on 2026-12-22. They are not re-verified here.

| Class | Meaning | What to do |
|---|---|---|
| **Apple text** | Stated in a HIG page, citable by page and heading (`buttons.md › Style`) | Treat it as the rule |
| **Computed** | Derived from the values of this file | Recompute after any change |
| **Suggestion** | Choice of the author of the upstream skill. Apple gives no figure | Label it "suggestion" when you use it |
| **Not verifiable here** | The pages do not give the value | Verify in the Apple design resources before delivery |

## Text scale (iOS and iPadOS, default size)

Apple text: `typography.md › Specifications › iOS, iPadOS Dynamic Type sizes › Large (default)`. Test at the extreme sizes (xSmall and AX5).

| Style | Weight | Size (pt) | Leading (pt) | Emphasized weight |
|---|---|---|---|---|
| Large Title | Regular | 34 | 41 | Bold |
| Title 1 | Regular | 28 | 34 | Bold |
| Title 2 | Regular | 22 | 28 | Bold |
| Title 3 | Regular | 20 | 25 | Semibold |
| Headline | Semibold | 17 | 22 | Semibold |
| Body | Regular | 17 | 22 | Semibold |
| Callout | Regular | 16 | 21 | Semibold |
| Subhead | Regular | 15 | 20 | Semibold |
| Footnote | Regular | 13 | 18 | Semibold |
| Caption 1 | Regular | 12 | 16 | Semibold |
| Caption 2 | Regular | 11 | 13 | Semibold |

- Apple text: the default size is 17 pt on iOS and iPadOS (minimum 11 pt). It is 13 pt on macOS (minimum 10 pt). Avoid Ultralight, Thin and Light in small text (`typography.md › Ensuring legibility`).
- 1 pt = 1 CSS px at the default size. rem = px / 16.
- On the web, do not embed the system font. Use the stack `-apple-system, BlinkMacSystemFont, "SF Pro Text", system-ui, sans-serif` (`typography.md › Using system fonts`).

## Contrast, touch targets and control sizes

| Value | Source | Class |
|---|---|---|
| Text up to 17 pt: 4.5:1 | `accessibility.md › Vision` | Apple text |
| Text of 18 pt and more, and bold text: 3:1 | `accessibility.md › Vision` | Apple text |
| All text at 4.5:1 | rule of this repository | Stricter than the Apple floor for large text |
| Small custom text: aim for 7:1 | `dark-mode.md › Dark Mode colors` | Apple text |
| iOS and iPadOS: 44 × 44 pt target by default, 28 × 28 pt minimum | `accessibility.md › Mobility` | Apple text |
| macOS: 28 × 28 pt by default, 20 × 20 pt minimum | `accessibility.md › Mobility` | Apple text |
| visionOS 60 × 60 pt (minimum 28), tvOS 66 × 66 (56), watchOS 44 × 44 (28) | full Apple Accessibility page | Not verifiable in the pages of the clone |

## Liquid Glass and materials

| Value | Source | Class |
|---|---|---|
| Liquid Glass forms a functional layer for controls and navigation, not for content | `materials.md › Liquid Glass` | Apple text |
| Clear glass on bright content: dark layer at 35% opacity | `materials.md › Liquid Glass` | Apple text |
| Standard content materials: ultra-thin, thin, regular (default), thick | `materials.md › Platform considerations` | Apple text |
| Concentric margins between rounded shapes and the container edge | `live-activities.md › Creating Live Activity layouts` | Apple text (Live Activities). Applying it to web radii is a judgment |

## "iOS-style web" values (use only when the user asks for an iOS-faithful look)

All of these are **suggestions**. Apple gives no spacing scale and no radii. On a web page of the project, `golden-layout` sets spacing, radii and text.

| Value | Note |
|---|---|
| Spacing 4 · 8 · 12 · 16 · 20 · 24 · 32 px | Apple has no scale |
| Radii 10 · 14 · 22 px, pill for capsules | The concentric rule comes from Apple. The figures do not |
| Container margins 16 to 20 px | Confirm in the Apple resources |
| Sidebar from 900 px | Apple adapts by size class, not by pixel (`layout.md › Adaptability › Size classes`) |
| Motion 0.3 to 0.4 s, `cubic-bezier(0.32, 0.72, 0, 1)` | `prefers-reduced-motion` must stay respected |
| Button: 44 × 44 px minimum, 14 px corners, press at 0.97 scale and 0.85 opacity in 0.15 s | Suggestion |
| Grouped list: 22 px corners, row ≥ 44 px, 0.5 px separator | Suggestion |
| Floating tab bar: 28 px corners, tab ≥ 44 × 44 px | Suggestion |
| System settings: reduced transparency = solid surface with no blur. Increased contrast = secondary label at 80% opacity | Suggestion |

The hexadecimal values of the system colors (`red`, `blue`, `systemGray` to `systemGray6`, light, dark, increased contrast) are in `~/.claude/vendor/apple-design-skill/references/tokens.md` (local clone). For the semantic colors (`label`, `separator`, `systemGroupedBackground`), Apple gives the names without values. These are **not verifiable here**.
