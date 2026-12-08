# Development changelog

## 2026-12-08 — Market Hall northward adjustment

- Moved only the World Full Market Hall from (-6,-4) to (-6,-6.4), 5.76 scene units north. Kept Café, other facilities, centered fountain and their layouts unchanged. Shared station geometry updates its paving, roads, props, collision, minimap and interaction/guide positions. Legacy layout and contracts unchanged. Added market geometry regression coverage; browser/device acceptance pending.

## 2026-12-08 — Village startup regression fix

- Restored clearGuide, accidentally removed by minimap replacement in village51. Its missing reference at guide-cancel handler assignment prevented module startup and creation of the 3D canvas; CI #286 failed six browser shards waiting for the canvas. Restored Café and Market to their pre-village51 coordinates pending identification of the intended decorative buildings. Preserved centered fountain and synchronized minimap. Added a regression assertion for the guide function and browser page-error logging without relaxing acceptance checks. No contract changes. New CI and production smoke pending.

## 2026-12-08 — Village center and synchronized minimap

- Centered the World Full fountain at (0, 0), including its sprout and collider; legacy fountain stays at its previous position. Shifted Market northwest from (-6,-4) to (-7.3,-6.4) and Café southwest from (-6,5) to (-6.35,5.2); Café shift is constrained by its existing 11-unit courtyard and village boundary. Roads, scenery, interaction positions and guide markers use the updated station data. Rebuilt minimap from actual station footprints and road geometry, with seven district markers, expanded labels and north indicator. Other buildings and contracts remain unchanged. Added geometry tests; mobile rendering pending.

## 2026-12-08 — Workshop content density correction

- Restored the original shared station panel dimensions and anchoring on desktop and mobile, removing Workshop-specific height/width caps. Compacted only internal typography, header, wallet status, recipe icons, tabs, rows and spacing. Wallet action sits beside its status when space allows, retains 44px touch height, and stacks on narrow screens. No gameplay or contract changes. Device rendering pending.

## 2026-12-08 — Compact Workshop interface

- Replaced the full-height Workshop panel with a content-sized warm-neutral sheet, capped to 66% of portrait viewport height; removed redundant description, map navigation and community/account blocks during crafting (still accessible via Village directory). Added readable locked-Adena instructions and reconnect label without changing wallet authorization, plus read-only station previews before wallet connection. Refined connected production tabs, recipe tiles, storage and catalog typography. Added copy/layout regression assertions. No contract changes; device visual acceptance pending.

## 2026-12-08 — Station-specific Craftsman production

- Workshop proximity interaction now opens the selected indoor tool's recipe menu immediately. Toolmaking, woodworking, assembly and furniture expose only the four currently deployed craft outputs (Tool, Fence, Parts, Furniture); forge and future equipment remain informational. Shared production slots show availability and ingredient requirements. Finished jobs are collected at the pickup counter; warehouse writes require proximity to either stock shelf. Existing outdoor tools retain local practice only, with future recipes listed in the catalog. Confirmed production uses existing walking/animation hooks; contract permissions, economic rules and realm unchanged. Added mapping and UI guard regression coverage. Device acceptance pending.

## 2026-12-08 — Workshop interior art pass

- Refined existing Craftsman fixtures with differentiated hand tools, pegboard, vise, drawer fronts, timber stacks, assembly gears, a detailed saw, brick forge, chair assembly, mixed material/finished-goods shelves and labelled work zones. Added timber wall trim, pinned blueprint, segmented plank floor and flush zone surfaces. Existing fixture coordinates, collision rectangles, entrances, action points, wallet commands and contracts are preserved. New decoration has no economic effects. Device rendering and CI acceptance pending.

## 2026-12-08 — Livestock Exchange spacing

- Moved World Full Livestock Exchange from station (6, 5) to (7, 7.5), six world units toward the south and 2.4 units east. Expanded the stone courtyard to radius 6.5 and shifted its center 0.7 units toward the counter. The independent workshop and livestock courtyards now have a 4.4-unit north/south gap. Updated minimap marker, roads, proximity and guide destination via shared station layout. No contract, trade, wallet or other building changes. Added geometry and proximity regression; mobile rendering acceptance pending.

## 2026-12-08 — Civic Hall northeast relocation

- Moved the World Full Civic Hall/Leaderboard from (6, -4) to (8.3, -7.2) in village station coordinates, clearing its frontage from the expanded Workshop. Updated proximity detection, live minimap road geometry and hall marker. Routed the Civic Hall-to-livestock path around the workshop rather than across its walls. Legacy layout, leaderboard data and contracts unchanged. Added geometry and interaction regression coverage; mobile visual acceptance pending.

