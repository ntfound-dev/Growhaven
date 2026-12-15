# Stellar contracts — policy port

Initial Soroban source, derived from Gno baseline [876008b](https://github.com/ntfound-dev/Growhaven/tree/876008bf378a1d5323b9c89e3cfde3c8685c0a1e). This is not a deployed token or playable World.

- `grow`: read-only GROW V0.1.5.5 nine-pool policy and vesting projections.
- `world`: read-only World V0.1.6 starter terms, NPC cap and staking policy.
- No token supply, balances, mint, transfers, player creation, reward claims, escrow or custody are implemented. No second canonical GROW issuance is authorized.

Run `cargo test --manifest-path contracts/stellar/Cargo.toml --workspace` from the repository root. For Wasm use Stellar CLI compatible with SDK 30 and the `wasm32v1-none` target; target network compatibility, lockfile and build must be verified before any deployment. Native test fixtures are included; no local toolchain was available when preparing this commit.

[Stellar architecture](../../docs/technical/stellar/architecture.md)
