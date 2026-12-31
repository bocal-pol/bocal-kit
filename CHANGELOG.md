# Changelog

All notable changes to `bocal-kit`. Format
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), versioning
[SemVer](https://semver.org/).

**Versioning applies to the repository, not to each skill.** A `version:` field across hundreds of
frontmatters would be that many values to maintain by hand for information `git log` already
provides. To check if your environment is behind:

```bash
git -C ~/.claude fetch && git -C ~/.claude status
```

What counts as a **breaking** change (major): a `team-dev` mode removed or renamed, a skill removed
or merged, an agent renamed, a frontmatter convention that invalidates existing files. A skill can
be added or enriched without being a breaking change.

## [Unreleased]

### Added

- **`logo-design` skill.** Professional logo design in 7 phases (discovery → brief, research &
  strategy, 8-12 one-sentence concepts narrowed to 3, black-first SVG construction, test-and-refine
  loop, mandatory checkpoint before the full kit, full kit). Method adapted from
  `kaankiziltug/logo-design-skill` (MIT, fork `bocal-pol/logo-design-skill`, pinned commit
  `9e92d677c1c4b971c13f492d62d81a3de7d27442`, `INSTALL.md` § 4l): Python scripts for SVG audit, test
  sheet, presentation board and export run from the clone; library of 1400+ real brand logos,
  study only, never reused. Wired in fast track, with no interactive checkpoint when no human is
  available (flagged as not validated) in `project-bootstrap-agent` (Phase 3b, conditional on no
  existing logo), `design-agent` (Phase 4d, before the palette tokens) and `team-dev`
  (`--socle`/`--iris`/`--auto`/`--full`).
- **`ui-motion`: additional tactile pattern catalog.** Seven patterns not already covered by the
  clone's `RECIPES.md` (scrambling text, SVG draw-on-mount, physical-depth button, detent knob,
  magnetic drop zone, pointer/scroll-reactive gradient, resizing button), each built with the
  skill's existing tables (tool, properties, curve, duration), never with reused code. Named
  inspiration: dqnamo.com/lab (commercial studio, no license granted — no code vendored from it).
- **`hero-conversion` skill.** Audits and rewrites a hero (headline, button, proof, image) against
  the 5-second test, for any landing page or surface with an entry hero. Non-negotiable honesty
  rules (no invented social proof, never a percentage of extra sales promised). Wired into
  `design-agent` (Phase 4b-0, after `scroll-pages`/`golden-layout`), `frontend-agent` (before the
  hero ships), `taste` and `team-dev` (`--iris`/`--frontend`/`--auto`/`--full` step B3). Method
  adapted from a community skill supplied by the user.
- **ADR 0086 "Direct manipulation" + cross-project rule.** Three new patterns required where
  applicable: autosave by default for non-critical data (no "Save" button, SaveMe criticality
  decides), mandatory skeleton (never a generic spinner) for any content with a known shape, and
  spreadsheet-style inline editing in data tables. Tightens the Loading-state line of ADR 0003 and
  `frontend-agent`; new "Direct manipulation" section in `PRODUCT-RULES.md` and a new row in its
  Product rules table.
