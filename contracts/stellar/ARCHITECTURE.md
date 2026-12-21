# Stellar architecture decisions

Current: World owns gameplay, inventory, Coin, NFT and escrow; Rules immutable catalogs and calculations; Ranking World-bound rankings; Commerce lifecycle; Settlement Disabled; Grow disposable verified proof only. Five gameplay instances, six core artifacts and three session lab artifacts. Numeric dispatch supersedes tagged input. World 127137 B. See [verified release](../../docs/technical/stellar/current-status.md). No in-place migration or arbitrary generic state setter.

---

## Historical engineering record — not current instructions


Date: 2026-12-16. Scope: source dependency review at 7dcbef2, preceding verified optimized build at eb8cd2f. Internal engineering audit, not independent security certification.

## Evidence

- CI 49730098927: 42/42 native tests, optimized TGROW 36,979 bytes and World 165,609 bytes. World exceeds 131,072-byte local screen by 34,537 bytes (26.35% over limit; needs 20.85% reduction from that artifact).
- CI 49730749364 failed compiling tests: four assertions still dereference Player from mutation methods now returning unit. Update these assertions to read state after successful mutation. No assertions removed. No new optimized size available yet.
- Live RPC returned HTTP 403; live testnet limit unverified. See https://lab.stellar.org/network-limits and https://github.com/stellar/stellar-dev-skill/blob/main/skills/smart-contracts/SKILL.md. Cross-contract calls are not free and use separate storage contexts: https://developers.stellar.org/docs/learn/fundamentals/contract-development/contract-interactions/cross-contract.

## Dependency audit

| Boundary | Existing dependencies | Decision |
|---|---|---|
| World / player | Coin, locked Coin, inventory, reserved warehouse, character/profession, property, productive state | Keep authoritative. No public generic setter, debit/credit, mint or spend. |
| Production and Assets | Crop, animal, hive, tool state, ownership, capacity, listing locks; transfer moves state | Keep together initially. Splitting here creates high-frequency cross-contract dependencies. |
| Market, Cafe, Workshop | Two players, escrow, stock, tool durability, ranking/referral hooks | Keep transaction settlement with World. |
| Ranking | AVL state and derived metrics; player::save sync, referral qualification; rank lookup currently reads player ID | First candidate to extract if bytecode still over limit. External state only receives validated scores from World. |
| Daily | Spending checkpoint before Coin burn, conversion exclusion, stake eligibility, issue on claim | Do not move with ranking automatically. Must preserve atomic checkpoints and reward conservation. |
| Social | Referral indexes/reviews plus cosmetic ownership and reward NFT mint | Do not move wholesale. Cosmetic and milestone NFTs are World assets. Separate referral-only state only if needed, with narrow hooks. |
| Staking, conversion, checkout | Actual SEP-41 allowance/transfer, stake principal, conversion reserve, Coin debit, NFT delivery | Do not separate blindly; custody address changes and payment must remain atomic. Extract only after dedicated custody and rollback design. |
| GROW | Standalone SEP-41, allocations/vesting, airdrop | Already independent. Preserve. |
| Rules/catalog | Pure recipes, crops, prices, starter terms, pack catalog, nutrition effects | Secondary extraction candidate if rank separation insufficient. Avoid expensive external lookup in loops; read one bounded rule bundle per operation. Immutable, versioned canonical data; no mutable admin pricing shortcuts. |

## Selected architecture and staged implementation

1. Fix regression, get optimized code/spec section breakdown with the slim mutation ABI. Do not commit an unverified size estimate.
2. If still over 128 KiB, prototype a separate Ranking contract. World remains the sole authority for economic and productive state. Rank accepts only authenticated World-originated score updates with immutable World binding; no public self-awarded points. Public reads and closed-week finalization remain available. Derive rank identity from validated immutable player ID. Compare World/Rank WASM and full transaction resource cost. Avoid writes if metrics are unchanged; bounded pagination. No callbacks into World from rank writes.
3. If still over, prototype one immutable Rules contract with typed bounded getters and canonical parity tests; never use a raw generic storage RPC or delegate arbitrary execution. Measure before deciding whether to keep it. Keep GROW independent. Target <= 120 KiB per artifact for headroom (engineering target, not network rule); limit check is per artifact. The final number of deployed contracts is evidence-driven, not fixed in advance.
4. Only if needed, split settlement/referral with explicit custody owner, exact quotes, fixed counterparties, atomic transaction failure and replay protection. Never leave partially committed Coin/stock/NFT state or rely on an off-chain compensation process.

## Cross-contract trust and deployment gates

