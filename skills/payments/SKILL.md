---
name: payments
description: "Mandatory safeguards for every payment integration (Stripe by default, Mollie, PayPal, Adyen, or other — ask for the provider at development time): real server-side payment confirmation, idempotency, subscriptions synchronized with access rights, fraud detection (Stripe Radar or equivalent), and card-testing protection. Auto-invoke on mention of: payment, Stripe, Checkout, PaymentIntent, subscription, payment webhook, billing, credit card, refund, Radar, card testing, idempotency key, paywall."
model: claude-sonnet-5-5
user-invocable: true
type: domain
priority: high
scope: backend
dependencies:
  - context7-mcp
conflicts: []
---

# Payments — The six safeguards of a payment

Each function that collects money applies the six safeguards below, **without exception and without
a request from the user**. A payment delivered without one of them is not done.
Base rule: [ADR 0078](../../docs/adr/0078-payment-safeguards.md). The business model (free /
freemium / paid, quota) stays decided by `upfront-alignment` and
[ADR 0077](../../docs/adr/0077-token-bucket-quota-and-business-model.md).

## Optional input (orchestrable)

If invoked from `backend-agent`, `frontend-agent`, `mobile-agent`, or `integration-agent`, receive:
chosen provider, framework, list of paid functions, and whether subscriptions exist.
Without context, run Phase 0. Skip memorization: this skill persists nothing outside the project.

## Phase 0 — Ask for the provider

Never assume the provider. Ask with `AskUserQuestion` (Stripe as first option, recommended by
default; Mollie, PayPal, Adyen, other). Also ask: one-time payment, subscription, or both? Then read
the current documentation with the `context7-mcp` skill (event names and parameters change with the
API version).

The safeguards do not depend on the provider. Translate the Stripe examples below to the equivalent
of the chosen provider.

## Safeguard 1 — Real confirmation, never a simple notification

A payment is **successful** only when the server has confirmed it with the provider. The return
redirect (`success_url`), the browser state, and the raw receipt of a webhook are not enough.

- The **signed webhook** is the source of truth. Verify the signature on the **raw** body
  (`Stripe\Webhook::constructEvent` / `stripe.webhooks.constructEvent`) with a timestamp tolerance.
  Invalid signature: return 400 and change nothing.
- Before you grant anything, **read the object again from the provider API** (`PaymentIntent` at
  `succeeded`, `Checkout Session` at `payment_status = paid`). Compare **amount, currency, and order
  reference** with what the server created. A mismatch means refuse and alert.
- The price comes from the server, never from the client. The amount is not a form field.
- Model the payment states explicitly (`pending`, `succeeded`, `failed`, `refunded`, `disputed`).
  Deliver the goods or the right only in `succeeded`.
- The return page shows "payment being verified" until the server confirms (ADR 0071, visible
  progress), then a persistent confirmation.
- A scheduled task **reconciles** each `pending` payment without confirmation after a defined delay.
  It queries the provider. A lost webhook must not leave a paid customer without access.

## Safeguard 2 — Duplicates and idempotency

An operation runs **only once**, even if the request, the webhook, or the job is replayed.

- **Idempotency key on each call that creates or changes a financial object** (create
  PaymentIntent/Session, refund, transfer): use the provider `Idempotency-Key` header. Derive it
  **deterministically** from the business intent (for example `order:{id}:charge`). Never use a UUID
  generated again at each attempt — the key would protect nothing. Store the key with the order.
- **Deduplicate webhooks by `event.id`**: table `processed_webhook_events` with constraint
  `UNIQUE(provider, event_id)`. Insert **in the same transaction** as the business effect. A
  uniqueness violation means the event is already processed: return 200 and do nothing.
- **Events arrive out of order and in duplicate.** The handler reads the current state from the
  provider. It does not trust the arrival order.
- Use a database lock or constraint on the order (`UNIQUE` on the provider reference, row locked with
  `SELECT … FOR UPDATE` during the change to `succeeded`). Two simultaneous webhooks credit only once.
- Queue jobs that touch a payment are idempotent (run the job again = same result).
- UI: disable the button during submission (already required by `frontend-agent`) and use the server
  key. The button alone does not protect against a network double-click or a replay.
- Handle amounts as **integers in the smallest unit** (cents). Never use floating point.

## Safeguard 3 — Subscriptions: the provider status controls the rights

Access to paid items is a **consequence** of the subscription status, synchronized continuously.

- Listen at minimum to: `invoice.paid`, `invoice.payment_failed`, `customer.subscription.updated`,
  `customer.subscription.deleted`, `charge.dispute.created`, `charge.refunded` (or equivalents).
- One function `entitlements(user)` computes the rights **from the stored status**. Nothing else
  grants paid access. Do not write a "premium" flag by hand in several places.
- Statuses: `active` and `trialing` grant access. `past_due` opens an **explicit grace period**
  (duration decided at alignment, active reminders). `unpaid`, `canceled`, and `incomplete_expired`
  **remove access immediately** to paid items.
- **Next payment fails**: warn the customer (e-mail and an in-app banner with a link to update the
  payment method), configure the provider automatic retries, and remove paid access at the end of the
  grace period — without deleting data.
- **No loss at expiry** (ADR 0077): the user can still read and export their data. Only the paid
  functions are blocked. Return a readable response (`upgrade_required`), not an error.
- **Server-side check only**, on each request (short rights cache). If the rights service or the
  provider is unreachable: use the **minimal free** behavior, never full access.
