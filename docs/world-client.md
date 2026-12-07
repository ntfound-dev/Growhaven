# World client integration

## 2026-12-05 — Profession-specific work areas

Player requested separated profession locations rather than mixed production. World Full now distinguishes Starter Farm (wheat tutorial/expansion), Farmer Garden (commercial plots), Rancher Homestead (cow shed and poultry), Chef Kitchen and Craftsman Workshop, with worksite signs replacing stale LOCAL FARM ONLY labels and a compact Workspaces chooser ordered by verified primary/secondary roles. Travel moves the local avatar to each existing dedicated worksite entrance; it does not write chain data or cross into another account. Facility entry displays only matching business cards with an All business areas escape. The contract still has one farm per account, shared inventory and basic one-slot access to nonlicensed roles, not independently titled land per profession. No new contract or role restriction; independently ownable parcels, truly separate role maps and new agricultural mechanics remain future contract/design work. New UI and physical navigation require browser/phone verification. Prior browser acceptance 47498403088 passed.

## 2026-12-05 — Crop care and agricultural roadmap

World Full has on-chain watering for wheat and commercial crops, and fertilizer (+1 yield) for corn, generic vegetables and six named crops. Added a separate six-bed maximum commercial garden north of the wheat fence; only actual CropJobs slots are shown, with live seed selection, water/fertilize/harvest actions, wet-soil and fertilizer marker, and no local writes. Plant growth animation is an approximate view of the authoritative ready timestamp; generic vegetables use a leafy visual. Existing wheat plots and legacy/local routes remain unchanged. Physical gameplay and CI still require verification.

Not available on the deployed immutable realm: wheat fertilizer, pesticide inventory/spray, weather-driven moisture, pests/disease and their yield penalties. Proposed follow-up (not implemented): deterministic on-chain regional weather epochs (rain/sun/dry), bounded per-plot moisture and pest pressure, rain refills moisture, crop-specific threshold and capped losses, fertilizer sourced from Rancher, crop protection consumable produced through Craftsman or purchased from NPC, all actions and yields calculated by the contract rather than browser randomness. No new realm or tokenomics changes authorized in this patch. Design must be reconciled with Master GDD and state migration before any new contract deployment.

## 2026-12-05 — Adena result callback and crop care

Phone reports harvest succeeds but wallet must be refreshed; screenshot showed missing-hash timeout. Upstream Adena approve-transaction-main returns the response on closing the result screen, with auto-close supported by the backward-compatible boolean false argument. Request automatic result close (`DoContract(tx,false)`) while retaining the approval prompt and receipt verification. If a callback is still missing, refresh the verified Full display automatically, and provide a manual read-only sync in the recovery dialog; unknown requests remain locked until review, no automatic resend. Wheat contract has Plant/Water/Harvest: watering reduces ready time by 15 seconds; watering is optional and no wheat fertilizer action exists. Corn/named crop production supports watering and fertilizer before maturity; clarify the distinction in the journal and wheat target. No contract mutation; physical callback delivery remains unverified. Prior browser acceptance 47496974848 succeeded.

## 2026-12-05 — Nonblocking Full gameplay during transactions

Player reports both claim and planting succeeded on a physical wallet, but movement appeared frozen during transaction processing. Full previously explicitly disabled joystick, keyboard and frame movement while wallet busy; now exploration remains enabled while all on-chain actions, travel and duplicate writes remain locked. Retain last verified farm display while pending/syncing (dim balances; no optimistic changes; authoritative snapshot stays null until refresh). Check known pending hash up to three times automatically with short gaps; no automatic signing or resubmission. Legacy behavior remains unchanged. Physical latency and FPS not yet measured; reported successes lack independent receipt hashes.

## 2026-12-05 — Mobile transaction responsiveness

Physical phone reached approval after the Adena payload fix but still displayed Working. Bound the wallet response to 90 seconds (unknown requests remain locked for manual review; no resend), show explicit awaiting/confirming phases, and automatically check the returned Full transaction hash once before refreshing farm state. Use the deployed FarmOverview read facade for the business snapshot (one aggregate call plus three global reads instead of 21 separate business/progression/accounting reads); transport failures fall back to old reads, malformed fields fail closed. Mobile Auto graphics now disables real-time shadows; Medium/High remain selectable. Browser fixture and unit tests added. Real phone latency, FPS and transaction receipt not yet verified.

## 2026-12-05 — Batch controls and accounting

Added explicit three-slot batch selection for wheat, Farmer crops, Rancher, Chef and Craftsman; contract preflight remains authoritative for aggregate stock/fees. Warehouse can discard one selected item with explicit confirmation (irreversible, no refund). Real BusinessCashFlow and CoinSupply read models display per-role receipts/outflows and total supply, never optimistic values. Browser fixtures now include claimed Full farm and seven owned plots, progression, accounting and batches, and fix the legacy-only dispatch assertion. No real player writes or production economy activation. CI pending; GROW conversion quote/season enablement, full 3D named crop representation, visitor travel, NFT/vehicle visual lifecycle, multiplayer and physical testing remain open.

