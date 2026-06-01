# 🧱 Security Core (on-chain)

The contract layer that makes it structurally hard for a beginner to send funds
to the wrong place. Every safeguard below is enforced on-chain in
`SafeSendWallet.sol` + `WhitelistManager.sol`.

## 🔒 Address Pinning
- When a contact is added, the address its ENS name resolves to is **pinned**.
- Before every send the wallet re-resolves the name and requires the live
  address to still equal the pinned one.
- If the name expires, is re-registered, or its record changes, the send is
  blocked. An off-chain monitor can call `suspendContact` to freeze it.

## 🪪 Safety-Token Acknowledgment (gasless)
- New contacts start `Pending` and cannot receive funds.
- The recipient signs an EIP-712 `AcknowledgeSafety` message off-chain.
- A relayer submits it; the contract verifies the signature, burns 1 Safety
  token from the recipient, and flips the contact to `Verified`.
- A 1-hour cooldown then applies before funds may move — a speed bump against
  rushed first sends.

## 💸 Wrong-Amount Protection
- **Per-transfer cap** and **rolling daily cap**, set globally and overridable
  per contact.
- **Anomaly guard:** a transfer more than 10× the last settled amount is blocked
  unless the owner explicitly passes `overrideAnomaly = true`.

## ⏳ Reversible First Sends
- The **first** transfer to any contact is held in escrow for a grace period
  (default 1h) instead of going out immediately.
- Owner can `cancelPending` during the window; anyone can `claim` after it.
- Subsequent sends to the same contact go through immediately.

## 🛡️ Token Allowlist (approval shield)
- The wallet only sends ERC-20s that the owner has explicitly allowlisted.
- It never grants arbitrary `approve` allowances, closing the drainer vector.

## 🧪 Practice Mode
- Clamps every transfer to a tiny ceiling (default 0.001 ETH) so a new user can
  rehearse the full add → verify → send flow with negligible risk.

---

## 🔜 Off-chain layer (phase 2)
These extend the core but live outside Solidity:
- **ENSIP-15 normalization + homoglyph detection** — done in the frontend; the
  contract stores `keccak256(normalizedName)` so the on-chain hash always
  matches the name the user actually saw.
- **Resolution monitor** — watches pinned names and calls `suspendContact` when
  a live resolution diverges.
- **Relayer service** — submits gasless `acknowledgeSafety` calls.
- **ERC-4337 seedless account + social recovery** — removes the seed-phrase
  footgun; a larger architectural change layered on top of this wallet.
- **Natural-language interface** — parses intent, then drives these same calls.
