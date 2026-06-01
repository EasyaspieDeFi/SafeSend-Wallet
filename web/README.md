# SafeSend — Wallet UI

A beginner-first, bank-pitchable wallet front-end for SafeSend. Built to make
sending crypto feel as safe and simple as texting a friend: you pay **people by
name**, money can only go to **verified, pinned contacts**, and the **first
payment to anyone has an undo window**.

## Run it

From the repo root:

```bash
npm install      # if you haven't already
npm run dev      # starts Next.js on http://localhost:3000 (this is `next dev web`)
```

Build / serve production:

```bash
npm run build
npm run start
```

## Share it with real testers (static export)

The app is fully client-side, so it exports to a static site you can host
anywhere — and put in front of real beginners (the only way to validate the
"would you rave / recommend it?" goal):

```bash
EXPORT=1 npm run build      # emits web/out/  (no server needed)
npx serve web/out           # preview locally, or…
```

Deploy `web/out/` to any static host:
- **Vercel:** `vercel deploy web/out --prod`
- **Netlify:** `netlify deploy --dir web/out --prod`
- **GitHub Pages / S3 / Cloudflare Pages:** upload `web/out/` as-is.

Then run the sessions in [USABILITY-TEST.md](./USABILITY-TEST.md) and capture NPS/SUS.

## What's here

| Screen | Route | Highlights |
| --- | --- | --- |
| Onboarding | `/welcome` | No seed phrase; pick a `name.safesend.eth` |
| Home | `/` | Balance, quick-pay, **escrow undo card**, activity |
| Send | `/send` | Recipient picker → keypad → review → success |
| Receive | `/receive` | Share your name to get paid + request an amount |
| Add person | `/contacts/add` | Safety-token handshake + **lookalike/homoglyph guard** |
| People | `/contacts` | Verified / verifying / frozen, contact detail |
| Activity | `/activity` | History + in-flight (undoable) payments |
| Settings | `/settings` | Practice mode, limits, **theme**, protections |
| For banks | `/for-banks` | White-label / institutional pitch |

## Polish

- **Dark mode** — Light / Dark / Auto. `system` is resolved purely in CSS
  (`prefers-color-scheme`), so there's no flash and no theme script.
- **Installable PWA** — `app/manifest.ts` + maskable icon; adds to the home
  screen and runs standalone, so it feels like a native first wallet.
- **Accessible** — visible keyboard focus rings, `prefers-reduced-motion`
  support, ARIA-live toasts, labelled icon buttons.
- **Toasts** — lightweight confirmations (copied address, payment undone).

## Architecture

- **Next.js (App Router) + Tailwind**, mobile-first phone shell, no runtime UI deps.
- **`lib/store.tsx`** — a client-side state layer that *mirrors the on-chain
  contracts* (`WhitelistManager` + `SafeSendWallet`): contact statuses
  (pending/verified/suspended), the Safety-token acknowledgment, grace-period
  escrow, value caps, and practice mode. `checkSend()` mirrors the wallet's
  pre-flight guards. State persists to `localStorage` and is **swappable for
  live `wagmi`/`viem` calls** without touching the screens.
- **White-label**: the entire theme is driven by CSS variables in
  `app/globals.css` (`--brand`, `--ink`, etc.) and surfaced in
  `tailwind.config.ts` — a bank re-skins the wallet by overriding a handful of
  tokens.

## Demo notes

Cooldown and escrow timers are accelerated (20s / 45s) so the safety mechanics
are experienceable in one sitting; on-chain they're 1 hour each (see
`lib/types.ts`). "Simulate accept" buttons stand in for the recipient's
real-world acknowledgment. Reset anytime from **Settings → Reset demo**.