## 2026-12-05 — Integrated farm and progression batch

Corrected missing BarterCount browser fixture. World Full now projects authoritative expanded land into the 3D scene, uses full-realm signed plot commands for all owned plots, and exposes the water source, woodlot, warehouse, kitchen, tool shed and poultry station as contextual interactions. Barn reads real scoped NFT portfolio with owner-only feed/collect controls; listed animals stay locked. Business journal reads CropJobs, DecorationState and progression (daily/community/seasonal, tutorial and achievements), supports named crops, Rancher slots, equipment/vehicle actions, placement slots, visit permission and capital recovery. Added strictly typed Full-only batch payloads (max three slots), not yet a batch UI. Facilities open focused journal sections; visual decoration/vehicle meshes, per-crop 3D production beds, actual visitor travel, accounting, GROW conversion and multiplayer remain incomplete. No contract changes, tokenomics, automatic signing or production load claims. Exact new CI/public wallet testing pending.

## 2026-12-05 — World Full Public Village integration

Farm portal and Village button now travel to `village.html?realm=full`; village reads, wallet session and return path pin the same World Full realm. Existing physical market and quest stations expose full commodity supplies, Coin orders and barter actions through Adena. Rest station uses real needs; livestock shop routes to scoped hen/cow purchase actions and the live NFT market link. Legacy World village remains separate. Full animal care, direct NFT listing UI within the scene, expanded farm geometry, real player signing and multiplayer still require work. Browser fixture adds Full village travel and scoped connection, no real writes. CI and deployment pending.

## 2026-12-05 — Clear gameplay HUD and in-game wallet recovery

World Full transient notifications now occupy the top HUD rather than overlapping the lower camera controls. Unavailable interaction, duplicate pending quest text and blocked menu navigation are hidden; the single review/check shortcut remains actionable. The unknown-request recovery opens an in-game dialog with explicit Adena-history confirmation before clearing the scoped journal and reading fresh chain state. No automatic resend, signing or bypass; advanced recovery remains accessible. Browser fixture covers recovery without writes, hidden interaction and toast/camera separation. Contract, legacy UI and economy unchanged. CI and Vercel deployment pending verification.

## 2026-12-05 — Compact World Full HUD

World Full no longer auto-expands the wallet disclosure for unclaimed or unresolved transaction state. A compact context-aware button exposes Claim farm, Check transaction, Review wallet, Farm journal or Sync wallet without obscuring the player; the optional Wallet disclosure retains detailed state and recovery. Duplicate network label and journal decoration are reduced on mobile. Pending transactions still block chain writes and the scoped recovery page remains reachable directly. Legacy and Local HUD unchanged. Browser fixtures now exercise compact Full claim and unknown-request recovery, without real signing. CI and deployment verification pending.

## 2026-12-05 — World Full primary game entrance

Launcher prioritizes the live World Full ledger: Play Growhaven opens `play.html?mode=world-full`, Local Farm remains optional, and legacy World/Valley/Public Village are available only under Advanced. Explicit legacy URLs and separate ledger data are unchanged. Main tools and NFT links target Full. All wallet buttons lock together during connection; the original button labels are restored. Full claim panel collapses after confirmed claim. This is entry/UI routing, not a contract migration or completed 3D village integration. Browser acceptance now checks the primary/advanced distinction; results pending.

## 2026-12-05 — World Full trading and NFT early access

World Full tools now expose canonical NPC supplies, all tradable profession goods and named crops, Coin buy orders and acceptance release, plus direct barter creation/acceptance/cancellation/expiry with bounded real RPC reads. Named crop inventory is decoded from CropInventory. Farm Journal links to the scoped exchange and NFT collection; existing NFT portfolio and nonce/price-checked marketplace are available on `asset-catalog.html?realm=full` only. World Full deployment/source proof permits client integration, but public Adena player receipts and external NFT indexing remain unverified. Legacy World and Local Farm remain separate; no contract changes, redeploy, simulated chain state or economy changes. The market is reached through tools from the farm, not yet a fully integrated walkable Full village. Regression and browser CI pending.

### Browser acceptance — coop approach correction

