# ADR 0083 — Mandatory baseline for projects with user accounts

- **Status**: accepted
- **Date**: 2026-12-30
- **Partially supersedes**: [ADR 0070](0070-project-bootstrap-legal-compliance.md) (the rejected alternative "systematic legal section")

## Context

Obligations toward registered users were scattered and conditional. `legal-pages` had a simplified case that skipped the privacy policy. The bootstrap legal phase was conditional (ADR 0070). The right to erasure was named but had no deletion flow. No skill described a data breach response plan. No rule said that passwords are never stored in clear text.

## Decision

Every project with user accounts produces **six items, without exception**:

1. a published privacy policy page;
2. self-service deletion of the user's data (with export);
3. cancellation: online subscription cancellation and order cancellation (if payments exist);
4. a data breach response plan (GDPR Art. 33 and 34);
5. accessibility (WCAG 2.1 AA, audited by `accessibility-lead`);
6. hashed passwords (Argon2id or bcrypt through the framework hasher), never in clear text, never reversible.

**Reduced baseline** for an internal tool without accounts, a pure API or an MVP under two weeks: the privacy policy if personal data is processed, and hashing if passwords exist.

The rule lives in `CLAUDE.md` (section "Mandatory baseline"). Skills and agents link to it with the anchor "Mandatory baseline".

## Consequences

- Positive: no project with accounts ships without a deletion flow or a breach plan; one source for the rule.
- Negative: some items do not apply to small projects (for example cancellation without payments). The report must say so. It must not omit them silently.

## Alternatives rejected

- A new "mandatory-baseline" skill called by all agents: it adds a dependency to every agent.
- A written rule without a CI check: a prose-only rule has drifted before (see ADR 0018).
- Scope "every web project without exception": it produces documents with no purpose for a showcase site.
