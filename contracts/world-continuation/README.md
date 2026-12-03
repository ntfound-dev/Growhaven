# World contract continuation — local implementation only

> **Current status (3 Dec 2026):** see [implementation, deployment and CI evidence](../../docs/current-status.md). Earlier milestone entries are historical. The signed local continuation and Redis integration passed in [CI #46997637212](https://github.com/ntfound-dev/Growhaven/actions/runs/46997637212); public player signing and configured presence are not verified.

No new realm path and no change to the seven deployed World source files. This directory is **not a Gno module or a deployable realm**. The preparation script copies the exact existing World package into a disposable directory and layers the continuation onto that copy. The Onyx deployment script still selects only the original source and refuses duplicates. The source lock is retained.

The staged implementation covers four professions, breakfast/crafting recipes, bounded wood collection, land expansion, facility and warehouse capacity, role cooldown, second business, emergency seed recovery, item barter escrow with cancellation/expiry, bounded NPC-funded daily/community tasks and Coin source/sink counters. All amounts, cooldowns, capacity, prices and budgets are provisional implementation tuning, not changes to the GDD. The existing six-plot Snapshot and three-slot Production remain compatible; extended reads are separate. New items are included in player order settlement, not assumed to have NPC prices.

This is **fresh-state local test code**. Coin counters cannot be truthfully initialized from the old live state without a reviewed reconciliation of available/escrow balances and historic issuance/sinks. Expanded state, existing players, active escrow and assets require a supported state-preserving upgrade and migration design. Do not deploy the scratch directory, change privacy, bypass source lock, or switch the frontend to these functions. Existing live hen IDs are realm-local, not a verified NFT standard; cow ownership, GRC721 ledger, seasonal quests and maintenance now have local implementations and tests; the 3D Public Village is released separately. Public NFT interoperability and state-preserving upgrade remain unverified. Token/bridge remain disabled.

```sh
tmp=$(mktemp -d)
python3 script/prepare-world-continuation.py "$tmp/world"
(cd "$tmp/world" && gno test -v .)
rm -rf "$tmp"
```

CI records actual compilation/tests. Do not describe this code as deployed or validated until the relevant checks pass.

## Social life and productive asset continuation

The staged fresh-state contract now includes Happiness (work decay, capped leisure recovery, no offline decay or economic bonus), a publicly readable rotating 28-day seasonal contribution with a finite Coin budget, and unique productive cows sharing the hen ID space, with owner-only feed/collection and idle transfer. These rules are local-only and provisional; live source unchanged. GRC721 research: [GnoSwap's GRC721 position NFT](https://gno.land/r/gnoswap/gnft/) demonstrates ownership/approval/metadata surfaces; Growhaven's existing realm-local assets are not standard-compliant, and pinned Onyx library compatibility and migration still require verification. No second ownership ledger, bridge, or token. Town Feed is an actual finite fictional illustrated clip player in Public Village, with manual play/swipe, no autoplay/reward. It does not mutate live Happiness because the live contract lacks the function. Direct in-scene transactions, player presence and standard NFT compatibility remain pending.

## Secondary business maintenance and GRC721 release gate

Added provisional per-commercial-batch secondary maintenance (2 Coin), a three-slot secondary cap, free basic slot, no fee on failed start or collection, and no offline debt. Fees use the existing Coin sink counter. Primary upgrades remain intact. Tests cover all four professions and stock/fee conservation.

Pinned Gno toolchain source `fc79041f4cd1a7b3ed4b316dc5ac14162eb78730` contains [GRC721 v0](https://github.com/gnolang/gno/tree/fc79041f4cd1a7b3ed4b316dc5ac14162eb78730/examples/gno.land/p/nt/grc721/v0). Added a test-only real-library mint/duplicate/ownership/unauthorized-transfer probe; no new deployment and no second production ledger. The library's issuer extension hooks can enforce productive-asset busy-state transfers, but the final integration must use a single authoritative ownership ledger, guard approvals/operators, reconcile prior IDs and account caps, and verify package availability plus Adena indexing. Local probe passing is not wallet compatibility.

The deployed public World package has no update/migration entry point. [Gno package configuration](https://docs.gno.land/resources/configuring-gno-projects/) describes private re-upload as a full overwrite, not a state-preserving upgrade. [Realm constitution](https://docs.gno.land/constitution/) distinguishes immutable and upgradeable realms. Do not re-upload or change live source, invent migration, or create a second realm without explicit approval. No tokenomics/bridge. Latest CI and public signed-player evidence remain required.

## GRC721-backed productive ownership (local-only)

The fresh-state continuation now integrates the pinned GRC721 library into actual hen/cow purchases and transfers. The GRC721 ledger is the only owner record; metadata stores kind and production timer, not owner. Owner-only gameplay, single-token approval, operator approvals, idle transfer locks and recipient capacity are checked through a realm facade. Raw Token/PrivateLedger/Teller capabilities are not exported, so gameplay checks cannot be bypassed through a foreign realm. Tests cover duplicate IDs, unauthorized transfers, approved transfer, busy lock, recipient cap, approval clearing and ownership/balance conservation. These are source-level integration and local VM tests only; registry compatibility, cross-realm indexing, public Onyx availability, Adena support and migration of existing live hen ownership remain release blockers. No live collection is minted, no new realm, and no tokenomics or bridge. Do not treat the staged facade as deployed or wallet-certified.

## Signed local continuation acceptance

Added `script/gno-continuation-local-smoke.sh` to the pinned Gno CI job. It prepares an isolated scratch copy (not a release realm), creates two ephemeral local signers and runs real signed calls for Chef/Craftsman, wheat/corn, wood, productive hen/cow purchase/feed/collect, GRC721 approval and transfer, locked/unauthorized transfer rejection, barter and replay, cooking and consumption. It checks actual qeval ownership, inventory and Coin conservation. The loopback node is destroyed afterward; no public transactions or wallet keys are used. The signed local continuation step passed in [CI #46997637212](https://github.com/ntfound-dev/Growhaven/actions/runs/46997637212). It does not verify live Onyx or Adena compatibility.

## 2026-12-03 — Existing World only

The owner clarified that the original `/world` namespace must remain the only target. The proposed separate `world_test`/`world_trial` release path and one-shot workflow are withdrawn from main. Initial `_test` namespace compilation failed; replacement workflow [47003065335](https://github.com/ntfound-dev/Growhaven/actions/runs/47003065335) was still at CI gate when checked. Removing workflow files does not cancel an already-running Actions run; cancel that run in GitHub before any signing. No separate deployment receipt was verified. Existing `/world` is public and immutable under the pinned keeper's duplicate-package check; do not overwrite, bypass the guard, reset state or deploy a separate namespace. Local continuation source and tests remain intact. A supported state-preserving upgrade must be established before releasing these changes to `/world`. No automatic frontend switch.
