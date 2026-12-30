# Installation — new machine

Full procedure to deploy `~/.claude` on a new Windows machine.

> **⚡ Automatic installation**: the whole procedure below can be run in a single command via the
> [`install.ps1`](install.ps1) script:
>
> ```powershell
> powershell -ExecutionPolicy Bypass -File .\install.ps1
> ```
>
> The script also checks for and installs missing prerequisites (Node.js, Python, PHP, Docker
> Desktop, Git, Claude Code CLI). The Hugging Face MCP servers (image + video, free) are
> registered; OAuth authentication completes on first call (see §3). If `~/.claude` already exists
> without being the `bocal-kit` repo, add `-ForceClone` to back it up and then clone in its place.
>
> **Machine locked by GPO** (`MachinePolicy = AllSigned`): `-ExecutionPolicy Bypass` is ignored —
> run the script instead via:
>
> ```powershell
> powershell -NoProfile -Command "& ([scriptblock]::Create((Get-Content -Raw .\install.ps1)))"
> ```
>
> The sections below remain the reference for a manual, step-by-step installation.

---

## 1. Make `~/.claude` a git checkout of the repository

`~/.claude` **is** the repository: no more copy to sync by hand. Runtime files
(`.credentials.json`, `projects/`, `memory/`, `sessions/`, `settings.local.json`,
`skills/synced/`…) are covered by `.gitignore` and are never touched by git.

### Case A — `~/.claude` already exists (a machine in active use)

Do **not** move the folder: the OAuth token and history stay in place.

```bash
cd ~/.claude
git init
git remote add origin https://github.com/bocal-pol/bocal-kit.git
git fetch origin
git checkout -f -B main origin/main           # replaces versioned files, leaves the rest alone
git status --short                            # expected: empty
```

If `git status` lists untracked files, those are local additions: either commit them on a
`feature/*` branch, or add them to `.gitignore` if they're machine-specific.

### Case B — a fresh machine

```bash
git clone https://github.com/bocal-pol/bocal-kit ~/.claude
cd ~/.claude && git checkout main
```

Then launch `claude` once to create `.credentials.json` via authentication.

### Updating

```bash
cd ~/.claude && git pull
```

> **PATH prerequisite (Windows)**: `git` and `bash` must point to Git for Windows in the PowerShell
> PATH (`Get-Command git`, `Get-Command bash`). If `bash` resolves to
> `C:\Windows\system32\bash.exe` (WSL), hook-verification commands fail in PowerShell even though
> Claude Code — which uses Git Bash internally — works fine. Add `%LOCALAPPDATA%\Programs\Git\cmd`
> and `...\Git\bin` to the front of the user PATH.

---

## 2. MCP — required servers

### Context7 — up-to-date documentation

Provides live library documentation (React, Laravel, Angular…), instead of potentially stale
training data.

```bash
claude mcp add --scope user context7 -- npx -y @upstash/context7-mcp
```

### Sequential Thinking — structured reasoning

Enables multi-step reasoning for architecture decisions, complex debugging, and sprint planning.

```bash
claude mcp add --scope user sequential-thinking -- npx -y @modelcontextprotocol/server-sequential-thinking
```

> **`--scope user` is required**, as for the servers in the next section. Without it, `claude mcp add`
> registers the server for the current folder only. The server is then missing in all other projects.
> Check from a folder outside the repo: `cd ~ && claude mcp list`.

---

## 3. MCP — optional servers

### Hugging Face — image & video generation (free)

Used by the `imagine` (image), `animate` (video), `design-agent`,
`public-communications-agent`, `technical-artist`, `dev-advocate` skills/agents. Free (ZeroGPU
quotas). Two hosted HTTP servers, **browser OAuth** auth on first call.

**Step 1 — register the MCP servers**:

```bash
claude mcp add --transport http hf-image "https://huggingface.co/mcp?gradio=mcp-tools/Z-Image-Turbo" --scope user
claude mcp add --transport http hf-t2v   "https://huggingface.co/mcp?gradio=Lightricks/ltx-video-distilled" --scope user
```

**Step 2 — authenticate** (once, free HF account):

```bash
claude mcp login hf-image
claude mcp login hf-t2v
```

> No hardcoded key: auth goes through OAuth. An `HF_TOKEN` (hf.co/settings/mcp) raises the ZeroGPU
> quotas.
>
> **`--scope user` is required.** The `~/.claude/.mcp.json` file versioned in this repo is a
> *project*-scoped file: Claude Code only reads it when the current directory is `~/.claude`
> itself. Without `--scope user`, `imagine` and `animate` find no HF server in a real project.
> Verify with: `claude mcp list` should show `hf-image` and `hf-t2v` from any folder.

### Notion — report publishing (`skill-gap-analyzer` skill)

Hosted MCP server from Notion, browser **OAuth** authentication. No local install: a Notion account is enough.
The skill creates a private draft page with its report. Without Notion, it writes a local file.

**Step 1 — Register the server** (done by `install.ps1`):

```bash
claude mcp add --transport http notion https://mcp.notion.com/mcp --scope user
```

**Step 2 — Authenticate** (once): in Claude Code, run `/mcp`, pick `notion`, then `Authenticate`.

> What Notion receives: the report content only (short excerpts, secrets masked).
> Verify with: `cd ~ && claude mcp list` should show `notion`.

### Playwright — interactive E2E tests

Required by the `qa-automation` skill for real-time navigation and screenshots.

**Step 1 — install Chromium**:

```bash
npx playwright install chromium
```

**Step 2 — register the MCP server (user scope)**:

```bash
claude mcp add playwright npx @playwright/mcp@latest --scope user
```

---

## 4. Graphify — project mapping

Required by the `project-graph` skill (invoked automatically by `team-dev` in every session).
Generates a knowledge graph of the current project (god nodes, connections, HTML visualization).

**Prerequisite**: Python 3.8+ installed.

```bash
pip install graphifyy
python -m graphify install --platform claude
```

> The PyPI package is called `graphifyy` (double y) — the CLI command stays `graphify`.

---

## 4c. Codex — second opinion and task delegation (OpenAI)

Used by the skills `codex-delegate` (small bug, broken test), `codex-review` (review → inconsistency
report), `codex-explore` (read-only exploration), `transfer` (hand over when Claude reaches its
limit) and the mode `/team-dev --codex`. **Codex is optional.** Without it, Claude does the work
itself.

> ⚠️ **Privacy.** The code you give to Codex is sent to OpenAI. Each send asks for your consent. Do
> not use it on a repository that contains secrets or code that must not leave your machine.

### Why WSL

Under native Windows, the sandbox of Codex blocks reading and writing files (observed). Codex must
therefore run **inside WSL** (Ubuntu). These skills use neither the Windows Codex nor the official
plugin `codex@openai-codex`: the plugin always starts the Windows Codex.

### Installation

The script `install.ps1` is not yet ported into this repository (see `PENDING-WORK.md`). Install
Codex by hand, in Ubuntu:

```bash
npm install -g --prefix "$HOME/.local" @openai/codex
```

Prerequisites: WSL with Ubuntu (`wsl --install`), Node.js and npm inside Ubuntu.

### ⚠️ Login — the step people miss

**The installation is not enough: you must log in once, with a ChatGPT account** (the free plan is
enough, with limited quotas). A script cannot do it for you, because the login is interactive.

1. **Enable device code login in ChatGPT**: *Settings → Security* → allow the device code for Codex.
   **Without this setting, the login fails** with a red message.
2. Open Ubuntu: `wsl`.
3. Run: `~/.local/bin/codex login --device-auth`. A code appears.
4. Open the address shown **in your browser** and type the code **on the web page**, not in the
   terminal. The terminal must only wait. Click *Continue*.