- **"Baseline technical SEO" cross-project rule, `seo-geo` skill extended.** Favicon, per-page title and meta description (never generic), `alt` on images that carry meaning, real canonical, 301 redirects added to `seo-geo` (sections 3.6-3.6e) and its report table. New CLAUDE.md section with an eight-point definition of "done", unless the artifact is declared `backend`.
- **Caveman voice merged into `i-have-adhd` (rules 11-14), active by default in every session.** Method adapted from `bocal-pol/caveman` (Apache-2.0 fork of `JuliusBrussee/caveman`): short one-idea sentences (ASD-STE100), nothing essential drops, verbatim payload, no theater. New CLAUDE.md "Response style" section: the mode is no longer opt-in via `/i-have-adhd` alone, it applies by default to every session of every project. Neither the `@caveman-ai/cli` CLI nor its local proxy is installed.
- **TokenEconomizer plugin (fork `bocal-pol/TokenEconomizer`, MIT) installed by the scripts (`install.ps1`/`install.sh` phase 4k, `INSTALL.md` §4k).** Pinned clone in `~/.claude/vendor/TokenEconomizer`, installed via `claude plugin marketplace add`/`claude plugin install`. Acts automatically on every session of every project once active, no CLAUDE.md wiring: micro-skills, pruning of unused tools, an anti-loop guard. Model calls go through the current Claude session, no separate API key.
- **`game-dev` skill (dedicated game-dev entry point) + 8 engine-agnostic third-party library skills.** `game-dev`: a thin front door, equivalent to `/team-dev --game-dev` without a detour through the root, dispatching directly to `game-dev-agent`/`game-dev-router`. Eight new skills (`jolt-physics`, `effekseer`, `recast-navigation`, `material-maker`, `ozz-animation`, `meshoptimizer`, `fastnoiselite`, `bgfx-rendering`), each with its own use case, per-engine integration and license, wired into `game-dev-router` (new additive category, section 3f) and `game-dev-agent` (third granularity level). Original content, not an adaptation of a third-party repository.
- **Final visual polish pass, `technical-artist` (Phase 3bis) + `game-dev-agent` (3f).** Twelve rendering techniques (procedural noise, normal mapping, roughness map, ambient occlusion, soft directional shadow, subsurface scattering, planar reflection, water caustics, fresnel rim light, volumetric fog, emissive bloom, ACES filmic tone mapping), each with its Godot/Unity/Unreal/Three.js entry point, to close the "free vs AAA" visual gap at the end of development — never at the very start of a project.
- **`bla` skill.** Hardens, at the end of a project, the build artifacts of a proprietary project (Electron app, native binary, APK, WASM) against automated reverse engineering and copying, via the npm CLI `bla-agents` (pinned version, `npx -y`). Dry-run first, explicit consent before any promotion onto the real build output, never onto source code, test-suite check after promotion. Out of scope for a pure backend or an open-source project. Called standalone or at the end of `team-dev --full` (Phase D6.5, before `ship-chain`).
- **`evidence-trail` skill.** Investigation by evidence of shipped software (executable, APK, Electron app, network capture) with five working-memory files (brief, plan, hypotheses, findings, handoff). Each claim cites evidence and is classed observed, derived or inferred. Absence is not proof. Method adapted from `storytold/craft-anything` (MIT OR Apache-2.0). The Rust engine and its MCP server are not installed. Called by `team-dev` and the security agent, and pointed to from `investigate`.
- **`ui-motion` and `fix-layout-shift` skills.** `ui-motion` first decides if an element must animate (never above 100 times a day or on a keyboard action), then sets properties, curve, duration or spring, interruption and reduced motion. It also reviews existing motion (six ways), choreographs and sets gestures. `fix-layout-shift` measures shifts on a throttled network at two widths, traces the cause and proves the fix with a before and after. Method adapted from `emilkowalski/skills` (MIT). Recipes and catalogs are in a pinned local clone outside the repository (INSTALL.md section 4j). Called by `design-agent`, `ux-designer`, `frontend-agent`, `mobile-agent`, `taste`, `team-dev`, `ux-details-audit` and `perf-tester`.
- **`apple-design` skill.** Reviews, improves and builds interfaces against the Human Interface Guidelines: five lenses, severity with page citation, specialized modes, web build mode. Method adapted from `apple-design-skill` (MIT). The text of the Apple pages is not free: it stays in a pinned local clone outside the repository (INSTALL.md section 4i). Written arbitration with `golden-palette`, `golden-layout` and `icon-design`. Called by `design-agent`, `ux-designer`, `frontend-agent`, `mobile-agent`, `taste` and `team-dev`.
- **`golden-layout` skill.** Page proportions follow φ and Fibonacci: spacing, radius and gutters in Fibonacci terms, type in ratio √φ, line height φ, containers 610 / 987 / 1597 px, columns 8 / 5 / 3, 61.8 / 38.2 split, section heights 61.8 / 100 / 161.8 svh, and for a landing page the golden spiral that places the media and the CTA (at the eye). Dependency-free Node script, SVG check overlay, `check` command to measure a ratio. Called by `design-agent`, `ux-designer`, `design-system`, `taste`, `frontend-agent`, `scroll-pages` and `team-dev`.
- **`antialgorithm`, `scroll-pages` and `short-video-studio` skills, called from `team-dev`.** `antialgorithm` stops the average first choice on open creative decisions (Node scripts, history kept outside the repository). `scroll-pages` designs and checks scroll pages for Persuade and Experience surfaces (eight patterns, capture script with checkpoints on desktop and phone). `short-video-studio` runs a short vertical video from script to review. Called by `design-agent` (4b-0, 4i), `frontend-agent`, `game-dev-agent` (3b-bis), `public-communications-agent` and `team-dev`. The validator checks the wiring.
- **`golden-palette` skill.** Derives the whole palette of a layout from one primary color with the golden ratio: secondary and accent at the golden angle (137.5°) in OKLCH, neutrals on a φ-ratio scale, hover/active states, statuses, light and dark themes, 61.8 / 23.6 / 14.6 split. A Node script with no dependency (`scripts/golden-palette.mjs`; Markdown, CSS, Tailwind and JSON output) moves the lightness, never the hue, to reach WCAG AA. Called by `design-system`, `design-dna`, `taste`, `design-agent` (4d) and `team-dev`.
- **`icon-design` skill.** Draws and checks the project's own icon family (adapted from Jaksenc/icon-design, MIT): nine references, check tool and evaluations in Node, examples and gallery. Called while the design is built (`design-agent` 4d, `ux-designer`, `design-system`, `frontend-agent`, `team-dev`). ADR 0084: the own family is the reference, Lucide a fallback; migration plan for `shared/animated-icons`.
- **Mandatory authentication (ADR 0085).** Seven requirements for every project with accounts: confirmed email, leaked-password check (k-anonymity), 12 characters with composition, CAPTCHA at sign-up, automatic sign-out (30 minutes idle, 12 hours), API keys restricted to the domain, fraud detection.
- **`footer-design` skill.** Designs a polished footer that fits the site: archetype derived from the surface mode (Persuade, Operate, Read, Experience), content taken from the real sitemap, project tokens and voice, integrated legal strip, rendering at 390 px. Called by `ux-designer` (zone 5), `taste`, `design-agent` (4h-4), `frontend-agent` and `team-dev`; checked by `ux-details-audit`.
- `submodule-ci` skill: CI rules for monorepos made of git submodules (bump only changed gitlinks, module tests in the module repository, narrow `paths:` filters). Applies only when `.gitmodules` exists.
- **`archify` and `code-cycles` skills, `team-dev --cycles` mode (ADR 0082).** They find the central nodes and
  the loops (dependency cycles) of the code. `archify` wraps the archify package (Apache-2.0, fork
  `bocal-pol/archify`). Phase 4g of `install.ps1` / `install.sh` clones it at a **pinned commit** into
  `~/.claude/vendor`. The network is off and consent applies (`cli:archify`). It analyzes TypeScript and makes
  HTML diagrams. `code-cycles` covers PHP and C#, which archify does not analyze. It is a dependency-free Node
  script (Tarjan, fan-in/fan-out, Laravel and .NET layer rules, Filament/Eloquent/EF convention loops kept
  apart, baseline) with a SARIF output that archify can import. Wired into `--audit` (Phase A.5, `RISK_MAP`),
  `--full` (B5.5 baseline, C3.5 "no new cycle"), and `architecture-agent` (Phase 2b, real map of the code).

