# Stellar contracts — stateful port

Separate Soroban candidate based on the Gno V016 World and V0155 allocation policy. Uses the pinned OpenZeppelin Stellar Contracts 0.7.2 fungible implementation with Soroban SDK 26.1.0 (the SDK version used by that release). No deployment or canonical cross-chain issuance is authorized.

- `grow`: SEP-41 token candidate using OpenZeppelin Base and FungibleBurnable, six decimals, one-time constructor reserve of 100M **TGROW** held by the contract itself. No public mint or reserve distribution entrypoint. Nine-pool policy and vesting projections are retained; actual distribution, investor grants and airdrop remain unimplemented.
- `world`: durable wallet-authenticated character and atomic permanent profession starter for all four roles. One-time 20 Coin issuance, per-role stock/tool/animal entitlement records and one property title, shared wheat-seed purchase quota and Coin spend accounting. Property/tool/animal records are not SEP-50 NFT assets yet.
- Production, care, cross-player trading, full NPC market, referral, staking custody, rewards, conversions and checkout are not yet implemented. Conversion and paid checkout remain closed.

Run `cargo test --manifest-path contracts/stellar/Cargo.toml --workspace`. CI also compiles for wasm32v1-none. Check the resulting artifacts, dependency lock, resource budgets and testnet protocol compatibility before deploying with Stellar CLI. Source changes alone do not establish build success.

See [Stellar architecture](../../docs/technical/stellar/architecture.md). Gno contracts and deployment are unchanged.