- A scheduled **reconciliation task** (daily) compares the local status with the provider status and
  corrects drift (lost webhook, reversed order).
- A plan change, an end-of-period cancellation, and a partial refund each have a test.

## Safeguard 4 — Fraud detection (Stripe Radar or equivalent)

- **Stripe**: enable Radar (included). Use Checkout / Payment Element to get the device signals. Send
  useful metadata (e-mail, account age). Configure rules (refuse on `risk_level = highest`, require
  3D Secure on `risk_level = elevated`, inconsistent country). Listen to
  `radar.early_fraud_warning.created` and `charge.dispute.created`.
- Other provider: enable its native anti-fraud module and say so explicitly. If none exists, report it
  as an open risk. Do not deliver without a warning.
- Enable **3D Secure / SCA** (mandatory in the EU, PSD2).
- A payment flagged as risky delivers nothing until reviewed. A dispute sets the status to
  `disputed` and suspends the linked rights.
- Never store or log a card number, a CVC, or a secret. The browser sends the card directly to the
  provider (Elements/Checkout) — reduced PCI DSS scope (SAQ A).

## Safeguard 5 — Card testing: limit, filter, monitor

Card testing is the mass testing of stolen card numbers on a payment form.

- **Rate limits** on each endpoint that creates a payment, a payment method, or a `SetupIntent`:
  per IP **and** per account **and** per device/e-mail. Use a **token bucket** (ADR 0077), not a fixed
  window. Set a low cap (for example 5 payment attempts per hour per account) and a global alert cap.
- **Anti-bot protection** in front of the payment form: Cloudflare Turnstile, hCaptcha, or reCAPTCHA
  (ask which one). **Verify the token on the server** before you create the payment intent. Load the
  captcha only with the consent it needs (see "Cookie policy").
- No payment without an account or a verified e-mail on a public service, unless an explicit
  alignment decision says otherwise.
- **Anomaly monitoring**: failure rate per 10-minute window, spikes of small-amount attempts, many
  different cards from one IP/device, bursts of `card_declined` / `incorrect_cvc` codes. Above a
  threshold: temporary block of the source, alert, log.
- Structured log of the attempts (`logging-architect`): correlation id, IP, result, **no** card
  data. Alert a human, not only a log.
- Return a **generic** answer to client failures (no detail that helps the attacker tell a wrong CVC
  from a non-existent card). Use the 3-element message of the "Error messages" rule.

## Safeguard 6 — Cancellation and refund path (Mandatory baseline)

Rule: section "Mandatory baseline — projects with user accounts" of `CLAUDE.md` ([ADR 0083](../../docs/adr/0083-baseline-for-projects-with-user-accounts.md)).

- **Online cancellation**: the user cancels the subscription from the account, in as many clicks as signup, with no call or email. Effect at term end (default) or immediate with proration, as the Terms of Sale say.
- **Order cancellation** before execution: the order moves to "cancelled" on the server, and the refund goes to the provider with an idempotency key.
- The provider status stays the source of truth: cancellation applies through a confirmed webhook, not through the click alone (safeguards 1 and 3). Data stays readable and exportable after cancellation.
- **Automated test**: cancel, then server refusal `upgrade_required` after term end; cancelling an executed order = readable refusal.

## Secrets and configuration

- Provider secret key and webhook signing secret: use the project secret manager ("Secrets" rule:
  never a password or a secret key in a `.env`). Only the public key (`pk_…`) goes to the client.
- **Restricted** keys (minimal permissions). Strictly separate test mode and production mode.
  Document the rotation.
- Explicit timeouts and retry with backoff and jitter on provider calls, **always with the same
  idempotency key** ("Resilience under load" rule).
- Slow calls and webhook processing go through a queue. The webhook answers fast (2xx) after
  verification and storage.

## Definition of "done" for a payment

A payment flow is done only if **each line** has executable proof:

| # | Proof | Expected test |
| --- | --- | --- |
| 1 | Webhook with invalid signature refused | forged request → 400, no state change |
| 1 | Browser return without server confirmation grants nothing | call `success_url` without webhook → right not granted |
| 1 | Different amount or currency refused | event with changed amount → refusal and alert |
| 2 | Same event replayed twice | same `event.id` sent twice → one effect (account, credit, e-mail) |
| 2 | Two concurrent events | parallel run → one effect |
| 2 | Double submission with same key | two POST → one creation at the provider |
| 3 | Payment failure removes paid access | `invoice.payment_failed` then end of grace → server refusal `upgrade_required`; data still readable and exportable |
| 3 | Reactivation after payment | `invoice.paid` → access restored |
| 4 | Radar (or equivalent) active and rules declared | screenshot of the configuration or versioned config file |
| 5 | Rate limit | attempt N+1 → readable 429 |
| 5 | Captcha verified on the server | missing or invalid token → refusal before any provider call |

Run the tests in the provider **test mode** (CLI: `stripe listen`, `stripe trigger …`, test cards),
never in production. A failed test starts the `fix-until-green` loop.

Then invoke `security-agent` in watch mode on the touched files (unverified webhook, anti-replay,
secret key on the client side — already covered by its "door 7").

## Topics to report, not to ignore

VAT and legal invoicing (numbering, compliant invoice), refund and 14-day withdrawal (see
`legal-pages`), accounting retention, SEPA/direct debit (mandates), marketplace/Connect. This skill
does not handle them: name them at alignment.

⚠️ Fallback: if `context7-mcp` is unavailable, tell the user that the provider API syntax was not
checked against the current documentation, and ask the user to validate it.
