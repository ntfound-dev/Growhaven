# Stellar / Soroban documentation

Growhaven's Stellar Testnet client is hosted at [Growhaven Stellar](https://growhaven-pi.vercel.app/app/stellar.html). The current Protocol 30 release has five verified gameplay contracts, 26 confirmed transactions and 83 assertions, signed Smart Account Kit / OpenZeppelin Relayer recovery proof, and a verified disposable TGROW constructor and supply. The public game still uses manual approval; conversion, public Auto-sign and physical-wallet acceptance remain open. See [current release evidence](current-status.md).

## Documentation

| Guide | Purpose |
|---|---|
| [Release status](current-status.md) | Verified contract IDs, CI, production release and limitations |
| [Architecture](architecture.md) | Contract boundaries, typed ABI and chain isolation |
| [Smart contracts](smart-contracts.md) | Responsibilities, state, authorization and lifecycle |
| [API reference](api-reference.md) | Numeric commands, direct signatures and errors |
| [State and storage](storage.md) | Data types, persistent keys, ownership and capacity |
| [Events](events.md) | Event payloads, filtering and reliable indexing |
| [Security model](security.md) | Trust boundaries, invariants and failure handling |
| [Developer guide](development.md) | Build, extend, test and verify contract changes |
| [Game economy](economy.md) | Production, Coin, escrow, token distribution and custody |
| [Production and facilities](production.md) | Role-specific workflows, timing, inputs and outputs |
| [Production catalog](catalog.md) | Exact crop, recipe, equipment and NPC quote tables |
| [Token distribution](token-distribution.md) | TGROW authorities, vesting, investor rounds and airdrop |
| [Run locally](getting-started.md) | Build and launch the client; reviewer checklist |
| [Wallet integration](wallet.md) | Manual signing, pending receipts and recovery |
| [Frontend integration](frontend.md) | State projection, facility routing, build and UI regression |
| [Multiplayer and chat](multiplayer.md) | Presence, privacy, moderation and preview gates |
| [Marketplace and NFT metadata](marketplace.md) | Storage pagination, escrow and metadata boundaries |
| [Testnet deployment](deploy-testnet.md) | Reproducible deployment and recovery |
| [Signed Testnet verification](testnet-verification.md) | Actual receipts and fees |
| [Population benchmarks](benchmarks.md) | Historical 1K/10K checkpoints and resource measurements |
| [Session security review](session-security-audit.md) | Internal findings and release gates |
| [Release history](release-history.md) | Historical SDK 26 evidence |
| [Session authorization](session-authorization.md) | Verified recovery-only lab; public activation disabled |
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
