> Historical archive; not current release status. See [current status](../current-status.md).

# Archived project README — historical development notes

> **Current status (3 Dec 2026):** see [implementation, deployment and CI evidence](../current-status.md). Earlier milestone entries are historical. The signed local continuation and Redis integration passed in [CI #46997637212](https://github.com/ntfound-dev/Growhaven/actions/runs/46997637212); public player signing and configured presence are not verified.

![Growhaven project logo](../../gno3d/assets/growhaven-logo.webp)

**DXJ Labs** · 3D farming, business and life simulation.

[Play Growhaven](https://growhaven-pi.vercel.app/) · [Illustrated gameplay guide](../growhaven-3d.md) · [Chain foundation](../chain-foundation.md)

## Play

**Device recommendation:** play Local Farm on mobile without a wallet; use desktop Chrome or Brave with Adena for Onyx signing. Mises mobile signing is currently unverified. See [device compatibility and wallet testing](../device-compatibility.md).


Explore a 3D farm, plant and harvest eight crops, raise livestock, buy tools, trade at NPC shops, expand fields and manage warehouse inventory. Use touch controls on mobile or keyboard and mouse on desktop. Progress is saved locally in the browser.

## Run and test

Requires Node.js 24 recommended. No npm dependencies to install; Three.js is loaded from its pinned CDN URL.

```sh
npm run check
npm run dev
```

Open http://localhost:4173/ or /gno3d/. The production root opens the launcher. Local play requires no account; Onyx play verifies the Adena account and chain snapshot before loading the same 3D scene. The retired 2D edition is no longer served or maintained on main; its source remains in Git history.

## Gno testnet readiness (historical milestones below)

The main [3D Onyx launcher](https://growhaven-pi.vercel.app/gno3d/) now targets the [live World realm](https://onyx.testnets.gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/world), verified at block 1574173. Legacy Valley remains a separate historical ledger; it is not the default World target. Local mode stays separate. The current sprint focuses exclusively on Gno.land; the chain adapter boundary remains open for later multichain expansion.

## Verification status

Latest verified source baseline: `154a9d0`, [CI #46997637212](https://github.com/ntfound-dev/Growhaven/actions/runs/46997637212) passed. Production observed at `1e69c23`; public wallet and mobile browser playtests remain outstanding. Historical entries below describe earlier milestones, not current release gates.

- 3D gameplay and local save: implemented; automated logic tests.
- Mobile/desktop physical browser regression: pending.
- Gno.land: live realm; source and receipt verified at height 1553154. Browser wallet/RPC integration and player transactions require live device testing.
- Multiplayer, other chain adapters and token issuance: not live.
- Local 3D inventory remains local simulation; the Onyx mode projects the chain snapshot. On-chain balances are separately queried testnet counters, not redeemable assets.

See [3D source guide](../../gno3d/README.md) and [realm draft](../../gno3d/realm/README.md). Preserve existing save data and use the chain adapter boundary for future networks.

## Shared economy development

[P2 economy candidate](../../gno3d/realm-v2/README.md): Farmer/Rancher, corn/feed/fertilizer production and player order escrow. This is a separate realm submitted to Onyx, awaiting activation; the existing Onyx gameplay remains on the verified v1 realm.

[Development record and test evidence](../development-progress.md)

P2 signed two-account local integration passed ([CI evidence](https://github.com/ntfound-dev/Growhaven/actions/runs/46780157485)). The separate [economy client guide](../economy-client.md) explains the disabled-until-verified interface.

Economy deployment remains manual. [Public V2 proof](https://github.com/ntfound-dev/Growhaven/actions/workflows/public-economy-proof.yml) verifies the committed addpkg hash and all candidate source files after activation. Pending-request recovery supports same-tab reloads; review Adena history before retries.

Economy V2 addpkg committed at height 1562642. GPAS passed; chain activation is not yet verified. [Evidence and next gates](../development-progress.md).

[World V3 contract candidate](../world-realm.md) extends the shared economy with leaderboards, basic character needs and unique productive assets. Onyx `/world` is live and read-verified at block 1574173. World UI and public player tests remain pending. Existing live V1 remains unchanged.

[Live World V3 realm](https://onyx.testnets.gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/world) · [Deployment proof](https://github.com/ntfound-dev/Growhaven/actions/runs/46896113969).

## World implementation continuation

[World implementation audit and release gate](../world-implementation-audit.md): product design remains unchanged. Public World source is locked to the deployed baseline; independent World proof and public signed player testing are required before client integration. Existing local progress and live realm paths are unchanged. No tokenomics or bridge.

[World client integration](../world-client.md) — read-only diagnostic for the existing realm; does not replace the Valley or local 3D mode. Signed player actions and 3D World integration remain gated.

## World signed client and explicit 3D entry

Independent public source/receipt proof [46922314479](https://github.com/ntfound-dev/Growhaven/actions/runs/46922314479) and exact-commit CI [46922314452](https://github.com/ntfound-dev/Growhaven/actions/runs/46922314452) passed for `9225146b69e3c4b1a652fe282fbd258d2da62478`.

Added World actions page using Adena for all existing exported gameplay writes: claim, wheat, corn, profession, NPC supplies, order escrow, free/item needs recovery and productive hen purchase/feed/collection/transfer. Explicit 3D World entry revalidates wallet and projects authoritative wheat/needs data; original Valley and local modes are untouched. World actions and 3D share tab-scoped pending recovery. No automatic resend, native transfer or local balance mutation. Global asset page must be navigated to the owned ID; it is not a per-owner index. Browser time is only a readiness hint; contract validates network time. This is a signed testnet client, not a verified public player run or full 3D Public Village portal. New CI and physical wallet tests pending.

Chef, Craftsman, barter, expansion, second business, warehouse cap, Coin supply ledger, additional NFT classes and quest budgets require a state-preserving upgrade; no live realm changes, new realm, migration, token or bridge. GDD parameters still provisional. 

## Local-only World contract continuation

[Continuation code and constraints](../../contracts/world-continuation/README.md) implement missing economy and production primitives in a disposable local copy of the existing World package. No deployed source change, new realm, state migration, token or bridge. Provisional tuning; CI result pending. Existing public frontend must not expose these new calls. Full NFT compatibility, additional asset classes, seasonal events and 3D village remain incomplete.

## Public Village scene

Added physical World-only farm portal, separate walkable village, real RPC market/leaderboards/assets and station links to signed World actions. No presence simulation or unsupported on-chain calls. Local and Valley saves unchanged. See [Public Village](../public-village.md). CI and browser verification pending.

## Social life and productive asset continuation

The staged fresh-state contract now includes Happiness (work decay, capped leisure recovery, no offline decay or economic bonus), a publicly readable rotating 28-day seasonal contribution with a finite Coin budget, and unique productive cows sharing the hen ID space, with owner-only feed/collection and idle transfer. These rules are local-only and provisional; live source unchanged. GRC721 research: [GnoSwap's GRC721 position NFT](https://gno.land/r/gnoswap/gnft/) demonstrates ownership/approval/metadata surfaces; Growhaven's existing realm-local assets are not standard-compliant, and pinned Onyx library compatibility and migration still require verification. No second ownership ledger, bridge, or token. Town Feed is an actual finite fictional illustrated clip player in Public Village, with manual play/swipe, no autoplay/reward. It does not mutate live Happiness because the live contract lacks the function. Direct in-scene transactions, player presence and standard NFT compatibility remain pending.

## World primary entry and in-scene actions

The main wallet entry now opens the verified World realm; legacy Valley has an explicit separate entry and local saves are untouched. World 3D Farm & Character panel uses the same signed session, recovery journal and real profile for Farmer/Rancher, corn/animal production and needs recovery; no optimistic writes. Market and ownership actions still use World Actions. The panel does not expose unshipped continuation methods. Public two-account transactions and browser playtest remain release checks.

## Secondary business maintenance and GRC721 release gate

Added provisional per-commercial-batch secondary maintenance (2 Coin), a three-slot secondary cap, free basic slot, no fee on failed start or collection, and no offline debt. Fees use the existing Coin sink counter. Primary upgrades remain intact. Tests cover all four professions and stock/fee conservation.

Pinned Gno toolchain source `fc79041f4cd1a7b3ed4b316dc5ac14162eb78730` contains [GRC721 v0](https://github.com/gnolang/gno/tree/fc79041f4cd1a7b3ed4b316dc5ac14162eb78730/examples/gno.land/p/nt/grc721/v0). Added a test-only real-library mint/duplicate/ownership/unauthorized-transfer probe; no new deployment and no second production ledger. The library's issuer extension hooks can enforce productive-asset busy-state transfers, but the final integration must use a single authoritative ownership ledger, guard approvals/operators, reconcile prior IDs and account caps, and verify package availability plus Adena indexing. Local probe passing is not wallet compatibility.

The deployed public World package has no update/migration entry point. [Gno package configuration](https://docs.gno.land/resources/configuring-gno-projects/) describes private re-upload as a full overwrite, not a state-preserving upgrade. [Realm constitution](https://docs.gno.land/constitution/) distinguishes immutable and upgradeable realms. Do not re-upload or change live source, invent migration, or create a second realm without explicit approval. No tokenomics/bridge. Latest CI and public signed-player evidence remain required.

## Signed Public Village stations

Market, Quest Board, refreshment and livestock stations now have in-scene wallet forms for NPC trade, escrow orders, needs recovery and owned hens. All writes use the existing World wallet adapter and scoped pending journal, with explicit confirmation in Adena and refreshed chain state after receipt; anonymous browsing still uses public RPC. No simulated Coin or player presence. The full World actions page remains available. Local staged contract features are not exposed. Browser interaction and public two-wallet playtest remain unverified.

## Optional shared avatar presence

Implemented anonymous, opt-in position sharing with a Vercel Function and Redis REST store. The real shared state is an atomic, bounded Redis Lua operation; positions expire after 25 seconds, update at most once per 3 seconds per anonymous session, and use a 40-visitor room cap. Client polls every 5 seconds, interpolates remote visitor positions, stops on failure/hidden page, and does not invent avatars. Only random session-token hashes and quantized in-game coordinates are stored; no wallet, names, balances, chat or economic authority. Preview and production namespaces are separate. Configure `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` as server-only project environment variables to enable. No store was provisioned and no secrets committed; absent credentials return HTTP 503 and solo mode remains usable. A deployed two-browser playtest, service rate-limit/WAF review and actual Redis configuration remain required. CI includes a real Redis integration test. See [Upstash REST API](https://upstash.com/docs/redis/features/restapi) and [Vercel Node runtime](https://vercel.com/docs/functions/runtimes/node-js).

A pending wallet request remains visible across stations. Presence does not affect the Onyx realm or balances.

## GRC721-backed productive ownership (local-only)

The fresh-state continuation now integrates the pinned GRC721 library into actual hen/cow purchases and transfers. The GRC721 ledger is the only owner record; metadata stores kind and production timer, not owner. Owner-only gameplay, single-token approval, operator approvals, idle transfer locks and recipient capacity are checked through a realm facade. Raw Token/PrivateLedger/Teller capabilities are not exported, so gameplay checks cannot be bypassed through a foreign realm. Tests cover duplicate IDs, unauthorized transfers, approved transfer, busy lock, recipient cap, approval clearing and ownership/balance conservation. These are source-level integration and local VM tests only; registry compatibility, cross-realm indexing, public Onyx availability, Adena support and migration of existing live hen ownership remain release blockers. No live collection is minted, no new realm, and no tokenomics or bridge. Do not treat the staged facade as deployed or wallet-certified.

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