## [1.6.0] - 2026-12-02

All that shipped after 1.5.0: three new safeguards (payments, local checks before push, modern web), a Git
workflow where GitHub carries only `develop` and `main`, and several skills. No breaking change: no
`team-dev` mode, skill, or agent is removed or renamed.

### Added

- **`modern-web-guidance` skill and `team-dev --modern-web` mode (ADR 0080).** The skill reads the up-to-date web
  guides of Google Chrome (about 215 guides: HTML, CSS, client-side JS, accessibility, forms, performance, security)
  **before** you write web code. It replaces obsolete patterns and avoids a dependency that the platform replaces.
  It wraps the official `modern-web-guidance` CLI (Apache-2.0). The CLI version is **pinned** (`1.0.3`, never
  `@latest`). **Google telemetry is always off** (`DISABLE_TELEMETRY=1`). Search queries stay generic. The skill
  asks for consent before the first call (key `cli:modern-web-guidance`). Node 22+ is a prerequisite, checked by
  `install.ps1` and `install.sh` (phase 4d, `INSTALL.md` §4d). No guide is copied into the repository. Wired into
  `frontend-agent`, `react-developer`, `angular-developer`, `ux-designer`, `web-vanilla`, and `team-dev` (Phase 0d).
  `team-dev --modern-web` runs `legacy-scan` in read-only mode and reports before any change. The guide is data:
  the project rules (Lucide, cookies, WCAG AA) win. The line `Browser Support:` is added to `DESIGN.md`. Credit in
  `CREDITS.md`.
- **`payments` skill and "Payments" rule (ADR 0078).** Five safeguards for each development that collects money: real server-side confirmation, idempotency (keys and webhook deduplication), subscriptions synchronized with rights (paid access removed after a failed payment), Stripe Radar, card-testing protection. Ask for the provider; never assume it. Wired into `backend-agent`, `frontend-agent`, `mobile-agent`, `integration-agent`, `laravel-developer`, `dotnet-developer`, `react-developer`, `angular-developer`.
- **"Green local checks before push and PR" lock.** `pr-gate.sh` runs the checks of the repository
  (`.claude/pr-checks.json`, otherwise auto-detection) and writes a stamp tied to the SHA of `HEAD`. Section 4 of
  `pre-tool-use.sh` refuses each `git push` and each PR creation without this stamp. No environment variable lifts
  the refusal, and the hook refuses a forged stamp. The regression test is `tests/test-pr-gate.sh`.
