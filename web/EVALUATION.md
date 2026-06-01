# SafeSend — Expert Evaluation (cognitive walkthrough)

**Method:** structured cognitive walkthrough + heuristic evaluation against the
[usability test](./USABILITY-TEST.md) tasks, performed by walking the live app.
This is an *expert/synthetic* evaluation — it finds defects and validates flows,
but it does **not** replace real-user testing. The NPS/SUS numbers in
USABILITY-TEST.md still require real participants; this report is what we do
*before* recruiting them, to make sure they don't trip over avoidable issues.

## Personas walked

- **Maria, 58** — never used crypto; cautious; worried about "doing it wrong."
- **Devin, 24** — used Cash App; impatient; expects it to "just work."
- **A bank product reviewer** — checks for safety rails, clarity, compliance.

## Task results (walkthrough)

| Task | Result | Notes |
| --- | --- | --- |
| 1. Set up wallet | Pass | No seed phrase; name picker is self-explanatory. |
| 2. Add & verify "Sam" | Pass | Safety-check flow is clear; "Verifying" state reassures. |
| 3. Send $25 to Alex | Pass | Review + "first payment can be undone" notice lands well. |
| 4. Undo the payment | Pass | Undo is prominent on home + activity; countdown is obvious. |
| 5. Get paid $40 | Pass | Receive → share name; on-brand ("just your name"). |
| 6. Add an app lock | Pass | Found in Settings; set-PIN + confirm flow is standard. |

## Issues found → fixed this pass

1. **Destructive actions had no confirmation.** "Remove contact" and "Reset
   demo" deleted instantly — dangerous, and off-message for a *safe* wallet.
   → Added a `ConfirmSheet` with a clear explanation and a danger-styled action.
2. **Disorienting first run.** A real first-timer lands on pre-seeded sample
   contacts and a $1,250 balance with no explanation.
   → Added a dismissible "this is a live demo with sample data" banner on home.

## Heuristic / accessibility pass

Color contrast, focus, reduced motion, dialog semantics, and live-region toasts
were audited and remediated to WCAG 2.1 AA — see [ACCESSIBILITY.md](./ACCESSIBILITY.md)
for measured ratios.

## Open items for the real-user round

- Confirm beginners understand *why* they must verify before paying (task 2 is
  the most likely confusion point).
- Watch whether the "Safety hold" cooldown on a brand-new contact frustrates.
- Validate the bank reviewer's compliance checklist against a real institution.
- Capture NPS + SUS + verbatim quotes (the actual "would you recommend" evidence).
