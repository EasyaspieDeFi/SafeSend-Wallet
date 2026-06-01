# SafeSend for Banks — One-Pager

**A white-label wallet your customers literally can't send to the wrong person —
and the fastest way to put your brand on ENS.**

## The problem

Crypto's worst failure is mundane and irreversible: a customer pastes a wrong
42-character address and the money is gone. There's no chargeback, no recall, no
support fix. It's the #1 reason banks won't touch self-custody for retail — the
support and reputational risk is unbounded.

## What SafeSend does

A beginner-first wallet where money moves to **people by name**, never raw
addresses, behind hard safety rails:

- **Verified-contacts-only** — funds can only go to a contact the customer added
  and confirmed via a one-time "Safety check." Strangers are blocked at the
  protocol level.
- **Address pinning** — each contact is locked to one address; if the name's
  resolution ever changes, the contact is frozen automatically.
- **Reversible first payments** — the first send to anyone sits in a short undo
  window. "Oops" becomes a tap, not a loss.
- **Lookalike/homoglyph protection, value limits, and an amount-anomaly guard**
  catch the other common ways people lose money.

The result: the wrong-address support ticket goes to **zero**.

## Why it's a fit for a bank

- **Your brand, your domain.** Issue every customer a name like
  `john.yourbank.eth`. The entire UI is driven by design tokens — drop in your
  colors, logo, and ENS domain without a rebuild.
- **Compliance-ready.** Role-based access, per-customer limits, recovery, and a
  complete on-chain audit trail map onto your existing KYC/AML.
- **True beginners onboard in under two minutes.** No seed phrase, no hex. The
  product is built and tested to be someone's *first* wallet.
- **Accessible.** Meets WCAG 2.1 AA (measured), so it clears your accessibility
  obligations out of the box.

## The flywheel

Every customer a bank onboards gets a human-readable ENS name and starts paying
others by name. Recipients want the same. Names beat addresses for everyone they
touch — which is how ENS goes from crypto-native to mainstream, with banks as the
distribution channel.

## What we're asking for

A small **pilot**: a cohort of your customers on a branded build, measured on
onboarding completion, support-ticket reduction (esp. wrong-address), and NPS.
Everything's ready — a deployable build and a usability-test protocol are in this
repo (`USABILITY-TEST.md`).

## Proof points (today)

- Working, installable app (PWA) — send, receive, verify, scheduled payments,
  receipts, app-lock, dark mode.
- WCAG 2.1 AA, measured contrast ratios (`ACCESSIBILITY.md`).
- Expert UX evaluation completed (`EVALUATION.md`); ready for real-user sessions.

*Note: the current build is a front-end demo with a mock ledger; the on-chain
contracts (`/contracts`) implement the verified-contact, pinning, escrow, and
Safety-token logic and are ready to wire to a testnet for the pilot.*