- **`install.sh`**: installation for Linux and macOS (same phases as `install.ps1`, native Codex, no WSL).
- **`slop-score` skill: AI-slop score out of 100 for a frontend.** It is read-only. It checks 17 patterns with fixed points, and each pattern needs a file and line as proof. It names the dominant slop flavor and has a before/after mode. `design-agent` (Anti-AI Audit mode) calls it in Phase A2 and A4. `impeccable` lists seven more slop indicators and points to it. Scoring table derived from gabrielle-pch/reslop (MIT).
- **`ship-chain` skill** and `team-dev --ship` mode: chained delivery (local check, commit, `develop` PR, merge, `main` PR, then
  both mirrors with translation, RENAME-MAP and `noreply` identity, then branch cleanup). A stop point before each merge; no
  merge to `main` without an explicit request. Wired at the end of `team-dev` (D7, Phase 0c).
- **`sync-claude-home` skill**: reconciles `~/.claude` and the working clone through a branch and a PR, with proof by equal `HEAD`.
- **`friction-nudge.sh` hook** (`UserPromptSubmit`): reminds the model to call `friction-retro` when a message corrects the approach.
- **`goodnight`: short call** (`/goodnight b 2h local --plan PLAN.md`) and prompt template `scripts/night-prompt.template.md`.
- **`team-dev`: `upfront-alignment` becomes an entry gate** (Phase 0d) for modes that create or transform product. In `--full`, B1
  now calls the `upfront-alignment` skill (the row pointed to `sprint-agent`, which plans a sprint and does not align); planning
  becomes B1.5. `ship-chain` is D7 of `--full`.
- **`frontend-agent` and `ux-designer`**: look at the rendering (Playwright captures at 1440 and 390 px) before declaring a screen
  done; animation budget (one highlight animation per screen).
- **`skill-gap-analyzer` skill**: analyze the transcripts of all projects over a period and propose skills to create or to
  change, with masked evidence and SKILL.md drafts. A script (`scripts/extract.mjs`, Node, no dependency) counts repeated
  prompts, corrections, tool sequences and skill usage. The report goes to Notion as a private draft (fallback:
  `.claude/tmp/`). The `notion` MCP server is added to `install.ps1`. Not the same as `friction-retro`, which covers one session only.
- **13 `instagram-*` skills** (`instagram-reel`, `-viral`, `-caption`, `-carousel`, `-story`, `-profile`, `-plan`, `-humanizer`, `-comment`, `-reply`, `-dm`, `-repurpose`, `-audit`), from instagram-agent-skill by Jake Schincariol (MIT; licence kept in `docs/third-party/`, credit in `CREDITS.md`). Six Python scripts (standard library only, no network): hook scoring, beat sheet, caption lint, humanizer, detection panel, swipe file. Nothing is posted by these skills. The `yt-dlp` commands of the research skill are removed. The French adaptation exists only in the private source repository.
- **`ux-details-audit` skill**: hunt for small UX defects on the real rendering. A script (`scripts/ux-details.js`) measures the DOM with Playwright at 1440 and 390 px (edges, touch targets, orphans, split units, cut icons, emoji icons, overflows, fields without a label). Each candidate is then judged on a screenshot and ranked. Wired into `design-agent` (step 4h-3) and into Phase 10 of `ux-designer`. Method inspired by Stageshow (benjitaylor/skills, MIT), credited in `CREDITS.md`.
- Delegation to Codex (OpenAI, installed in WSL: under native Windows its sandbox blocks reads and
  writes, observed). Skills: `codex-bridge` (bridge, consent before each send, fallback to Claude when
  the quota is exhausted with a re-check at the next use, isolated worktree), `codex-delegate` (small
  bug, broken test, boilerplate tests), `codex-review` (review → report → fix by Claude; modes report,
  second-opinion, docs), `codex-explore` (read-only) and `transfer` (hand over when Claude reaches
  its limit). Mode `/team-dev --codex` (alias `-cdx`). Option `goodnight --handoff-codex` (Codex
  continues the plan when the quota stops Claude). The ChatGPT login, a step the installation cannot
  do, is explained in full by the skill and in `INSTALL.md` (section 4c). The official plugin is not
  used: it starts the Windows Codex.
- Rule "MCP and plugin consent": a component (MCP or plugin) that a skill requires but that is absent
  is always offered for installation, unless a refusal is already recorded. Every component a skill
  uses must appear in `install.ps1` and `INSTALL.md`.
- ADR 0077 and the "Business model and access rights" rule: token bucket quota (X tokens, one token
  returned every Y/X) instead of a fixed window, free / freemium / paid levels per application, an
  administration backend whose location is asked from the user. Seventh axis of upfront alignment;
  `sales-offers-agent` and `laravel-api` updated.
