# World realm — contract inventory

> **Current status (3 Dec 2026):** see [implementation, deployment and CI evidence](current-status.md). Earlier milestone entries are historical. The signed local continuation and Redis integration passed in [CI #46997637212](https://github.com/ntfound-dev/Growhaven/actions/runs/46997637212); public player signing and configured presence are not verified.

![World realm boundary](images/world-realm.svg)

The new versioned `gno3d/realm-v3` candidate combines P2 and selected P3–P5 contract functionality in one authoritative ledger. No changes to previously submitted package source; no automatic balance migration. It is a new feature version, not a workaround for the pending V2 activation. Proposed Onyx package `gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/world` is now live; see the activation evidence below.

| Module | Responsibility |
|---|---|
| valley.gno / farm.gno | Claim, six wheat plots, snapshots |
| profession.gno | Farmer/Rancher, corn/feed/fertilizer, inventory and NPC quotas |
| market.gno | Quest Board orders, atomic settlement and refunds |
| leaderboard.gno | Top ten per category; seven-day epoch; verified activity; pair-limited trade points |
| needs.gno | Energy, Satiety, Hydration, free rest/sleep/water/basic meal; consume egg/milk |
| assets.gno | Unique hen ID, purchase, feed, collect, transfer while idle |

Read interfaces: FarmCount, Snapshot, Inventory, Production, OrderCount, Order, Leaderboard, Scores, Needs, AssetCount, Asset. Mutating interfaces use realm caller and network time; no client-issued score or arbitrary mint. Same-chain settlement only. No external NFT standard claimed. Existing V2 source remains immutable. No rewards or token/bridge, no role change or Chef/Craftsman yet. Public Village scene and adapter/UI remain separate work. Character needs are informational until balancing; free recovery prevents deadlock. Weekly rank values and hen price/capacity are provisional. Pair limiting does not prevent multi-account abuse.

## Deployment gate

Use the existing manual workflow only after exact main CI passes: package world, simulate first, then deploy only after successful simulation and explicit review. Same Onyx fee/deposit caps and duplicate prevention. Activation may remain pending, as in V2. Verify and independently compare public source and receipt before routing the frontend. No new environment secret. Do not submit the proposed URL as deployed before a real receipt exists.

## Testing

GnoVM inherits P2 tests; adds bounds, consumption, rank rollover, repeat-counterparty suppression and asset ownership/transfer tests. Signed local world smoke extends the P2 two-account loop and checks recovery, leaderboard and owner-only transfer. CI status is authoritative. Public player transactions, physical Adena, activation and UI are not verified.

## 2 December — deployment simulation diagnostics

Full V3 CI including signed local World test passed in [46809607907](https://github.com/ntfound-dev/Growhaven/actions/runs/46809607907). [Simulation 46810380815](https://github.com/ntfound-dev/Growhaven/actions/runs/46810380815) failed repeatedly with a combined gas/deposit error, including after the user reported faucet funding. Exact cause not yet verified. World simulation only now uses 80M gas and 20 GNOT deposit ceiling to collect estimates without broadcast; fee remains 1 GNOT. Broadcast caps remain 20M gas and 5 GNOT deposit. Numeric-only diagnostics classify fees, gas, funds and deposits without exposing credentials. Simulation runs source tests before accessing the signer; exact-commit green CI remains mandatory for World/Economy broadcast. Start a new main workflow, not a rerun of the previous commit. Review estimates before changing actual broadcast ceilings.

## 2 December — successful World simulation and bounded deployment configuration

[Simulation 46875613351](https://github.com/ntfound-dev/Growhaven/actions/runs/46875613351) passed on Onyx, with wallet balance 596,042,200 ugnot, gas used 26,528,753, suggested gas 27,855,191, estimated gas fee 27,855 ugnot. The old 20M gas ceiling was below measured usage. The exact storage deposit was not reported by the numeric diagnostic. World now uses 35M gas, fixed fee 1 GNOT and maximum deposit 20 GNOT, for simulation and explicit manual deployment; deposit ceiling is not actual cost. Valley and Economy unchanged. Run World simulate again at these final caps, then deploy only after exact new main CI passes and the operator accepts the limits. No broadcast or activation claimed.

## 2 December 2026 — World V3 Onyx activation confirmed

- Network: `onyx-1`; realm: `gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/world` ([Gnoweb](https://onyx.testnets.gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/world)).
- [Exact source CI](https://github.com/ntfound-dev/Growhaven/actions/runs/46895888695) passed on `838a0faf11c501a499c09c9579aab663830e4df0`.
- [Deployment run 46896113969, attempt 2](https://github.com/ntfound-dev/Growhaven/actions/runs/46896113969): committed addpkg at block 1574173, public tx hash `SPRRFxgU56lfUmUyVcszVvFHYKd5BDAx5B3zhgsVxw8=`, 14:26:27 UTC (22:26 WITA).
- Metadata changed from inert to live at check 7/12 (14:26:58 UTC); live read checks passed for FarmCount, OrderCount and AssetCount. Workflow completed successfully. No redeployment required.
- Independent public source/receipt comparison, actual public player transactions and World frontend integration remain pending. This is not proof of all gameplay being live in the browser. Valley and Economy remain separate ledgers; V2 activation has not been rechecked in this update.

## Implementation continuation — deployment safety

See [P0–P5 implementation audit](world-implementation-audit.md) for current gaps and the state continuity gate. Public World has no upgrade hook; the pinned Gno VM rejects re-adding an existing public package. Keep the exact deployed sources, do not create a replacement realm or change privacy, and require independent World receipt/source proof before enabling World UI. The source lock runs in normal JavaScript CI; public proof is a separate read-only check. Missing contract functions are not live.

## World client read boundary

[World client integration](world-client.md) adds typed World reads, bounded asset and order pages, leaderboard/needs display and unsigned existing-action payload validation. The diagnostic has no signer. Public source proof, signed public player transactions and 3D World entry remain pending.

## World signed client and explicit 3D entry

Independent public source/receipt proof [46922314479](https://github.com/ntfound-dev/Growhaven/actions/runs/46922314479) and exact-commit CI [46922314452](https://github.com/ntfound-dev/Growhaven/actions/runs/46922314452) passed for `9225146b69e3c4b1a652fe282fbd258d2da62478`.

Added World actions page using Adena for all existing exported gameplay writes: claim, wheat, corn, profession, NPC supplies, order escrow, free/item needs recovery and productive hen purchase/feed/collection/transfer. Explicit 3D World entry revalidates wallet and projects authoritative wheat/needs data; original Valley and local modes are untouched. World actions and 3D share tab-scoped pending recovery. No automatic resend, native transfer or local balance mutation. Global asset page must be navigated to the owned ID; it is not a per-owner index. Browser time is only a readiness hint; contract validates network time. This is a signed testnet client, not a verified public player run or full 3D Public Village portal. New CI and physical wallet tests pending.

Chef, Craftsman, barter, expansion, second business, warehouse cap, Coin supply ledger, additional NFT classes and quest budgets require a state-preserving upgrade; no live realm changes, new realm, migration, token or bridge. GDD parameters still provisional. 

## Local-only World contract continuation

[Continuation code and constraints](../contracts/world-continuation/README.md) implement missing economy and production primitives in a disposable local copy of the existing World package. No deployed source change, new realm, state migration, token or bridge. Provisional tuning; CI result pending. Existing public frontend must not expose these new calls. Full NFT compatibility, additional asset classes, seasonal events and 3D village remain incomplete.

## Secondary business maintenance and GRC721 release gate

Added provisional per-commercial-batch secondary maintenance (2 Coin), a three-slot secondary cap, free basic slot, no fee on failed start or collection, and no offline debt. Fees use the existing Coin sink counter. Primary upgrades remain intact. Tests cover all four professions and stock/fee conservation.

Pinned Gno toolchain source `fc79041f4cd1a7b3ed4b316dc5ac14162eb78730` contains [GRC721 v0](https://github.com/gnolang/gno/tree/fc79041f4cd1a7b3ed4b316dc5ac14162eb78730/examples/gno.land/p/nt/grc721/v0). Added a test-only real-library mint/duplicate/ownership/unauthorized-transfer probe; no new deployment and no second production ledger. The library's issuer extension hooks can enforce productive-asset busy-state transfers, but the final integration must use a single authoritative ownership ledger, guard approvals/operators, reconcile prior IDs and account caps, and verify package availability plus Adena indexing. Local probe passing is not wallet compatibility.

The deployed public World package has no update/migration entry point. [Gno package configuration](https://docs.gno.land/resources/configuring-gno-projects/) describes private re-upload as a full overwrite, not a state-preserving upgrade. [Realm constitution](https://docs.gno.land/constitution/) distinguishes immutable and upgradeable realms. Do not re-upload or change live source, invent migration, or create a second realm without explicit approval. No tokenomics/bridge. Latest CI and public signed-player evidence remain required.

## GRC721-backed productive ownership (local-only)

The fresh-state continuation now integrates the pinned GRC721 library into actual hen/cow purchases and transfers. The GRC721 ledger is the only owner record; metadata stores kind and production timer, not owner. Owner-only gameplay, single-token approval, operator approvals, idle transfer locks and recipient capacity are checked through a realm facade. Raw Token/PrivateLedger/Teller capabilities are not exported, so gameplay checks cannot be bypassed through a foreign realm. Tests cover duplicate IDs, unauthorized transfers, approved transfer, busy lock, recipient cap, approval clearing and ownership/balance conservation. These are source-level integration and local VM tests only; registry compatibility, cross-realm indexing, public Onyx availability, Adena support and migration of existing live hen ownership remain release blockers. No live collection is minted, no new realm, and no tokenomics or bridge. Do not treat the staged facade as deployed or wallet-certified.
