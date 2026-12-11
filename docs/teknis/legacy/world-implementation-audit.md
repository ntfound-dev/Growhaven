# World implementation audit — P0–P5

> **Current status (3 Dec 2026):** see [implementation, deployment and CI evidence](current-status.md). Earlier milestone entries are historical. The signed local continuation and Redis integration passed in [CI #46997637212](https://github.com/ntfound-dev/Growhaven/actions/runs/46997637212); public player signing and configured presence are not verified.

Date: 2 December 2026. Product design remains unchanged. This is an implementation and release record, not a new GDD or a new product version. Private Master GDD v2.2 remains outside the public repository.

## Baseline and release constraint

- Main audited: `32089787a391cb5b91818f6f17e8b1080a51bab4`. World source deployed from `838a0faf11c501a499c09c9579aab663830e4df0`.
- Onyx `onyx-1`, `gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/world`, height 1574173; [activation evidence](https://github.com/ntfound-dev/Growhaven/actions/runs/46896113969). This is the single intended World ledger; Valley and Economy are historical separate ledgers, not migration sources.
- The deployment script publishes a public package (no private flag). The pinned [Gno v1.8.0-rc.1 VM keeper](https://github.com/gnolang/gno/blob/v1.8.0-rc.1/gno.land/pkg/sdk/vm/keeper.go) rejects AddPackage on an existing non-private package. The [memory model](https://docs.gno.land/resources/gno-memory-model/) describes limited upgrades as future work. A private redeploy is not a state-preserving upgrade ([upstream issue](https://github.com/gnolang/gno/issues/6248)). Do not try changing privacy or broadcasting another addpkg.
- World exposes no upgrade hook, delegated storage or extension registration; its farm, order and asset maps are private to the realm. A separate package cannot safely alter these maps. A new path would be a different ledger, not an upgrade. No new realm, migration, overwrite, or new version is authorized. Re-evaluate against the actual Onyx runtime and obtain a supported state-preserving procedure before any release of missing contract functions.
- A regression test pins the deployed source Git blob IDs. Independent public proof checks the receipt, live metadata, public sources and read methods without signing. A source proof is not a public player transaction.

## Technical gap matrix

| Area | Existing source | Missing / acceptance gate |
|---|---|---|
| P0 local save and adapter | Local mode, scoped chain adapter | Physical Android/desktop regression; no save migration into chain |
| P1 testnet | Claim, Plant, Water, Harvest, BuySeed, SellWheat; six plots | Signed public wallet flow, committed hashes, post-state; World is not current 3D target |
| P2 Farmer/Rancher | profession.gno; three commercial slots, one basic; corn, feed, fertilizer; NPC quotas | Public two-account settlement/refund, actual goods and balance conservation |
| P3 public village | market.gno orders; leaderboard.gno weekly scores | Real portal, square, market and Quest Board reads; realtime presence separate |
| P4 needs | needs.gno energy/satiety/hydration, free recovery, egg/milk | Real character UI, consumption and reload; no offline penalty; efficiency/mood/Town Feed pending |
| P4/P5 Chef/Craftsman | SelectProfession accepts only Farmer/Rancher | Recipe/material conservation, commercial capacity, actual item production and consumption/trade; no new price decisions |
| P5 land/facilities | valley.gno fixed six wheat plots; fixed corn/animal slots | Owned land and facility levels/costs, capacity expansion, no deletion of progress |
| P2/P5 inventory | Per-item counters and numeric ceiling | Real basket/warehouse capacity, upgrades, all output/market receipts capacity-checked atomically |
| P5 role switching/second business | One permanent role | Cooldown, investment and second slot policy; in-flight production and assets remain accessible; parameters not final |
| P3 barter and quests | Coin escrow order and ranking | Atomic item-for-item settlement, bounded official quest budgets, no replay/duplicate payment; no new Coin on player trades |
| P2 capital and Coin accounting | Claim issues 20, NPC sales add Coin; purchases/hen cost remove Coin | Bounded non-deadlocking recovery, issuance and sink accounting including escrow; prove supply conservation |
| P5 productive assets | Unique hen with owner, feed/collect and idle-only transfer | Cattle, land/facility/tools as appropriate, ownership and locks; NFT standard/wallet compatibility not established |
| P5 expansion | Chain boundary | No second adapter release, token issuance, redemption, rewards or bridge |

## Coin and asset acceptance invariants

Current source changes Coin on claim, buySeed, buySupply, sellProduce (including SellWheat), buyHen, order creation, delivery and refund. Order create/deliver/refund must conserve available plus locked Coin across participants. No total issuance/burn counter exists; unused internal sellWheat helper is not an exposed route. Future supply accounting must cover every actual mint/sink path, use overflow-safe aggregate arithmetic and reconcile outstanding escrow. Current caps are numeric bounds, not storage capacity. A full warehouse must reject harvest or delivery before any item, escrow, score, production timer or needs mutation. Recovery cannot be an unlimited issuance faucet. A productive asset cannot be transferred while busy; its identity and ownership remain unique. Role switching must not strand active jobs. Test unauthorized caller, insufficient funds/items, time boundaries, duplicate actions, failed atomic settlement and reload.

## Implementation and release order

1. Independently verify World source/receipt; preserve existing public source. Then test signed public wallet actions using two distinct accounts, and retain evidence.
2. Integrate existing supported World read methods and signed calls into the existing 3D adapter and Public Village only after proof. Never silently switch a Valley account to World; separate chain/realm/account scopes. Read failure is not zero balance. No browser-generated Coin or asset.
3. Integrate character needs and productive hen from the live realm, with confirmation and no offline decay.
4. Prepare missing contract rules and deterministic tests only after an upgrade/state continuity mechanism is established; resolve provisional prices, role policy, inventory units and quest budget before release. Do not expose unsupported actions in the client. No new realm path approved.
5. Repeat CI, public evidence, physical device checks and production deployment verification for actual UI changes.

```mermaid
flowchart TD
  A[Existing 3D client] --> B[Scoped wallet and adapter]
  B --> C[Verified World realm]
  C --> D[Existing production / escrow / needs / hen]
  B --> E[Public Village read and confirmed actions]
  F[Missing contract features] --> G[Upgrade and state continuity gate]
  G -. blocked .-> C
  H[Local save] --> I[Separate local mode]
```

No change to live package source, product design, saves, tokenomics or bridge. This audit is static source analysis, not a completed security audit or proof that missing functionality is implemented.

## Client implementation update

[World client integration](world-client.md) provides a read-only diagnostic and typed unsigned existing-action payloads. The 3D scene and signing remain gated; this does not complete P3–P5 or resolve the contract upgrade constraint.

## World signed client and explicit 3D entry

Independent public source/receipt proof [46922314479](https://github.com/ntfound-dev/Growhaven/actions/runs/46922314479) and exact-commit CI [46922314452](https://github.com/ntfound-dev/Growhaven/actions/runs/46922314452) passed for `9225146b69e3c4b1a652fe282fbd258d2da62478`.

Added World actions page using Adena for all existing exported gameplay writes: claim, wheat, corn, profession, NPC supplies, order escrow, free/item needs recovery and productive hen purchase/feed/collection/transfer. Explicit 3D World entry revalidates wallet and projects authoritative wheat/needs data; original Valley and local modes are untouched. World actions and 3D share tab-scoped pending recovery. No automatic resend, native transfer or local balance mutation. Global asset page must be navigated to the owned ID; it is not a per-owner index. Browser time is only a readiness hint; contract validates network time. This is a signed testnet client, not a verified public player run or full 3D Public Village portal. New CI and physical wallet tests pending.

Chef, Craftsman, barter, expansion, second business, warehouse cap, Coin supply ledger, additional NFT classes and quest budgets require a state-preserving upgrade; no live realm changes, new realm, migration, token or bridge. GDD parameters still provisional. 

## Local-only World contract continuation

[Continuation code and constraints](../contracts/world-continuation/README.md) implement missing economy and production primitives in a disposable local copy of the existing World package. No deployed source change, new realm, state migration, token or bridge. Provisional tuning; CI result pending. Existing public frontend must not expose these new calls. Full NFT compatibility, additional asset classes, seasonal events and 3D village remain incomplete.

## Public Village scene

Added physical World-only farm portal, separate walkable village, real RPC market/leaderboards/assets and station links to signed World actions. No presence simulation or unsupported on-chain calls. Local and Valley saves unchanged. See [Public Village](public-village.md). CI and browser verification pending.

## Secondary business maintenance and GRC721 release gate

Added provisional per-commercial-batch secondary maintenance (2 Coin), a three-slot secondary cap, free basic slot, no fee on failed start or collection, and no offline debt. Fees use the existing Coin sink counter. Primary upgrades remain intact. Tests cover all four professions and stock/fee conservation.

Pinned Gno toolchain source `fc79041f4cd1a7b3ed4b316dc5ac14162eb78730` contains [GRC721 v0](https://github.com/gnolang/gno/tree/fc79041f4cd1a7b3ed4b316dc5ac14162eb78730/examples/gno.land/p/nt/grc721/v0). Added a test-only real-library mint/duplicate/ownership/unauthorized-transfer probe; no new deployment and no second production ledger. The library's issuer extension hooks can enforce productive-asset busy-state transfers, but the final integration must use a single authoritative ownership ledger, guard approvals/operators, reconcile prior IDs and account caps, and verify package availability plus Adena indexing. Local probe passing is not wallet compatibility.

The deployed public World package has no update/migration entry point. [Gno package configuration](https://docs.gno.land/resources/configuring-gno-projects/) describes private re-upload as a full overwrite, not a state-preserving upgrade. [Realm constitution](https://docs.gno.land/constitution/) distinguishes immutable and upgradeable realms. Do not re-upload or change live source, invent migration, or create a second realm without explicit approval. No tokenomics/bridge. Latest CI and public signed-player evidence remain required.

## Signed local continuation acceptance

Added `script/gno-continuation-local-smoke.sh` to the pinned Gno CI job. It prepares an isolated scratch copy (not a release realm), creates two ephemeral local signers and runs real signed calls for Chef/Craftsman, wheat/corn, wood, productive hen/cow purchase/feed/collect, GRC721 approval and transfer, locked/unauthorized transfer rejection, barter and replay, cooking and consumption. It checks actual qeval ownership, inventory and Coin conservation. The loopback node is destroyed afterward; no public transactions or wallet keys are used. The signed local continuation step passed in [CI #46997637212](https://github.com/ntfound-dev/Growhaven/actions/runs/46997637212). It does not verify live Onyx or Adena compatibility.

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

## World Full capability evidence, 6 December 2026

Reference client and canonical source at b068b28. Onyx RPC reported onyx-1 at height 1660515 when the source check began. Package metadata reported live. Queries to vm/qfile returned all twelve canonical .gno sources with matching content after trimming outer whitespace. This verifies available code. Each player action below still needs its own receipt to establish execution for a particular wallet.

| Area | Canonical operations present in live source | Client surface | Existing verification and next evidence |
|---|---|---|---|
| Farmer | Plant, Water, Harvest, PlantNamedCrop, WaterFarmerCrop, FertilizeVegetables, HarvestVegetables | Starter farm (one shared ridged field grid; original contract slots preserved) | Chromium fixture verified four commercial crop actions, displacement, tools, particles and rejection. Obtain player receipt and compare refreshed crop stock. |
| Rancher | Feed, Collect, FeedCow, CollectCow, FeedHen, CollectHen | Rancher work area and barn | TestSharedRanchCapacity and TestProductiveAssetBatches cover capacity and grouped actions. Verify live ownership, feed debit and collected inventory with a consenting account. |
| Chef | StartRecipe, FinishMeal, EatFood | Kitchen and farm journal | The local continuation smoke uses ingredients, starts soup and consumes food. Verify production, resale and consumption with two accounts. |
| Craftsman | GatherWood, StartCraft, FinishCraft, RepairTool | Workshop and farm journal | Local smoke finishes crafts and exchanges corn and a tool. Verify material costs, capacity and output on a real receipt. |
| Character | Needs, Happiness, Recover, Leisure, EatFood | Wellbeing journal and facilities | TestNeeds and TestRecoveryAndEfficiency cover rule boundaries. Verify free recovery, offline continuity and refreshed values on device. |
| Economy | CreateOrder, DeliverOrder, CancelOrder, CreateBarter, AcceptBarter, RecoverCapital, CoinSupply | Village market and journal | Settlement, refund reserve, barter safety and cash-flow conservation have canonical tests. Player-reported Coin requires account, realm and transaction history. |
| World | LandState, WarehouseState, UpgradeFacility, Profession, Leaderboard | Work areas, shared bag and Village stations | UI fixture exercises scoped travel and restoration. Work area selection changes location. Property ownership is resolved by its own reader. |
| NFT | OwnerOf, Approve, TransferFrom, ListAsset, BuyListedAsset | Collection, barn and Village | Canonical ledger, approval, productive asset listing and capacity tests exist. Verify wallet display and actual ownership after transfer. |
| Currency | CoinConversionState, ConvertCoin, separate GROW realm | Wallet and treasury | Source verification does not authorize activation, sale, migration or conversion. Reconcile reserve and independent deployment status before release decisions. |
| Unsupported crop care | No wheat fertilizer, weather, pest or pesticide action in the checked public source | Keep unavailable in production | Requires rule design, balancing, canonical tests and a separate release decision. |

Physical device results, gameplay receipts, and two independent public wallets were unavailable for this check. Historical local smoke and unit scenarios are separately recorded in the canonical audit.