- `sales-offers-agent`: eleven sales policies (value before price, three tiers at most, tax-inclusive
  prices, no dark patterns, reminder before renewal, honest retention, remembered refusal).
- `structure-humanizer` skill (source name `human`): rewrites the structure of a text so that it no
  longer shows AI authorship, based on the StoryScope study. It treats the stated moral, emotion played
  by the body, a story that is too straight, vague allusions, filler settings, entrance portraits and the
  ignored reader. Seven checks, one or two interventions per text. It complements `no-ai-slop`, which
  treats the surface.

### Changed

- **Git workflow: GitHub carries only `develop` and `main` (ADR 0079, replaces the branches/PR part of 0020).** The work is integrated locally into `develop`, which is pushed from `develop` after a green `pr-gate.sh`. One single `develop` → `main` PR for each batch, opened only if the tests are green locally. Work branches stay local. `pre-tool-use.sh` now refuses a push of any other branch, a push of `develop` from another branch, and a PR opened outside `develop`. `settings.json` no longer denies `git push origin develop`. Updated: `CLAUDE.md`, `CONTRIBUTING.md` (the fork workflow for outside contributors is unchanged), `git-workflow` (the `pre-commit` hook is limited to `main`; the GitHub protection of `develop` has no mandatory PR), `ship-chain`, `sync-claude-home`, `worktree-agents`, `fix-until-green`. Reason: one CI run for each batch instead of three or four for each work item.
- **`imagine`: Gemini prompt by default.** The skill now writes a prompt ready to paste into Gemini and generates nothing. HF generation and other targets (Midjourney, Flux, SDXL) need an explicit request.
- **`threat-intelligence`: scheduled mode.** A new mode for an agent that runs alone at each run: fixed window when no state exists, short report sorted by priority, no backlog write, no question to the user.
- **Git workflow (`CLAUDE.md`): batched local validation before push.** Run every check locally before the first
  push (full matrix for a visual change: app × theme × width × screen). Use one branch and one pull request for
  each work item. Bump a submodule pointer one time, at the end of the batch. Read the annotation of a CI job
  that does not start.
- **`ux-designer`: creative layout inspiration phase.** New Phase 3b draws on Vanta.js, ShaderGradient, anime.js,
  Lenis, Atropos, curtains.js, OGL and particles.js for Persuade and Experience surfaces, with guardrails (contrast,
  static fallback, performance budget, palette not taken from a preset). Phase 1 asks for the surface mode when
  `DESIGN.md` does not give it.
- **Icons: Lucide replaces Solar** (root rules, `frontend-agent`, `backend-agent`, ADR 0007 revised). `solar-icon-set`
  is under GPL-3.0, and the animated icons copied its drawings. Lucide is under ISC. In React, the animated icons
  come from the shared icon module under the name `<LucideName>Icon` (141 Animate UI versions, 81 generated). Outside
  React, the Lucide icon stays static.

### Fixed

- `INSTALL.md`: `context7` and `sequential-thinking` are registered at user scope (`--scope user`).
  Without it, they only exist for the folder where the command ran, and are missing in other projects.
- **`pre-tool-use.sh`, section 2**: the protected-branch and force-push patterns no longer cross `;`, `&&`, and `|`.
  A `git push origin --delete x && git pull origin develop` is no longer taken for a push to `develop` (false
  positive of 2026-11-30, covered by `tests/test-pr-gate.sh`).
- **`areopage` and `gauntlet-council`**: their subagents run with the `opus` model.

## [1.5.0] - 2026-11-18

### Added

- `adversarial-tester` skill: an adversarial tester that plays the clumsiest, weirdest and most inventive
  user (absurd data, silly gestures, skipped steps, bypassed rules, diverted uses). Code review to find
  the fragile assumptions, then an attack on the running application, **on a test environment only**:
  `target-guard.mjs` refuses production, undesignated public domains and `prod`/`live`/`www` names, and
  reads a `.env` without ever printing a value (self-test of 27 cases). Every defect is proven, gets a
  regression test, then the fix loop runs until green, with a replay of the whole campaign. Playwright
  MCP is the main tool (table mapping attack families to tools), with the MCP consent rule. Linked to the
  test agent of `team-dev`: `qa-lead-agent` offers it in Phase 1, runs it in Phase 9b, then loops in Phase
  9c; `/team-dev --qa-lead --adversarial [target]` plays only the adversarial campaign.
