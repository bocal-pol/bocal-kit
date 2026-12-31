# ADR 0084 — The project's own icon family, Lucide as fallback

- **Status**: accepted
- **Date**: 2026-12-30
- **Partially supersedes**: [ADR 0007](0007-solar-icons.md) (Lucide as the single standard)

## Context

ADR 0007 made Lucide (ISC) the single standard after Solar (GPL-3.0) was dropped. A third-party library gives a generic style. All applications look alike, and a product-specific Concept does not exist in it. The `icon-design` skill (adapted from `Jaksenc/icon-design`, MIT) draws, extends, checks, and delivers an own icon family: family rules, Calibration specimen, Visual pass, SVG audit.

## Decision

1. **The project's own icon family is the reference.** It is drawn with `icon-design` while the design is built. `design-agent` (4d), `ux-designer`, `design-system`, and `frontend-agent` call the skill to make the icons the screens need.
2. **Lucide remains a fallback**, not a standard. A Concept that is not drawn yet takes the closest Lucide icon, recorded as debt ("to draw") in the family Registry. Solar, Heroicons, Material Icons, and any other library stay forbidden without explicit agreement.
3. **A project without its own family** starts with family rules and a Calibration specimen before it adds Glyphs. It does not need to draw everything at once: the Registry lists what exists.
4. **License**: an own family does not have the ADR 0007 constraint, because the drawings are original. A Glyph copied from a third-party library keeps that library's license and attribution.

## Migration plan for `shared/animated-icons`

The module lives in the applications monorepo, not in this repository. It is generated from Lucide. Its migration is a separate work item, in phases, after the first family is delivered:

1. **Inventory** the icons that the applications really import, with their usage counts. Only those migrate.
2. **Family and Registry**: draw the family for those Concepts, publish the Manifest (`icon-tool.mjs check`) and the Gallery. Keep the existing `<Name>Icon` identifiers as aliases. Never reassign an identifier to another Concept.
3. **Animation pipeline**: replace the Lucide source of the sync script with the folder of family SVGs. The animation presets apply by shape family, unchanged.
4. **Switch one application at a time**, with `icon-tool.mjs audit --strict` and a Visual pass (light and dark, 390 and 1440 px) before each switch. Lucide stays as fallback.
5. **Remove** `lucide-react` from an application only when no import refers to it.

## Consequences

- The "Icons" rule of the guide file changes: own family first, Lucide as fallback.
- The skill calls a Node tool (`icon-tool.mjs`): Node 20 or later required, fallback announced if absent.
- Existing applications keep importing Lucide until the migration. No regression: the debt is visible in the Registry.
- Read ADR 0007 and ADR 0084 together. ADR 0007 stays the reference for the ban on Solar and other libraries.
