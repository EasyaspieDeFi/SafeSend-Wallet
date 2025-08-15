# 🛡️ SafeSend Wallet

**SafeSend** is a highly secure, ENS-based Ethereum wallet designed for banks, institutions, and safety-conscious users. It eliminates errors, phishing risks, and unauthorized transfers by enforcing a strict whitelist system, DNS verification, and a plain-English user interface.

---

## 💡 Core Features

### ✅ ENS-Only Sending
- Transactions are only allowed to ENS names (e.g. `alice.eth`), never raw `0x` addresses.
- ENS subdomain support (e.g. `user.bank.eth`) for enterprise-scale deployments.

### 🔐 Whitelist Enforcement
- Users must whitelist an ENS name before funds can be sent.
- Prevents mistaken or malicious transfers.

### 🌐 DNS + ENS Auto-Verification
- Domains (like `example.com`) can link to ENS names using a DNS TXT record.
- If both parties are verified SafeSend users, the transaction is auto-approved without manual verification.
- Fast and trustless onboarding for businesses and public entities.

### 🧪 Safety Token Verification
- `Safety` is a custom ERC-20 token used to simulate and verify trust before real funds are sent.
- Users send a `Safety` token to verify ownership of an ENS address.
- Once received (and optionally acknowledged), the recipient is whitelisted.

### 🧠 Natural Language Interface
- Users interact through simple commands: "Send $500 to mike.boh.eth"
