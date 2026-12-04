---
name: goldfish-drift-report
description: "Detect drift between design documents or READMEs and the current source code: features described but absent, incomplete models, hard-coded shortcuts, architecture divergence, undocumented logic. Report only the gaps, in a dated report. Triggers on 'drift', 'doc code drift', 'check that the docs match the code', 'are the design docs up to date', /goldfish-drift-report <folder>."
model: claude-sonnet-5-5
user-invocable: true
type: utility
priority: medium
scope: cross
dependencies: []
conflicts: []
---

# Goldfish Drift Report — documents ↔ code drift

Goal: list every place where the code has diverged from what the documents describe, or never
implemented it. The user decides whether to update the document or the code.

## Optional input

A folder of documents (design docs or READMEs). If it is missing, ask for it in chat.

## Procedure

1. **List** the documents in the folder. Process them **one by one** (do not saturate the context).
2. For **each** document:
   - **Contextualize**: read the intent, the proposed changes, and the files and symbols it cites.
   - **Locate the code**: use explicit paths, otherwise `Grep` (exclude `node_modules/`, `vendor/`,
     `*.test.*`) on the cited classes, functions, and routes. If paths are missing, suggest that
     the user adds them to the document, so the next detection costs less.
   - **Verify**: read the current state of the files, never from memory.
   - **Detect**: a feature described but absent; a model (class, struct, proto) without the
     specified fields; a hard-coded value where dynamic logic was planned; a pattern or library
     different from the proposed one; code logic that no document or README cites.
   - **Filter**: report only the gaps, never what matches. If the code conforms: "No drift detected".
3. **Report**: add the analysis of each document to `{YYYY-MM-DD}_DRIFT_REPORT.md` (working
   directory), in this strict format:

   ```markdown
   ## <DOCUMENT_NAME>

   <bullet list of the precise gaps>
   <or "No drift detected">
   ```

## Rules

- Rigor: an object, field, or file named in the document and absent from the code is a reportable gap.
- A part of the logic that no document or README references is also a reportable gap.
- Check coverage twice before you conclude "No drift detected".
- Verify each Critical or High finding (for example a security control declared but absent from the
  code) with a direct command before you report it as confirmed.
