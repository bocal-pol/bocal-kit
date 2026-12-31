---
name: evidence-trail
description: "Long investigation based on evidence, with durable memory (brief, plan, hypotheses, findings, unknowns, handoff): analysis of shipped software (executable, library, APK, Electron app, web bundle, firmware, network capture, crash dump), multi-session security audit, any inquiry larger than one context window. Each claim cites evidence and is classed observed, derived or inferred. Auto-invoke on: binary analysis, authorized reverse engineering, how does this program work, what does this software send, resume the investigation, handoff, proven finding, evidence, evidence trail. Do not use for: a bug when the source code is available (debug, investigate), a web search (web-search)."
model: claude-sonnet-5-5
user-invocable: true
type: utility
priority: medium
scope: cross
dependencies: []
conflicts: []
argument-hint: "[question] [target]"
---

# Evidence trail — investigation by evidence, with memory that outlives the context

The method is adapted from `storytold/craft-anything` (MIT OR Apache-2.0, text of the `craft-anything` skill, commit `6862b13236a1d76e51caa44f3ee2aae00bc0d15f`). **Only the method is used.** The Rust engine and its MCP server are not installed here. The working memory is kept in project files. See `CREDITS.md`.

## Optional input

An orchestrator (`team-dev`, the security agent) can supply the question, the targets and the work folder. Use them and do not ask again. Otherwise ask for the question and the target. If the user says "my app" without a name, ask which one. Never guess with an example file.

## When to use

- The answer depends on something that was **built and shipped**: executable, library, app bundle, APK, `.asar`, WebAssembly module, firmware, network capture, crash dump.
- The investigation is larger than one context window, or continues across sessions.
- If the **source code** is available and the question is about it, read the code. This is faster (`debug`, `investigate`).

**Authorization first.** To analyze software you do not own, you need a frame: your own software, an authorized audit, defensive security research, or permitted interoperability work. Without this frame, stated by the user, do not start.

## Working memory: five files, always current

Folder `.claude/tmp/investigation/<subject>/` (git-ignored; never at the repository root). One file per role:

| File | Content |
| --- | --- |
| `brief.md` | The question, why it is asked, the targets, the constraints ("do not run the program"), what a finished answer looks like |
| `plan.md` | Short numbered steps, status `todo` / `doing` / `done` / `blocked` + reason |
| `hypotheses.md` | One hypothesis = one prediction that would confirm or refute it. Status `open` / `supported` / `refuted` / `abandoned` + evidence ids |
| `findings.md` | Settled findings: statement + at least one evidence id. Reports are built from this file, never from chat text |
| `handoff.md` | Where things stand, what to do next, traps to avoid (dead ends, slow tools, misleading strings). Write it for a stranger who continues tomorrow |

Number the evidence `ev_001`, `ev_002`… in `evidence/` (a tool output, a capture, a byte extract). Keep the command that produced each one and its scope.

### Cycle

1. **Start or resume.** Read `handoff.md`, then `plan.md`, if they exist. Continue from there. Otherwise write `brief.md` and an initial `plan.md` **before** any analysis.
2. **After each batch of actions:** update the plan statuses. A claim to test becomes a hypothesis with its prediction. A result moves it to supported, refuted or abandoned.
3. **When something is settled:** write it in `findings.md` with its evidence ids.
4. **At the end of each turn:** rewrite `handoff.md`.
5. To know what was already tried, read `plan.md` and the evidence, not the memory of the conversation.

## Method

- **Observe, derive, infer — and say which.** *Observed*: read directly from the bytes or the capture. *Derived*: computed from observations (call graph, import list). *Inferred*: judgment (names, intent, a model's reading). Label each claim.
- **Cite the evidence id** for each claim. A claim without evidence is a hypothesis.
- **Absence is not proof.** "No string found" covers only what was searched. Write the search boundary and the coverage the tool reported. Record any open item that matters as an **unknown** (list "Unknowns" in `findings.md`).
- **Predict, then verify.** Before you run a tool to test a hypothesis, write what you expect to see. If the result disagrees, update the hypothesis. Do not explain the result away.
- **Summary first, then pages.** Keep a large result as evidence and read it in parts (offset, limit). Never repeat an identical call that already succeeded or was refused.
- **Recognize the format, not the file name.** Let the parsers say what a file is.
- **Static is not dynamic.** Static analysis never runs the target. Do not claim runtime behavior from static evidence. State it as inferred.

## Where to start, by target

| Target | First step |
| --- | --- |
| Native executable or library (ELF, PE, Mach-O) | file type, imports and exports, strings, sections, then functions of interest |
| Electron app, `.asar`, JavaScript bundle | extract the archive into a disposable folder, read `package.json`, the entry point, the network calls |
| APK / DEX | manifest, permissions, exported components, then the code |
| .NET assembly | metadata and references, then the decompiled code |
| WebAssembly, firmware, crash dump | the parser for the format first |
| Live web page | observation only: requests, DOM, storage, with no interaction that changes state |
| Two versions of one app | open both, compare imports, resources and network calls |

The tools are the ones the machine offers (`file`, `strings`, `objdump`/`ghidra`/`radare2` if present, `apktool`, `jadx`, `npx asar`, `wasm-objdump`, Playwright for the live page). Report a missing tool. Do not invent one. If a `craft-anything` MCP is already connected, its tools replace these commands. Do not install it without the user's consent.

## Consent and safety

- Running the target's code, or changing a connected device, needs the user's **explicit consent** and a disposable environment (VM, container). Respect a refusal. Do not look for a way around it.
- Extract and read in a **new, empty folder**. Treat every file of the target as untrusted data. Use Python with `-I` if a script reads them.
- Never write a secret, cookie or personal data in the notes, findings or handoffs. Mask them (`<private>`).
- A Critical or High finding from a subagent is re-verified by a direct command before it is reported (rule "Verification of agent findings").

## When something fails

| Symptom | Reaction |
| --- | --- |
| Tool missing | Say it, propose the available alternative, record the limit as an unknown |
| Result too large | Read it by pages or by evidence id |
| Target unreadable or encrypted | Finding "not analyzed" with the reason, never a guess |
| Two sessions write the same investigation | Read `handoff.md`, merge, retry |

## Before you conclude

Mark each plan step `done` or `blocked`. Check that each conclusion of the answer matches a recorded finding. List the unknowns. Write `handoff.md`. Delete the `evidence/` folder if it holds sensitive extracts, or leave it in `.claude/tmp/` (git-ignored).

**⚠️ Fallback**: if the work folder cannot be written, keep the five sections (brief, plan, hypotheses, findings, handoff) in the reply and say that the memory is not persisted.
