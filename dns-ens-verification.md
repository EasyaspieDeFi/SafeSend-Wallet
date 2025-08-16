# 🌐 DNS + ENS Verification

Users or companies can link their domain to ENS via a DNS TXT record.

## 🔍 Format
```
example.com TXT "a=alice.eth"
```

## 🔐 Auto-Approval
If both users are verified and domain → ENS records match:
- The whitelist handshake is skipped
- Funds can move without additional approval
