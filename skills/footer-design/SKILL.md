---
name: footer-design
description: "Design a polished page footer that fits the site content: archetype derived from the surface mode (Persuade, Operate, Read, Experience), content taken from the real sitemap, project tokens and tone, integrated legal strip, mobile rendering at 390 px. Auto-invoke on: footer, page bottom, site layout, landing page, visual identity redesign, ugly or too simple footer, copyright-only footer."
model: claude-sonnet-5-5
user-invocable: true
type: domain
priority: high
scope: frontend
dependencies:
  - modern-web-guidance
conflicts: []
argument-hint: "[surface-mode] [site description]"
---

# Footer Design — A footer that belongs to the site

A footer that is one copyright line on a grey strip shows a site finished in a hurry. This skill makes the footer a **full composition**: it reuses the palette, the typography and the voice of the rest of the site, and its content comes from what the site really contains.

> **Boundary with `ux-designer`**: `ux-designer` puts the footer zone in the wireframe; this skill decides its composition. **With `legal-pages`**: `legal-pages` writes the texts; this skill decides where and how the links show. **With `frontend-agent`**: this skill specifies, `frontend-agent` writes the code. **With `ux-details-audit`**: it checks the built result.

## Optional input (if invoked from `design-agent`, `ux-designer` or `frontend-agent`)

If the surface mode, `DESIGN.md` (tokens, `taste:` dials), `PRODUCT.md` (voice) and the sitemap are passed in: start at Phase 2. Otherwise: run from Phase 1. Return the Phase 4 spec; the caller consolidates it.

## Workflow

### Phase 1 — Context (read, do not ask)

Read without asking a question (Lazy principle, ADR 0013):
- **Surface mode**: Persuade · Operate · Read · Experience (section "Surface taxonomy" of `CLAUDE.md`). A site with several modes has one footer per mode (landing ≠ application).
- **`DESIGN.md`**: palette, fonts, radii, spacing, icon library, `taste:` dials. **`PRODUCT.md`**: audience, brand voice. If they are missing, say so and start from the tokens in the code (`Grep` for `:root`, `tailwind.config`).
- **Real sitemap**: routes, sections, existing legal pages, social networks, contact, states (status, version).
- Read `~/.claude/skills/modern-web-guidance/SKILL.md` before you write HTML or CSS.

Ask the user one question only (`AskUserQuestion`), and only if nothing else settles it: **the action the site wants the visitor to take at the bottom of the page**.

### Phase 2 — Choose the archetype

| Surface | Archetype | Content | Avoid |
|---|---|---|---|
| **Persuade** | Conclusion | Repeat of the main action (final CTA), brand block (name + promise in one sentence), 2 to 4 link groups taken from the sitemap, contact, useful social links, legal strip | Columns filled to make numbers, newsletter without a promise |
| **Operate** | Compact | One or two lines: help and shortcuts (`?`), status or version, legal links. In an application shell, the legal links go at the bottom of the sidebar or in settings (sidebar: 7 root entries maximum, ADR 0037) | Social networks, newsletter, large brand block |
| **Read** | Colophon | Sections and archives, about, subscription or feed, licence and rights, legal strip; typography and measure of the body text | E-commerce style link grid |
| **Experience** | Universe | Product mood (illustration, tone, microcopy), essential links, legal strip | Corporate footer pasted on a game or discovery universe |

### Phase 3 — Compose, in harmony with the site

1. **Project tokens, never a default grey.** Background taken from the palette (inverted surface or tinted `surface-2`). No generic `#f5f5f5` or `#111`. Same fonts, radii and spacing rhythm as the rest.
2. **Content derived from the sitemap.** One link group per real section of the site (2 to 4 groups), each with a title. No dead link, no placeholder text. The number of columns follows the number of groups, not the grid.
3. **Product voice.** The microcopy follows `PRODUCT.md`. "All rights reserved" alone says nothing: a brand sentence or a useful fact (address, hours, status) replaces it.
4. **One signature element tied to the content** (Persuade and Experience, optional elsewhere): the current season for a recipe site, the service status for a SaaS, the next date for an association. It anchors the footer in this precise site.
5. **Typographic hierarchy**: group titles as labels (small caps or weight), links in body text −1 step, legal strip smaller but readable. Contrast ≥ 4.5:1 everywhere, legal text included.
6. **Separation and breathing room**: the footer stands out through a change of surface and a vertical space of at least twice the space between sections, not through a 1 px line.
7. **Legal strip integrated in the design**: links to the privacy policy, the legal notice, the terms if they exist, and "Cookie management" (`legal-pages`). Same typographic quality as the rest, not a block stuck on afterwards. For a project with accounts, the link to "My data" appears here (section "Mandatory baseline" of `CLAUDE.md`).
8. **`taste:` dials**: high `variance` → asymmetric composition, large brand typography; low → regular grid. `motion`: discreet link hover, never a continuous animation, `prefers-reduced-motion` respected. `density` sets the spacing.
9. **Icons from the project family** (`icon-design`, Lucide as fallback); social links with an explicit `aria-label` (not a logo alone).
10. **Mobile at 390 px**: order action → navigation → legal; groups as accordions or a stacked list; touch targets ≥ 44 px; no text against the edge.
11. **Semantics**: one page `<footer>` element, one `<nav aria-label>` per link group, tab order = visual order.

### Phase 4 — Deliverable

Short spec, in the wireframe format of `ux-designer`:

```markdown
## Footer — [Project] ([surface mode], archetype [name])
- Surface and tokens: [background, text, accent, fonts]
- Desktop zones (1440): [brand block | link groups | action zone | legal strip]
- Mobile zones (390): [order and fold]
- Signature element: [which, or "none, because …"]
- Microcopy: [sentences, in the voice of PRODUCT.md]
- Legal links: [list, state of the pages]
- Accessibility points: [contrasts, targets, landmarks]
```

If the caller is `frontend-agent`, or if a rendering exists: write the component with the project tokens, then run Phase 5.

### Phase 5 — Verify

- **Anti-generic check**: the footer fails if it shows one of these signs — copyright alone on a grey strip; link columns without titles or hierarchy; greyed logo unrelated to the palette; background unrelated to the tokens; light grey text; newsletter or social links on an Operate tool; placeholder links or texts.
- When a rendering exists: call the Skill tool with `ux-details-audit` on the page bottom at 390 and 1440 px. **⚠️ Fallback**: if unavailable → display `⚠️ ux-details-audit unavailable — manual review of the footer at 390 and 1440 px`.
- Accessibility: call the Skill tool with `accessibility-lead` if the footer adds an interactive component (accordion, form). **⚠️ Fallback**: if unavailable → display `⚠️ accessibility-lead unavailable — manual WCAG 2.1 AA check required`.

## Skip memory

Footer specs are project deliverables, not memories: write nothing to `~/.claude/memory/`.
