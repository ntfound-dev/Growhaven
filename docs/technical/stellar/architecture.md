# Stellar integration plan

Status: stateful candidate source port, December 16, 2026. The [Soroban crates](../../../contracts/stellar/README.md) now implement a locked OpenZeppelin SEP-41 test token reserve, character identity, permanent profession starter records, base Coin issuance and wheat-seed purchase accounting. Build/test evidence, resource simulation, full production/trade, NFT assets, Stellar wallet integration and deployment remain outstanding. No canonical GROW issuance is authorized. Preserve the existing Gno client and its independent ledger. Stellar Full Orbit accepts testnet according to its published event description; confirm the official rules and eligibility before submission. This design is not a bridge or an assertion of interoperable balances.

## Architecture

```mermaid
flowchart TD
    A[Shared Growhaven 3D client] --> B[Explicit network selection]
    B --> C[Gno adapter - existing]
    B --> D[Stellar adapter - proposed]
    C --> E[Adena and Onyx World/Market]
    D --> F[Stellar wallet and RPC]
    F --> G[Soroban World contract - proposed]
    A --> H[Shared rendering and input]
```

Keep shared visual assets and scene code. Separate account, network, contract identifier, read schemas, transaction builders, authorization, confirmation, inventory and pending journals. No browser cache or Redis record can confer game ownership. No Gno wallet key is reused as a Stellar key. Do not present unsupported features as working on both networks.

## Initial playable scope

Target one complete, meaningful workflow rather than porting the entire economy simultaneously: separate Farmer and Chef testnet accounts; one-time character/role and starter; Farmer plants and harvests wheat; an authorized trade transfers goods and game Coin atomically; Chef consumes wheat to prepare bread; both accounts read confirmed state. Scope depends on implementation capacity. Remaining Rancher, Craftsman, staking, referral, NFT catalog and advanced market flows remain unsupported until separately implemented and tested. No paid GROW sale, public conversion, bridge or real-value token issuance is in the initial scope.

Suggested unified Soroban World, modular Rust source within contracts/stellar, chain-specific adapter within app/chain/stellar, tests within the existing tools/tests structure where practical. Keep one reviewed entry surface; Cargo conventions and native Rust tests may require adjacent test files. Do not introduce duplicate game scene trees or force identical Gno ABI onto Soroban.

## Stellar-specific requirements

Use pinned compatible Stellar CLI, Soroban SDK and JavaScript SDK versions after checking current official documentation. For testnet funding, use Friendbot with a dedicated disposable account. Authorization must be enforced in contract methods using the actual Stellar authorization context. Validate starter uniqueness, role, inventory, readiness, arithmetic, payment and delivery. Use persistent storage for durable game state, with explicit TTL/archival and restoration policy; temporary storage must not hold irreplaceable balances or claim rights. Measure resource budgets using target-network simulation. See [Stellar developers](https://developers.stellar.org/), [storage](https://developers.stellar.org/docs/learn/fundamentals/contract-development/storage), [OpenZeppelin Stellar Contracts](https://docs.openzeppelin.com/stellar-contracts). Use maintained audited components when appropriate; library audits do not audit Growhaven integration.

## Acceptance and evidence

- Record the event-period baseline commit and exact new contribution. Obtain organizer confirmation on reuse of existing game and source license. Original software and associated documentation are MIT-licensed; original standalone media and branding have separate terms. Confirm that the asset scope and existing-project contribution meet organizer requirements.
- Verify native Rust/Soroban tests, including unauthorized calls, duplicate starter, stale or premature harvest, insufficient stock/balance, failed trade rollback, wrong network and replay. Compare shared domain behavior against relevant Gno invariants, not Gno gas figures.
- Deploy only to funded Stellar testnet after exact build and test review; publish actual contract ID, network, source commit and confirmed transaction hashes. Do not invent deployment proof.
- Integrate actual wallet approval and RPC confirmation into the shared game. Reconcile both accounts after settlement. Keep Gno Onyx fully functional.
- Provide setup, environment template without secrets, verified single demo command, and reviewer walkthrough. Explicitly list unsupported features. No mainnet deployment or independent audit claim.

The [reviewer guide](review.md#stellar-full-orbit-preparation) separates event-specific judging and outstanding gates. See [migration and compatibility](../gno/migration.md) for independent network identities. A future canonical GROW cross-chain strategy requires separate supply, custody, bridge and governance review; no second canonical supply is approved.
