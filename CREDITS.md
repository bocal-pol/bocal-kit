# Credits — sources of inspiration

This ecosystem draws on several public repositories discovered, studied, and sometimes forked
([list of forks](https://github.com/bocal-pol?tab=repositories&type=fork)) before inspiring a skill
or convention in this repo. This page credits them explicitly, beyond the mentions already present
as comments in some `SKILL.md` files.

Only lists sources with an identifiable content link to a specific skill or rule in this repo — not
every fork on the GitHub account, some of which are unrelated (personal projects, isolated
experiments).

## Skills directly adapted or heavily inspired

| Source | Skill(s) in this repo | Nature of the link |
| --- | --- | --- |
| [Leonxlnx/unlazy](https://github.com/Leonxlnx/unlazy) | `unlazy` | Acceptance-gates discipline, adapted to this ecosystem's multi-agent context |
| [Jaksenc/icon-design](https://github.com/bocal-pol/icon-design) (MIT license, © 2026 Jaksen; fork `bocal-pol/icon-design`) | `icon-design` | Method for drawing icon families (references, evaluations, check tool). The tool and the evaluations are ported from Python to Node. The license text is kept in the skill folder |
| [Leonxlnx/taste-skill](https://github.com/bocal-pol/taste-skill) | `taste` | Generic anti-slop principle, reused and extended |
| [DietrichGebert/ponytail](https://github.com/bocal-pol/ponytail) | `minimal-code-discipline` | Minimal-code discipline, decision ladder |
| [gabrielle-pch/reslop](https://github.com/bocal-pol/reslop) (MIT licence) | `slop-score` | Scoring table of 17 AI-slop patterns and the list of slop flavors, kept for detection. The upstream skill that *makes* slop is not included |
| [unclebob/ub-mode](https://github.com/bocal-pol/ub-mode), `crapper`, `dryer`, `mutator` | `minimal-code-discipline`, `karpathy-guidelines` | Quality metrics (CRAP, duplication, mutation testing) referenced as target thresholds |
| [multica-ai/andrej-karpathy-skills](https://github.com/multica-ai/andrej-karpathy-skills) | `karpathy-guidelines` | Anti-over-engineering behavioral guardrails |
| [lucasmarkes/hairline](https://github.com/bocal-pol/hairline) | `hairline-create`, `hairline-adopt` | Interactive isometric figures, adapted into a generation skill |
| [helloianneo/ian-xiaohei-illustrations](https://github.com/helloianneo/ian-xiaohei-illustrations) | `editorial-sketch` | Editorial illustration style convention |
| [zanwei/design-dna](https://github.com/zanwei/design-dna) | `design-dna` | Persistent stylistic fingerprint concept |
| [Jakeschincariol/instagram-agent-skill](https://github.com/bocal-pol/instagram-agent-skill) (MIT licence, copy in `docs/third-party/instagram-agent-skill.LICENSE`) | the 13 `instagram-*` skills | Thirteen Instagram skills with their scripts and data. Content kept as upstream. Changes: names (`instagram-*`), Skill-tool wording, optional-input sections, verify notes on platform facts, removal of the `yt-dlp` commands and of one attributed quote. The French adaptation (hooks, lexicon and expressions written for French) exists only in the private source repository, because it is language-specific. |
| [benjitaylor/skills](https://github.com/bocal-pol/benjitaylor) (Stageshow skill, MIT licence) | `ux-details-audit` | Verification method: detectors that measure CSS boxes, then judgment on an image, fresh-eye review, "what you see / what you do" table. Detectors rewritten for real interfaces, no code reused |
| [GoogleChrome/modern-web-guidance](https://github.com/bocal-pol/modern-web-guidance) (Apache-2.0 license) | `modern-web-guidance` | The skill calls the official `modern-web-guidance` CLI (pinned npm package, telemetry off) to read the up-to-date web guides of the Chrome team. No guide and no code is copied into this repository. The workflow (search, read, verify, Baseline policy) comes from their skill and is adapted |
| [tt-a1i/archify](https://github.com/bocal-pol/archify) (Apache-2.0 license) | `archify`, `code-cycles` | The `archify` skill wraps the archify package. The install script clones it at a pinned commit into `~/.claude/vendor` (outside the repository, network checks off). No archify code is copied here. `code-cycles` is original code. It writes a SARIF file and a diagram that archify reads |
| [CloudAI-X/threejs-skills](https://github.com/bocal-pol/threejs-skills) | `threejs-3d` | Base of the Three.js skill |
| [cloudflare/security-audit-skill](https://github.com/bocal-pol/security-audit-skill) | `ai-agent-security`, `protocol-security` | Multi-phase audit methodology with verified findings |
| [public-apis/public-apis](https://github.com/bocal-pol/public-apis) | `api-finder` | Source catalog (maintained fork, static snapshot — see ADR 0066) |
| [pbakaus/impeccable](https://github.com/bocal-pol/impeccable) | `impeccable` integration (visual AI-slop detector), referenced in `CLAUDE.md` | UI quality detection hooks |
| [21st-dev/skill](https://github.com/bocal-pol/21st-dev) | `21st-ai`, `21st-cli-use`, `21st-design-sync`, `21st-registry`, `21st-ui-build`, `21st-ui-explore`, `21st-ui-review` | Component search/install CLI, skills built around it |
| [github/spec-kit](https://github.com/bocal-pol/spec-kit) | `sdd-specify`, `sdd-plan`, `sdd-tasks`, `sdd-converge` | Spec-Driven Development methodology adapted into skill phases |
| [usestrix/strix](https://github.com/bocal-pol/strix) | `strix` | AI pentest integrated as a complementary SAST scan |
| [cathrynlavery/diagram-design](https://github.com/bocal-pol/diagram-design) | `diagram-improve` | Editorial diagram types without Mermaid |
| [rebelytics/one-skill-to-rule-them-all](https://github.com/bocal-pol/one-skill-to-rule-them-all) | `friction-retro` | Continuous friction/pattern capture feeding memory |
| [naiersaidane/claude-mastery](https://github.com/bocal-pol/claude-mastery) | `upfront-alignment`, `illustre`, `investigue` | Claude Mastery training skills reused as a base for several guided-interview disciplines |
| [nextlevelbuilder/ui-ux-pro-max-skill](https://github.com/bocal-pol/ui-ux-pro-max-skill) | `ux-designer`, `design-system` | Cross-platform UI/UX design intelligence |
| [mattpocock/skills](https://github.com/bocal-pol/skills-pocock) | General `SKILL.md` structuring conventions | Style reference for writing skills |
| [nutlope/hallmark](https://github.com/bocal-pol/hallmark) | Floor rules added to `impeccable` | Non-waivable anti-AI-slop gates (targeted transitions, overflow-x clip, eyebrow/tracked-caps ban, capped container) |
| [mankidev/antialgorithm](https://github.com/bocal-pol/antialgorithm) | `antialgorithm` | Stops the average first choice on open creative decisions (MIT, mankidev). Scripts ported to Node |
| [scrolltide/ai-studio-skill](https://github.com/bocal-pol/ai-studio-skill) | `scroll-pages` | Scroll page method, house defaults, eight patterns and capture script (MIT parts only). The proprietary build library is not included |
| [Fahni/shorts-studio-skills](https://github.com/bocal-pol/shorts-studio-skills) | `short-video-studio` | Short vertical video method and `cartoon-3d-short` formulas (MIT, Fahni; after Mr omi). Engine cloned at a pinned commit outside the repository |
| [dickwu/apple-design-skill](https://github.com/bocal-pol/apple-design-skill) | `apple-design` | Review method with lenses, modes, reference values (MIT, © 2026 Peilin Wu). The Apple page text is excluded (non-free license): local clone outside the repository |
| [emilkowalski/skills](https://github.com/bocal-pol/skills-emilkowalski) | `ui-motion`, `fix-layout-shift` | Motion decision sequence, review rules, choreography, gestures and layout shift hunt (MIT, © 2026 Emil Kowalski). Recipes and catalogs in a local clone outside the repository |
| [storytold/craft-anything](https://github.com/storytold/craft-anything) | `evidence-trail` | Evidence-based investigation method and durable working memory (MIT OR Apache-2.0). Only the method is used. The engine and the MCP server are not included |
| [kaankiziltug/logo-design-skill](https://github.com/bocal-pol/logo-design-skill) (MIT license; fork `bocal-pol/logo-design-skill`, pinned commit `9e92d677c1c4b971c13f492d62d81a3de7d27442`) | `logo-design` | 7-phase logo design process (discovery, concepts, SVG construction, testing, full kit), principles and red flags taken over and kept in English; Python scripts run from the clone (`~/.claude/vendor/logo-design-skill`, outside the repository); library of 1400+ real brand logos: study only, never reused (the clone's `TRADEMARKS.md`) |
| [qybaihe/bla](https://github.com/qybaihe/bla) | `bla` | Anti-reverse-engineering hardening CLI `bla-agents` (MIT). Called through `npx`, pinned version; no vendored clone, the npm package is downloaded on call |

## Note on `public-apis`

The `api-finder` skill relies on a **frozen fork** of `public-apis/public-apis`
(see ADR 0066) rather than a live query — see that ADR for the design choice and its implication on
data freshness.

## How to add a new source

If a future skill or convention draws directly on a third-party repo: cite the source in the
relevant `SKILL.md` (comment or "Source" section) **and** add a line here.
