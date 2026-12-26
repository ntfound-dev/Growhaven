# Stellar / Soroban architecture

Release baseline: [current status](current-status.md). Five gameplay contracts are deployed on Testnet. The local V0.1.6 candidate keeps World as the NFT and Coin authority; Commerce owns vehicle charges, GROW listings/orders/offers, and Cafe writes; Settlement holds GROW escrow when a test token and treasury are bound. Live Testnet addresses are unchanged. A disposable TGROW constructor/supply proof is verified; it must never be activated in the game. The browser client is hosted in production, with manual wallet authorization.

```mermaid
flowchart TD
    UI[Growhaven 3D assets and client] --> N[Explicit network selection]
    N --> G[Gno adapter]
    G --> O[Adena / Onyx]
    N --> S[Stellar adapter]
    S --> V[Varial manual approval]
    S --> W[World]
    W --> R[Rules]
    W --> K[Ranking]
    W --> C[Commerce]
    W --> T[Settlement - Disabled]
    T -. future separate authorization .-> X[TGROW proof - not bound]
    S --> P[Optional Redis presence]
```

| Module | Responsibility |
|---|---|
| World | Identity, permanent profession, NFT ownership, Coin, production, inventory, authorization and escrow |
| Rules | Catalogs, production calculations and policy |
| Ranking | Rankings with a World binding |
| Commerce | Order and barter lifecycle; World retains escrow custody |
| Settlement | Staking, custody and payment; Disabled in this deployment |
| TGROW | SEP-41 disposable proof, fixed 100 million reserve and two constructor authorities; not bound to Settlement |

For the complete storage, authority and lifecycle explanation, read [smart contracts](smart-contracts.md). See [economy](economy.md) for worked examples and [API reference](api-reference.md) for exact calls.

World exposes `execute(actor, opcode, args: Vec<Val>)`. The 78 logical mutation routes use a stable numeric ABI: do not renumber or replace typed ScVal with generic JSON. Read routing selects the proper module. See [routes](../../../packages/wallet/stellar/routes.mjs), [ABI](../../../contracts/stellar/ABI.md) and [source architecture](../../../contracts/stellar/ARCHITECTURE.md).

## Isolation and authority

The client shares 3D assets and scene builders but separates network, wallet, account, contract IDs, read schema, session, cache and transaction journal. The chosen chain is authoritative; browser and Redis state confer no ownership. Never reuse a Gno key for Stellar, or treat Coin, NFT or GROW as transferable across networks. No bridge or second canonical GROW supply is approved.

The adapter validates passphrase and contract manifest, encodes ScVal, simulates, displays fees, requests wallet approval, submits, waits for a receipt and refreshes state. An envelope signature is not universally equivalent to Soroban authorization. See [wallet integration](wallet.md) and [session authorization](session-authorization.md).

See [frontend integration](frontend.md) for the concrete browser modules, build flags, lifecycle and facility routing.

Presence peers are presentation only. They do not grant authority to enter or change another player's estate, inventory or economy. Chat proofs are independent of transaction approval.

## Evidence boundary

Four professions completed enrollment and one production cycle each through the SDK; NFT ownership and ranking were checked; order escrow, delivery, barter and NFT transfer passed 26 signed transactions and 83 assertions. Browser fixture tests cover role panels, movement, wardrobe, Village, wallet flows and trade lookup. These are not a full physical-wallet demo or proof of all market transitions. Internal review and OpenZeppelin dependencies do not replace an independent integration audit. See [signed verification](testnet-verification.md) and [audit](../../../contracts/stellar/AUDIT.md).

References: [Stellar developer documentation](https://developers.stellar.org/), [OpenZeppelin Stellar Contracts](https://docs.openzeppelin.com/stellar-contracts).

The separate recovery-only smart-account lab uses Smart Account Kit 0.11.1 and Relayer v1.10.0. See [live proof](https://github.com/ntfound-dev/Growhaven/actions/runs/50737161358); public Auto-sign remains disabled.