## 2026-12-07 — Expanded Craftsman Workshop

- Relocated the workshop inward from the east boundary and expanded the interior from 5.8 × 4.4 to 10.6 × 9.2 units with a 3.2-unit entrance and a separate 15.4 × 14.3 stone courtyard. Added timber facade, windows, roof chimney, tool bench, assembly bench, saw table, forge/anvil, furniture bench, material/finished-goods shelves, pickup counter and two outdoor workstations. Props have colliders, proximity practice actions and distinct hand-tool poses/effects. Camera tracks the player with a close interior framing; all walls remain visible and the front fades. Real existing StartCraft/FinishCraft commands drive collision-checked local animations after confirmation. Workshop panel provides Craft, shared Warehouse and informational future Catalog tabs. New equipment recipes, repairs, orders and durability are not implemented on-chain; no contracts, balances or wallet permissions changed. Added layout and access regressions. Real-device visual acceptance pending.

## 2026-12-07 — Accessible Café seating

- Moved both indoor tables 0.55 scene units toward the center and narrowed/repositioned the planter divider, increasing left chair access. Tagged individual indoor and terrace chair meshes for direct tap selection. The Sit action now plans a collision-checked route to the correct chair before beginning the seated pose; movement cancels the local action and standing returns to the safe approach position. Added route checks against actual generated furniture obstacles for all eight chairs. No changes to wallet, inventory, economy or contracts. Mobile visual acceptance pending.

## 2026-12-07 — Closer Chef workplace camera

- Café interior camera uses 84% of the former fit distance, with a slightly closer 78% distance during work and seating animations. Bounded avatar tracking keeps the active work area visible; existing smooth transitions, wall transparency and outdoor camera remain unchanged. This shared workplace framing applies to all visitors, including Chef players. Added camera regression assertions; device acceptance pending.

## 2026-12-07 — Café chair access

- Collision audit found both left indoor chair approaches isolated by the planter divider. Moved divider 0.25 units toward the kitchen, preserving the dining separation while opening the side aisle. Added a regression that generates actual furniture collision rectangles and checks reachability of all 22 equipment/chair approaches from the café center. No wallet, economy or contract changes. Device acceptance pending.

## 2026-12-07 — Café collision-aware cooking

- Adjusted the first stove's approach to avoid the oven collider and oriented appliance doors toward service aisles. Corrected seated hip height. Confirmed cooking and collection now find a local collision-checked walk to the relevant stove or oven; if blocked, the signed transaction remains valid but no misplaced animation or teleport is played. The player can interrupt the cosmetic route with movement. Added route regression coverage. Browser acceptance pending.

## 2026-12-07 — Interactive Café equipment and seats

- Added proximity interactions for three stoves, oven, sink, prep island, beverage machine, service counter, fridge, warehouse shelves/crates and all eight indoor/outdoor chairs. Character has articulated knees, sit/stand transitions, hand props and different local work poses; oven/fridge doors, water and steam respond during practice. The Café menu opens after appliance practice; seats use the same food menu indoors. Confirmed existing cooking/collection/eating/drinking commands trigger their corresponding presentation when immediate confirmation is observed. Walking cancels the local animation. Local practice never modifies inventory, currency or character needs, and no smart contracts were changed. New recipes and appliance-specific production remain pending a contract release. CI and real-device visual acceptance pending.

## 2026-12-07 — Café courtyard and rear road removal

- Removed the Full-mode road joining Market to the rear of Café and redirected the Farm-to-Café approach to the front-side apron. Removed the radial path entering the Café footprint. Enlarged the circular stone courtyard from radius 8 to 11 scene units and shifted it 2.8 units toward the terrace, giving walls and outdoor seating a continuous paved margin. Legacy roads, building interiors, collisions and contracts remain unchanged. Vegetation exclusion uses the new court footprint. Device visual acceptance pending.

## 2026-12-07 — Café dining separation and terrace

- Moved prep island rearward and dining tables toward the front; added a low planted divider with an open main aisle. Added two outdoor umbrella tables, four backed chairs, terrace decking and planters with collision boundaries and paved vegetation clearance. All café walls remain visible in interior mode, with only the front facade fading for visibility; roof and ceiling still cut away. Side and rear walls remain opaque. Existing indoor actions, inventory, wallet and contracts unchanged. Outdoor furniture is decorative and has no seating animation yet. Device rendering and CI acceptance pending.

## 2026-12-07 — Furnished Village Café

