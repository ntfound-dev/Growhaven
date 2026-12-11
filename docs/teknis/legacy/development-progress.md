# Growhaven development record

> **Current status (3 Dec 2026):** see [implementation, deployment and CI evidence](current-status.md). Earlier milestone entries are historical. The signed local continuation and Redis integration passed in [CI #46997637212](https://github.com/ntfound-dev/Growhaven/actions/runs/46997637212); public player signing and configured presence are not verified.

Updated 2 December 2026 (WITA). Internal target 11 December; Gno hackathon deadline 18 December. This is a technical evidence record, not the private Master GDD.

## Architecture

![Production and candidate boundaries](images/development-boundaries.svg)

## Current evidence

| Area | Status | Evidence |
|---|---|---|
| P0 local save / chain boundary | Implemented | Original save key retained; main only |
| P1 Onyx realm v1 | Live | [Realm](https://onyx.testnets.gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/valley), block 1553154 |
| Public RPC / source verification | Passed | [Public proof](https://github.com/ntfound-dev/Growhaven/actions/runs/46706606137) |
| Launcher / wallet gate | Released | [CI](https://github.com/ntfound-dev/Growhaven/actions/runs/46774573872), [production](https://growhaven-pi.vercel.app/) |
| P1 Adena-signed player actions | Pending physical PC test | Mobile extension did not complete approval; do not count as confirmed |
| P2 profession and escrow | GnoVM passed | [CI](https://github.com/ntfound-dev/Growhaven/actions/runs/46776499991) candidate test step |
| P2 signed two-account integration | Passed locally | [CI 46780157485](https://github.com/ntfound-dev/Growhaven/actions/runs/46780157485); prior loopback-port defect fixed |
| P2 Onyx | Addpkg committed; activation pending | Height 1562642; GPAS passed, latest on-chain status inert |
| P3–P5 contract slice | World V3 live on Onyx | Block 1574173; live read verified; public player tests and UI pending |

## P2 business loop

Farmer: up to three commercial corn slots. Rancher: up to three animal slots. Other players retain one basic slot per production type. Corn is consumed by feed; collection produces eggs, milk and fertilizer. Fertilizer increases corn yield by one. Values and prices remain provisional. No redeemable token.

| Order phase | Rule |
|---|---|
| OPEN | Buyer Coin locked; bounded terms |
| ACCEPTED | One different account reserves order |
| COMPLETED | Goods and escrow Coin transfer atomically |
| CANCELLED | Buyer cancels OPEN order before deadline |
| EXPIRED | Any account can trigger overdue refund; no repeated payment |

Test plan: two disposable local signers; claim, select role, plant, order, reject self acceptance and delivery without inventory, harvest, deliver, reject replay, feed, collect, reverse fertilizer order, cancel and expire. Expected final Coin balances 27 and 13 (total 40). CI 46780157485 passed the signed integration step.

## Deployment procedure

[Deploy Growhaven to Onyx](https://github.com/ntfound-dev/Growhaven/actions/workflows/deploy-gno.yml) → main → package economy → simulate. Exact commit CI must pass first. Review simulation, then explicitly select deploy if ready. Verify live metadata and read methods; independently verify receipt and source. Existing valley v1 is unchanged. No new secrets required. Do not migrate local or v1 funds. No other chain during this sprint.

## Next gates

1. Signed two-account local CI passed.
2. Test Adena v1 on desktop; save confirmed hashes and state.
3. Review and deploy v2; keep v1 live and separate.
4. Economy adapter and transaction interface prepared; enable only after public proof, then test two public accounts.
5. Public Village and character needs.

## P2 client boundary

The independent `economy-contract.mjs` validates typed inventory/production/order reads and allowlisted call arguments. `economy.mjs` binds one account to one realm, reads ten orders per page and checks receipts. `economy.html` is a development transaction interface; it intentionally stays disabled while `ECONOMY_REALM` is null. No fictional balances, no migration, no launcher changes. Browser fixture tests are not public network proof. Production and order reads can span blocks; the realm enforces current state on delivery. Pending request and hash recovery is tab-scoped across reloads; closed tabs, other tabs and physical wallet testing remain release limitations. Public Village 3D integration is still pending.

## Deployment evidence and transaction recovery

A separate [public V2 proof workflow](https://github.com/ntfound-dev/Growhaven/actions/workflows/public-economy-proof.yml) takes a public committed addpkg hash. It checks the exact intended namespace, transaction bytes/hash, successful execution, live metadata, FarmCount/OrderCount and all four published sources. It performs no signing and never enables the frontend automatically. The hash is not yet available because V2 is not deployed.

The economy client now records a scoped request marker in sessionStorage before signing and replaces it with the wallet-returned hash. Reconnect after refresh restores that marker; known hashes lock writes until a committed receipt is read. Unknown results require manual review of Adena history and fresh chain state, never automatic resend. The marker is not transaction evidence, and cross-tab/closed-tab recovery is not guaranteed. No credentials or balances stored. Latest client fixture tests are distinct from public player transactions.

## Deployment workflow repair (2 December 2026)

[Run 46789554569](https://github.com/ntfound-dev/Growhaven/actions/runs/46789554569) failed before signing: a malformed shell quote and duplicated workflow steps in the CI precondition. No V2 transaction was submitted. The gate is now a standalone shell script that checks exact main SHA, completed successful push CI, and fails closed. CI checks YAML step order, unique signing step, secret boundaries and shell syntax. Retry `economy / simulate` only after the new main commit passes CI; do not rerun the old broken commit.

## Economy V2 — committed, activation pending (2 December 2026)

- Network: Onyx (`onyx-1`); package: `gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/economy`.
- Successful simulation: [46795509025](https://github.com/ntfound-dev/Growhaven/actions/runs/46795509025).
- Addpkg committed at height **1562642**; public transaction hash `e+iQMy8UEqn3HYIynZ2gdCh7hB22LRZ0AbJijst5/2k=`. [Deployment run](https://github.com/ntfound-dev/Growhaven/actions/runs/46796647213) failed only at the subsequent activation verification step.
- User's GPAS screenshot shows verdict **passed** at 02:39:20 UTC, with no on-chain activation shown. [Latest verification](https://github.com/ntfound-dev/Growhaven/actions/runs/46804796534) still reports inert. This discrepancy is not evidence of a rejected contract or a successful enable transaction.
- Do not redeploy, change namespace, or enable the client. Consult [official gnokey documentation](https://docs.gno.land/users/interact-with-gnokey/) and Gno maintainers for the activation discrepancy. After status becomes live, verify FarmCount, OrderCount and independent public source/receipt proof before release.

## Brand assets

![Growhaven wordmark](../gno3d/assets/growhaven-logo.webp)

The launcher uses a lightweight derivative of the generated wordmark. A simplified independent icon is used at favicon scale. No gameplay, wallet, realm or economy logic was modified for this change.

## World V3 smart-contract slice

[World contract inventory](world-realm.md) documents the new versioned candidate, proposed `/world` path and gates. It combines the prior economy with verified-action rankings, character recovery and a unique productive animal in one ledger. The new namespace adds functionality; it is not a duplicate retry of the inert Economy package. No automatic migration. Do not list World as deployed until the receipt exists.

## World simulation troubleshooting

[World V3 CI](https://github.com/ntfound-dev/Growhaven/actions/runs/46809607907) passed, including local signed tests. Public simulation [46810380815](https://github.com/ntfound-dev/Growhaven/actions/runs/46810380815) failed with an ambiguous gas/deposit message. Added numeric-only diagnostics and simulation-only ceilings (80M gas / 20 GNOT max deposit) for World, without increasing actual broadcast limits. No new package deployment or activation evidence. See [World deployment notes](world-realm.md).

## 2 December — successful World simulation and bounded deployment configuration

[Simulation 46875613351](https://github.com/ntfound-dev/Growhaven/actions/runs/46875613351) passed on Onyx, with wallet balance 596,042,200 ugnot, gas used 26,528,753, suggested gas 27,855,191, estimated gas fee 27,855 ugnot. The old 20M gas ceiling was below measured usage. The exact storage deposit was not reported by the numeric diagnostic. World now uses 35M gas, fixed fee 1 GNOT and maximum deposit 20 GNOT, for simulation and explicit manual deployment; deposit ceiling is not actual cost. Valley and Economy unchanged. Run World simulate again at these final caps, then deploy only after exact new main CI passes and the operator accepts the limits. No broadcast or activation claimed.

## 2 December 2026 — World V3 Onyx activation confirmed

- Network: `onyx-1`; realm: `gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/world` ([Gnoweb](https://onyx.testnets.gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/world)).
- [Exact source CI](https://github.com/ntfound-dev/Growhaven/actions/runs/46895888695) passed on `838a0faf11c501a499c09c9579aab663830e4df0`.
- [Deployment run 46896113969, attempt 2](https://github.com/ntfound-dev/Growhaven/actions/runs/46896113969): committed addpkg at block 1574173, public tx hash `SPRRFxgU56lfUmUyVcszVvFHYKd5BDAx5B3zhgsVxw8=`, 14:26:27 UTC (22:26 WITA).
- Metadata changed from inert to live at check 7/12 (14:26:58 UTC); live read checks passed for FarmCount, OrderCount and AssetCount. Workflow completed successfully. No redeployment required.
- Independent public source/receipt comparison, actual public player transactions and World frontend integration remain pending. This is not proof of all gameplay being live in the browser. Valley and Economy remain separate ledgers; V2 activation has not been rechecked in this update.

## World continuation — implementation audit

[Gap matrix and state-preserving release gate](world-implementation-audit.md) supersede earlier proposals to create additional versioned realm paths. Same product design, no migration or reset. Added a deployed-source regression test and independent World proof to public verification workflow; current run results pending. Public signed transactions and World UI remain pending.

## World client read integration

Added [World client documentation](world-client.md), real RPC read-only diagnostics, existing-action payload validation and regression tests. The new CI run and production deployment are not yet verified. If push CI is missing, dispatch Growhaven 3D CI on main, then Public Onyx deployment proof. No state migration or new realm.

## World signed client and explicit 3D entry

Independent public source/receipt proof [46922314479](https://github.com/ntfound-dev/Growhaven/actions/runs/46922314479) and exact-commit CI [46922314452](https://github.com/ntfound-dev/Growhaven/actions/runs/46922314452) passed for `9225146b69e3c4b1a652fe282fbd258d2da62478`.

Added World actions page using Adena for all existing exported gameplay writes: claim, wheat, corn, profession, NPC supplies, order escrow, free/item needs recovery and productive hen purchase/feed/collection/transfer. Explicit 3D World entry revalidates wallet and projects authoritative wheat/needs data; original Valley and local modes are untouched. World actions and 3D share tab-scoped pending recovery. No automatic resend, native transfer or local balance mutation. Global asset page must be navigated to the owned ID; it is not a per-owner index. Browser time is only a readiness hint; contract validates network time. This is a signed testnet client, not a verified public player run or full 3D Public Village portal. New CI and physical wallet tests pending.

Chef, Craftsman, barter, expansion, second business, warehouse cap, Coin supply ledger, additional NFT classes and quest budgets require a state-preserving upgrade; no live realm changes, new realm, migration, token or bridge. GDD parameters still provisional. 

## Local-only World contract continuation

[Continuation code and constraints](../contracts/world-continuation/README.md) implement missing economy and production primitives in a disposable local copy of the existing World package. No deployed source change, new realm, state migration, token or bridge. Provisional tuning; CI result pending. Existing public frontend must not expose these new calls. Full NFT compatibility, additional asset classes, seasonal events and 3D village remain incomplete.

## Public Village scene

Added physical World-only farm portal, separate walkable village, real RPC market/leaderboards/assets and station links to signed World actions. No presence simulation or unsupported on-chain calls. Local and Valley saves unchanged. See [Public Village](public-village.md). CI and browser verification pending.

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

## 2026-12-03 — Device compatibility

Local Farm and public read-only Village do not require Adena. The project owner reports Adena issues in Mises on Android; desktop Chrome/Brave is the recommended signing route, not yet verified by a public player receipt. Official Adena mobile apps are listed as Coming Soon. Physical mobile local play and desktop two-account signing remain separate acceptance tests. See [device compatibility and test procedure](device-compatibility.md). Latest pre-documentation CI [46997637212](https://github.com/ntfound-dev/Growhaven/actions/runs/46997637212) passed. No changes to game design, save or deployed realm.

## 2026-12-03 — Existing World only

The owner clarified that the original `/world` namespace must remain the only target. The proposed separate `world_test`/`world_trial` release path and one-shot workflow are withdrawn from main. Initial `_test` namespace compilation failed; replacement workflow [47003065335](https://github.com/ntfound-dev/Growhaven/actions/runs/47003065335) was still at CI gate when checked. Removing workflow files does not cancel an already-running Actions run; cancel that run in GitHub before any signing. No separate deployment receipt was verified. Existing `/world` is public and immutable under the pinned keeper's duplicate-package check; do not overwrite, bypass the guard, reset state or deploy a separate namespace. Local continuation source and tests remain intact. A supported state-preserving upgrade must be established before releasing these changes to `/world`. No automatic frontend switch.

## 2026-12-03 — Owner-authorized replacement World package

The owner explicitly approved creating a new public package because the original World cannot be overwritten. This supersedes the previous no-new-namespace restriction. Target: `gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/world_full` (Onyx only). Growhaven name/design/GDD remain unchanged. Existing /world remains live and its balances, active orders and ownership are not migrated or deleted. The replacement begins with fresh testnet farm state, and there is no implicit balance conversion. The new package assembles the ten tested continuation source files; it includes four professions, land/warehouse/facilities, secondary business, recovery, barter, daily/community/seasonal quests, Coin accounting, happiness, cows and GRC721-backed ownership. It is not a claim that every remaining GDD recipe/equipment effect or NFT registry feature is completed. CI tests the exact new namespace and signed local continuation. The local readiness check now waits for an actual FarmCount read, not just node status. Previous trial jobs failed before signing; rollback CI [47003170149](https://github.com/ntfound-dev/Growhaven/actions/runs/47003170149) passed. A one-shot workflow tied to the specific owner-approved intent and exact commit checks successful CI, the intended main head, Onyx network, signer address, target absence and live GRC721 dependency, then simulates and broadcasts using bounded 50M gas, 1 test GNOT fee and 20 test GNOT maximum storage authorization. Live verification requires extended reads and exact ten-source comparison plus receipt verification when the hash is available. Activation/GPAS and public player transactions still require evidence. Do not automatically resend after an uncertain result. Frontend remains on existing /world until replacement activation/source proof; explicit user-facing notice of separate fresh state required before switching. No token/bridge or mainnet deployment.

## 2026-12-03 — Canonical source and immutable-release hold

Owner requested finishing and cleaning the contracts before any further deployment. The earlier world_full CI [47017010935](https://github.com/ntfound-dev/Growhaven/actions/runs/47017010935) passed, but [deployment 47017010973](https://github.com/ntfound-dev/Growhaven/actions/runs/47017010973) stopped during simulation (50,000,000 gas requested, 53,851,186 used, 56,543,746 suggested); no broadcast receipt. The one-shot signing workflow and intent are removed. The manual world_full deploy path explicitly fails closed until a final review and owner approval. The new 70M simulation ceiling is provisional and subject to actual Onyx limits; never treat it as a confirmed deployment cost.

Canonical source is now [contracts/world](https://github.com/ntfound-dev/Growhaven/tree/main/contracts/world): eleven production files, module gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/world_full, separate tests. Release preparation copies exact source bytes; it no longer patches the historical deployed realm. Old /world and local browser saves remain untouched. The historical continuation remains for reproducibility; new contract work belongs in the canonical package.

Added vegetable seed and crop production with shared Farmer slots, fertilizer and bounded NPC fallback; bread/soup recipes alongside breakfast; parts/furniture alongside tools/fences; equipped tool with 10 charges, one per successful batch reducing duration by 10 seconds; reversible private decorations respecting inventory limits; extended inventory/production reads; community contribution scores. Recipe and equipment values are provisional. New goods participate in item barter and player-order settlement; furniture and fences are counted in inventory until installed. Cows/hens are the unique productive NFT MVP, not a claim that every land/tool/facility is a transferable NFT. The GDD makes separate NFTs for land/facilities/tools conditional on genuine identity/transfer needs. No token, bridge or multichain deployment.

Canonical GnoVM tests and a real two-signer loopback smoke scenario now cover new recipes, vegetable/corn slot exclusion, tools, capacity, ownership, barter and Coin conservation. Latest canonical CI result is pending at this entry. Frontend extended methods remain unwired and no public activation or Adena NFT indexing is claimed. Before immutable release: verify complete GDD coverage and invariants, security review, all CI checks, release-source audit, public dependency/network compatibility, simulation, and explicit approval. After activation verify receipt and exact published source, then connect the frontend with explicit fresh-state notice. Do not expose new calls before proof.
