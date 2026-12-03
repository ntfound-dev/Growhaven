# Current implementation status — 3 December 2026

This is the authoritative current technical status, superseding historical progress statements elsewhere in the repository. Product design remains Master GDD v2.2 (private); this is not a new product version. Source baseline `154a9d05d75415d20e2c10261f615efd4645198e` passed [exact-commit CI #46997637212](https://github.com/ntfound-dev/Growhaven/actions/runs/46997637212). The subsequent `c4a6396` changed documentation only; its CI was still in progress at this audit. Production alias [growhaven-pi.vercel.app](https://growhaven-pi.vercel.app/) was READY at `1e69c23871b3aa1786ddfad0530333fa3a277d7c`. Later changes through the source baseline concern staged contracts and tests, not new production gameplay.

## Release boundaries

- **Local Farm:** wallet-free browser gameplay and local save; no on-chain balance conversion. Physical Android/desktop browser acceptance is outstanding.
- **Live World:** Onyx `onyx-1`, [realm](https://onyx.testnets.gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/world), deployment height 1574173. Public receipt/source verified in [run 46922314479](https://github.com/ntfound-dev/Growhaven/actions/runs/46922314479). Frontend supports existing signed actions; public player transactions not yet verified. Valley and Economy are separate historical ledgers.
- **Staged continuation:** compiled and tested on a disposable local Gno node; never deployed to Onyx, and no new realm authorized. No supported state-preserving upgrade for the current public package has been established.
- **Shared presence:** deployed client/server source and real Redis integration tests passed; production project has no Redis environment variables configured (metadata inspection, no secrets retrieved). Multiplayer remains inactive in production; solo fallback is intentional.

## P0–P5 traceability

| Area | Implementation | Evidence / release limit |
|---|---|---|
| Local controls, crops, livestock, storage, expansion | `gno3d/game.mjs`, `farm.mjs`, `controls.mjs`, `build.mjs`, crop/livestock modules | Local mode; JS logic tests, physical mobile test pending |
| World wallet, profile and recovery | `gno3d/chain/world-wallet.mjs`, `world-reader.mjs`, `world-contract.mjs`, `adena.mjs`, `pending-journal.mjs` | Live methods only; scoped journal, no automatic resend; desktop public signing pending |
| Farm / character 3D panel | `gno3d/world-profile-panel.mjs`, `world-farm.mjs`, `game.mjs` | Released UI; Farmer/Rancher, corn, animal batches, needs; physical acceptance pending |
| Player orders and NPC trade | Live `gno3d/realm-v3/market.gno`, `profession.gno`, `gno3d/village-trade.mjs`, `world-play.mjs` | Local signed production, delivery, refund, replay and Coin conservation passed; public two-account run pending |
| Public Village / rankings / hens | `village.html`, `village.mjs`, `village-layout.mjs`, `village-trade.mjs`; live `leaderboard.gno`, `assets.gno` | Released separate scene and signed forms; live read and local VM evidence; browser/wallet test pending |
| Town Feed | `gno3d/town-feed.mjs` | Released finite illustrated clips; no live mood mutation or rewards |
| Shared visitors | `api/village-presence.mjs`, `server/village-presence.mjs`, `gno3d/village-presence.mjs` | Real Redis CI passed; configure dedicated Redis, rate-limit review and two-browser public test before enabling |
| Chef/Craftsman, wood, breakfast, tools/fences | `contracts/world-continuation/continuation.gno` | Local unit and signed integration; not live. Other recipe varieties and equipment effects not established |
| Land, facilities, storage capacity, profession switching | `continuation.gno`, `script/prepare-world-continuation.py` | Staged GnoVM tests; provisional tuning; no live frontend calls |
| Secondary business | `continuation.gno`, `maintenance_test.gno` | Local per-batch 2 Coin maintenance, three-slot cap, free basic slot; not live |
| Recovery, barter, daily/community quests, Coin supply | `continuation.gno`, `continuation_test.gno` | Local tests; signed barter and supply verification; old live supply history not reconciled |
| Seasonal quest, mood, productive cows | `social-assets.gno`, `social-assets_test.gno` | Local unit tests; signed cow production; seasonal/mood not deployed |
| Productive GRC721 | `productive-nft.gno`, `productive-nft_test.gno`, `nft-compat_test.gno` | Single ownership ledger locally; signed approval/transfer and busy/unauthorized rejection; registry/indexer, Adena and live migration pending |
| Additional unique land/facility/tool assets, other chains | Not completed as interoperable assets/adapters | No claims of completion; tokenomics and bridge disabled |

## Verified testing

[CI #46997637212](https://github.com/ntfound-dev/Growhaven/actions/runs/46997637212) passed all three jobs: browser-logic, presence-redis, gno-realm. Gno job passed baseline, economy, World, scratch continuation, and four signed local integration steps. `script/gno-continuation-local-smoke.sh` uses two ephemeral signers, not public keys, and checks Chef/Craftsman production, hens/cows, approval, rejection, barter, meals, crafting and conservation. Observed test expectations: 47 Coin issued, 36 spent, 11 net; two productive NFTs, final owner balances 8 and 3 Coin. These are local fixture outcomes, not public player balances.

## Architecture and operation

```mermaid
flowchart LR
 Local[Local Farm] --> Save[Browser save]
 Farm[World 3D farm] --> Wallet[Scoped Adena adapter]
 Village[Public Village] --> Wallet
 Village --> Reader[Public RPC reads]
 Wallet --> World[Existing Onyx World]
 Reader --> World
 Village --> Presence[Optional presence API]
 Presence --> Redis[Dedicated Redis - unconfigured]
 Scratch[Local continuation] --> CI[Disposable GnoVM and signed local node]
 Scratch -. state preserving upgrade required .-> World
```

See [device compatibility](device-compatibility.md), [World client](world-client.md), [Public Village](public-village.md), [contract continuation](../contracts/world-continuation/README.md), [audit](world-implementation-audit.md), [changelog](changelog.md). Reproduce JS checks with `npm run check`; local development with `npm run dev`. Do not run scratch contracts against public RPC. Never record private keys or commit Redis credentials.

## Remaining acceptance gates

1. Test Local Farm on physical Android and desktop; confirm save persists. Mises Adena approval reported problematic; use recommended desktop Adena setup for signed public tests.
2. Record real Onyx two-account transaction receipts and matching post-state for existing World actions; never present local CI as public signing.
3. Configure a dedicated Redis store with server-only variables, review WAF/rate limits and verify two simultaneous independent visitors on production.
4. Establish a supported state-preserving public World upgrade procedure, reconcile existing Coin/escrow/asset state and review provisional tuning. Only then enable staged calls and verify GRC721 registry/indexing/Adena. No new realm or state reset.
5. Complete any remaining GDD-specific asset types, recipe variations and gameplay UI after the release boundary is resolved. Update this status, evidence and changelog for every subsequent implementation change.

No ICP, GTM, business-model or private GDD changes are included.

## 2026-12-03 — Existing World only

The owner clarified that the original `/world` namespace must remain the only target. The proposed separate `world_test`/`world_trial` release path and one-shot workflow are withdrawn from main. Initial `_test` namespace compilation failed; replacement workflow [47003065335](https://github.com/ntfound-dev/Growhaven/actions/runs/47003065335) was still at CI gate when checked. Removing workflow files does not cancel an already-running Actions run; cancel that run in GitHub before any signing. No separate deployment receipt was verified. Existing `/world` is public and immutable under the pinned keeper's duplicate-package check; do not overwrite, bypass the guard, reset state or deploy a separate namespace. Local continuation source and tests remain intact. A supported state-preserving upgrade must be established before releasing these changes to `/world`. No automatic frontend switch.

## 2026-12-03 — Owner-authorized replacement World package

The owner explicitly approved creating a new public package because the original World cannot be overwritten. This supersedes the previous no-new-namespace restriction. Target: `gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/world_full` (Onyx only). Growhaven name/design/GDD remain unchanged. Existing /world remains live and its balances, active orders and ownership are not migrated or deleted. The replacement begins with fresh testnet farm state, and there is no implicit balance conversion. The new package assembles the ten tested continuation source files; it includes four professions, land/warehouse/facilities, secondary business, recovery, barter, daily/community/seasonal quests, Coin accounting, happiness, cows and GRC721-backed ownership. It is not a claim that every remaining GDD recipe/equipment effect or NFT registry feature is completed. CI tests the exact new namespace and signed local continuation. The local readiness check now waits for an actual FarmCount read, not just node status. Previous trial jobs failed before signing; rollback CI [47003170149](https://github.com/ntfound-dev/Growhaven/actions/runs/47003170149) passed. A one-shot workflow tied to the specific owner-approved intent and exact commit checks successful CI, the intended main head, Onyx network, signer address, target absence and live GRC721 dependency, then simulates and broadcasts using bounded 50M gas, 1 test GNOT fee and 20 test GNOT maximum storage authorization. Live verification requires extended reads and exact ten-source comparison plus receipt verification when the hash is available. Activation/GPAS and public player transactions still require evidence. Do not automatically resend after an uncertain result. Frontend remains on existing /world until replacement activation/source proof; explicit user-facing notice of separate fresh state required before switching. No token/bridge or mainnet deployment.

## 2026-12-03 — Canonical source and immutable-release hold

Owner requested finishing and cleaning the contracts before any further deployment. The earlier world_full CI [47017010935](https://github.com/ntfound-dev/Growhaven/actions/runs/47017010935) passed, but [deployment 47017010973](https://github.com/ntfound-dev/Growhaven/actions/runs/47017010973) stopped during simulation (50,000,000 gas requested, 53,851,186 used, 56,543,746 suggested); no broadcast receipt. The one-shot signing workflow and intent are removed. The manual world_full deploy path explicitly fails closed until a final review and owner approval. The new 70M simulation ceiling is provisional and subject to actual Onyx limits; never treat it as a confirmed deployment cost.

Canonical source is now [contracts/world](https://github.com/ntfound-dev/Growhaven/tree/main/contracts/world): eleven production files, module gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/world_full, separate tests. Release preparation copies exact source bytes; it no longer patches the historical deployed realm. Old /world and local browser saves remain untouched. The historical continuation remains for reproducibility; new contract work belongs in the canonical package.

Added vegetable seed and crop production with shared Farmer slots, fertilizer and bounded NPC fallback; bread/soup recipes alongside breakfast; parts/furniture alongside tools/fences; equipped tool with 10 charges, one per successful batch reducing duration by 10 seconds; reversible private decorations respecting inventory limits; extended inventory/production reads; community contribution scores. Recipe and equipment values are provisional. New goods participate in item barter and player-order settlement; furniture and fences are counted in inventory until installed. Cows/hens are the unique productive NFT MVP, not a claim that every land/tool/facility is a transferable NFT. The GDD makes separate NFTs for land/facilities/tools conditional on genuine identity/transfer needs. No token, bridge or multichain deployment.

Canonical GnoVM tests and a real two-signer loopback smoke scenario now cover new recipes, vegetable/corn slot exclusion, tools, capacity, ownership, barter and Coin conservation. Latest canonical CI result is pending at this entry. Frontend extended methods remain unwired and no public activation or Adena NFT indexing is claimed. Before immutable release: verify complete GDD coverage and invariants, security review, all CI checks, release-source audit, public dependency/network compatibility, simulation, and explicit approval. After activation verify receipt and exact published source, then connect the frontend with explicit fresh-state notice. Do not expose new calls before proof.


## 2026-12-03 — Canonical World functional audit

Exact CI [47025565251](https://github.com/ntfound-dev/Growhaven/actions/runs/47025565251) passed for `43304a9`. [Contract-by-contract audit](./canonical-world-audit.md) records eleven file reviews, seven finding groups and release acceptance gates. Key gaps: solo warehouse recovery, bounded low-needs efficiency, role first-selection cooldown, item/recipe policy, abuse limits, NFT interoperability and public/frontend evidence. Immutable release remains on hold. Audit is static plus existing test evidence, not independent certification. No gameplay code or deployment change.

## 2026-12-03 — Gameplay and security remediation, implementation round

Canonical source changes address A01–A05: explicit stock disposal (only caller's available inventory; no Coin reward; escrow and installed items untouched); limited ten-second production delay below 20 in a core need, evaluated once at job start; tools offset ten seconds and consume one charge; parts repair five charges when 1–5 remain. Free needs recovery remains available. Initial profession selection records network time. NPC basic ingredients and low-price fallback purchases of processed goods are bounded by existing per-account quotas; prices are provisional, not an approved economy balance. Wheat legacy sale can sell up to remaining daily quota. Incoming order quantities reserve warehouse space at creation and release on settlement/refund; seller has at most three active accepted orders and can release its own acceptance before expiry. Trade scoring now uses at most ten distinct counterparties per account per week in fixed-size state; barter shares the same pair guard. This limits scoring and historical state growth, not sybil identities. Added explicit indexed decoration slots, a farm visit permission flag (public ledger remains readable), warehouse reservation, price/quota and profession terms read methods. Removed obsolete private farm helpers and corrected comments. New regression tests exercise unauthorized actions, full inventory, expiry and replay, cooldown, equipment, and conservation. New source has not yet passed exact-commit CI at this entry. No deployment or frontend switch. Remaining: verify tests, full recipe catalog/ABI, economic tuning, guarded GRC721 cross-realm and Adena compatibility, gas/storage simulation, signed public acceptance, and additional adversarial integration coverage. No claim of complete independent security audit.

### Additional canonical interface and asset hardening

The recipe table is now the same source used by cooking/crafting validators and `RecipeTerms`; clients should not duplicate recipe rules. Daily and community quest budgets are separate provisional 100-Coin pools (combined ceiling remains 200), with per-owner eligibility via `QuestState`. Persistent nonmonetary achievements are recorded from successful harvest/animal output, community scoring, meals, crafting, animal acquisition and land expansion. The productive GRC721 ledger remains the only owner authority; a bounded six-slot per-farm asset index makes enumeration O(6), transfers prevalidate both index positions, and mint preconditions are checked before lazy ledger initialization. Global operator approvals are bounded to eight per owner, idempotent, explicitly revocable; token ID parsing is bounded and single-token revocation has a named method. `OwnerAssets`, `ApprovedOperators`, `AssetMetadata` expose safe scalar data. Pinned grc721/v0 source emits NewToken, Transfer, Approval and ApprovalForAll events; no raw Token/Teller/PrivateLedger export is authorized because it could bypass gameplay locks. Actual wallet indexing, external interoperability and GPAS activation remain unverified. No new public signing. Tests and CI must pass for this exact source; provisional tuning and UI wiring still require review.

## 2026-12-03 — Complete functional lifecycle and authoritative read model

Baseline [CI 47038580219](https://github.com/ntfound-dev/Growhaven/actions/runs/47038580219) and [documentation-only CI 47039669970](https://github.com/ntfound-dev/Growhaven/actions/runs/47039669970) passed, including real signed loopback tests. This implementation round closes the remaining identified core gameplay lifecycle gaps, not the independent security or public release gate.

- Secondary business: explicit CloseSecondBusiness and ChangeSecondBusiness; one secondary role, 24-hour lifecycle cooldown, no unfinished job forfeiture, no refund, 80 Coin to open/change, existing upgrades and goods preserved. Reopening after close obeys cooldown.
- Daily task: two successful production completions (wheat, corn, vegetables, ranch output, productive animal output, meals or crafts) on the owner's farm per UTC day. Progress saturates at two; purchases, barter and failed/replayed collections do not count. Once-per-day claim of 3 Coin from the existing 100-Coin daily pool; unlike previous wheat donation it consumes no inventory. Community and seasonal item contributions stay separate.
- Free needs recovery remains free; rest 15 seconds, sleep 60 seconds (shared energy cooldown), water 20 seconds, basic meal 60 seconds. Full need is a no-op and does not set a new timer. Food consumption uses stock and is independent of the free timers. No offline decay or death. Timing is provisional pending real playtesting.
- NPC fallback spread: bread 15 (raw NPC sale 12, raw NPC purchase 16), breakfast 20 (17/23), soup 17 (14/20). This gives a modest gross incentive to process self-produced inputs without a raw NPC-buy/processed-NPC-sell arbitrage. Craftsman sales tool 6, fence/parts 4, furniture 10. All prices are provisional; no promise of profitability or validated player demand. Legacy BuySeed and BuySupply now share the per-account NPC buy quota; no quota bypass for wheat seeds.
- Public read ABI: FarmOverview combines named bounded legacy and extended state sections in one scalar query; ItemCatalog lists all 17 stock keys with buy/sell prices and tradeability; WorldRules, BusinessTerms, DailyTask, RecoveryState expose current rules. Existing scalar reads are preserved. Overview is public, not a private or encrypted profile. Full frontend wiring is separate.
- New functional unit tests plus signed local daily claim/replay and Coin-supply checks added. Exact new CI pending at entry. No deployment, package name change, token, bridge, state reset or new NFT capability export. The GDD remains unchanged. Final balancing validation, adversarial cross-realm/stress/gas checks, UI integration, actual Adena wallet interoperability and Onyx activation remain release gates.


## 2026-12-03 — First-session progression (GDD §03)

The fresh-state canonical World now records an actual successful wheat harvest and a subsequent successful NPC wheat sale before the first primary profession can be selected. Purchasing wheat and selling it before harvesting does not unlock the role; failed sales do not advance progression. The rule applies to both SellWheat and SellProduce through the same validator. TutorialState returns `v1|harvested|sold|unlocked`; FarmOverview appends a named tutorial section (26 total semicolon-delimited sections). Irrigation tutorial prompts and the first-sale profit explanation remain UI responsibilities; no new mandatory irrigation mechanic or revised GDD prices. Basic production remains available prior to specialization. Tests cover early selection, purchase/sale without harvest, failed sale, successful unlock and replay. Full signed local smoke now completes onboarding for both accounts and checks the resulting Coin and inventory conservation; historical realm tests are unchanged. Exact new CI pending at commit time. No deployment or production switch; immutable-release hold remains in force.


## 2026-12-03 — Weekly nonmonetary leaderboard awards (GDD §06)

Weekly category winners now receive permanent achievement flags (Top Farmer, Top Rancher, Community Contributor) when the elapsed board is finalized. Finalization is automatic on the first later scoring action, or permissionless through FinalizeLeaderboard; network time and recorded scores determine the result. The provisional award policy is one first-ranked player per category, with existing insertion order as the tie-break; no new Coin, tradable asset or token is created. Same-week calls and repeated finalization do nothing; skipped empty weeks cannot create winners. Work is bounded to three winning accounts. Existing Achievements read returns named badges. Unit tests cover early finalization, category separation, repeated calls, empty periods, automatic rollover and unchanged Coin counters. No new public deployment; exact new CI and wallet/UI integration remain pending. GDD and prior public realm state are unchanged.


## 2026-12-03 — Marketplace economy telemetry (GDD §08)

Added authoritative MarketStats(item) for each of the fourteen tradeable goods: created, settled, cancelled, explicitly expired and outstanding order counts, settled item quantity and Coin turnover, and a rolling median from the last nine settled orders (integer milli-Coin per unit; equal weight per order). Reads do not allocate state or expire orders. Outstanding counts include orders awaiting explicit expiry, not a promise that all are still fillable. Failed/replayed calls and barter do not affect Coin-denominated sale metrics. Bounded storage per item; lifetime counters fit the existing order-ID and reward limits. Median is descriptive, not an oracle or Sybil-resistant price feed. Tests exercise terminal lifecycle, replay, rolling median and Coin/item conservation. Exact new CI pending. No public signing or deployment. Previous exact CI 47085840890 and 47085617079 completed successfully; historical deployment 47017010973 failed simulation at 53,851,186 gas used and 56,543,746 suggested. Do not rerun the withdrawn signing workflow.


## 2026-12-03 — Watering can and irrigation (GDD §§03, 08, 13)

Canonical farms start with six irrigation charges. Successful wheat watering consumes one charge and retains the existing 15-second acceleration; invalid/duplicate watering fails before any water mutation. RefillWater refills the caller's can for free to six (provisional capacity matching the initial plots); repeated refills do not create inventory or Coin. IrrigationState reads v1|remaining|capacity and FarmOverview appends an irrigation section (27 total sections). Personal Hydration and free drinking water are separate. No mandatory watering or paid irrigation gate; other crop mechanics are unchanged. Unit test covers depletion, new crop, capped free refill, and separation from Coin/needs. Signed local onboarding now checks irrigation state, duplicate rejection and refill. New CI pending; public release hold remains. GDD text and existing deployed World are unchanged.


## 2026-12-03 — Named crop lifecycle (GDD §§03, 05, 07, 08)

The canonical package supports all eight named local-baseline crops: wheat, corn, tomato, cabbage, carrot, lettuce, bell pepper and pumpkin. The original generic vegetable compatibility class is retained. Six new seed/produce pairs are fungible stock keys with shared warehouse capacity, NPC quotas, order/barter settlement, disposal and price telemetry. PlantNamedCrop stores the crop identity at planting; existing fertilizer/harvest methods settle that identity, not a caller-specified output. WaterFarmerCrop shares the existing six-charge can with wheat, and watering accelerates corn/named/generic vegetables by 15 seconds once per crop. CropTerms, CropInventory and CropJobs expose rules and real state; FarmOverview appends two named sections (29 total), ItemCatalog lists 29 keys. Soup accepts any vegetable class, consuming generic first then named in published catalog order; explicit ingredient choice is not yet exposed. Timings, seed cost and NPC sell values use the local v20 baseline provisionally; produce NPC buy prices are sale +2. No promise of balanced economics or confirmed market demand. Tests cover six typed lifecycles, shared slot, water, fertilizer, replay, capacity and soup. Existing public World and save data untouched; exact new CI pending. Previous exact CI 47088484772 passed all jobs including signed local canonical smoke. No deployment.


## 2026-12-03 — Authoritative business cash flow (GDD §§08, 15)

BusinessCashFlow(owner) records initial capital and quest grants, NPC sales/purchases, settled player sales/purchases, capital investment and secondary batch maintenance. Sales and purchases are categorized by commodity family (Farmer, Rancher, Chef, Craftsman), investment and maintenance by the associated facility/role, grants and warehouse by General. Orders count cash flow only on settlement, not reservation or refund; barter has no Coin cash flow. Net total reconciles to spendable plus locked Coin. This is actual cash-flow accounting, not cost-basis profit: inputs may be self-produced or shared across professions, so true margins and player-demand balancing still need economic playtests. FarmOverview appends cashFlow (30 sections). Tests cover classified cash receipts, spending, escrow/replay, grants, investment and system conservation; signed smoke checks reconciliation. No payout, new token or public deployment. CI pending for this exact commit.


## 2026-12-03 — Signed named crop and cash-flow acceptance

Extended the disposable two-signer canonical smoke to buy lettuce seed, plant the named class, reject shared-slot collision and duplicate irrigation, reject harvesting an empty foreign-account slot, harvest, settle a player order, reject replay, query both typed inventories, verify market statistics and reconcile both individual cash flows with aggregate Coin supply. This is an automated local test, not an Onyx transaction. Exact CI remains pending at commit time; release hold remains.


## 2026-12-03 — Productive NFT marketplace lifecycle (GDD §§07–08)

The existing GRC721-backed hen/cow ownership ledger now supports ListAsset, CancelAssetListing, ExpireAssetListing and BuyListedAsset. An idle asset is locked in its current owner record while listed; feeding and all direct or approved/operator transfers reject the lock. Only the private fully validated settlement path can move the listed asset. Buyer payment uses spendable Coin, recipient capacity and seller balance are checked before ownership mutation, and settlement transfers Coin without issuing it. A per-asset nonce plus quoted price prevents stale/replayed purchases; expired listings remain locked until permissionless expiry or owner cancellation. No extra token, custody owner or raw ledger capability. AssetListing and AssetMarketTerms expose the bounded state. Provisional listing price 1–100,000 Coin and TTL 60 seconds–7 days. Only the current/last listing per asset is stored; historical sales are not a new on-chain index. Unit and signed tests exercise authorization, locks, expiry, stale quotes, capacity rejection, settlement and reconciliation. Prior exact CI 47093626576 passed all jobs; new CI pending. This is gameplay-level NFT trading, not proof of external wallet/indexer interoperability. No deployment.


## 2026-12-03 — Productive market query surface

AssetMarketPage(start,limit) scans at most 25 consecutive asset IDs, returns only unexpired active listings plus a next cursor (0 at end), and never mutates chain state. Sparse pages can be empty before the cursor reaches the end. AssetPortfolio(owner) exposes a bounded six-slot owner view including production ready time and listing lock; FarmOverview appends assetPortfolio (31 sections). AssetTerms exposes purchase/feeding terms for hens/cows and ID aliases the CollectionID scalar using pinned GRC721 naming. No raw Token or Teller access and no claim of Adena or registry compatibility. Unit tests check listing visibility, expiry and owner state after settlement. The previous listing commit required the follow-up network-time import fix b8d2781. Exact new CI pending. No public release.


## 2026-12-03 — Market/quest board bounded discovery (GDD §§04, 06, 08)

MarketOrders and MarketBarters expose unexpired OPEN listings with optional commodity filters; OwnerOrders and OwnerBarters expose participant history including terminal or elapsed records. Each query scans at most 25 consecutive IDs and returns a continuation cursor, including sparse/empty pages. No queries mutate escrow or trigger expiry. Barter now retains the successful taker address in the existing record; BarterParticipant exposes both parties. Existing Order/Barter formats remain unchanged. MarketTerms publishes quantity, reward, active/accepted limits, TTL and page cap. Unit tests exercise sparse pages, invalid bounds, acceptance, settlement, expiry without side effects, and both-party barter history. No new deploy or economy rule change. Exact CI pending.


## 2026-12-03 — Independent realm authorization acceptance

The canonical signed smoke now installs a tiny untrusted probe realm only on the ephemeral loopback node, using the same temporary signer. It attempts an NFT movement while signed by the owner but without approving the probe, then checks explicit single-token approval allows the probe as spender, transfer clears approval, and revoked operator authorization cannot be reused. This tests immediate crossing identity instead of only direct signer calls. No production realm, signing secret or raw ledger capability is published. Exact CI pending; this is a local interoperability test, not external wallet verification.


## 2026-12-03 — Shared Rancher production capacity (GDD §05)

Fixed an economic bypass: NFT hens/cows previously ran independent of the generic Rancher slots, letting an unlicensed farm operate multiple livestock batches without specialization or secondary maintenance. Now all active livestock jobs (generic and NFT) share the same role capacity: one basic, three secondary, three-to-six primary. The first basic job remains free; additional simultaneous secondary jobs pay the existing 2-Coin fee once at start, including NFT jobs. Busy/ready-uncollected NFT jobs block closing or changing the Rancher license just like generic jobs. Ownership, mint, transfer and collection remain separate from specialization; no assets are removed. RanchCapacity exposes active/limit/hen/cow counts and FarmOverview appends ranchCapacity (32 sections). Provisional tuning uses existing GDD role rules, not new fees or asset types. Unit tests cover mixed job capacity, rejected mutations, maintenance and closing after collection. Previous exact CI 47099660068 passed including the independent local realm probe. New CI pending; no public deployment.


## 2026-12-03 — Commodity stock monitoring (GDD §08)

Added a monotonic farm index and bounded FarmPage/CommodityStockPage queries (maximum 25 farm IDs per page), plus ItemStock(owner,item). The stock view separates available goods, actual per-item barter escrow, and installed fences/furniture; incoming order reservations do not count as goods and equipped tool charges are not unused tools. Barter creation, acceptance, cancellation and expiry update the per-item escrow bookkeeping alongside the existing capacity reservation. Aggregate pages must be queried at a consistent height by an indexer before combining; no unbounded on-chain global scan or claim of a single atomic snapshot. Tests cover pagination, escrow, settlement, refund, installation and invalid queries. Exact new CI pending; no public deployment.


## 2026-12-03 — Maximum capacity regression tests

Added deterministic boundary coverage for twelve wheat plots, six commercial crop slots, maximum 240-unit warehouse, rejected extra upgrades without spending, ten active orders, three accepted orders per seller, ten barter escrows, exact-once expiry/refunds and aggregate Coin conservation. This verifies configured limits with controlled fixtures; it is not a high-concurrency network load benchmark or public gas simulation. Exact CI pending.


## 2026-12-03 — Transaction rollback and competing signer acceptance

The canonical local signed smoke now tests an explicitly approved NFT move that succeeds in the inner realm before the outer probe intentionally panics; both portfolios, ledger owner and token approval must remain unchanged after rollback. A third ephemeral signer joins only the disposable node's test scenario; two independent signers compete for one order, exactly one acceptance must succeed, and releasing/cancelling it must clear reservations and reconcile all Coin. Successful and failed local calls now have MEASURE labels adjacent to gnokey gas/storage receipts. This checks contention on one order, not network throughput or every possible interleaving. No public deploy; CI pending for this exact change.


## 2026-12-03 — Local smoke startup readiness

CI 47108694526 passed canonical compilation/unit tests and the basic signed farm smoke but stopped in the unchanged historical two-profession smoke with `invalid package path` before testing the new rollback/contention scenario. The two older smoke scripts checked only RPC status; align them with canonical smoke by requiring the exact realm's FarmCount() query to return zero before sending transactions and using the pinned toolchain's known working example-loading option. This addresses the observed startup symptom; the exact cause of the intermittent package lookup is not independently proven. No contract source or historic deployed realm changed. Follow-up CI required.


## 2026-12-03 — Measured local cost baseline and release checklist

Evidence: [CI 47099660068, gno-realm job 144229770321](https://github.com/ntfound-dev/Growhaven/actions/runs/47099660068/job/144229770321), commit `124b8a3`, pinned v1.8.0-rc.1. Parsing the canonical signed smoke receipt block yields 95 successful receipts with positive block height and 25 rejected receipts with height zero and gas reported. Successful gas ranged from 4,586,541 to 14,410,642 against a 20,000,000 per-call limit; maximum observed positive storage delta 29,293 bytes, largest refund delta -3,117 bytes. Missing storage-delta lines counted as zero in this extraction. These receipts include the disposable probe deployment, not a canonical public addpkg. They predate the shared Rancher capacity, typed barter stock and rollback/contention changes; not evidence of exact current source or Onyx fees. The earlier public addpkg failed at 50M, and the 70M authorization is still unverified.

Functional release matrix: §03 progression, irrigation, stock and recovery; §04 public read views and owner visit permission (presence/navigation remain client/service); §05 all four professions, shared Rancher capacity and secondary lifecycle; §06 order/barter escrow, verified daily work, community/seasonal pools and weekly achievements; §07 typed fungible stock and GRC721 productive animals, transfer/market locks; §08 supply, cash flow and bounded commodity/market views; §§13–14 free needs recovery, mood and recipes. These are implemented contract surfaces, not claims of complete game acceptance. True per-profession cost-basis profit, balanced pricing, UX, wallet indexing, larger load tests, final exact-source gas/storage measurement and public release acceptance remain unverified. §09 reward-token/festival proposals, §15 cross-chain and token systems remain outside authorized scope. No new deployment, migration or release guard change.


## 2026-12-03 — Onyx deployment simulation gas adjustment

[Simulation 47114314300](https://github.com/ntfound-dev/Growhaven/actions/runs/47114314300) at commit 0284526 passed source tests and confirmed live GRC721 dependency, correct wallet and absent target realm, but addpkg simulation failed: 70,000,000 gas wanted, 109,110,232 used, 114,565,744 suggested. Public testnet balance reported 585.0189 GNOT. Increase only world_full gas-wanted to 130,000,000 (about 13.5% above the suggested value); leave fixed fee 1 GNOT and max storage deposit 20 GNOT unchanged. This is a bounded estimate, not verified network acceptance or actual storage price. Rerun simulate on this exact source before release. No broadcast; immutable release hold and exact-commit CI gate preserved. No canonical contract source changes.


## 2026-12-03 — Controlled Onyx release authorization

[Onyx simulation 47114936532](https://github.com/ntfound-dev/Growhaven/actions/runs/47114936532), commit bbae3c4, completed with no broadcast: gas wanted 130,000,000, used 109,110,232, suggested 114,565,744; network estimated gas fee 114,566 ugnot. Configured fee remains 1 GNOT and maximum deposit 20 GNOT; actual deposit remains unknown. Balance 585.0189 GNOT at simulation. The successful canonical signed CI 47109249681 at 0284526 used identical contract bytes and confirmed rollback/contention; receipt analysis found 101 successful positive-height receipts and 25 rejected gas-reporting receipts, maximum observed gas 14,491,660, maximum positive storage delta 29,540 bytes. Not a network load benchmark or independent security audit.

Following founder authorization to proceed, replace the blanket world_full deployment hold with a fail-closed 12-file Git blob hash manifest (11 production sources and module file) matching the simulated release exactly. Verify actual staged package bytes before wallet import. Retain main-only exact-commit successful CI gate, Onyx chain and address validation, absent-package check, pre-broadcast simulation, fixed monetary caps, committed receipt and exact published source verification. No automatic broadcast: the owner must manually choose world_full/deploy after the new commit passes CI. Old realms, local save, frontend and canonical contract bytes are unchanged. A committed but inert package must be activated, not redeployed. Public player transactions and wallet integration remain unverified.


## 2026-12-03 — Multiplayer scale phase 1

Split anonymous village presence into server-assigned deterministic rooms, 64 by default, 40 visitors per room, with a configurable VILLAGE_ROOM_COUNT (1–32768) and per-room Redis Cluster key tags. The session token remains anonymous; room assignment cannot be overridden by the request. Room ID is returned to the client. Existing leave/TTL/rate limits and bounded response size remain. Changing room count remaps active anonymous sessions; roll out during low traffic. Full rooms still reject joins; automatic overflow/matchmaking and identity-based abuse limits remain future work. Nominal default capacity is 2,560, not guaranteed admission or measured simultaneous network throughput. Added a real Redis fixture with 1,000 resident sessions across 64 rooms, sequential admission and visibility assertions, not a 1,000 concurrent HTTP load test. CI pending. Canonical SC and release manifest unchanged; deployment not performed.


## Marketplace RPC efficiency — full realm reader foundation

Added server/world-market-reader.mjs: strict allowlisted MarketOrders/MarketBarters/OwnerOrders/OwnerBarters queries to the exact world_full namespace. A page returns at most 25 records with one qeval, validates sparse cursors, participants and item filters, coalesces identical concurrent reads, and bounds per-process cache and pending requests. Default TTL 3 seconds, cache 128 pages, 16 pending distinct queries. No arbitrary qeval, signing, frontend realm switch, or writes. Unit tests mock the RPC transport to verify parser, injection rejection, cache expiry, request deduplication and backpressure; public Onyx compatibility not tested because world_full is not confirmed live. Each page is atomic at the node but multiple pages are not one consistent snapshot. This is a read gateway foundation, not a persistent event index or shared cross-instance cache. CI pending for this commit.


## 2026-12-03 — Bounded active trade obligations

Added fixed per-farm live ID indexes for up to ten buyer orders, three accepted seller orders and ten maker barters. All create/accept/release/deliver/cancel/expire transitions maintain these indexes with the existing escrow counters; missing/duplicate IDs panic rather than silently corrupt the index. ActiveTradeIDs and ActiveTradeState return current obligations (including elapsed unrefunded IDs) with no historical scans, at most 23 entries. ExpireActiveTrades permits any caller to clean up at most three expired obligations belonging to a specified farm; existing single-order expiry/refund rules remain authoritative. Deterministic tests exercise IDs around one million, reuse, release, expiry and exact refunds. This avoids per-player historical scans, not global market history scanning or large-network throughput. Existing historical query formats and reward budgets unchanged; no automatic mint expansion. Reinstated explicit world_full release hold because canonical bytes changed. Fresh CI, gas measurements, Onyx simulation and review required before deployment. Old live realm and saves unchanged. No broadcast.


## 2026-12-03 — Documentation organization

README files now provide stable introduction, setup and navigation only. Historical project and canonical contract README content is preserved under [archive](archive/readme-development-history.md); contract history is in [canonical contract archive](archive/canonical-world-readme-history.md). Archived milestones may be stale; this status page and the audit/scalability documents govern current decisions. No contract or deployment changes.


## 2026-12-03 — Bounded wheat batch transactions

Added PlantBatch, WaterBatch and HarvestBatch using a 12-bit plot mask restricted to owned land and at most three selected plots per transaction; WheatBatchLimit exposes the cap. Each batch validates all selected plots and total seeds, irrigation and harvest capacity before mutation; it reuses the same individual action logic, tool charges, needs decay, daily work, tutorial and score accounting in ascending plot order. No added yield, free actions, Coin issuance or altered economy parameters. Three plots can use three signed transactions for a complete plant/water/harvest cycle instead of nine, a 66.7% reduction in transaction count for that exact workflow, not measured throughput or gas savings. Unit tests compare individual and batch behavior and reject invalid mixed batches, overflow, insufficient storage and replay. Signed loopback integration exercises the three-plot batch under the existing 20M per-call gas limit; exact CI pending. No other crops or activities are batched yet. Release hold remains active pending fresh simulation and source review. Development updates are recorded only under docs/.


## 2026-12-03 — Farmer batch production

Added bounded PlantFarmerBatch, WaterFarmerBatch, FertilizeFarmerBatch and HarvestFarmerBatch for corn, generic vegetables and all six named vegetables. Plant selects a single crop kind and mask; water/fertilize/harvest derive each stored crop kind and may mix crops. At most three licensed slots per transaction, preflight aggregate seeds, secondary business fees, irrigation, fertilizer, maturity and capacity; reuse individual operations and preserve their exact scoring/needs/yield semantics. Tests include insufficient fees, occupied slots, mixed maturity, full warehouse and replay. Signed local fixture uses two corn and one tomato slot with the existing 20M gas cap; pending CI and fresh Onyx simulation. No new reward policy or deployment. No README changes.


## 2026-12-03 — Rancher, Chef and Craftsman batches

Added FeedBatch/CollectBatch, StartRecipeBatch/FinishMealBatch, StartCraftBatch/FinishCraftBatch, and FeedAssetsBatch/CollectAssetsBatch for explicit hen/cow IDs (up to three, trailing zeros only). Existing production functions remain authoritative; aggregate input, warehouse, maturity, license, shared generic/NFT Rancher capacity, secondary fee, listed-asset and ownership checks run before mutation. No changes to recipe prices, yields, Coin rewards or NFT ownership. Added deterministic three-slot and mixed NFT unit tests and signed local business entry point tests; exact CI and measured gas pending. The signed fixture covers one-slot entry points, not maximum batch gas or NFT batch interoperability. No README or live realm changes; release hold remains active.


## 2026-12-03 — Persistent marketplace reconciliation index

Added bounded OrderLedgerPage/BarterLedgerPage canonical reads for full contiguous records, including terminal states, without changing existing filtered pages. Persistent Redis worker stores records, per-kind next-ID checkpoint/revision, open listing, owner and commodity indexes, and a due queue of nonterminal records. Each step reads at most 25 new IDs and revisits four due records; a single atomic Lua compare-and-set applies rows and checkpoint, rejects competing stale workers, and preserves prior checkpoint on RPC failure. The read path is bounded, excludes elapsed open listings, marks results nonauthoritative, and reports checkpoint freshness. Operator entry: `node script/sync-world-market.mjs 1` (1–10 bounded steps) with existing Redis credentials; run only after the new realm is live. Not an event-stream indexer: mutable orders converge through polling, no block-height-consistent snapshot or production scheduling yet. Pending real Redis integration CI, public realm proof, throughput/load testing and frontend wiring. Canonical bytes changed; release hold remains active, fresh simulation required. README untouched.


## 2026-12-03 — Sink-backed reward scaling and index repair

Preserved daily/community/seasonal reward amounts (3/4/6 Coin), eligibility, baseline pools (100/100/300), and per-owner replay protection. Additional rewards may recycle up to distinct lifetime shares of actual Coin spent: daily 25%, community 15%, seasonal 10%. Cumulative recycled counters never reset when a period rolls over, and each pool is bounded to one million reward claims per period (3M/4M/6M Coin). No reserve-funded reward without prior spending; gross issuance still records all payouts and CoinSupply semantics are unchanged. RewardTreasury exposes lifetime spent, recycled by pool, and remaining allowance. This provisional policy is a capped extension of the original budgets, not a guarantee of reward for every user or an inflation-proof economy; NPC purchases/sales, initial grants, first-come allocation and Sybil abuse remain separate balancing questions. Tests cover empty reserve, boundary, independent shares, exhaustion, rollover, replay and conservation. Corrected Redis Lua concatenation (`..` not "+") and padded due queue IDs for deterministic order at equal score; improved CI fixture error reporting. The original integration failed in the Lua commit step; exact updated CI pending. No deployed realm change, README edits or release authorization.


## 2026-12-03 — Load benchmark and compiler repair

CI 47123508799 failed canonical preprocessing because Gno reserves the builtin identifier cap. Renamed the reward ceiling variable without changing policy. Redis index repair and browser tests passed on that commit. Added a loopback HTTP benchmark of the actual presence handler with real CI Redis and a bounded pool of 32 concurrent requests, 1,000 unique sessions, two 1,000-request phases (join and heartbeat), p50/p95/p99 latency, requests/s, error count and room isolation assertions. The fixture uses an injected clock and redis-cli subprocess per operation; no production traffic or public RPC load. Results are CI-runner-specific and do not establish sustained polling throughput, Upstash quotas or real 1,000 simultaneous HTTP connections. Exact new CI pending.

Prior signed local Farmer batch CI [47120145353](https://github.com/ntfound-dev/Growhaven/actions/runs/47120145353) succeeded. Positive-height gas measurements on fc47d55: three-plot wheat PlantBatch 10,299,819, WaterBatch 10,074,462, HarvestBatch 12,841,915; mixed three-slot WaterFarmerBatch 10,556,641, FertilizeFarmerBatch 10,293,687, HarvestFarmerBatch 13,727,180; two-slot corn PlantFarmerBatch 10,514,886 and one-slot tomato 10,553,022. All below 20M local transaction limit. These are historical exact-source measurements, not current gas proof or network TPS. Release hold retained; fresh canonical simulation required. README unchanged.


## 2026-12-03 — Scale/security acceptance review

Loopback HTTP benchmark CI [47124067496](https://github.com/ntfound-dev/Growhaven/actions/runs/47124067496), job 144315515583, succeeded: 1,000 sessions, 32 concurrent requests, 2,000 requests, zero errors. Join 304.67 req/s, p50/p95/p99 100.03/118.86/371.80 ms; heartbeat 261.76 req/s, 119.81/145.67/303.81 ms. Injected clock and redis-cli per request; no sustained production throughput or real public chain load proof. Signed business batch CI [47120633898](https://github.com/ntfound-dev/Growhaven/actions/runs/47120633898) passed at 740fbd4: FeedBatch 10,658,164; CollectBatch 12,812,971; StartRecipeBatch 10,400,857; FinishMealBatch 10,559,845; StartCraftBatch 10,216,063; FinishCraftBatch 10,609,873 gas (one-slot signed fixtures); mixed Farmer HarvestFarmerBatch 13,863,303 gas. Highest observed positive-height local gas 14,851,603 (Harvest). These are previous-source receipts, not latest exact-source maximums.

Security review identified that Redis Lua isolation alone does not undo mutations on runtime errors. Added strict row revalidation before writes/after reads, preflight all six Redis key types and decode all old rows before first write, with corruption rejection tests asserting no earlier row/checkpoint mutation. This reduces predictable partial-write failures; storage failure, eviction, unauthorized Redis access, failover and recovery still require operational controls. Indexer remains nonauthoritative and polling-based; at four revisits per sync it is not a million-active-order freshness solution. Need dedicated durable worker, measured backlog/lag and rate limits; presence anonymous tokens remain susceptible to Sybil/room flooding. Reward recycling remains first-come and provisional; no real-economy anti-Sybil proof. No canonical source changes in this commit, no deployment, no README edits. Final release still requires exact CI, fresh simulation, gas/storage review, and explicit source approval.


## 2026-12-03 — Source-scoped presence abuse guard

Exact previous CI [47124731473](https://github.com/ntfound-dev/Growhaven/actions/runs/47124731473) passed all three jobs, including reward treasury, index corruption tests and canonical signed economy. Job 144317868973 recorded 122 positive-height receipts with labeled actions (includes the existing local probe); maximum observed labeled gas 14,970,394 (Harvest), mixed Farmer harvest 13,982,187, wheat batch harvest 13,096,922. Historical local observations below the 20M per-call limit, not network TPS or a universal worst-case gas bound.

Added Redis source-scoped fixed-window guard before room mutation: 360 accepted requests and 24 distinct session tokens per 60-second window per IPv4 address or IPv6 /64. Keyed HMAC uses PRESENCE_RATE_SECRET if set, otherwise the existing Redis REST token; raw IP and raw visitor tokens are not persisted by this guard. The Vercel-specific source header is trusted only at the Vercel ingress (see https://vercel.com/docs/headers/request-headers); invalid/missing source or secret fails closed for shared presence. Local mode is unaffected. Two Redis operations per accepted HTTP request; new benchmark models ten sessions per synthetic source, no public load. Fixed windows allow boundary bursts, shared NAT may produce false positives, distributed attackers and wallet Sybil remain unsolved; platform WAF/rate controls are a separate operational gate. Tests cover token rotation, request cap, expiry, source isolation and IPv6 normalization. No canonical contract changes, no README updates, no deployment authorization. Exact new CI pending.


## 2026-12-03 — Release evidence and protected-presence benchmark

Anti-spam CI 47131774248 browser and Redis jobs passed: join 128.94 req/s, p95 318.38 ms; heartbeat 117.93 req/s, p95 321.50 ms; zero errors in 2,000 requests. Two Redis operations and two redis-cli subprocesses per accepted request reduced measured throughput below the 200 req/s arithmetic target for 1,000 active visitors. Replaced only the loopback benchmark transport with a bounded persistent RESP2 connection to the same real local Redis. Production REST transport, rate policy and contract source remain unchanged. The new measurement removes subprocess overhead, but is still not evidence of Vercel/Upstash production throughput. Added exact staged 12-file Git blob fingerprint output and source commit for manual world_full simulation, and an offline test of the fail-closed broadcast hold using dummy credentials. Old authorization manifest remains historical and cannot authorize this changed source while hold is active. No broadcast, no changed gas/fee/deposit caps. Exact new CI pending; run manual world_full/simulate after review and record real Onyx estimates before authorizing deploy. README unchanged.


## 2026-12-03 — Onyx simulation gas ceiling adjustment

Exact source CI [47132544934](https://github.com/ntfound-dev/Growhaven/actions/runs/47132544934) passed all three jobs. Manual [simulation 47138613876](https://github.com/ntfound-dev/Growhaven/actions/runs/47138613876) at cc9954c passed source tests, dependency/network/absence and signer checks, then failed the addpkg gas step: wanted 130,000,000, used 130,915,007, suggested 137,460,758. These are failure diagnostics, not final deployment estimates. Observed balance 585.0189 GNOT. No transaction broadcast. Increase only world_full's simulation ceiling to 160M (bounded retry above the failed estimate); actual network acceptance remains unverified. Fee remains 1 GNOT, maximum deposit 20 GNOT; neither is the measured actual cost. No canonical contract bytes changed and the broadcast hold remains enforced. Run a fresh main/world_full/simulate workflow, not a rerun of the old commit; review estimates and manifest before any deployment approval. Protected loopback benchmark at cc9954c also passed: 2,000 requests, zero errors, heartbeat 1,405.43 req/s and p95 34.55 ms; persistent test connection, not production throughput. README unchanged.


## 2026-12-03 — Exact-source Onyx release gate

[Simulation 47139743617](https://github.com/ntfound-dev/Growhaven/actions/runs/47139743617) at 42d7ffc succeeded with no broadcast: 160M wanted, 130,915,007 used, 137,460,758 suggested; estimated gas fee 137,461 ugnot; balance 585.0189 GNOT. Actual storage deposit remains unknown. All twelve staged blob hashes match the current canonical source and the previously green CI 47132544934 contract bytes. Replace the blanket release hold with the exact simulated 12-file manifest, verified before network access and signer import. Offline workflow test uses dummy configuration and stub network tools, checks approved bytes reach only the offline network boundary and tampered bytes fail before it. Exact new commit must pass all CI before the owner manually selects main/world_full/deploy. The deployment still uses pre-broadcast simulation, 160M gas ceiling, 1 GNOT configured fee and 20 GNOT deposit ceiling, Onyx network/dependency checks and absence checks. No transaction has been sent by this change. If a committed package is inert, activate it rather than redeploying. Verify positive-height receipt and exact published source before switching the frontend; old world and local saves remain untouched. No mainnet, token, bridge or new design revision. README unchanged.


## 2026-12-03 — GROW primary currency direction

Owner requests GROW as the primary gameplay currency, superseding the previous optional-token direction. Reinstated a World Full broadcast hold before any network or signer access. The existing Coin-only simulation 47139743617 remains historical evidence only. See [GROW currency design decision](grow-currency.md). GRC20 integration, supply model and new simulation are not completed. No token minted or deployed, no old realm or local save migration, no README edits.


## 2026-12-03 — Dual currency and fixed-supply GROW candidate

Owner approved Coin + GROW, 100M maximum and proposed allocations. Separate GRC20 realm candidate added in contracts/grow with vault initialization, allocation schedules, transfer/allowance facade, one-time pool configuration and release. Liquidity/treasury remain intentionally locked pending final policy. Unit tests and pinned CI compile step added; tests not yet verified. No public token minted, no mainnet/presale launch, no canonical World change. Old GROW-only plan superseded; World broadcast hold retained. See grow-currency.md. README unchanged.


## 2026-12-04 — Individual sale vesting

Initial GROW CI [47143143031](https://github.com/ntfound-dev/Growhaven/actions/runs/47143143031) passed all jobs. Added per-wallet irrevocable sale grants, hard reservation ceilings (15M public/5M private), TGE registration cutoff, individual claims and allocation accounting; bulk pool releases for both sale categories are disabled. Tests exercise early/duplicate/unassigned claims, duplicate/over-cap grants, independent schedules and total-supply conservation. CI for these new bytes remains pending. Controller registration is not a sale transaction and does not establish investor payment or legal eligibility. Unsold grants remain locked; no reallocation, sale, conversion or deployment. World remains unchanged and held. README unchanged.


## 2026-12-04 — Closed-season GROW reward candidate

The individual sale vesting compile/test step passed in [CI 47147547403](https://github.com/ntfound-dev/Growhaven/actions/runs/47147547403); full World signed CI was still running when reviewed. Added an in-realm reward distributor with 60 fixed 30-day seasons from TGE; each season's cap equals the difference between cumulative 40M/60 entitlements, conserving all base units. Provisional testnet wallet cap 500 GROW/season, not a promised amount. The testnet controller assigns one grant per wallet only during the 30 days following season closure. Claims authenticate the immediate caller, remain payable after the registration window, and cannot repeat. Unassigned budget stays locked without rollover; bulk player reward release is disabled. No automatic Coin burn/conversion, no changes to World Coin or NFT settlement. Tests cover boundary windows, near-cap synthetic accounting, invalid/duplicate grants, delayed claims, no bulk bypass and conservation. Controller attestation is not trustless gameplay verification or Sybil resistance. One registration per wallet is unsuitable for mass-scale distribution; bounded proof-based commitments or audited batch distribution and reliable gameplay snapshots are future work. Exact new CI pending. No deployment or token issuance on Onyx, README unchanged.


## 2026-12-04 — Proof-based seasonal distribution candidate

Seasonal reward Gno compile/test passed in [CI 47148734741](https://github.com/ntfound-dev/Growhaven/actions/runs/47148734741); full signed World job still running when reviewed. Added mutually exclusive one-time Merkle-sum root mode per season, alongside existing individual grants. The root commits both leaf content and assigned sum; 20 proof steps maximum, 1,800-character input bound, SHA-256 domain bound to Growhaven candidate realm and season, canonical positive base-unit amounts, immediate-caller claim, shared per-season/global budget and per-wallet replay protection. No root replacement and no mixing direct registrations with a root. Offline deterministic Node builder sorts verified-format Bech32 addresses, rejects duplicate wallets and over-budget grants, exposes indexed proofs; odd nodes promote without padding. A theoretical 2^20 leaves (1,048,576) fit the proof-depth bound, not a measured gas/throughput result. Shared fixed SHA-256 fixture tested in Node and Gno; new exact CI pending. Operator must review the eligibility snapshot, reject vault recipients and publish durable proof data before commitment. Root administrator can still select recipients or publish an unusable commitment; no automatic gameplay verification, anti-Sybil guarantee, or data-availability guarantee. Each player still submits a claim transaction. No conversion, presale, contract deployment or change to World Coin. README unchanged.