5. Check: `~/.local/bin/codex login status` must show `Logged in using ChatGPT`.

Until this is done, the `codex-*` skills say so clearly and Claude works alone. Never copy the file
`~/.codex/auth.json` from Windows to WSL: log in inside WSL.

### Quota

If Codex reaches its limit, Claude takes the task back automatically and tries Codex again at the next
use. The state is in `~/.claude/codex/state.json` (local, ignored by git).

### Verify

```bash
bash ~/.claude/skills/codex-bridge/scripts/codex-bridge.sh check
```

Or `/team-dev --codex status`.

---

## 4d. modern-web-guidance — Up-to-date web guides (Google Chrome)

The `modern-web-guidance` skill uses it. `frontend-agent`, `react-developer`, `angular-developer`, `ux-designer`, and `team-dev` (modes `--frontend`, `--modern-web`) call that skill before they write HTML, CSS, or client-side JS. **It is optional**: without it, Claude writes with its own knowledge and says so.

**Nothing to install.** The skill runs `npx modern-web-guidance@1.0.3` on demand (pinned version, never `@latest`).

**Prerequisite**: Node.js **22 or later** (the rest of the installation needs Node 18+). Check with `node -v`. The script `install.ps1` (phase 4d) checks the version and changes nothing.

> ⚠️ **Privacy.** By default, the CLI sends statistics to Google (agent name, ids of the guides read, search queries). **The skill always sets `DISABLE_TELEMETRY=1`.** To turn it off for manual runs also: `setx DISABLE_TELEMETRY 1` (Windows) or `export DISABLE_TELEMETRY=1` in the shell profile. The npm package comes from the npm registry. Each project asks for your consent before the first call (the choice is kept in `.claude/mcp-choices.json`, key `cli:modern-web-guidance`).

---

## 4e. agent-desktop — Desktop application driving (Apache-2.0)

The `desktop-ui` skill uses it (explicit invocation). **It is optional**: without it, nothing changes. The CLI reads the accessibility tree of the OS (Windows UI Automation, macOS, Linux AT-SPI) and acts on native, Electron, and Chromium apps, with no screenshot. It complements Playwright (browsers).

```powershell
powershell -ExecutionPolicy Bypass -File .\install.ps1 -WithAgentDesktop
# or by hand, pinned version:
npm install -g --allow-scripts=agent-desktop agent-desktop@1.4.0
```

- **Pinned version 1.4.0**, never `@latest`. The native binary ships inside the npm package with its SHA-256 sums. The `postinstall` script checks them and links the executable (it downloads from GitHub only if the binary is missing). `--allow-scripts=agent-desktop` allows it for this one package.
- **Windows**: the binary is not signed. SmartScreen, the antivirus, or Smart App Control can block it. Check with `agent-desktop status` (permissions, supported surfaces).
- **Security**: the tool can click, type, read notifications, and close apps. Snapshots expose private content. The skill requires headless mode and the user's agreement for anything outside that frame.
- **MCP server** (`agent-desktop mcp`): **not enabled**. To enable it, get the user's agreement (MCP consent, `.claude/mcp-choices.json`).
- The upstream sub-skill `jev-desktop` is not used: it needs an external API key.

---

## 4f. SkillSpector — Security scanner for skills, agents, and MCP servers (Apache-2.0)

The `skillspector` skill (and `cerbere-agent`) use it before any import of a third-party skill, agent, or MCP server. It inspects the instruction text and the manifest. It never inspects application code. `install.ps1` (phase 4f) installs it with no option: the tool is local and needs no API key.

```powershell
winget install astral-sh.uv        # if uv is missing
uv tool install --python 3.12 git+https://github.com/bocal-pol/SkillSpector.git@bb991c5cf18655fd8c39b72e648f916aa4622534
```