[Browser Acceptance #38](https://github.com/ntfound-dev/Growhaven/actions/runs/47487529608) passed all four visual viewports but failed both Onyx browser shards at the legacy coop approach (`ArrowLeft`, z=15.02/15.09). The route had insufficient clearance for the .44-radius player after key release. The test now uses the center of the corridor, verifies approach clearance before walking west, and retains the actual collision geometry and barn interaction assertions. This corrects the scripted approach, not the production collision system. Public Onyx deployment proof #11 passed. New browser results pending; no smart contract, economy or runtime gameplay changes.

## 2026-12-05 — World Full business journal

The existing 3D Farm Journal now has a Full-only Business section using real BusinessState, ExtendedInventory, LandState, WorldRules, BusinessTerms, IrrigationState, ExtendedProduction and FacilityState reads. It exposes warehouse/land expansion, watering-can refill, expanded wheat plot actions, four facility slot counts, primary and secondary profession controls, Chef recipes (breakfast/bread/soup), Craftsman recipes (tool/fence/parts/furniture), wood gathering and meal consumption via the same scoped Adena journal. Contract validates all eligibility and cooldowns; UI hints are not proofs. Expanded plots beyond six are managed in the journal, not yet rendered in the scene. No new contract source, redeployment, economy changes or local save migration. Marketplace/barter/NFT, full visual facility interactions and multiplayer remain separate next steps. Client regression tests added; browser/CI and public Adena receipts pending.

### Early-access regression correction

Browser Acceptance #36 stopped before browser execution: 164 JavaScript tests passed, one legacy village source assertion failed because the portal now explicitly excludes World Full. Updated the regression assertion to require the legacy-only portal, hidden Full travel control and explicit Full navigation guard. No runtime code, deployment, contract or economy changes. New CI and browser results remain pending.

## 2026-12-05 — World Full scoped early-access client

Introduced an explicit World Full early-access entry (`play.html?mode=world-full`) alongside unchanged legacy World, Valley and Local Farm routes. The wallet, reader and RPC query allowlist now bind the selected verified realm; the existing pending journal keys include realm and account. The six-plot 3D farm uses real RPC state and Adena calls; Full inventory accepts four professions, and the character panel reads Happiness and exposes Relax and Eat breakfast. Extended allowlisted calls are Full-only; not all are yet surfaced in UI. Legacy tools remain separate; Full recovery uses `world-play.html?realm=full`. Full village, barn, NFT market, expanded plots, business/facility UI and multiplayer are intentionally not switched yet. No local fallback, migration, tokenomics or contract changes. Public wallet signing, browser and CI verification pending; do not claim completion. The private Master GDD is not in the repository; this increment uses the public documented implementation boundaries.


## 2026-12-05 — World Full deployed and live on Onyx

[CI #210](https://github.com/ntfound-dev/Growhaven/actions/runs/47483747447) passed all 14 jobs at 1da3de0. [Deployment #29, successful retry](https://github.com/ntfound-dev/Growhaven/actions/runs/47483787843/job/145568297291) committed the exact approved 13-file package on onyx-1 at height 1,636,325, 05:55:14 UTC (13:55 WITA), receipt `UqYj0kIFlqmbASowryXqUT9b0S8Jp/H9SoTwroTxAGs=`. GROW precondition ready; gas ceiling 250M, fee 1 GNOT, max deposit 70 GNOT. Metadata became live at 05:55:50 UTC, approximately 36 seconds after addpkg. Independent receipt validation and all 12 public .gno source comparisons passed at 05:55:52 UTC; FarmCount and extended continuation reads succeeded. Actual activation storage cost not yet measured; 44.9607 GNOT is a local estimate, not a receipt.

Live realm: [World Full](https://onyx.testnets.gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/world_full). GROW remains live, initialized and registered, with 100M supply. Economy is historical/inert and not a dependency. Do not redeploy either live contract. No mainnet, presale, migration or token distribution. Legacy World remains separate.

Client audit: `gno3d/chain/world-wallet.mjs`, `world-reader.mjs`, `world-contract.mjs` and the existing RPC allowlist still target legacy WORLD_REALM. WORLD_FULL_REALM exists as a constant, but replacing the constant globally is not a safe integration. Next implement explicit World Full read/write scope, validate ABI and signed wallet payloads, isolate journals and legacy saves, connect real needs (food/water/energy), four-profession production, market/barter and NFT actions to 3D, then verify public player transactions and browser/mobile gameplay. Male/female selection is local appearance only. No verified public player write or frontend cutover yet. Desktop coop collision remains an open browser-acceptance issue. No new contract bytes or deployment authorization changes in this documentation update.

> The following earlier entries are retained as historical evidence; the latest verified deployment status above supersedes earlier HOLD/inert/absent statements.

> **Current status (3 Dec 2026):** see [implementation, deployment and CI evidence](current-status.md). Earlier milestone entries are historical. The signed local continuation and Redis integration passed in [CI #46997637212](https://github.com/ntfound-dev/Growhaven/actions/runs/46997637212); public player signing and configured presence are not verified.

The World client targets the existing Onyx realm, including read-only diagnostics, signed 3D farm actions and a separate Public Village with signed stations. Local and legacy Valley saves remain separate. The following entries retain the implementation history.

- `chain/world-reader.mjs`: fixed World realm, actual RPC profile (Snapshot, Inventory, Production, Needs, Scores), public FarmCount/OrderCount/AssetCount, weekly leaderboards and bounded order/asset pages. Address input is public and read-only; it is not wallet authentication.
- `chain/world-contract.mjs`: typed read validation and unsigned payload builder for already-deployed actions, including existing farm, economy, recovery and hen operations. No signing path in this diagnostic. Reject unsupported functions, invalid arguments, alternate realm and native sends.
- `world.html`: diagnostic view linked from Network diagnostics. No fake balances, no local save fallback; unclaimed and read failures are distinct. RPC reads may span blocks; the displayed height is the initial observed height, not a consistent snapshot proof. Reconciliation detects inconsistent profile balances. Asset list is global paginated, not complete per-owner ownership.
- Unit tests use deterministic inputs to validate parsing, scope, pagination and payloads; these are not public transaction evidence. The CI workflow supports a manual dispatch if the integration's push does not create a run.

```mermaid
flowchart LR
  A[Network diagnostics] --> B[World state view]
  B --> C[Fixed World read adapter]
  C --> D[Onyx RPC]
  D --> E[Existing World realm]
  F[Unsigned World calls] -. release gate .-> G[Adena signing and 3D]
  H[Local and Valley progress] --- I[Unchanged]
```

Release order: green exact-commit CI, independent public receipt and source proof, signed public two-account tests, then explicit World entry in the 3D scene. Public Village portal, 3D market, real needs interactions and writes are not implemented by this diagnostic. Do not activate unsupported GDD functions or change the live package. No token, bridge, migration, or new product version.

## World signed client and explicit 3D entry

Independent public source/receipt proof [46922314479](https://github.com/ntfound-dev/Growhaven/actions/runs/46922314479) and exact-commit CI [46922314452](https://github.com/ntfound-dev/Growhaven/actions/runs/46922314452) passed for `9225146b69e3c4b1a652fe282fbd258d2da62478`.

Added World actions page using Adena for all existing exported gameplay writes: claim, wheat, corn, profession, NPC supplies, order escrow, free/item needs recovery and productive hen purchase/feed/collection/transfer. Explicit 3D World entry revalidates wallet and projects authoritative wheat/needs data; original Valley and local modes are untouched. World actions and 3D share tab-scoped pending recovery. No automatic resend, native transfer or local balance mutation. Global asset page must be navigated to the owned ID; it is not a per-owner index. Browser time is only a readiness hint; contract validates network time. This is a signed testnet client, not a verified public player run or full 3D Public Village portal. New CI and physical wallet tests pending.

Chef, Craftsman, barter, expansion, second business, warehouse cap, Coin supply ledger, additional NFT classes and quest budgets require a state-preserving upgrade; no live realm changes, new realm, migration, token or bridge. GDD parameters still provisional. 

## Public Village scene

Added physical World-only farm portal, separate walkable village, real RPC market/leaderboards/assets and station links to signed World actions. No presence simulation or unsupported on-chain calls. Local and Valley saves unchanged. See [Public Village](public-village.md). CI and browser verification pending.

## World primary entry and in-scene actions

The main wallet entry now opens the verified World realm; legacy Valley has an explicit separate entry and local saves are untouched. World 3D Farm & Character panel uses the same signed session, recovery journal and real profile for Farmer/Rancher, corn/animal production and needs recovery; no optimistic writes. Market and ownership actions still use World Actions. The panel does not expose unshipped continuation methods. Public two-account transactions and browser playtest remain release checks.

## Signed Public Village stations

Market, Quest Board, refreshment and livestock stations now have in-scene wallet forms for NPC trade, escrow orders, needs recovery and owned hens. All writes use the existing World wallet adapter and scoped pending journal, with explicit confirmation in Adena and refreshed chain state after receipt; anonymous browsing still uses public RPC. No simulated Coin or player presence. The full World actions page remains available. Local staged contract features are not exposed. Browser interaction and public two-wallet playtest remain unverified.

## 2026-12-03 — Device compatibility

Local Farm and public read-only Village do not require Adena. The project owner reports Adena issues in Mises on Android; desktop Chrome/Brave is the recommended signing route, not yet verified by a public player receipt. Official Adena mobile apps are listed as Coming Soon. Physical mobile local play and desktop two-account signing remain separate acceptance tests. See [device compatibility and test procedure](device-compatibility.md). Latest pre-documentation CI [46997637212](https://github.com/ntfound-dev/Growhaven/actions/runs/46997637212) passed. No changes to game design, save or deployed realm.

## 2026-12-03 — Owner-authorized replacement World package

The owner explicitly approved creating a new public package because the original World cannot be overwritten. This supersedes the previous no-new-namespace restriction. Target: `gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/world_full` (Onyx only). Growhaven name/design/GDD remain unchanged. Existing /world remains live and its balances, active orders and ownership are not migrated or deleted. The replacement begins with fresh testnet farm state, and there is no implicit balance conversion. The new package assembles the ten tested continuation source files; it includes four professions, land/warehouse/facilities, secondary business, recovery, barter, daily/community/seasonal quests, Coin accounting, happiness, cows and GRC721-backed ownership. It is not a claim that every remaining GDD recipe/equipment effect or NFT registry feature is completed. CI tests the exact new namespace and signed local continuation. The local readiness check now waits for an actual FarmCount read, not just node status. Previous trial jobs failed before signing; rollback CI [47003170149](https://github.com/ntfound-dev/Growhaven/actions/runs/47003170149) passed. A one-shot workflow tied to the specific owner-approved intent and exact commit checks successful CI, the intended main head, Onyx network, signer address, target absence and live GRC721 dependency, then simulates and broadcasts using bounded 50M gas, 1 test GNOT fee and 20 test GNOT maximum storage authorization. Live verification requires extended reads and exact ten-source comparison plus receipt verification when the hash is available. Activation/GPAS and public player transactions still require evidence. Do not automatically resend after an uncertain result. Frontend remains on existing /world until replacement activation/source proof; explicit user-facing notice of separate fresh state required before switching. No token/bridge or mainnet deployment.

## 2026-12-03 — Canonical source and immutable-release hold

Owner requested finishing and cleaning the contracts before any further deployment. The earlier world_full CI [47017010935](https://github.com/ntfound-dev/Growhaven/actions/runs/47017010935) passed, but [deployment 47017010973](https://github.com/ntfound-dev/Growhaven/actions/runs/47017010973) stopped during simulation (50,000,000 gas requested, 53,851,186 used, 56,543,746 suggested); no broadcast receipt. The one-shot signing workflow and intent are removed. The manual world_full deploy path explicitly fails closed until a final review and owner approval. The new 70M simulation ceiling is provisional and subject to actual Onyx limits; never treat it as a confirmed deployment cost.

Canonical source is now [contracts/world](https://github.com/ntfound-dev/Growhaven/tree/main/contracts/world): eleven production files, module gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/world_full, separate tests. Release preparation copies exact source bytes; it no longer patches the historical deployed realm. Old /world and local browser saves remain untouched. The historical continuation remains for reproducibility; new contract work belongs in the canonical package.

Added vegetable seed and crop production with shared Farmer slots, fertilizer and bounded NPC fallback; bread/soup recipes alongside breakfast; parts/furniture alongside tools/fences; equipped tool with 10 charges, one per successful batch reducing duration by 10 seconds; reversible private decorations respecting inventory limits; extended inventory/production reads; community contribution scores. Recipe and equipment values are provisional. New goods participate in item barter and player-order settlement; furniture and fences are counted in inventory until installed. Cows/hens are the unique productive NFT MVP, not a claim that every land/tool/facility is a transferable NFT. The GDD makes separate NFTs for land/facilities/tools conditional on genuine identity/transfer needs. No token, bridge or multichain deployment.

Canonical GnoVM tests and a real two-signer loopback smoke scenario now cover new recipes, vegetable/corn slot exclusion, tools, capacity, ownership, barter and Coin conservation. Latest canonical CI result is pending at this entry. Frontend extended methods remain unwired and no public activation or Adena NFT indexing is claimed. Before immutable release: verify complete GDD coverage and invariants, security review, all CI checks, release-source audit, public dependency/network compatibility, simulation, and explicit approval. After activation verify receipt and exact published source, then connect the frontend with explicit fresh-state notice. Do not expose new calls before proof.


## 2026-12-07 — Auto-sign fee failure and callback recovery
Physical Adena screenshot shows CheckTx InsufficientFeeError on MsgCreateSession. Adena constructs the approval fee; 0.5 GNOT is the session spending ceiling, not the grant fee. Use the existing boolean false result-close API, preserve structured fee errors, bound account/approval callbacks, and clear only a definite CheckTx fee rejection or a verified failed receipt. Ambiguous callbacks retain the scoped pending journal and never resubmit. Show progress, failure and recovery instructions inside compact Auto-sign dialog; closing it does not cancel any wallet request. Retain 10-minute realm-wide scope, warnings, explicit consent and revocation. No fee override or contract change; actual wallet fee and live activation still need physical verification.


## 2026-12-07 — Auto-sign fee diagnostics and crop acceptance follow-up
The prior production deployment 005f8e4 was READY; its browser crop shard timed out reaching the crop bed, while session-sdk-proof and mobile visual shards passed. Crop acceptance now explicitly focuses the canvas after menu interaction and instruments/imports the exact versioned game module, preserving movement, animation and single-write assertions (770f9b5). A structured CheckTx fee rejection now explains the distinction between the approval fee and 0.5 GNOT session ceiling; a bounded read-only SDK gas-price lookup reports the current Onyx block minimum when available, not the approval fee or a guarantee of acceptance (6ccfb05). Invalid or missing gas-price data is omitted, ambiguous outcomes remain locked, and there is no auto-resubmission or fee override. Regression coverage: 8971460. Adena owns the fee for its approval transaction: https://docs.adena.app/integrations/transactions/sign-and-send-a-transaction ; Gno fee rate semantics: https://docs.gno.land/resources/gas-fees/ . Physical extension version, exact rejected fee and gas wanted, successful grant, delegated crop write and revocation remain unverified. No smart-contract or permission changes. New CI and deployment results must be verified before marking complete.


## 2026-12-07 — Mobile Adena result closes immediately
Physical Mises report: approval/result popup disappears while Growhaven is still waiting. Upstream Adena maps the boolean false to both disabled notification and automatic result close; session grant and revoke now request a visible result (true), while ordinary farm transactions are unchanged. Close the Adena result screen after reviewing it. Added progress labels for account, network, key preparation, approval, receipt and grant verification, and bounded preflight/network/receipt reads. Unknown callback outcomes remain unresolved; no resend, fee override or scope expansion. Added fixture coverage for missing callback, visible result option and preflight timeout. Physical confirmation and CI remain required; immediate popup disappearance before approval could have another cause. Source: https://github.com/onbloc/adena-wallet/blob/main/packages/adena-extension/src/inject.ts and https://github.com/onbloc/adena-wallet/blob/main/packages/adena-extension/src/pages/popup/wallet/approve-transaction-main/index.tsx .


## 2026-12-07 — Compact wallet recovery
The 3D farm Wallet Help / Check your last action dialog now shares the Auto-sign cream surface, brown serif heading, compact close button, typography, controls and muted status colors. Recovery confirmation, read-only sync and pending-transaction safeguards are unchanged. Updated the stylesheet cache version; mobile visual confirmation is still required.


## 2026-12-07 — Session admin fee and lost callback
The dApp DoContract approval popup reads gasWanted/gasFee from the request; without them the upstream document defaults to 2 billion gas and 100000ugnot. Its session-admin fee hook uses the document fee rather than the normal VM simulation tiers. Create/revoke now use a fresh verified Onyx gas rate, the upstream session-admin 2 million gas fallback and 1000ugnot floor, rounded up with a separate 200000ugnot safety cap; no wallet request when pricing is unavailable or exceeds the cap. This is a bounded fallback, not a live gas simulation. NetworkInfo is pinned to Onyx. User approval, 10 minute expiry and 500000ugnot session ceiling remain. If the callback fails ambiguously, the exact live on-chain grant (master, key, address, expiry, permissions, spending limit) can prove activation without replaying or fabricating a receipt; otherwise preserve the unresolved journal. Revocation remains receipt-gated. Regression fixtures added; physical Adena compatibility, actual on-chain activation and CI/build are not yet verified. Upstream: https://github.com/onbloc/adena-wallet/blob/main/packages/adena-extension/src/common/utils/session-admin-gas.ts and https://github.com/onbloc/adena-wallet/blob/main/packages/adena-extension/src/pages/popup/wallet/approve-transaction-main/index.tsx .


## 2026-12-07 — Committed Auto-sign session still waiting
Physical Adena history shows a submitted Create Session with a green check, while the game waits for the callback. The game now polls the exact generated session during approval and accepts it only when Onyx confirms the matching master, session address, public key, expiry, permitted realm and spending limit, and the wallet account is unchanged. Gno BaseSessionAccount serializes zero spend_period with omitempty; the SDK returns undefined, which is now accepted as the canonical lifetime cap. Nonzero periods remain rejected. Polling and deadline timers are cleaned up, and the successful Active state remains visible instead of automatically closing the game dialog. No replay, wider permissions or fee changes. The original transaction hash and physical delegated crop action remain unverified. Regression tests added; CI and physical retest required.


## 2026-12-07 — Active session, farm simulation out of gas
Physical Mises screenshots confirm the Auto-sign panel reached Active; planting reported out of gas. The delegated transport previously capped its unsigned simulation and signed gas limit at 10M, below the farm scale benchmark's 30M-gas acceptance ceiling. Now read the current verified Onyx consensus block gas limit and use the smaller of it and a local 200M simulation ceiling. The probe remains unsigned and cannot be broadcast. A successful measured gas result gets the existing 30% margin plus 20k gas, with signed gas bounded by consensus/local limit and fee bounded by the existing 0.2 GNOT per-action and remaining 0.5 GNOT lifetime grant. Out-of-gas simulation errors stop before signing/journaling/broadcast, with a clear message; no retries or permission expansion. Added calculation and mock delegated-plant regression cases, including simulation failure and duplicate prevention. Actual gas consumed by the user's action and successful delegated planting remain unverified. Upstream: https://github.com/gnolang/gno/blob/master/tm2/pkg/crypto/keys/client/broadcast.go .


## 2026-12-07 — Physical Auto-sign milestone and revoke callback
User confirmed Onyx mobile Mises/Adena production commit 2332175 supports activation, PlantNamedCrop, WaterFarmerCrop, HarvestVegetables, expiry and reactivation. Screenshots show successful Create Session, farm actions and Revoke Session history (revoke approval fee 2000ugnot). However, revoke UI remained waiting despite wallet success. The revoke flow now races the callback against read-only Onyx removal proof: exact address must appear in a successful pre-request session list and disappear from a newer verified block before local expiry; malformed lists, RPC failures, stale blocks and expiry alone cannot prove revocation. Confirmed receipts remain supported if list queries fail. After verified removal the journal and local state clear; the panel returns to Off. No fee, permission, crop simulation or activation changes. Tests added for success, stale and unavailable RPC, and journal clearing. The physical revoke UI retest, independent transaction-hash verification, CI and desktop remain outstanding.


## 2026-12-07 — Unified farm menu toolbar
Farm Journal, Village, Wallet, Graphics and conditional Work areas now share one compact navigation surface, with transparent individual triggers and consistent height. Wallet and graphics content float under the toolbar without changing its geometry. Existing IDs, menu hide/show, transaction guards and wallet handlers remain intact. Added source and browser assertions; visual device retest and CI remain required. No session or smart-contract changes.


## 2026-12-07 — Farm journal clarity and shared visual style
World Full journal now uses a single navigation row: Bag, Quests, Fields, Settings. Profession and secondary business move to Settings; exchange links appear only there. Quest cards show actual requirements, Coin reward and completed/ready/locked state from existing profile data; eligibility and commands unchanged. Journal and standalone shared bag use compact parchment/brown styling consistent with wallet and warehouse. Redundant objective strip, management heading and generic footer hidden in these contexts. Facility panels and legacy work/care remain unchanged. Tests and browser assertions added, but CI and physical visual retest remain outstanding. No smart-contract, signing or economy changes.


## 2026-12-07 — Player-first journal refinement
All four World Full journal sections revised after mobile feedback. Bag groups Coin, seeds, produce, materials and meals, shows capacity meter, omits empty quantities, and keeps existing item art. Quests use visible progress bars and clear reward states. Fields show commercial crop status metrics and land/water information, with individual and batch controls behind optional disclosures; action commands and eligibility unchanged. Settings prioritizes current profession and second business, with illustrated choices, a concise personal finance summary, optional active-role breakdown and more farm options. Global Coin supply statistics are removed from the journal (not from contract or other tools); Village navigation remains in the main toolbar. No changes to Auto-sign, smart contracts or economy. Source/browser regression assertions updated. Mobile visual verification and CI execution are still required.


## 2026-12-07 — Single-profession UI transition
Remove the second-business summary and open/change/close controls from Farm Journal Settings. Current profession and change-profession controls remain. This is UI-only: existing secondary entitlements and their workspace/production access are preserved, and deployed contracts, SDK commands, balances and Auto-sign are unchanged. The next contract version should enforce a single active profession and plan migration of existing secondary assets and jobs. Until then direct contract calls can still use the old feature. Regression assertion added; CI and device retest outstanding.


## 2026-12-07 — Journal as a player record, not a transaction console
World Full Fields is read-only and shares the game's actual physical field projection. Each plot shows its crop artwork, empty/growing/ready state, countdown and recorded water/fertilizer care; unplaced older jobs are explicitly identified and can occupy a freed plot. The player performs work and refills water in the 3D world. Removed the journal's batch and individual transaction controls, finance reports, decoration/equipment commands, capital recovery and unavailable visitor controls. Those removed management controls are not claimed to have new physical interaction routes; the contract and SDK remain unchanged. Settings now shows the current profession and a deliberate two-step profession change, with consistent role-specific SVG emblems also reused during first profession selection. Farm visits remain unavailable. Existing facility-specific production and Warehouse/Home panels are preserved. No Auto-sign or contract changes. Source/browser assertions updated; CI and device retest still outstanding.


## 2026-12-07 — Compact Farm Journal header
Journal-only header now uses a single compact title/profession row, removes the redundant YOUR FARM kicker, reduces title size and vertical padding, and keeps the close button visible. Other facility headers and journal actions remain unchanged. Visual device retest pending.


## 2026-12-07 — Valley entry presentation
Replaced the plain loading symbol with a lightweight inline SVG farm/sprout animation and indeterminate loading track. Added distinct loading, approval, wallet recovery and game-load failure states; locked-wallet instructions are concise, raw diagnostics remain available in a collapsed disclosure, and load failures expose a reload button. Animations stop for errors/recovery and respect reduced-motion preferences. No external animation assets, changes to chain reads, wallet approvals, transaction permissions, or Auto-sign. Tests updated; CI and device visual verification outstanding.


## 2026-12-07 — Slim farm navigation
The unified farm toolbar uses 32px controls instead of 40px, reduced horizontal padding, and a smaller outer radius. Wallet plus/minus and Graphics gear are hidden only in the farm toolbar; existing disclosure controls, popup contents and transaction guards are unchanged. Regression assertion added; visual and CI verification pending.


## 2026-12-07 — Compact camera controls
World Full HUD now shows one small camera icon (32px) by default. Clicking opens the original Rotate camera and Toggle camera zoom buttons on its left, and clicking again, tapping elsewhere or pressing Escape closes the disclosure. The camera controls remain independent of the main menu; the original button IDs, camera handlers and non-Full layouts are retained. Source and browser regression checks updated; physical mobile and CI verification pending.


## 2026-12-07 — Auto-sign quick access
Moved the existing Auto-sign dialog trigger out of Wallet into the camera dock, beside the camera icon. It is a compact 32px lightning icon, highlights active sessions, and remains available when the main menu is collapsed (subject to the existing wallet/session eligibility checks). Its accessible label and tooltip preserve state and disabled reason. Closing the dialog restores focus to the shortcut. Existing activation, consent, permissions, gas, expiry, revocation and transaction handling remain unchanged. Updated source/browser checks; device and CI verification pending.


## 2026-12-07 — Compact Graphics popover
World Full Graphics now matches the Wallet parchment and brown palette, with a maximum width of 192px, smaller quality controls, and performance diagnostics hidden unless explicitly expanded. Closing Graphics also collapses diagnostics. Existing quality settings, persistence, FPS measurement, render budget, wallet and Auto-sign behavior are unchanged. CSS regression coverage added; visual and CI verification pending.


## 2026-12-07 — Compact field HUD
Reduced the empty-field status badge and seed selector to compact text, padding and spacing; the seed selector minimum height is 32px. Primary Plant and other action controls retain their previous dimensions. No changes to gameplay, crop selection, wallet or Auto-sign. CSS regression checks added; visual device verification pending.


## 2026-12-07 — Resource HUD artwork
World Full resource counters now use the existing faceted item-art renderer: round gold Coin with the journal's Coin symbol, a seed bag for Seeds, and bundled wheat for Crops. Icons are compact and adapt to narrow screens. The count elements, live inventory totals, shared-bag shortcut, and offline layout remain unchanged. Source regression check added; mobile visual and CI verification pending.


## 2026-12-07 — Owned farmland discovery and sync
World Full property purchase already expands LandState atomically; no separate redemption transaction exists. At 7/12 capacity the first paid slot (Field 7, west of village road) is owned, while other expansion slots remain locked. The scene now chooses the closest canonical slot regardless of ownership, exposes its field number, and distinguishes already-owned land from additional purchases. Land information displays owned capacity, optionally verified property NFT IDs, and offers a read-only ownership sync and golden-ring guide to the latest owned expansion (no teleport, purchase or new mint). Dialog matches parchment styling. Contract and Auto-sign unchanged. Device and CI verification pending.


## 2026-12-07 — Browser acceptance focus correction
Browser acceptance #253 mobile Onyx timed out at the movement assertion after Village return and Auto-sign inspection. The game canvas now has tabindex=-1 so existing HUD pointer-driven focus restoration works without adding another keyboard tab stop. The browser regression explicitly checks focus after menu interaction and retains the original movement and transaction safety assertions. No changes to gameplay permissions or contract. CI revalidation required.


## 2026-12-07 — Articulated field work animation
World Full work uses elbow and knee joints, distinct sowing, watering, harvesting and fertilizing poses, a seed pouch, tilted watering can with a spout-origin stream, and crop-aligned effects. Effects pause while turning between aisles. Harvest displays a carry basket and crop-colored pickup effects; confirmed crop geometry is revealed or cleared along the route, then reconciled to the latest chain state. The work route, collision guard, wallet request count, receipt authority and Auto-sign permissions remain unchanged. No extra transactions or dependencies. Added pose/target unit checks and browser fixture assertions. Visual verification on a physical device remains pending.
