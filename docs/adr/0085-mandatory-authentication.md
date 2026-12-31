# ADR 0085 — Mandatory authentication requirements

- **Status**: accepted
- **Date**: 2026-12-30
- **Completes**: [ADR 0083](0083-baseline-for-projects-with-user-accounts.md) (item 6, passwords) and [ADR 0078](0078-payments-safeguards.md) (safeguard 4, anti-fraud)

## Context

The baseline (ADR 0083) requires correct password hashing and nothing more. A sign-in system with correct hashing can still accept `Password1!`, an account with an invented address, automated sign-ups, a session that stays open forever, and an API key that any website can use.

## Decision

Every project with user accounts applies seven requirements, described in the guide file, section "Mandatory authentication":

1. **Confirmed email address**: single-use, time-limited link before any access to account functions.
2. **Leaked passwords refused**: k-anonymity check (5-character SHA-1 prefix, Have I Been Pwned or a hosted equivalent) at sign-up and at each change. Trivial passwords refused.
3. **Length and composition**: 12 characters minimum with uppercase, lowercase, digit, and symbol. Paste allowed. Maximum of at least 64. NIST 800-63B recommends length without composition rules. The owner chose to add composition.
4. **CAPTCHA at sign-up**, verified on the server. The provider is never assumed.
5. **Automatic sign-out**: 30 minutes of inactivity, 12 hours absolute, server-side invalidation. A sensitive action asks for the password again.
6. **API keys restricted** to a domain (browser key: HTTP referrers; server key: IP addresses). Each key is limited to the APIs it needs.
7. **Active fraud detection** at sign-up and sign-in, in addition to payment anti-fraud.

## Consequences

- A project with accounts that lacks one of the seven items is not done. Each item has an automated test.
- A third-party CAPTCHA is a third-party script. It loads on the sign-up page only and is declared in the privacy policy.
- The leak check sends a 5-character hash prefix, never the password.