- Rebuilt the unified café furniture as a dedicated 3D scene module: timber window frames, flower boxes, entry awning, cabinet fronts, oven, sink, prep island, drink machine, fully backed chairs, table settings, warehouse racks, refrigerator and crates. Walkable central aisle retained; room camera fits its width on portrait screens. Walking into the kitchen, beverage bar, dining area or warehouse changes the interaction label and opens that tab. All props are decorative; existing signed actions, shared storage and on-chain economy unchanged. Physical device rendering and full browser acceptance pending.

## 2026-12-07 — Fresh village navigation

- Verified production HTML and JavaScript for the unified Café at release cafe34. Versioned the Full village travel URL and farm entry modules, and requested no-store for the village and farm HTML entry points. Wallet state and signed actions remain unchanged. The precise cause of the reported stale device view has not been reproduced.

## 2026-12-07 — Unified Village Café

- Combined the standalone World Full Kitchen and village Warehouse with the Café in one walk-in 12 × 11.2 scene-unit building. The directory/map no longer list the removed buildings; old station query links map to the Café. One facility panel offers Kitchen, Food, Drinks and Warehouse; existing contract calls and shared inventory remain unchanged and accessible to every profession subject to contract permissions. The interior includes cooking ranges, oven, prep sink, dining, service counter and a walk-in storage area. Legacy World and private farm warehouse are unchanged. Visual and browser acceptance pending.

## 2026-12-07 — Chef UI and Café pantry

- Full-mode Café is now a walk-in 9.2 × 8.4 room with dining tables, service counter, beverage props and an interior pantry nook. The Kitchen recipe book uses selectable cooking stations and compact food/drink/pantry tabs. Existing bread, breakfast, soup, water, milk, and egg actions use existing signed commands; planned recipes are read-only, explicitly unavailable on the current realm.
- Café and Kitchen pantry tabs reuse the existing authoritative shared warehouse with capacity, stock, discard confirmation and capacity upgrade. There is no independent Café inventory or fabricated sale revenue. Customer sales and new recipe/ingredient contracts remain pending. Legacy outdoor café preserved. Browser and physical device acceptance pending.

## 2026-12-07 — Chef kitchen interior and economy audit

- Expanded the Chef room from 5.8 × 4.4 to 8 × 7.2 scene units, widened the entrance, retained the physical central aisle and added a larger cooking counter, prep sink and ingredient storage scenery. Interior camera pulls back and the room name is hidden when inside; Chef Kitchen and Village Café signs use warm timber. No additional on-chain stations are implied by decorative props.
- Current World Full source: Bread (2 wheat, 45s, NPC sell 15), Breakfast (wheat + egg + milk, 60s, sell 20), Soup (2 vegetables + milk, 75s, sell 17). At NPC input prices, margins are -1, -3 and -3 Coin respectively, before gas/maintenance. A future economy release should rebalance prices and inter-player food demand; the existing immutable realm is not modified. Browser and device acceptance pending.

## 2026-12-07 — Illustrated game splash

- Replaced the cropped game screenshot and large loading card with an inline landscape illustration, centered wordmark, warm paper tones and compact indeterminate loading. The landscape is decorative, self-contained and adapts to portrait/landscape; wallet recovery retains retry, help and technical details without a large card. No wallet, blockchain, transaction or gameplay changes. Source regression assertions updated; visual and physical device validation pending.

## 2026-12-07 — Village Gate palette

- Recolored the World Full gate beam, canopy and sign to warm natural timber with cream sign lettering and a thin cream border. Gate position, collision, travel interaction, legacy portal colors and wallet logic are unchanged. Physical device visual acceptance pending.

## 2026-12-07 — Game entry visual refresh

- Reused the local `valley.webp` game artwork for the loading and wallet recovery screens, with compact branding, a readable parchment surface, safe-area spacing, and landscape layout.
- Kept indeterminate loading (no fabricated percent), reduced-motion support, existing wallet help/retry/reload actions and collapsed technical details. No changes to wallet, auto-sign, contract calls or the game engine.
- Source-level regression coverage added; browser CI and physical mobile acceptance remain to be verified.

## 2026-12-05 — Frontend CI routing

Known browser/client adapter and client-only regression test paths now trigger Browser Acceptance instead of the full Gno VM/signed test matrix when changed alone (including alongside docs). Browser Acceptance still runs `npm run check` and six Chromium acceptance shards. All ten signed Gno suites, canonical-world storage/source tests, aggregate release gate and manual exact-commit full CI remain unchanged; contract, release scripts, toolchain, server/Redis, source-lock tests, CI configuration and unknown changes still trigger full CI. The routing configuration commit itself runs full CI once. No smart contract or economy changes. New workflow results pending.

