# Stellar contracts — stateful port

Separate Soroban candidate based on the Gno V016 World and V0155 allocation policy. Uses the pinned OpenZeppelin Stellar Contracts 0.7.2 fungible implementation with Soroban SDK 26.1.0 (the SDK version used by that release). No deployment or canonical cross-chain issuance is authorized.

- `grow`: SEP-41 token candidate using OpenZeppelin Base and FungibleBurnable, six decimals, one-time constructor reserve of 100M **TGROW** held by the contract itself. No public mint or reserve distribution entrypoint. Nine-pool policy and vesting projections are retained; actual distribution, investor grants and airdrop remain unimplemented.
- `world`: durable wallet-authenticated character and atomic permanent profession starter for all four roles. One-time 20 Coin issuance, per-role stock/tool/animal entitlement records and one property title, NPC commodity purchase and sale quotas and Coin spend accounting. Property/tool/animal records are not SEP-50 NFT assets yet.
- Starter production candidate: one Farmer crop slot (14 crop types), hen/cow care and collection, 24 Chef recipes and Craftsman material recipes, tool wear, needs/recovery, warehouse cap and ledger-based timers. Full Gno parity is not established: weather/pest treatment, troughs, equipment recipes and expanded facilities, bee colony, breeding, NFT minting, market indexing and scoring, Cafe service, referral, staking custody, rewards, conversions and checkout remain outstanding. Conversion and paid checkout remain closed.

Run `cargo test --manifest-path contracts/stellar/Cargo.toml --workspace`. CI also compiles for wasm32v1-none. Check the resulting artifacts, dependency lock, resource budgets and testnet protocol compatibility before deploying with Stellar CLI. Source changes alone do not establish build success.

See [Stellar architecture](../../docs/technical/stellar/architecture.md). Gno contracts and deployment are unchanged.

The crop and Chef recipe base tables are copied from Gno `world/production.gno` and `world/v01-kitchen.gno`. This does not establish full inventory sourcing, care, nutrition, NFT equipment, or Cafe parity.

NPC commodity buys/sales use the Gno price table, 12 general purchase units, 4 separate Farmer fertilizer units, 28 Farmer/12 other sale units and 240 gross Coin per UTC day. Cafe service is not yet available; its future income must share this cap. The generic tool quote is excluded until the asset lifecycle is ported. No runtime verification is claimed for this change.

Coin orders and barter now use durable escrow records, reserved warehouse capacity and bounded active counts. Custom workshop orders require a Craftsman. Expiration refunds the original escrow without issuing Coin; accepted orders can be released, delivered or expired. NFT listings, GROW settlement, ranking and trade-based rewards remain unimplemented. The implementation is a candidate pending native tests, WASM and resource-budget verification.
