# Stellar contract internal audit

Current evidence: [26 signed transactions and 83 assertions](https://github.com/ntfound-dev/Growhaven/actions/runs/50721128463), five verified core hashes/bindings, [TGROW constructor and reserve](https://github.com/ntfound-dev/Growhaven/actions/runs/50740710766), [recovery-only Relayer](https://github.com/ntfound-dev/Growhaven/actions/runs/50737161358). World 127137 B. This is evidence reconciliation, not a fresh independent security assessment. Historical findings below are not automatically closed. Open: maximal Player state, economic abuse and distribution fairness, persistent custody, settlement conversion, archive/restore/TTL, independent dependency and cross-contract audit, physical wallet acceptance. No mainnet.

---

## Historical engineering record — not current instructions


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

## Stage three — productive checkout capacity
Static catalog audit: full starter plus paid stock needs Farmer 34/45/56 units, Rancher 42/58/80, Chef 48/66/84, Craftsman 60/92/124 (Basic/Plus/Pro). Eight of twelve exceed the initial 48-unit warehouse if starter stock is retained. Added productive_capacity read with occupied (including order and barter reservations), additional, required, warehouse and shortfall; checkout rejects insufficient capacity before mint/payment. No silent upgrade or pack quantity change. Native matrix covers all twelve, insufficient capacity rollback, payment rollback, exact inventory/NFT delivery, one-time receipt and TGROW/Coin conservation. Fixture warehouse resizing is not a public bypass or proof of affordability. Stage-two CI 49725696376 was still running when checked; stage-three CI pending.

Stage-two CI 49725696376: 39 passed, one failed. The aggregate AVL test exceeded the SDK invocation limits (3,077,044,651 instructions, 182,074,970 memory bytes, 259 footprint entries, 129 write entries). This was a single artificial invocation containing all 384 updates and repeated full-tree verification. Revised test uses separate metered invocations for each update and node read; structural verification outside the contract. No resource-limit relaxation. The revised test still does not measure full World transaction cost or prove testnet readiness. New CI pending.

## Stage four — resource and bytecode screening
CI 49726095092 passed 41/41, including all twelve packs and metered AVL test. Unoptimized World WASM 189,782 bytes exceeds the conservative local 131,072-byte screening threshold by 58,710 bytes. Enable explicit CLI optimization, emit checksum and size report, retain artifacts even when the local size screen warns; strict preflight is required before deployment. Add native per-invocation resource sample for all four starters, production and order settlement. Native metering does not include Wasm execution/instantiation, actual transaction encoding or network simulation. Actual protocol and network limits must be retrieved separately. If optimized World remains oversized, reduce ABI/bytecode or split contracts with audited cross-contract authorization. No testnet or mainnet transactions submitted. New CI pending.

Stage-four CI 49727197672: all 42 native tests passed (6 GROW, 36 World). Build failed only because CLI 26 accepts `--optimize` as a flag, not `--optimize=true`. Native resources: Farmer starter 1,197,469 instructions / 5,640 written bytes; Rancher 1,961,353 / 7,460; Chef 2,132,273 / 6,416; Craftsman 2,222,465 / 6,404; harvest 895,985 / 3,788; order settlement 4,344,231 / 10,188. Correct flag and add read-only testnet config probe. Actual on-chain limits and optimized sizes still pending; no deployment.

## Stage five — optimized build and RPC remediation
CI 49730098927: 42/42 tests, optimized GROW 36,979 bytes, World 165,609 bytes (34,537 above local 128 KiB screen), RPC HTTP 403. Previous CLI failure resolved. Do not raise screening limit to hide oversize. Fifteen mutation functions now return unit instead of serializing Player; existing tests read Player afterward. State, authorization, catalog and gameplay logic unchanged. Additional section-size reporting supports evidence-led modularization if still oversized. RPC supports configurable HTTPS endpoint, retry for temporary HTTP failures, sanitized host-only report and explicit network identity check. Strict deployment size preflight fails closed when network is unverified or either size screen fails. New CI pending. No deployment.

## Stage six — modularization decision
CI 49730749364 failed with four E0609 assertions after the mutation-return ABI change; fixed all four assertions to read authoritative state after the write, preserving tests. Latest verified optimized artifact remains eb8cd2f (World 165,609 bytes). Dependency review in ARCHITECTURE.md identifies Ranking as first extraction candidate if the slim ABI still exceeds the size gate; keep shared productive state and Coin/escrow atomic in World. No speculative split, no feature removed. New CI pending.

## Stage seven — Ranking contract extraction
Verified pre-split CI 49731795697: 42/42, optimized World 163,949 bytes; TGROW 36,979. Separate AVL and rank finalization with immutable World binding, World-only write auth, bounded score batches and existing read facade. Move AVL stress test into Ranking, update World fixtures, add direct unauthorized-write tests. Retain all existing tests. CI now checks three optimized WASMs. No deployment or size-pass claim until verified. See ARCHITECTURE.md.

## Stage eight — immutable Rules extraction
Verified Ranking split CI 49732626308: 44/44; optimized World 160,758, Ranking 9,380, GROW 36,979 bytes. Live testnet protocol 30, max WASM 131,072, data entry 65,536, key 250. Move pure starter/production/crop/tool/NPC/Cafe/pack catalog data into separately built Rules WASM, keep ownership/stock/escrow/settlement in World. Verify exact code hash during deployment, immutable binding. Existing tests use real Rules and Ranking instances; add catalog checks. New CI pending.


## Third extraction — cosmetic catalog
Verified CI 49744699644: 45 native tests, four optimized contracts; World 154,004 bytes (code 111,348; data 9,040; spec 29,587), GROW 36,979, Ranking 9,380, Rules 14,949. Testnet protocol 30, contract cap 131,072; World remains 22,932 bytes over. Move only immutable cosmetic slots and the three pack catalogs to Rules v2; prices, pack masks, item order and slot IDs preserved. World remains responsible for owner authorization, payment, NFT mint, capacity and duplicate-pack prevention. World public ABI unchanged; constructor now requires Rules v2. Fresh deployment only; do not bind v1 Rules. Native parity assertions cover all three packs and representative slots; new CI and size pending. Market/Cafe, production and custody still share authoritative Player and NFT state; do not expose generic write/debit/mint APIs to split them. Further reduction requires measured code/spec review and narrow transaction boundaries; no deployment claimed.

## Stage nine — Settlement extraction
Verified CI 49746215290 (45 native tests), optimized World 153,666 bytes after cosmetic Rules v2. Split GROW custody and token payment execution from game ledger. Update exact allowance spender and tests, preserve both stake/conversion liabilities, explicit World-only authorization, owner withdrawal and atomic failure propagation. Add direct bypass regression. New CI pending, no deployment. Remaining World size and full contract-authorization integration must be verified.

Settlement CI 49753256436: 42 passed, four failed. Host Auth/InvalidAction on World fund_conversion and unstake_grow because owner require_auth existed only in nested Settlement call. Restore root owner authorization on both World facades; retain nested checks and strict auth recording. Add negative authorization assertions for both facades and unchanged allowance/principal. No disabled tests or relaxed auth. New CI pending.

## Stage ten — Commerce
Verified Settlement CI 49753747685 (46 native tests, World 150,339 bytes). Extract order/barter state transitions with immutable World binding and prior-record return. Preserve all Coin/inventory reservations and settlement in World. Add direct unauthorized transition and post-transition insufficient-stock rollback regression. NFT listings not moved. New CI pending.

## Stage eleven — measured size and boundary audit
CI #40: 47 native tests, six optimized artifacts. World 149,360 bytes; 108,029 code, 29,115 contractspec, 8,170 data, 4,046 other bytes. Live size gate fails. See [SIZE_AUDIT.md](SIZE_AUDIT.md) for resource evidence, state and auth risks, and staged experiment gates. Documentation-only review; no new contract changes.

ABI experiment A: 19 redundant World exports removed; tests routed directly, all native test semantics retained. Starter XDR value measurements added. See ABI.md; CI pending. No deploy or Gno change.

ABI experiment CI #42: Wallet AppKit passed; Stellar native test compilation failed with E0433 (no_std test logging needs explicit std import) and E0618 (local Rules address shadowed helper). Fixed both in tests, preserving the World consumer parity assertion. No contract logic or ABI change in this fix. CI rerun pending.

## Production Engine (Rules v3)
Verified CI #43: 48 tests, World 140,507 bytes (code 102,621, spec 26,299), 9,435 bytes above network cap. Starter Player XDR Farmer 3,120, Rancher 4,244, Chef 3,240, Craftsman 3,232 bytes. Reuse stateless Rules as Production Engine instead of seventh contract. Move animal care/feed/collect/project, bee care/production/project, breeding eligibility and timing, field environmental calculation and seven pure policy/read methods. World reads actual owned NFT state, computes trusted context flags, calls bound Rules v3, applies action-specific bounded stock/water/Coin and rank effects, saves atomically. No generic plan-apply API or untrusted user plan. No change to custody, escrow, Gno or token standard. World still stores aggregate Player; maximum-state tests remain outstanding. Require exact Rules v3 code hash at deployment. Native CI and WASM result pending; altered error precedence for invalid multiple conditions should be regression-reviewed. No testnet deployment.

## Typed command experiment
CI #44 passed 49 native tests, six builds; World 137,850 bytes (6,778 over verified cap), Rules v3 32,178 bytes. 78 repetitive player/participant mutation exports consolidated into one execute with 30 WorldCmd payload variants and four tagged success variants. Numeric opcodes group equal shapes to avoid repeating typed decoding. No batching, no generic raw Val setter, no global auth bypass; original domain auth checks and effects remain intact. Test callsites now invoke typed API directly (395 invocations), adapter routing map and automated JS route assertions added. No change to network cap, Gno, token standard or number of contracts. Optimized WASM and test outcomes pending. Existing single Player storage key preserved; do not centralize multi-player or escrow writes into an unsafe universal state save.

## Numeric dispatch and centralized Player codec
CI #45: 49 tests, 78 logical routes, World 137,628 B (code 106,758; spec 20,187; data 8,495); 6,556 B over cap. Numeric opcode groups now decode bounded exact-arity Vec<Val> with shared non-inlined type conversion, with original domain handlers unchanged. Player read/write/active/save boundaries are non-inlined; creation and starter writes share the codec without introducing extra ranking sync. Four scalar and four address getters consolidate to two. Source comments document storage, authorization, result/error and opcode invariants. Previous tagged command types are test-only; storage/cross-contract contracttype attributes retained. No bitmask or item-ID migration in this batch, no change to Gno or token standard. Native tests, WASM size and testnet deployment gate pending. Numeric ABI requires actual spec-aware ScVal transport before use.

## Security review — numeric ABI and release gates (2026-12-16)

Verified CI 49773398913: 50 native tests, World 129,225 B; six optimized contracts within the live 131,072 B limit. CI 49775011683: 51 native tests, World 129,742 B; public Rustdoc increased contract-spec metadata. Commit cc651ce retained source comments without public Rustdoc and added rejection coverage for all 78 opcode routes. CI 49775909397 was running at review time. Rejection under one unsigned fixture is not a complete authorization proof for every reachable state.

### Threat model and remaining gates

| Area | Existing invariant / evidence | Release condition |
|---|---|---|
| Coin and escrow | Checked issuance/spending; locked Coin included in balance cap; 48-order state machine | Test mixed production, NPC, Cafe, barter, reward and conversion against actual WASM and RPC budgets |
| NFT | OZ ownership; nontransferable titles; listing nonce and expiry; atomic transfer/payment | Test all asset classes with full portfolios, signed wallet invocations and failed payments |
| GROW | Fixed reserve, separate authorities, capped entitlements, replay protection | Independent review of distribution, keys, token code hash and custody |
| Sybil | One starter per address, not one per human; referral requires reviewed evidence | Never fund real-value conversion or reward distribution until abuse economics and identity/admission policy are approved |
| Ranking | World-only writes; bounded batches; finalized past week once | Measure large trees and wash-trade incentives; do not equate ranking points with real profit |
| Storage | Persistent entries extend on access; instance bindings are separate | Exercise archived code, instance and related storage keys on testnet; do not treat an archive as missing/new state |
| Deployment | Immutable module references and version/back-reference checks | Verify all six WASM hashes and predicted addresses against actual deployed code and network |

Added tests: repeated starter and character creation across four roles, disabled conversion, and synthetic populated Player XDR size screening. These fixtures do not mint fake assets in production or establish a worst-case on-chain resource bound. The full 240-entry inventory is deliberately more diverse than the real catalog. New CI pending.

### TTL and recovery procedure (testnet)

Persistent TTL is measured in ledgers, not seconds. Existing custom storage helpers target 518,400 ledgers capped by network maximum and extend when below half that target; this does not maintain every related entry automatically. Instance bindings, contract WASM, OZ ownership/balances, counters, grant receipts, escrow and reward indexes must be considered independently. Monitor live-until ledger for the full footprint. Before expiry, extend the relevant persistent entries and contract instance/code with network tooling. If archived, simulate the actual invocation, follow the RPC restoration requirements and, if necessary, restore the exact persistent footprint using the official CLI; then resimulate before signing. Never reinitialize an archived account, reset a nonce/counter or create replacement ownership.

Acceptance: preserve pre-archive values and hashes; restore a player and its name index/ownership, a market escrow, a ranking tree path, a used claim receipt and custody accounting. Re-run replay rejection, balance conservation and authorized recovery; record ledger sequence, footprint, fee and resource results. This exercise has not yet run against deployed contracts.

References: https://developers.stellar.org/docs/tools/cli/cookbook/restore-contract-storage and https://developers.stellar.org/docs/tools/cli/cookbook/restore-contract-instance.

### Release decision

Testnet-only candidate. Start with Settlement Disabled and Review Disabled; verify six hashes and reciprocal bindings. Do not enable TestSettlement/TestCommerce with a real-value token or treasury; those configuration labels do not enforce network identity. Keep controller/registrar/reviewer/treasury keys separate. No mainnet authorization, independent audit, wallet signature integration, or testnet archival/resource acceptance has been established. Do not describe internal review as certification.
