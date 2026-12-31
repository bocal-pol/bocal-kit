# ADR 0086 — Direct manipulation: autosave, skeleton over spinner, inline editing

- **Status**: accepted
- **Date**: 2026-12-30

## Context

Three frictions recur on interfaces otherwise compliant with existing product rules (SaveMe,
keyboard shortcuts, Hick): a "Save" button that forces the user to remember to save their work; a
generic spinner during the load of content whose final shape is already known (list, card, table);
a modal form to edit a single table cell when the data is already shown on screen. The three cases
share the same principle: when the interface already knows the shape or intent of the result, it
should not impose an extra step to get it.

These three patterns do not overlap the rules already in place: **SaveMe** (ADR 0011) covers the
*feedback* after an action already triggered, not the disappearance of the save button itself;
**Keyboard shortcuts** (ADR 0036) covers the `Cmd+K` palette and tooltips, not table entry;
**UI state components** (ADR 0003) leaves the choice between skeleton, spinner, or progress bar
open without settling which to use for structured content.

## Decision

### 1. Autosave — never a "Save" button for non-critical data

Any form, setting, or document whose save has no immediate financial or legal consequence (per
SaveMe's criticality criterion, ADR 0011) saves automatically, with a discreet, non-blocking
indicator ("Saved" / "Saving..." / last-saved timestamp), debounced 500 ms to 1-2 s depending on
typing volume. Stays in explicit "Save" mode: a payment, an official submission, an external send
(email, publish) — anything that goes to Modal in SaveMe's criticality table.

### 2. Skeleton over a spinner, for any content whose shape is known

As soon as the content to load has a predictable shape (list, card, table, detail view), the
Loading state (ADR 0003) is a **skeleton that mirrors the final content's silhouette** (same
proportions, approximate row count), never a generic spinner centered on the page. The
spinner/wheel stays reserved for a one-off action with no associated content shape (form
submission, button action, file upload) — the "skeleton, spinner, or progress bar" rule of ADR
0003 and `agents/frontend-agent.md` becomes: **skeleton for content, spinner for action**, not a
free choice between the three.

### 3. Inline editing in data tables, spreadsheet-style (Airtable/Notion/Sheets)

Data already visible in a table cell is edited **on a direct click on the cell** (or double-click
if a single click already triggers another action), never through an "Edit" button that opens a
modal or navigates to another screen. Spreadsheet-style keyboard navigation (arrows, Tab, Enter
confirms and moves down a row, Escape cancels), validation on blur or Enter, immediate undo
(SaveMe) if the edit turns out wrong. Applies to structured data tables with frequent editing (CRM,
inventory, scheduling); a modal remains preferable for an edit touching several linked fields with
complex cross-validation.

### Agent obligations

- **frontend-agent** / **mobile-agent**: before shipping a form or setting, check its criticality
  (SaveMe table) and apply autosave by default if it's low. Before shipping a Loading state, check
  whether the content has a known shape; if so, skeleton is mandatory, never a generic spinner
  instead.
- **ux-designer** / **design-agent**: every data table in a wireframe annotates whether it's
  inline or modal editing, with the justification if modal (linked fields, cross-validation).
- The three patterns are **"if applicable"**: a sign-up form (before authentication), a search or
  filter with no persisted state, or a read-only table are out of scope.

## Positive consequences

- Fewer explicit steps for a result the user already wants
- Higher perceived speed and fluidity (skeleton reduces perceived wait time versus a spinner, even
  at equal load duration)
- Inline editing drastically cuts clicks on high-volume tables

## Negative consequences / risks

- Autosave without a clear indicator can worry a user used to the explicit button — the discreet
  indicator (rule 1) is therefore mandatory, not optional
- Poorly handled keyboard inline editing (lost focus, Tab exiting the table) breaks trust faster
  than a modal would; implies systematic keyboard testing before shipping
- A poorly sized skeleton (too different from the real content) causes a visual jolt on real load
  (layout shift) — see [`fix-layout-shift`](../../skills/fix-layout-shift/SKILL.md)

## Alternatives considered

- **Save button everywhere, for consistency**: measured friction on settings and long documents;
  rejected except for cases with immediate financial/legal consequence (stays Modal/explicit SaveMe)
- **Generic spinner everywhere, simpler to implement**: lower dev cost but higher measured
  perceived-slowness on structured content; rejected for any content with a known shape
- **Systematic edit modal**: simpler to validate (one form, one validation) but much higher
  interaction cost on a frequently-edited table; kept only for multi-field linked edits

## Scope

All projects with a user interface and persisted data (web, mobile, back-office). Applies to
`frontend-agent`, `mobile-agent`, `design-agent`, `ux-designer`, `react-developer`,
`angular-developer`, `flutter-developer`, `react-native-developer`.
