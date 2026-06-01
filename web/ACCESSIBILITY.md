# SafeSend — Accessibility

Banks have hard accessibility obligations (ADA / Section 508 / EN 301 549, which
lean on WCAG 2.1 AA). A wallet they'd white-label has to clear that bar, so the
UI was expert-evaluated and remediated against WCAG 2.1 AA.

## Color contrast — measured (WCAG AA requires 4.5:1 for normal text)

Ratios computed in-browser from `getComputedStyle`, both themes:

| Element | Light | Dark |
| --- | --- | --- |
| Primary button label (white on brand) | 5.01 | passes (dark ink on bright brand) |
| Link / accent text ("See all") | 4.65 | 8.84 |
| Muted body text | 5.25 | 8.03 |
| Tertiary / section labels (`--faint`) | 4.64 | 6.84 |
| Inactive tab labels | 4.64 | 5.43 |

The brand was deepened from `#0DA87C` (≈3:1 with white — failing) to `#0A7F59`
(≈5:1) precisely so button labels and links meet AA. The `--faint` token was
tuned in both themes for the same reason.

## Other AA / usability measures

- **Keyboard focus** — visible `:focus-visible` ring on every interactive element.
- **Reduced motion** — `@media (prefers-reduced-motion: reduce)` neutralizes
  animations/transitions.
- **Dialogs** — bottom sheets and the lock screen use `role="dialog"`,
  `aria-modal`, an accessible label, Escape-to-close, and move focus into the
  panel on open.
- **Status updates** — toasts are an `aria-live="polite"` region.
- **Labelled controls** — icon-only buttons (close, copy, keypad delete) carry
  `aria-label`s; avatars are `aria-hidden`.
- **Targets** — primary actions are ≥44px tall.

## Known follow-ups

- Full focus *trap* within sheets (currently focus moves in + Escape closes, but
  Tab can still leave the panel).
- Screen-reader pass with VoiceOver/TalkBack on a device.
- Automated axe-core run wired into CI.
