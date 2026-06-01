# SafeSend — Usability Test & "Would You Rave?" Script

The product goal is that beginners would *rave about SafeSend and recommend it to
family, friends, and colleagues.* That's a claim only real users can validate.
This script is the instrument to measure it. Run it with 5–8 people; ~20 min each.

## Who to recruit

- **5–6 crypto beginners** — never owned a wallet, or tried once and bounced.
  This is the target user; SafeSend is meant to be their *first* wallet.
- **1–2 institutional stakeholders** — someone from a bank/credit-union product
  or risk team, for the white-label pitch.

## Setup

- Hand them a phone with the app open (or share the URL). Don't explain anything.
- Screen-record + think-aloud ("say whatever comes to mind").
- Facilitator stays quiet; note where they hesitate, smile, or get stuck.

## Tasks (observe, time, note errors — don't coach)

1. **Set up your wallet.** (Expect: finishes onboarding, picks a name, no help.)
2. **Add your friend "Sam" and get ready to pay them.** (Expect: understands the
   Safety-check / verify step; isn't confused that they can't pay instantly.)
3. **Send $25 to Alex.** (Expect: notices the "first payment can be undone" hold.)
4. **Oops — undo that payment.** (Expect: finds the Undo on home/activity.)
5. **Someone owes you $40. Get them to pay you.** (Expect: finds Receive, shares
   their name.)
6. **Make the app harder for someone else to open.** (Expect: finds App lock.)

For the bank stakeholder, add: *"Could you imagine offering this to your customers?
What would block you?"*

## Measure

Per task: completed unaided? time-on-task, # of errors, # of help requests.

Post-test questionnaire:

- **NPS (the rave metric):** "How likely are you to recommend SafeSend to a friend
  or family member?" **0–10.** (9–10 = promoter. Target: majority promoters.)
- **SUS** (10-item System Usability Scale). Target score **> 80** ("excellent").
- "What's the one thing you'd tell a friend about it?" (Verbatim — these quotes
  are your evidence of raving, or of what's missing.)
- "What confused or annoyed you?" (Top fixes for the next iteration.)

## Bar for "rave-worthy"

Ship-confident when, across beginners:
- ≥ 80% complete tasks 1–4 unaided,
- median SUS > 80,
- NPS majority-promoter, and
- unprompted positive quotes about *sending to a name* and *the undo window*.

Anything below that is a backlog, not a failure — feed it straight back into the UI.