- Constructor-bound immutable addresses and interface versions. Resolve mutual binding without a public first-caller takeover, e.g. deterministic addresses or one-time authorized deployment factory; prove initialization cannot be hijacked. Do not add an unrestricted owner/admin to write player state or leaderboard points.
- World contract authorization required on rank writes; user authorization remains required at World entrypoints. Test wrong World, fake signer, direct attacker invocation, unauthorized score, wrong player ID and wrong endpoint. Use real contracts in integration tests, not only mock_all_auths.
- Any dependent contract failure must revert the whole transaction, including Coin, token transfer, NFT, stock and rankings; don't catch and ignore failure. Validate replay and expired quote; account for invocation depth/footprint.
- Baseline parity: retain all four roles, 12 paid packs, existing tests, referral qualification, nine ranks, staking/quest/escrow invariants. Compare before/after state and failure cases. Add max populated player and large ranking resource cases.
- Record optimized WASM SHA-256, sizes, ABI, pinned dependency lock, protocol version and RPC simulation results. No deployment until network identity and actual limits verified. Testnet only, no Gno change.

Decision: no gameplay or custody split in this audit commit. Fix CI and measure first; ranking is the lowest-coupling extraction candidate, not yet implemented. Final layout may be World + GROW + Ranking (+ Rules if necessary). The four-contract proposal including Settlement/Progression was provisional and is superseded by this dependency review.

## Implementation — first extraction
CI 49731795697: 42 tests passed, optimized World 163,949 bytes, TGROW 36,979 bytes; World remains 32,877 bytes above local screen. World code section 114,672 bytes, ABI spec 29,471 bytes. Extract AVL storage, pages, positions and winner finalization into `ranking/`. Preserve World score calculation and existing public leaderboard methods as cross-contract facade. Ranking accepts bounded batches (1–4 scores), only from immutable World using require_auth, rejects old/future period writes and mismatched node owners. World constructor checks Ranking.world equals itself, no admin setter, no callback. Deployment uses predetermined World ID, deploy Ranking first then World with correct reciprocal binding. Failure of ranking update propagates atomically; no swallowed errors. Tests register both native contracts with fixed reciprocal IDs. New CI and WASM size pending. No rules/settlement split yet. 128 KiB screen remains unchanged; actual RPC limit unverified. Fresh deployment only; no migration claim.

## Second extraction — Rules
Verified CI 49732626308: 44/44, optimized World 160,758 bytes, Ranking 9,380 bytes, GROW 36,979 bytes. Testnet RPC verified protocol 30, ledger 6275595, max contract 131,072 bytes, data entry 65,536 bytes, data key 250 bytes. World remains 29,686 bytes too large. Extract immutable v1 Rules: starter terms, crop definitions, production recipes, NPC quotes, tool role/durability and recipes, Cafe caps/nutrition, all twelve pack catalogs. Values copied from current implementation, no new prices. World checks Rules interface version at construction and fixes address; deployment must verify code hash (version alone is not a security proof). Rules owns no assets, funds or mutable player state; World enforces all checks and effects, including pack availability. Existing API facade preserved. No contract address changes after deploy. Build and native tests pending; no claim that extraction alone meets network size.


## Third extraction — cosmetic catalog
Verified CI 49744699644: 45 native tests, four optimized contracts; World 154,004 bytes (code 111,348; data 9,040; spec 29,587), GROW 36,979, Ranking 9,380, Rules 14,949. Testnet protocol 30, contract cap 131,072; World remains 22,932 bytes over. Move only immutable cosmetic slots and the three pack catalogs to Rules v2; prices, pack masks, item order and slot IDs preserved. World remains responsible for owner authorization, payment, NFT mint, capacity and duplicate-pack prevention. World public ABI unchanged; constructor now requires Rules v2. Fresh deployment only; do not bind v1 Rules. Native parity assertions cover all three packs and representative slots; new CI and size pending. Market/Cafe, production and custody still share authoritative Player and NFT state; do not expose generic write/debit/mint APIs to split them. Further reduction requires measured code/spec review and narrow transaction boundaries; no deployment claimed.

## Fourth extraction — Settlement
Verified pre-split CI 49746215290: 45/45 tests, World 153,666 bytes, Rules v2 16,293, Ranking 9,380, GROW 36,979; testnet maximum 131,072. Extract SEP-41 custody, stake positions, conversion liability and quote nonce, direct token payments into separate Settlement WASM. World remains authoritative for Coin debit, reward checkpoint, NFT and inventory delivery. World-only stake/convert/pay entrypoints require the immutable bound World contract authorization; direct owner-authenticated unstake/funding are allowed. No arbitrary World debit/credit or mint endpoint. Exact SEP-41 allowance must now name Settlement, not World; fund and withdraw events originate there. Conversion checkpoints eligible prior spend before atomic Coin debit and Settlement payout; any downstream error propagates. World constructor takes (settlement, review, rank, rules), verifies reciprocal binding/version. Deploy GROW and Rules v2, precompute World ID, deploy Ranking and Settlement bound to that ID, verify code hashes, then deploy World. No existing custody migration supported; fresh candidate only. Testnet simulations and new size measurements pending. Further Commerce extraction requires dedicated narrow escrow design; not included in this change.

