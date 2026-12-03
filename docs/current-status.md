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

## 2026-12-03 — Isolated Onyx continuation deployment authorized

The project owner requested an actual testnet deployment despite the immutable existing World. The chosen release path is `gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/world_trial`, a separate fresh-state **test ledger**, not a product version, migration or overwrite. Existing `/world` (block 1574173), legacy ledgers, local saves and the production frontend's current realm binding remain untouched. No migration or automatic frontend switch. The release builder prepares exactly ten tested source files and renames only the isolated package/module; CI tests this namespace, and the guarded workflow waits for successful exact-commit CI, uses existing protected testnet credentials, requires live GRC721 dependency and absence of target, simulates before broadcast, caps gas at 50M, fee at 1 GNOT and storage authorization at 20 test GNOT, then verifies live metadata and extended reads. These are provisional ceilings, not actual cost. No automatic retry or mainnet action. The one-shot push trigger matches the release-intent file and exact commit message only. It does not release on ordinary pushes. Manual verify/simulate/deploy options remain available. At this entry the transaction and activation are not yet verified; do not claim deployed or switch clients until receipt/source and activation are confirmed. A fresh claim on the new test ledger does not carry the previous farm balance. Master GDD remains unchanged; more recipe variants, equipment effects and asset categories are not claimed complete.

**Namespace correction:** [CI 47002821884](https://github.com/ntfound-dev/Growhaven/actions/runs/47002821884) rejected the initial `world_test` name because `_test` is reserved for integration packages. No transaction was sent. The corrected public trial namespace is `world_trial`; exact CI and simulation gates remain mandatory. The initial failed gate cannot sign and the new workflow serializes only the actual deploy job.