- `fix-until-green` skill: single source of the "fix until green" loop for all tests — baseline, failures
  grouped by cause, diagnosis through `debug`, product fix, re-run of the **whole** suite, one commit per
  fix. Explicit limits (3 attempts per cause, 10 iterations, stagnation, regression undone) and an honest
  "not green" report when they are reached. Integrity guard `integrity.mjs` (self-test of 13 cases):
  blocks deleted tests, `skip`/`xfail`/`.only`, a lower test count, `|| true`, `passWithNoTests` and other
  runner weakenings; flags changed or removed assertions for justification. Scripts are launched through
  `bash` wrappers because `node ~/...` is not expanded by `cmd.exe` nor by the PowerShell tool.

### Changed

- Main instruction file: new section "Definition of "done" for tests — loop until green". Any test run by
  an agent or a skill triggers `fix-until-green` on failure; a red test reported as a finished deliverable
  is an unfinished task.
- `qa-automation` (Phase 4b), `perf-tester` (loop on unmet thresholds) and `qa-lead-agent` (Phases 9b
  adversarial tests and 9c loop; "green / not green" verdict in the report) call the loop instead of just
  reporting failures.

## [1.4.0] - 2026-11-18

### Added

- `goodnight` — mode B, headless supervisor (`goodnight.sh supervise`): starts
  `claude -p --output-format stream-json`, reads the events live and kills the process on a
  `rate_limit_event` with `allowed_warning`/`rejected`, `utilization` above the threshold, usage
  beyond the included quota (`isUsingOverage`), `api_retry` for a rate limit, a weighted-token
  budget exceeded or the deadline. The only mode usable on a Team plan, where the statusLine
  `rate_limits` field (reserved for Pro/Max/Ultra) does not exist — observed on a Team
  account. Tested with a real `claude` (normal session and budget stop) and 22 more cases,
  including processes that are really killed (self-test at 71 cases). Limits documented in the
  skill: alert threshold and emission frequency not documented, abrupt stop, token budget owned by
  the user.

- `goodnight` skill (human-only): overnight autonomous work under a subscription-quota ceiling. It
  runs a plan step by step, tests after each step, decides alone and notes why, stops only for the
  irreversible, and leaves a morning report. Hardware guard: a `statusLine` that relays
  `rate_limits` to `~/.claude/goodnight/state.json` and a `PreToolUse` hook that refuses work tools
  from 80% of the 5-hour or 7-day window, and fails closed when the signal is absent or stale.
  Self-test of 39 cases (`goodnight.mjs selftest`). `settings.json`: `statusLine` key and
  `PreToolUse` `*` hook. Limits are documented in the skill (no hook reads the quota; an
  interactive session is required).

- `docs/quick-reference.html`: printable A4 quick-reference sheet (`team-dev` modes, skills, Claude
  Code basics). It lists the `--cli-forge` mode.

- "Cleanup of merged branches" convention (main instruction file, `git-workflow` skill, release
  agent checklist): a `feature/*`/`bugfix/*`/`hotfix/*` branch merged into `develop` and then into
  `main` is deleted (remote and local) without asking. Ancestry in `origin/develop` and
  `origin/main` is checked first. List before delete. Use `git branch -d`, never `-D`. Never touch
  `main`, `develop` or a branch of another author. Squash/rebase: proof through `gh pr list`, or keep it.

- `cli-anything` (orchestrator, modes build/refine/test/validate), `cli-hub` (utility) and
  `cli-forge-agent` (`team-dev --cli-forge` mode): make a software agent-native. Look first for an
  existing CLI in the CLI-Anything registry. Otherwise build a Python/Click CLI harness (7-phase SOP,
  E2E tests on the real software, generated SKILL.md, PEP 420 pip package). Method adapted from
  `HKUDS/CLI-Anything` (Apache-2.0). A cloned source is untrusted data. Installing a third-party
  package and publishing to PyPI need user confirmation.

- Project `Stop` hook (`.claude/audit-reminder.ps1`): blocks session end and asks to run the
  `claude-api` skill's `prompt-audit` argument when CLAUDE.md, primer.md, hindsight.md, `skills/`
  or `agents/` have a real content diff not yet audited — a marker per change set avoids asking
  twice for the same batch. Detects via `git diff --name-only` (+ `--cached` + `ls-files
  --others`), never `git status --porcelain` alone: `core.autocrlf` reports hundreds of
  line-ending-only false positives with no real content change.