Settlement authorization regression: root World fund_conversion and unstake_grow must request owner auth before nested Settlement owner auth, while direct Settlement recovery still checks owner. Do not enable non-root mocked authorization to mask this error. CI 49753256436 identified the missing root scopes; corrected in follow-up.

## Fifth extraction — Commerce state machines
CI 49753747685 passed 46/46 after Settlement root authorization repair. World 150,339 bytes, GROW 36,979, Ranking 9,380, Rules 16,293, Settlement 12,603. Live cap 131,072; World remains 19,267 bytes over. Move order/barter records, counters, deadlines, assignment and terminal transition validation to Commerce. All mutations require immutable World authorization. Commerce returns the prior record for exactly one transition; World applies existing escrow/capacity/stock/ranking/referral effects atomically. No public debit/credit/mint or arbitrary Player setter. Direct attacker transition and failure after a nested delivery transition tested for rollback. NFT transfer/listing remains in World, pending a separate ownership audit. Constructor takes additional Commerce address bound to predetermined World ID; verify code hashes before deployment. All six WASMs screened by CI. Actual reduction not yet measured; no deployment claimed. This split changes the emitter of MarketChanged to Commerce; adapter must index it there.

## Architecture review after Commerce
CI #40 passed 47/47 and all six builds. World 149,360 bytes; still 18,288 over cap, Commerce net saving 979 bytes. See [SIZE_AUDIT.md](SIZE_AUDIT.md) for evidence and superseding plan: measured ABI slimming and role-state execution boundary, not more storage-only splits. No contract modifications in this audit.

ABI experiment A: see [ABI.md](ABI.md). Direct module reads and owner-authenticated funding/unstaking, World retains state-dependent checks. No extra contract created. Compare code/spec/exports in CI; new size not yet measured.

## Production Engine (Rules v3)
Verified CI #43: 48 tests, World 140,507 bytes (code 102,621, spec 26,299), 9,435 bytes above network cap. Starter Player XDR Farmer 3,120, Rancher 4,244, Chef 3,240, Craftsman 3,232 bytes. Reuse stateless Rules as Production Engine instead of seventh contract. Move animal care/feed/collect/project, bee care/production/project, breeding eligibility and timing, field environmental calculation and seven pure policy/read methods. World reads actual owned NFT state, computes trusted context flags, calls bound Rules v3, applies action-specific bounded stock/water/Coin and rank effects, saves atomically. No generic plan-apply API or untrusted user plan. No change to custody, escrow, Gno or token standard. World still stores aggregate Player; maximum-state tests remain outstanding. Require exact Rules v3 code hash at deployment. Native CI and WASM result pending; altered error precedence for invalid multiple conditions should be regression-reviewed. No testnet deployment.

## Typed command experiment
CI #44 passed 49 native tests, six builds; World 137,850 bytes (6,778 over verified cap), Rules v3 32,178 bytes. 78 repetitive player/participant mutation exports consolidated into one execute with 30 WorldCmd payload variants and four tagged success variants. Numeric opcodes group equal shapes to avoid repeating typed decoding. No batching, no generic raw Val setter, no global auth bypass; original domain auth checks and effects remain intact. Test callsites now invoke typed API directly (395 invocations), adapter routing map and automated JS route assertions added. No change to network cap, Gno, token standard or number of contracts. Optimized WASM and test outcomes pending. Existing single Player storage key preserved; do not centralize multi-player or escrow writes into an unsafe universal state save.

## Numeric dispatch and centralized Player codec
CI #45: 49 tests, 78 logical routes, World 137,628 B (code 106,758; spec 20,187; data 8,495); 6,556 B over cap. Numeric opcode groups now decode bounded exact-arity Vec<Val> with shared non-inlined type conversion, with original domain handlers unchanged. Player read/write/active/save boundaries are non-inlined; creation and starter writes share the codec without introducing extra ranking sync. Four scalar and four address getters consolidate to two. Source comments document storage, authorization, result/error and opcode invariants. Previous tagged command types are test-only; storage/cross-contract contracttype attributes retained. No bitmask or item-ID migration in this batch, no change to Gno or token standard. Native tests, WASM size and testnet deployment gate pending. Numeric ABI requires actual spec-aware ScVal transport before use.
