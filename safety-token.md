# 🧪 Safety Token

The Safety Token is a custom ERC-20 used for non-monetary verification between users.

## 🔧 Purpose
- Simulate intent before funds move
- Provide an on-chain trust trail
- Whitelist recipient ENS names after confirmation

## 🔁 Lifecycle
1. User A sends 1 Safety to `bob.eth`
2. `bob.eth` sees prompt to acknowledge
3. Once acknowledged (gasless), Safety is burned
4. `bob.eth` becomes a trusted contact

## 🔥 Gasless Acknowledgment
- A relayer handles on-chain burn/acknowledge calls
- Receiver signs a message off-chain
- Relayer executes the burn+whitelist call
