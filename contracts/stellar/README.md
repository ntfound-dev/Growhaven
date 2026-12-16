# Stellar contracts — stateful port

Separate Soroban candidate based on the Gno V016 World and V0155 allocation policy. Uses the pinned OpenZeppelin Stellar Contracts 0.7.2 fungible implementation with Soroban SDK 26.1.0 (the SDK version used by that release). No deployment or canonical cross-chain issuance is authorized.

- `grow`: SEP-41 token candidate using OpenZeppelin Base and FungibleBurnable, six decimals, one-time constructor reserve of 100M **TGROW** held by the contract itself. No public mint or reserve distribution entrypoint. Nine-pool policy and vesting projections are retained; actual distribution, investor grants and airdrop remain unimplemented.
- `world`: durable wallet-authenticated character and atomic permanent profession starter for all four roles. One-time 20 Coin issuance, per-role stock/tool/animal entitlement records and one property title, NPC commodity purchase and sale quotas and Coin spend accounting. Character, property, tool and livestock titles now mint into one typed OpenZeppelin SEP-50 candidate collection. Productive state remains bound to its original owner.
- Starter production candidate: one Farmer crop slot (14 crop types), hen/cow care and collection, 24 Chef recipes and Craftsman material recipes, tool wear, needs/recovery, warehouse cap and ledger-based timers. Full Gno parity is not established: weather/pest treatment, troughs, equipment recipes and expanded facilities, bee colony, breeding, NFT transfers and cosmetics, market indexing and scoring, Cafe service, referral, staking custody, rewards, conversions and checkout remain outstanding. Conversion and paid checkout remain closed.

Run `cargo test --manifest-path contracts/stellar/Cargo.toml --workspace`. CI also compiles for wasm32v1-none. Check the resulting artifacts, dependency lock, resource budgets and testnet protocol compatibility before deploying with Stellar CLI. Source changes alone do not establish build success.

See [Stellar architecture](../../docs/technical/stellar/architecture.md). Gno contracts and deployment are unchanged.

The crop and Chef recipe base tables are copied from Gno `world/production.gno` and `world/v01-kitchen.gno`. This does not establish full inventory sourcing, care, nutrition, NFT equipment, or Cafe parity.

NPC commodity buys/sales use the Gno price table, 12 general purchase units, 4 separate Farmer fertilizer units, 28 Farmer/12 other sale units and 240 gross Coin per UTC day. Cafe service is not yet available; its future income must share this cap. The generic tool quote is excluded until the asset lifecycle is ported. No runtime verification is claimed for this change.

Coin orders and barter now use durable escrow records, reserved warehouse capacity and bounded active counts. Custom workshop orders require a Craftsman. Expiration refunds the original escrow without issuing Coin; accepted orders can be released, delivered or expired. NFT listings, GROW settlement, ranking and trade-based rewards remain unimplemented. The implementation is a candidate pending native tests, WASM and resource-budget verification.

NFT ownership uses OpenZeppelin Base in the same World contract. There is no public mint or burn. Character creation and starter issuance mint atomically. Productive owner transfers and nonce-checked Coin listings move the NFT and its gameplay state atomically. Generic approvals remain disabled. Animals must have no uncollected output or manure and the recipient must have a free starter ranch slot. Tools preserve durability and require a matching profession and free tool-kind slot. Listing blocks animal actions and tool bonuses. Character and starter-property transfers stay permanently disabled. The base URI is empty until real metadata is published. Character and starter-property titles must remain non-transferable thereafter. No claim of separate Gno-compatible collection IDs or full SEP-50 interoperability is made.

WASM compilation uses verified Stellar CLI 26.0.0 and `stellar contract build --locked` to support SDK spec shaking. The previous 13 native tests passed; WASM build and the new productive transfer tests need verification.
