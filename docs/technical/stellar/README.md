# Stellar / Soroban documentation

Growhaven's Stellar Testnet integration is publicly hosted at [Growhaven Stellar](https://growhaven-pi.vercel.app/app/stellar.html). Five gameplay contracts are deployed. The signed smoke recorded 19 successful transactions and 53 assertions; the latest read-only marketplace RPC verification and four Stellar workflows passed. Physical-wallet acceptance, TGROW, automatic signing and external review remain open.

## Documentation

| Guide | Purpose |
|---|---|
| [Release status](current-status.md) | Verified contract IDs, CI, production release and limitations |
| [Architecture](architecture.md) | Contract boundaries, typed ABI and chain isolation |
| [Run locally](getting-started.md) | Build and launch the client; reviewer checklist |
| [Wallet integration](wallet.md) | Manual signing, pending receipts and recovery |
| [Multiplayer and chat](multiplayer.md) | Presence, privacy, moderation and preview gates |
| [Marketplace and NFT metadata](marketplace.md) | Storage pagination, escrow and metadata boundaries |
| [Testnet deployment](deploy-testnet.md) | Reproducible deployment and recovery |
| [Signed Testnet verification](testnet-verification.md) | Actual receipts and fees |
| [Population benchmarks](benchmarks.md) | Historical 1K/10K checkpoints and resource measurements |
| [Session authorization](session-authorization.md) | Proposed smart-account design; not enabled |
| [Reviewer guide](review.md) | Submission evidence and open gates |

## Source references

- [Rust workspace](../../../contracts/stellar/README.md)
- [ABI and opcodes](../../../contracts/stellar/ABI.md)
- [Contract architecture](../../../contracts/stellar/ARCHITECTURE.md)
- [Security audit](../../../contracts/stellar/AUDIT.md)
- [WASM size audit](../../../contracts/stellar/SIZE_AUDIT.md)
- [Wallet package](../../../packages/wallet/stellar/README.md)

Source-adjacent references may contain historical implementation notes. Current deployment and feature availability are governed by the release status above. This documentation covers Stellar only; Gno has its own technical documentation.

[Back to project documentation](../../README.md)
