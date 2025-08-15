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
- Users interact through simple commands:
- AI-powered logic parses, validates, and confirms before execution.
- No blockchain knowledge required.

### 🛡️ Security & Compliance
- Optional cooldown timers after adding new whitelist entries.
- Role-based access: Admin, Signer, Viewer.
- Recovery options: Social recovery or institution-controlled keys.
- Transaction logging and rate limits for audit compliance.

---

## 🏦 Institutional Banking Features

### 1. Subdomain-Based User Management
- Banks can issue verified ENS subdomains (e.g., `john.bankofhawaii.eth`)
- Enables internal payment routing, employee verification, and branch-specific wallets.

### 2. Bank-Led Recovery / Compliance System
- Institutional recovery features tied to internal KYC/AML systems.
- Admin key rotation, employee offboarding, and multi-factor authentication.

### 3. Recurring & Scheduled Payments
- Native support for scheduled transactions like payroll, vendor payments, etc.
- Examples:

### 4. On-Chain Invoicing + Payment Requests
- Allow verified users or vendors to send payment requests.
- Requests can be confirmed by a recipient before real funds move.

### 5. Multi-Wallet Roles & Delegation
- Fine-grained permissions for enterprise wallets.
- Examples: viewer-only access, signer roles, multi-approver setups.

### 8. Zero-Knowledge Payment Proofs (Advanced)
- Integrate zk-proof frameworks (e.g., Aztec, Noir) for private transfers.
- Banks can verify payments happened without revealing amount or parties.

---

## 📦 Tech Stack

- **Smart Contracts:** Solidity (ENS, whitelist, Safety token)
- **Frontend:** React + Tailwind + WalletConnect + GPT (NLP parsing)
- **ENS & DNS:** ENS Registry + DNSSEC validation
- **Verification Token:** Custom ERC-20: `Safety`

---

## 🧱 Architecture Overview

```mermaid
graph TD
A[User Input (Natural Language)]
B[NLP Parser]
C[ENS Name + DNS Verified?]
D[Is Whitelisted?]
E[Send Funds]
F[Send Safety Token]

A --> B --> C --> D
D -->|Yes| E
D -->|No| F