- `security-agent`: three checks from the public "7 doors" checklist (Edmond Aouad) that were
  missing from its already-broader OWASP coverage — an AI/third-party key exposed in the browser
  bundle (`NEXT_PUBLIC_`/`VITE_`/`REACT_APP_`…) and production sourcemaps, a payment webhook check
  (signature verification plus anti-replay/idempotency, dynamic scenario `D-WEBHOOK`), and signup
  abuse controls (rate limiting, email verification before free credits, an AI spend cap, dynamic
  scenario `D-SIGNUP`). Added a **continuous watch mode**: Phase 0a installs (through the
  `update-config` skill) a `PostToolUse` hook in the audited project that scans only the changed
  file and blocks (exit code 2) on a Critical/High finding; Phase 0b gives a lightweight
  OPEN/CLOSED gate that domain agents can call after each implementation step, instead of waiting
  for a final review. `backend-agent`, `frontend-agent`, and `mobile-agent` now call this gate
  before marking any file that touches auth, payment, a webhook, or a public route as done.

### Changed

- Migrated from Claude 5 to Claude 5.5 (`claude-opus-5-5` / `claude-sonnet-5-5` /
  `claude-haiku-5-5`) across 324 `model:` frontmatters (skills + agents), `CLAUDE.md`,
  `CONTRIBUTING.md`, `settings.json`, and the `ai-product-engineer` pricing example. Mirrors the
  same drift fixed upstream in `claude-config` (ADR 0016 revision) — new ADR 0016 revision entry
  added here too.

- `unlazy`: `NOT YET:` section in `GATES.md`, symmetric to `ABANDON:` — bounds over-completion
  (unrequested work an agent would do "to be thorough") the way `ABANDON:` bounds
  under-completion (an unproven gate explicitly waived). Step 6 (final report audit) now checks
  that nothing listed under `NOT YET:` happened along the way. Inspired by the "Not required
  yet" convention found in `bocal-pol/ai-hero` course material.
- `session-token-hardening`: prescriptive remediation for session cookies (HttpOnly, Secure,
  SameSite, `__Host-` prefix, ID regeneration after login/privilege elevation, CHIPS
  partitioning) and JWT (server-side algorithm allowlist against `alg:none` and RS256/HS256
  confusion, `kid`/`jku` validation) with corrected code examples for Laravel Sanctum,
  Express/`jsonwebtoken`, and .NET `Microsoft.IdentityModel.Tokens`. Coexists with
  `iam-engineer` (broad OAuth/RBAC detection) without replacing it. `security-agent` now
  invokes this skill in Phase 9c bis, alongside `iam-engineer` (Phase 9c).

### Fixed

- `goodnight` — three defects found by the first real trial of mode B (2-step plan, real `claude`,
  throwaway repository): (1) notes were written in `.claude/tmp/`, which is write-protected outside
  an interactive session — write refused, notes lost; replaced by `.goodnight/` inside the
  repository, ignored through `.git/info/exclude`; (2) the prompt made the model call
  `goodnight.sh status`, which belongs to mode A and was refused for lack of permission; mode B now
  says not to run it; (3) the doc claimed one `rate_limit_event` per request: a single event was
  observed over 17 turns, so the token budget is the only continuously measured bound — fixed,
  with the trial measurements (about 196,000 weighted tokens, an estimated $0.89, 141 s). Both
  requested commits were made, with no push.

- `CHANGELOG.md`: generic wording for the account on which the Team-plan limitation of `goodnight`
  was observed ("a Team account").

- `goodnight`: the skill commands (`status`, `activate`, `deactivate`, `selftest`) and the
  instruction given to the user used `node ~/.claude/...`, which `cmd.exe` and the PowerShell tool
  do not expand ("Cannot find module"). Added the `goodnight.sh` wrapper: the skill now calls
  `bash ~/.claude/skills/goodnight/scripts/goodnight.sh <command>`, and the guard accepts it as the
  close command. A `cmd.exe` command is documented in the skill. Self-test at 49 cases.

- `goodnight`: the `PreToolUse` hook and the `statusLine` called `node ~/.claude/...`. Under the
  Windows PowerShell tool `~` is not expanded: Node could not find the script and Claude Code
  treated the error as non-blocking, so the guard let every call through — seen in a real test with
  `claude -p`, invisible in the self-test. Replaced by `bash` wrappers (`guard.sh`, `statusline.sh`)
  that deny if Node cannot start. Self-test grew from 39 to 45 cases (G9); verified end to end: call
  refused at 95%, allowed at 5%.

## [1.3.0] - 2026-11-16

### Added

- `areopage`: decision panel skill.
- `dpo-toolkit`: real processing register and DPIA, wired into `project-bootstrap-agent` (Phase 6b)
  and `compliance-officer` (R-07/R-08 gaps); shared `.claude/country.md` jurisdiction convention
  (ADR 0076).

### Fixed

- `create-skill`: `tools` removed from the required skill frontmatter fields.
- `semgrep`: added a direct `docker run` fallback for stale compose mounts.
- Co-authorship guard in hooks scoped to actual commit/PR writes.