- **Pinned version**: commit `bb991c5` of the `bocal-pol/SkillSpector` fork (a clone of `NVIDIA/skillspector`), never the moving branch. To update, change the commit in `install.ps1` and here, after you read the upstream diff.
- **Python 3.12 or later**: `uv` downloads it when needed. Without `uv`, see the troubleshooting section of `skills/skillspector/SKILL.md`.
- **`--no-llm` mode** (71 static patterns): no external request. The semantic analysis needs `SKILLSPECTOR_PROVIDER` and an API key, which this script does not set up.
- Check: `skillspector --help`. The choice stays in `.claude/mcp-choices.json`, key `cli:skillspector`.

## 4g. archify — Central nodes, loops, and diagrams from the code

The `archify` skill uses it (and the HTML rendering of the `code-cycles` diagrams). `team-dev` (`--cycles`,
`--audit`, `--full`) and `architecture-agent` call it. **Optional**: without it, `code-cycles` still
analyzes PHP and C# (Markdown report + Mermaid). Only the TypeScript analysis and the HTML rendering are
missing.

**Installation**: `install.ps1` / `install.sh` (phase 4g) make a partial clone of
[`bocal-pol/archify`](https://github.com/bocal-pol/archify) into `~/.claude/vendor/archify` (gitignored,
about 25 MB) at the pinned commit `fb0725dfe2e5d9d43155c09e78d1cc6f4ab2ac0f`. Then they run
`archify doctor`. You can run the script again without risk (idempotent). By hand:

```bash
git clone --filter=blob:none --sparse --no-checkout https://github.com/bocal-pol/archify ~/.claude/vendor/archify
git -C ~/.claude/vendor/archify sparse-checkout set archify
git -C ~/.claude/vendor/archify checkout -q fb0725dfe2e5d9d43155c09e78d1cc6f4ab2ac0f
ARCHIFY_UPDATE_CHECK_DISABLED=1 node ~/.claude/vendor/archify/archify/bin/archify.mjs doctor
```

**Prerequisites**: Git and Node.js **18 or later**. No `npm install`: the dependencies are bundled.

> ⚠️ **Network.** By default, archify queries an update manifest on archify.si. **The skills always set
> `ARCHIFY_UPDATE_CHECK_DISABLED=1` and `ARCHIFY_UPDATE_NOTICE_DISABLED=1`.** Analysis and rendering are
> local. The browser check uses Chrome/Chromium on the local loopback. Each project asks for your consent
> before the first call (key `cli:archify` in `.claude/mcp-choices.json`).

**Version upgrade**: read the fork diff, review the network surface, then change the commit in
`skills/archify/SKILL.md`, in both install scripts, and in ADR 0082.

---

## 4h. shorts-studio-skills — 3D story render engine (optional, MIT)

Only the "3D story" path of the `short-video-studio` skill uses it. **The install scripts do not install it.** The skill works without it (method, sound, captions, review) and offers `animate` or `animate-lemo` if the engine is missing. Clone it, with your consent, when a 3D story starts. The download is a few tens of MB. It needs Node 20+, Python 3, ffmpeg and Remotion.

```bash
git clone --filter=blob:none https://github.com/bocal-pol/shorts-studio-skills ~/.claude/vendor/shorts-studio-skills
git -C ~/.claude/vendor/shorts-studio-skills -c advice.detachedHead=false checkout -q 63b9d9f9f1d3b43b1cd6a882bb12efff76cc15ee
```

Details and rules: `skills/short-video-studio/references/upstream-engine.md`.

---

## 4i. apple-design-skill — Human Interface Guidelines pages (optional)

The `apple-design` skill uses it. **The install scripts do not install it.** The skill works without it (method and the values of `references/tokens.md`), but its citations are then not checked against the page text. The clone holds the text of the Apple pages (**not free**: keep it on your machine, never copy it into this repository or into a public mirror) and MIT guides (Liquid Glass, code audit, cross-platform translation). Clone it with your consent, at first use. The skill reads its content and never runs it:

```bash
git clone --filter=blob:none https://github.com/bocal-pol/apple-design-skill ~/.claude/vendor/apple-design-skill
git -C ~/.claude/vendor/apple-design-skill -c advice.detachedHead=false checkout -q 1a49b2289d23e34be196334786c8d176827586a5
```

---

## 4j. skills-emilkowalski — Motion recipes and catalogs (optional, MIT)

The `ui-motion` and `fix-layout-shift` skills use it. **The install scripts do not install it.** The skills work without it (the decision sequence and the values are in their `SKILL.md`), but the recipes (menu, modal, toast), the six ways to review motion and the catalog of shift causes are then not read. Clone it with your consent, at first use. The skills read its content and never run it:

```bash
git clone --filter=blob:none https://github.com/bocal-pol/skills-emilkowalski ~/.claude/vendor/skills-emilkowalski
git -C ~/.claude/vendor/skills-emilkowalski -c advice.detachedHead=false checkout -q 3ee2f065beba5b627beba0217d79d17b9c2a8423
```

---

## 4k. TokenEconomizer — Token cost control (Claude Code plugin, MIT)

Plugin **installed by the scripts** (phase 4k): pinned clone into `~/.claude/vendor/TokenEconomizer`,
then `claude plugin marketplace add`/`claude plugin install`. Once active (on the next Claude Code
session), it acts automatically on **every** session of **every** project — no CLAUDE.md wiring
needed: micro-skills (repo facts learned after three confirmed sessions, dropped on contradiction),
pruning of unused tools (reversible via its own command), an anti-loop guard (redirection, never a
forced stop of a turn). Its model calls (the fact proposer, the anti-loop judge) go through the
current Claude session — no separate API key, no credential managed by the plugin. Its learnings
stay local in `~/.tokeneconomizer`. Verify with `claude plugin list`; its first recommended setup
(`/tokeneconomizer:status`, then once per machine `/tokeneconomizer:toolprune refresh-catalog`) is
done manually in a Claude Code session, not by this script:

```bash
git clone https://github.com/bocal-pol/TokenEconomizer ~/.claude/vendor/TokenEconomizer
git -C ~/.claude/vendor/TokenEconomizer -c advice.detachedHead=false checkout -q 7cdeb264383e9600445b1d86a6d5a4304a540ead
claude plugin marketplace add ~/.claude/vendor/TokenEconomizer
claude plugin install tokeneconomizer@tokeneconomizer
```

To raise the version: change the commit above, in `install.ps1` and `install.sh` (phase 4k).

---

## 4l. logo-design-skill — Logo design (optional, MIT)

Used by the `logo-design` skill. **Not installed by the scripts**: the skill works without it for
principles and red flags (text in its `SKILL.md`), but its Python scripts for SVG audit, test
sheet, presentation board and export, as well as its library of 1400+ reference logos (study only,
never traced — the clone's `TRADEMARKS.md`), are then unavailable. Unlike `apple-design-skill`/
`skills-emilkowalski` (content read only), its scripts are **meant to be run** as part of the
design process: get the agreement (`AskUserQuestion`, key `cli:logo-design-skill` in
`.claude/mcp-choices.json`) before the very first run, not just before cloning. To clone with your
agreement, on first use:

```bash
git clone --filter=blob:none https://github.com/bocal-pol/logo-design-skill ~/.claude/vendor/logo-design-skill
git -C ~/.claude/vendor/logo-design-skill -c advice.detachedHead=false checkout -q 9e92d677c1c4b971c13f492d62d81a3de7d27442
```

PNG rendering: `python skills/logo-design/scripts/render_png.py --which` (from the clone's root)
reports the available backends (Chrome headless is enough).

---

## 5. Verify the installation

```bash
claude mcp list
```

Every registered server should show `✓ Connected`.

```bash
claude
/team-dev --auto "test the environment"
```