> **Current status (3 Dec 2026):** see [implementation, deployment and CI evidence](current-status.md). Earlier milestone entries are historical. The signed local continuation and Redis integration passed in [CI #46997637212](https://github.com/ntfound-dev/Growhaven/actions/runs/46997637212); public player signing and configured presence are not verified.

## 2026-12-02 — Economy V2 candidate

- Added Farmer/Rancher production capacity, corn, feed, animal produce, fertilizer, NPC quotas and player order escrow.
- Signed local integration passed ([CI](https://github.com/ntfound-dev/Growhaven/actions/runs/46780157485)).
- Prepared manual Onyx deployment workflow with exact-commit CI gate.
- Added typed economy client and gated transaction interface, with no local balance fallback.
- Updated technical documentation and architecture diagram.
- Added tab-scoped pending-request recovery and separate read-only public V2 source/receipt proof workflow; no automatic retries.
- V2 remains undeployed; browser Adena and public two-account testing pending.

## 2026-12-02 — Launcher

- Separated wallet entry from gameplay; retained original local save.
- Published launcher and verified CI ([run](https://github.com/ntfound-dev/Growhaven/actions/runs/46774573872)).
- Removed large in-game connection panel.

## Earlier — Onyx V1

- Verified live six-plot wheat realm and published source, block 1553154.
- Added separate Onyx gameplay mode, live RPC read proof and manual deployment verification.

## 2026-12-02 — Deployment workflow repair

- Fixed malformed CI gate quoting and removed duplicate deployment steps. Added syntax and workflow structure regression checks. Failed simulation never reached signing. No V2 deployment yet.

## 2026-12-02 — Economy V2 submission

- Onyx simulation passed; addpkg committed at height 1562642. GPAS screenshot shows passed, but on-chain activation remains pending. See [development record](development-progress.md). Do not redeploy; client remains disabled.

## 2026-12-02 — Project identity

- Added the generated Growhaven illustrated wordmark as a compact transparent WebP for the launcher and repository README.
- Added an independent small-size sprout/G favicon to launcher, game and diagnostics. No official Gno branding or gameplay changes.

## 2026-12-02 — World contract candidate

- Added weekly verified activity ranking, character needs/free recovery, consumable items, unique productive hens and idle-only ownership transfer to a versioned unified candidate. Existing Valley and Economy packages unchanged.
- Added GnoVM and signed local test coverage, manual deployment selection and documentation. Deployment and public source proof remain pending.

## 2026-12-02 — World simulation diagnostics

- World V3 full signed local CI passed. Repeated public simulation error remained ambiguous after faucet refill.
- Added bounded dry-run-only gas/deposit headroom, fixed-label numeric diagnostics and tests; unchanged broadcast caps, exact-commit CI gate retained for deployment. No realm code changed.

- World Onyx simulation passed (46875613351); adjusted World-only caps to 35M gas / 20 GNOT max deposit / 1 GNOT fee based on successful dry run. No deployment sent. Re-simulate and require exact new commit CI before manual broadcast.

## 2026-12-02 — World V3 live

- Onyx addpkg committed at height 1574173; activation became live on seventh check and read verification passed ([deployment](https://github.com/ntfound-dev/Growhaven/actions/runs/46896113969)). Independent source proof, public player transactions and UI integration pending.

## 2026-12-02 — World implementation audit and source safety

- Audited missing P0–P5 contract and client functions against the existing design; documented acceptance invariants and architecture.
- Confirmed pinned Gno VM rejects public package replacement; preserve existing World and do not create another path or migrate state.
- Added CI deployed-source lock and read-only public World receipt/source proof. No live contract, UI, local save, tokenomics or bridge changes; new CI and public proof results pending.

## World client read integration

- Added a fixed-realm public World reader and diagnostic for profile, production, inventory, needs, orders, leaderboards and unique hens.
- Added unsigned validation for existing World calls, bounded pagination and client regression tests. No signing or mock data in the diagnostic.
- Added manual CI dispatch; existing local and Valley flows and deployed contracts unchanged. New CI/public proof and Vercel results pending.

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

## 2026-12-03 — Current implementation evidence reconciliation

- Consolidated P0–P5 source, production and local-test status in [current status](current-status.md).
- Verified signed local continuation, Redis integration and JavaScript CI against commit 154a9d0; updated historical pending acceptance wording.
- Recorded production commit 1e69c23 and missing Redis configuration. Public device tests and state-preserving upgrade remain outstanding.
- Documentation only; no gameplay, wallet, live realm or save change.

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
