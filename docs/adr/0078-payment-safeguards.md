# ADR 0078 — Mandatory payment safeguards

- **Status**: accepted
- **Date**: 2026-12-02

## Context

Several applications will collect money, probably with Stripe, sometimes with another provider. The
usual defects of a payment integration do not show in a demonstration: access granted on the return
redirect alone, a replayed webhook that credits twice, an unpaid subscription that keeps its rights,
no fraud detection, a form exposed to card testing. `security-agent` already detects a webhook that
is not verified or has no anti-replay. Nothing required the agent that **writes** the code to prevent
these defects.

## Decision

1. One skill, `payments`, carries the safeguards (six since ADR 0083, including cancellation and refund path): real server-side confirmation; idempotency
   (deterministic idempotency keys, webhooks deduplicated by `event.id`); subscriptions whose status
   controls the rights, with removal of paid access after a failed payment; fraud detection (Stripe
   Radar or equivalent); card-testing protection (token-bucket limits, anti-bot verified on the
   server, anomaly monitoring).
2. A rule in `CLAUDE.md` requires this skill from each agent or skill that touches a payment, with a
   "Definition of done" that has executable proof.
3. **Never assume the provider.** Offer Stripe by default and ask the question at development time.
   The safeguards do not depend on the provider.
4. Access removal at expiry follows ADR 0077: data stays readable and exportable. Only the paid
   functions are blocked.

## Consequences

- A payment delivered without one of the safeguards is not done.
- Cost: more tests (forged webhook, replay, concurrency, unpaid) and one event deduplication table
  per project.
- Out of scope, to name at alignment: VAT and legal invoicing, SEPA, marketplace.

Complements 0006 (resilience), 0011/0071 (confirmation and progress), 0077 (business model).
