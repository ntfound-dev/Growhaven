# Stellar audit baseline — 2026-12-16

Scope: source review of World and TGROW at 98a1cd2 and first remediation batch. Internal review only, not an independent security certification.

## Verified baseline
- GitHub Actions Stellar run 49715770488: 34 native tests, both WASM builds successful.
- Native tests do not establish on-chain CPU, memory, footprint, fee or ledger-entry compliance.

## Remediation in this batch
- Starter hammer/saw/anvil have Craftsman role and repair durability, without opening an unrestricted mint path.
- Tool relocation increments repair nonce to invalidate outstanding quotes, including return to former owner.
- Add negative-auth regression tests for character actions, NFT transfer/listing, order acceptance/cancellation, repair and TGROW reserve/distribution. Permissionless expiry refunds the original buyer.
- Replace obsolete README feature status with current candidate state.

## Release blockers
1. Testnet: verify current protocol settings, deploy optimized WASM with explicit constructor args, simulate each transaction, capture fee, instruction, memory, read/write bytes and footprint. Native success is not a resource acceptance test. World WASM currently 188,301 bytes; compare against actual network configuration and optimize/split if necessary.
2. Storage: Player is a large aggregate record; maximum inventories, 48 animals, 24 colonies/hives and rank updates need worst-case budget tests. Verify TTL archival/restore for player, ownership, global counters, pools, AVL nodes, escrow and custody. No migration of earlier candidate layout is provided.
3. Economy: starter common supplies plus role supplies need canonical parity review. Paid packs may exceed warehouse capacity; explicit preflight and full 12-pack capacity/rollback matrix needed. Sybil, wash trades, daily ordinal fairness, NPC profitability and sustained Coin inflation require simulation. No audited liquidity/treasury release, paid presale or GROW Cafe/repair settlement yet.
4. Authority: validate actual token code/address and testnet network in deployment manifest. Separate controller, registrar, treasury and reviewer keys; document custody and recovery. Test mode enum is not a network gate. Manual referral review is not identity proof.
5. Tests: full authorization matrix with explicit invocation scopes, fuzz/state-machine tests for Coin/escrow, NFT portfolio ownership, stake principal and distribution conservation, positive stake recycling, AVL balance and large-N resource measurements. Existing tests mostly use mocked auth; new negative tests are not full signature integration.
6. Frontend: ABI bindings, network isolation, transaction simulation/signing, errors and wallet acceptance before exposing Stellar. Preserve Gno production routing.

No claim of mainnet readiness. New CI pending.

## Stage two — invariant regression
Verified stage-one CI 49718619916: 37 native tests (6 TGROW, 31 World), WASM 42,057 / 188,341 bytes. Added 128-entry AVL structural test with 256 score updates, validating ordering, subtree size, height, balance and exact rank; explicitly unlimited aggregate native test budget, not a network benchmark. Added 48-order state machine exercising cancel, accepted expiry, release and delivery, replay rejection and Coin/escrow/stock conservation. Added isolated positive staking reward-book test showing subsequent-day spending cannot fund the preceding allocation and each entitlement is claimed once. New CI pending. Full testnet resource simulation, pack capacity matrix and economic abuse tests remain release blockers.
