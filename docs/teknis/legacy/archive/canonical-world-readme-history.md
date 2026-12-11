> Historical archive; not current release status. See [current status](../current-status.md).

# Archived canonical contract README — historical development notes

**Release hold.** This is the next public World package, not an active realm. It is the single source of truth for new contract work. Existing public World source remains immutable under `gno3d/realm-v3`; historic scratch continuation remains under `contracts/world-continuation`. Do not modify those to implement new features.

| File | Responsibility |
|---|---|
| farm.gno / valley.gno | Farm identity, state, wheat and stable snapshots |
| profession.gno / production.gno | Four professions, specialization, corn, vegetables, production, equipment, recipes, decoration and inventory |
| continuation.gno | Land, facility and warehouse capacity, business lifecycle, wood, cooking/crafting, barter, quests, Coin supply |
| market.gno / leaderboard.gno | Orders, atomic settlement, refunds, weekly scores |
| needs.gno / social-assets.gno | Needs, leisure, finite seasonal quest, productive cows |
| assets.gno / productive-nft.gno | Productive animal state and single GRC721 ownership ledger |

Run `gno test -v .` in this directory with the pinned Gno toolchain, or run the full CI including `bash script/gno-continuation-local-smoke.sh full` on a disposable local node. The release copier validates the module and exact file set, never rewrites source. No public signing in CI. The manual deployment guard remains active until final approval. The fresh ledger does not migrate old player balances. See [current status](../current-status.md) for evidence and outstanding gates.


## 2026-12-03 — Canonical World functional audit

Exact CI [47025565251](https://github.com/ntfound-dev/Growhaven/actions/runs/47025565251) passed for `43304a9`. [Contract-by-contract audit](../canonical-world-audit.md) records eleven file reviews, seven finding groups and release acceptance gates. Key gaps: solo warehouse recovery, bounded low-needs efficiency, role first-selection cooldown, item/recipe policy, abuse limits, NFT interoperability and public/frontend evidence. Immutable release remains on hold. Audit is static plus existing test evidence, not independent certification. No gameplay code or deployment change.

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


## 2026-12-03 — Bounded active trade obligations

Added fixed per-farm live ID indexes for up to ten buyer orders, three accepted seller orders and ten maker barters. All create/accept/release/deliver/cancel/expire transitions maintain these indexes with the existing escrow counters; missing/duplicate IDs panic rather than silently corrupt the index. ActiveTradeIDs and ActiveTradeState return current obligations (including elapsed unrefunded IDs) with no historical scans, at most 23 entries. ExpireActiveTrades permits any caller to clean up at most three expired obligations belonging to a specified farm; existing single-order expiry/refund rules remain authoritative. Deterministic tests exercise IDs around one million, reuse, release, expiry and exact refunds. This avoids per-player historical scans, not global market history scanning or large-network throughput. Existing historical query formats and reward budgets unchanged; no automatic mint expansion. Reinstated explicit world_full release hold because canonical bytes changed. Fresh CI, gas measurements, Onyx simulation and review required before deployment. Old live realm and saves unchanged. No broadcast.