### Documentation

- `git-workflow`: documented the empty-repo bootstrap path.
- `laravel-developer`: documented Filament Wizard cross-step pitfalls.
- `team-dev`: documented background sub-agent tool limitations.
- `worktree-agents`: documented a submodule monorepo incompatibility.
- `react-developer`: respects existing project folder conventions.
- `hindsight`: logged frozen PATH detection at session startup.

## [1.2.0] - 2026-11-12

### Changed

- `backend-agent`, `frontend-agent`, `mobile-agent`, `infrastructure-agent`: isolated in git
  worktrees to avoid collisions when dispatched in parallel.

## [1.1.0] - 2026-11-10

### Added

- `skillspector`: security scanner for third-party skills, agents, and MCP servers.
- `impeccable`: non-waivable floor rules ported from hallmark.
- `stack-diagram`: architecture diagram skill using real technology logos.
- `animate-lemo`: coded short-film skill (Lemo-Opuscar format).
- ASD-STE100 (Simplified Technical English) convention documented for English technical writing.
- Web performance checklists added across the stack and infrastructure skills.
- Anthropic prompt library wording discipline added to `team-dev` and `upfront-alignment`.

### Fixed

- `improve-skills`: now requires a skillspector scan and a fork PR after a fix.
- Protected-branch guard scoped to `origin` only (was tripping on unrelated remotes).

## [1.0.0] - 2026-11-06 - Initial public English release

### Added

- Initial public release: a full English translation, anonymization, and clear-function rename of
  a private personal Claude Code configuration.
- `LICENSE` (MIT), `CONTRIBUTING.md`, `SECURITY.md`, `CREDITS.md`.
- `PRODUCT-RULES.md` — the product rules referenced from `CLAUDE.md`.
- `RENAME-MAP.md` — the full mapping from the source repo's original names to this repo's clear
  English names, for anyone tracking the two in parallel.
- `ANONYMIZATION-NOTES.md` and `PORTING-NOTES.md` — the decisions made while anonymizing and
  porting content from the private source.

### Changed

- **Every agent and skill renamed** to a clear, functional English name — no persona or
  code-name identifiers. See `RENAME-MAP.md` for the full mapping.
- **Every document translated to English** — `CLAUDE.md`, `primer.md`, `hindsight.md`, `README.md`,
  `PRODUCT-RULES.md`, `CONTRIBUTING.md`, `SECURITY.md`, `CREDITS.md`, and every `docs/adr/` entry.
- **All identifying content removed or generalized** before publication — no email address, no
  institutional domain, no personal file path. See `ANONYMIZATION-NOTES.md`.

---

## History before the public fork

This repository's own version history starts at [1.0.0]. The source configuration (a private
repository with a longer history, 2026-06-11 to 2026-09-17) is not reproduced here version by
version — fake `0.x.0` releases would claim this repository existed before it did. This section
summarizes that period instead, in full.

The source repository's first commit (2026-06-11) held an initial Laravel code audit; its findings
were only turned into a firm rule much later (see `security-agent`'s "no raw Model in a response"
rule, below). A first structuring wave (2026-06-23) added named functional agents, a cross-session
memory system (`primer.md`, `hindsight.md`, a dated lessons file), and a first set of behavioral
guardrails against over-engineering.

Through July, a cross-stack DTO convention (`dto-architect`) took shape, then the project's
largest foundational wave landed (mid-July): a three-tier model policy (Haiku / Sonnet / Opus by
task type), three security permission modes (`safe` / `dev` / `audit`, `safe` by default), a global
Git workflow with mandatory local checks before any pull request, a required `SKILL.md` frontmatter
schema, and a session-hygiene policy (token budget, regular compaction).

August brought free hosted image/video generation (replacing a paid provider), a minimal-code
discipline for all code changes, a full IT-support skill set, a first security pass on the
security-auditor agent, and the project's major product-interaction patterns — each with its own
decision record: progressive self-customization for consumer apps, a non-modal pattern for
reversible-action feedback, named-item transparency before a cascading delete, a "never ask for
data you already have" rule, full keyboard-shortcut coverage, and an information-architecture rule
for navigation sidebars.

September added a security-audit cross-check between what a decision record claims and what the
code actually implements (closing a gap where documented controls had never been built), an
end-of-session retrospective skill, and a personal Product Owner for a project on idea-creation
theory. The final pre-publication wave (September 16-17) added mandatory direct re-verification of
any Critical/High finding a sub-agent reports before acting on it, a subagent/MCP usage discipline,
a tag to keep sensitive content out of cross-session memory, and the switch of `~/.claude` to a
git checkout rather than a manually synced copy — the change that made this public fork possible
in the first place.
