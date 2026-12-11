# Public Village 3D

## 2026-12-05 — World Full Public Village integration

Farm portal and Village button now travel to `village.html?realm=full`; village reads, wallet session and return path pin the same World Full realm. Existing physical market and quest stations expose full commodity supplies, Coin orders and barter actions through Adena. Rest station uses real needs; livestock shop routes to scoped hen/cow purchase actions and the live NFT market link. Legacy World village remains separate. Full animal care, direct NFT listing UI within the scene, expanded farm geometry, real player signing and multiplayer still require work. Browser fixture adds Full village travel and scoped connection, no real writes. CI and deployment pending.

> **Current status (3 Dec 2026):** see [implementation, deployment and CI evidence](current-status.md). Earlier milestone entries are historical. The signed local continuation and Redis integration passed in [CI #46997637212](https://github.com/ntfound-dev/Growhaven/actions/runs/46997637212); public player signing and configured presence are not verified.

P3 implementation: a separate walkable scene for the existing World realm, accessed by a physical portal on the private farm lane. Market, Quest Board, Leaderboard, rest/refreshment and livestock stations read existing World data; signed trade and recovery are available directly in-scene. A directory is available even without WebGL. Station navigation is allowlisted; wallet approval occurs only for explicitly requested supported transactions. A pending transaction prevents using the in-world portal. Returning to the farm revalidates the Adena account.

The public board reads the real World RPC; no invented player avatars, balances, trades or online counts. The current player orders are not NPC quests. Direct signed transaction widgets are implemented. Optional shared presence code is released but Redis is unconfigured. Unreleased continuation functions remain excluded. Existing local and Valley modes remain unchanged. UI code is implemented and tests added; physical browser and testnet wallet verification remain outstanding.

```mermaid
flowchart LR
 Farm[Private World farm] -->|Portal| Village[Public Village 3D]
 Village --> Reader[World reader]
 Reader --> Onyx[Existing Onyx realm]
 Village --> Actions[World actions / Adena]
 Actions --> Onyx
 Village --> Farm
```

## Social life and productive asset continuation

The staged fresh-state contract now includes Happiness (work decay, capped leisure recovery, no offline decay or economic bonus), a publicly readable rotating 28-day seasonal contribution with a finite Coin budget, and unique productive cows sharing the hen ID space, with owner-only feed/collection and idle transfer. These rules are local-only and provisional; live source unchanged. GRC721 research: [GnoSwap's GRC721 position NFT](https://gno.land/r/gnoswap/gnft/) demonstrates ownership/approval/metadata surfaces; Growhaven's existing realm-local assets are not standard-compliant, and pinned Onyx library compatibility and migration still require verification. No second ownership ledger, bridge, or token. Town Feed is an actual finite fictional illustrated clip player in Public Village, with manual play/swipe, no autoplay/reward. It does not mutate live Happiness because the live contract lacks the function. Direct in-scene transactions, player presence and standard NFT compatibility remain pending.

## Signed Public Village stations

Market, Quest Board, refreshment and livestock stations now have in-scene wallet forms for NPC trade, escrow orders, needs recovery and owned hens. All writes use the existing World wallet adapter and scoped pending journal, with explicit confirmation in Adena and refreshed chain state after receipt; anonymous browsing still uses public RPC. No simulated Coin or player presence. The full World actions page remains available. Local staged contract features are not exposed. Browser interaction and public two-wallet playtest remain unverified.

## Optional shared avatar presence

Implemented anonymous, opt-in position sharing with a Vercel Function and Redis REST store. The real shared state is an atomic, bounded Redis Lua operation; positions expire after 25 seconds, update at most once per 3 seconds per anonymous session, and use a 40-visitor room cap. Client polls every 5 seconds, interpolates remote visitor positions, stops on failure/hidden page, and does not invent avatars. Only random session-token hashes and quantized in-game coordinates are stored; no wallet, names, balances, chat or economic authority. Preview and production namespaces are separate. Configure `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` as server-only project environment variables to enable. No store was provisioned and no secrets committed; absent credentials return HTTP 503 and solo mode remains usable. A deployed two-browser playtest, service rate-limit/WAF review and actual Redis configuration remain required. CI includes a real Redis integration test. See [Upstash REST API](https://upstash.com/docs/redis/features/restapi) and [Vercel Node runtime](https://vercel.com/docs/functions/runtimes/node-js).

A pending wallet request remains visible across stations. Presence does not affect the Onyx realm or balances.

## 2026-12-03 — Device compatibility

Local Farm and public read-only Village do not require Adena. The project owner reports Adena issues in Mises on Android; desktop Chrome/Brave is the recommended signing route, not yet verified by a public player receipt. Official Adena mobile apps are listed as Coming Soon. Physical mobile local play and desktop two-account signing remain separate acceptance tests. See [device compatibility and test procedure](device-compatibility.md). Latest pre-documentation CI [46997637212](https://github.com/ntfound-dev/Growhaven/actions/runs/46997637212) passed. No changes to game design, save or deployed realm.


## Player-first World Full market (2026-12-05)

Village entry attempts to resume the already authorized Adena account using the verified account/network path without establishing another connection. If authorization is absent, manual connect remains available. Existing pending journals are preserved. The Market sheet has Buy, Sell, Requests and Barter activities; item tiles show the canonical contract's fixed NPC prices and verified inventory. A selected item has quantity controls and a total in Coin. Requests/exchanges use human-readable durations and separate compose mode. Village transaction confirmation checks the existing receipt gate before refreshing; no optimistic balances or automatic resubmission. Technical diagnostics remain under Help & account outside the merchant view. Autosign keys are never persisted or transferred across page navigation. The real mobile wallet and latency still require player verification.


### Merchant catalogue v3

Original local faceted SVG merchandise icons replace emoji; each seed packet has a crop color and separate produce artwork. Shop uses three-column parchment tiles with serif item names, gold Coin values, legible owned quantities, category filters, a checkout above the catalogue, and an independently scrollable station sheet (no nested cropped merchandise list). Scoped selector specificity fixes the global green button override; only the active tab and selected item are emphasized. Transaction arguments, wallet checks, and contract prices are unchanged. Browser fixture tests now explicitly distinguish unclaimed from claimed wallets and verify art decoding, active tab contrast, and category filtering.


### Illustrated requests and barter

The World Full merchant now uses an illustrated noticeboard with Open & active, My posts (on the current fetched page), and All filters, real expiry estimates, escrow status and contract-authorized actions. New requests and exchanges use item artwork, inventory-aware selection, quantity steppers, duration chips and a live review of terms. Posting still requires Adena and the existing confirmed receipt gate. Reward/bag/stock checks are client hints; on-chain limits remain authoritative. No mock offers, balances or automatic signing. User reported all seed purchases successful on mobile in Market V3; actual request and barter settlement remain to be verified.


### Mobile wallet and confirmation lifecycle

Player reports slow Adena connection and a premature transaction review panel during normal confirmation. World Full Village now waits briefly for late extension injection, verifies existing authorization before opening an explicit connection prompt, and allows read-only retry via Sync. Genuine new authorization still requires Adena; extension popup time is outside game control. Active approval/confirmation keeps the last verified catalogue visible with write actions locked and hides recovery controls and raw addresses/hashes; recovery remains available only when the active operation ends with unresolved state. Market profile reads use Inventory + FarmOverview, not global accounting/quest/scores; barter board reads run in parallel and NPC trades/recovery actions reuse prior board data. Receipt-block height is checked before enabling the refreshed bag. No transaction resubmission, no journal bypass, no new key persistence. Request/barter v4 browser CI passed 7/7 before this change. Real mobile latency remains unmeasured.


### Recovery UX v2 (2026-12-06)

Village no longer forces its directory open when restoring an unresolved journal. A compact HUD indicator opens a separate trade-review dialog only on demand; directory navigation and walking remain available while signed actions remain locked. New correlated requests persist the random memo, validated command and scanned block cursor in the same tab-local journal. Recovery polls already committed blocks and receipts only; a matched hash must pass the existing receipt gate. Legacy requests without correlation cannot be resolved from balances or age; the player must review Adena activity explicitly. No automatic retry or silent journal deletion. Leaving the village remains guarded while unresolved. Unit and browser regression coverage added; mobile extension verification pending.


### Clean merchant UI and preflight journal guard

Adena account/format checks now finish before writing a pending request to storage. The journal is written immediately before DoContract. Genuine ambiguous rejections are still locked: upstream Adena explicitly notes that closing its result popup may report TRANSACTION_REJECTED after successful execution. No automatic clearing of ambiguous requests. An unresolved trade can load read-only inventory and browse the merchant; signed actions remain disabled. The recovery entry moves into the station header while the sheet is open, avoiding pointer interception observed in mobile CI. Modernized the village shell, market cards, board and recovery dialog with consistent system typography, warm white surfaces, muted green and clearer controls. Browser tests exercise recovery navigation and disabled/reenabled checkout. Actual wallet cancellation remains outside the game's control.


Recovery confirmation now captures the explicit checkbox consent before the busy render hides and resets the form. The existing mobile acceptance scenario must verify closure, cleared recovery indicator and re-enabled checkout.

## NPC market allowance visibility — 7 December 2026

Owner screenshots showed Adena rejecting multiple valid sale items with “NPC purchase limit or invalid item”. The canonical sellProduce guard uses a shared 12-unit daily sale allowance; purchases have a separate 12-unit allowance. This is not a per-item quota. The exact player's remaining quota was not inspected. MarketProfile now parses the deployed NPCQuota view from FarmOverview, with a read-only fallback to NPCQuota. Village Market displays verified remaining units and local reset time, caps quantity across all items, and rechecks live quota before requesting wallet approval. Unavailable or expired readings disable NPC checkout until refreshed. Player requests and barter remain unchanged; no economic rule or contract deployment changed. Unit and browser fixtures cover exhausted sale quota, nonzero purchase quota, stale state and no wallet request when the limit is exceeded. Exact-commit CI and physical wallet acceptance remain pending.

## Market and Quest Board separation; Coin conversion

World Full Village Market exposes Buy, Sell and Convert only. Requests and Barter remain on the existing Quest Board with existing escrow calls; no orders or barter records are deleted. Convert uses live GROW LaunchAt, BalanceOf, ConversionSeason, ConversionQuote plus World inventory and tutorial eligibility. The exact approved quote is re-read before the existing scoped Adena submission to World Full ConvertCoin; no client-side debit, no arbitrary rate, no automatic transaction. If no season/policy/grant is active or balance/eligibility is insufficient, conversion stays unavailable with an explanation. The 5 Dec deployment documentation records both realms live, but this UI patch does not activate a season, grant tokens or verify a public player conversion receipt. Browser fixture checks a closed season; pure unit tests check exact enabled quotes. CI and physical wallet verification pending.

## Mobile Village Market visual refresh

Owner screenshots showed oversized three-column cards, repetitive paragraphs, a tall quota message and a plain conversion form. Market now has compact two-column horizontal item tiles, a two-metric balance strip, a daily allowance meter, concise English copy, a clear spend/receive conversion summary and primary/secondary actions. Existing crop art is reused. Market-specific rendering helpers and stylesheet are isolated from Quest Board, wallet recovery and chain adapters; no price, quota, settlement or signing changes. Mobile portrait uses a consistent full-height sheet; desktop retains the village side panel. Added browser assertions for the two-column layout, allowance meter and conversion summary. CI and physical-device visual acceptance pending.

## 2026-12-08 — West Ranch Gate

Public Village now has a continuous west road, timber Ranch Gate, a matching fence opening and minimap/directory destination. Directory selection only guides the player; travel requires proximity and explicit interaction. World Full preserves the session flag and checks owned Rancher workspace access against the loaded account profile; otherwise it opens Starter Farm with an access explanation. Legacy World uses its existing cow-shed approach without changing realms. No contract or inventory changes. Browser and CI verification pending.

## 2026-12-08 — Full-size Rancher Homestead

Ranch Gate opens a separate World Full workspace with the same movement bounds as Starter Farm. Three long cattle pens, a chicken run, six planned apiary boxes, shared home/warehouse and connected dirt lanes use separate data and scene modules. Only canonical owned cows and hens appear in production mode (up to three each). A claimed non-Rancher can visit an explicitly labeled read-only sample-animal preview from the physical gate; no animal care, ownership changes or honey writes are enabled there. Honey remains planned until the contract implements it. Practice and legacy layouts remain unchanged. CI and physical mobile validation pending.

### 2026-12-08 — Walk-in cattle barn

Replaced the three individual sheds with one 22 × 12 cattle barn, a continuous timber/clay roof, three aligned cow stalls and a clear covered-edge service aisle. Cattle and chicken gates now have actual openings driven by the same fence segments used for collision. Care interactions are inside the enclosures. Canonical three-cow capacity and read-only sample mode are unchanged. Browser validation pending.

### 2026-12-08 — Shaded six-stall cattle barn and ranch life

The communal barn now has six aligned preview slots, continuous ventilated roof over each cow and both separate feed/water troughs, and a collision-safe service aisle. Roof fades when viewed from inside for mobile visibility. Articulated cow models include redesigned head, neck, muzzle, ears, horns, legs, udder and tail. Local animation module provides idle, feed, drink, hunger, thirst, illness and recovery cycles; health labels are visible only for explicitly marked sample animals. A ranch worker NPC walks the aisle, performs feed/water/inspection animations with props; these are visual only. Live ownership remains capped by the deployed contract (three cows); no fabricated health, medicine, honey or additional assets are written on-chain. Regression tests cover shade, behavior and aisle safety. CI and device validation pending.

### 2026-12-08 — Player-driven ranch care

Removed the autonomous ranch worker. The existing player avatar performs feed, fill-water, milking, treatment and supported hen-care animation through the existing rig. Walk to an individual cow from the service aisle and open its care panel. Preview cows retain local hunger, thirst, sickness and recovery during the visit and respond to player actions; preview milk yields no inventory. Live FeedCow/CollectCow and FeedHen/CollectHen remain contract-authoritative, with one guarded submission after the selected animation; water and medicine remain preview-only until the contract supports them. No extra NPC, fake blockchain balances or automatic transactions. CI/device validation pending.

### 2026-12-08 — Trough contact and ranch equipment

Cow muzzle positioning is derived from actual stall food/water coordinates and articulated neck rig, shared via ranch-contact.mjs. The animal shifts and lowers its head into the intended trough, not the adjacent ground. Preview food is visible green forage, with empty hungry/thirsty troughs and replenishment through player care. Dedicated ranch-props.mjs gives players a grass bundle in preview, grain for canonical corn feeding, and a metal water bucket; crop watering can, sickle and fertilizer pouch are explicitly hidden during ranch care. Particles travel to the selected trough. Canonical feed still consumes corn, not grass. CI/device validation pending.

### Legacy Onyx regression fix

Restored the legacy Open My Barn action label, which the coop walking acceptance scenario uses to stop at its interaction point. World Full keeps individual animal care labels. No collision, contract or transaction behavior changed. Fresh CI pending.

### 2026-12-08 — Rear cattle service and manure collection

A right-side entrance and rear service aisle provide individual milk/manure stations behind the six cattle bays. Preview has visible manure piles, shovel cleaning, an independent 60-second local manure cycle, and milking animation near the udder; no inventory rewards are simulated. Canonical ready cows use one CollectCow transaction after milking and cleaning animations, awarding the contract-defined 2 Milk and 1 Fertilizer. The existing contract does not expose separate manure collection. Tests cover side access and collection replay. CI and device validation pending.

### 2026-12-08 — More visible manure

Replaced each tiny four-pebble model with three larger, irregular flattened manure pats on the ground, using shared geometry/materials in ranch-manure.mjs. Shovel collection now includes brown scoop particles. Clusters disappear on the existing collection state and return on the existing production cycle; cosmetic quantity does not increase rewards, capacity or contract output. CI and physical-device appearance pending.

### 2026-12-08 — Front and rear cattle entrances

Added a 3.2-unit rear doorway aligned to the service aisle and a continuous exterior return path linking the rear gate to the right-side lane. Both front and rear have visible timber gate leaves fixed in the open position, matching collision posts and overhead headers. Rear wall planks are split around the opening and the blocking central column is removed. No changes to cows, production, or contract state. Regression tests use actual player radius. CI and device validation pending.

### 2026-12-08 — Interactive cattle gates

Front and rear doors are now closed by default, with two visibly braced timber leaves, metal hinges, open/close contextual buttons and articulated swing animation. Collision uses the same leaf dimensions and angles as rendering, blocks passage until opening completes, and prevents sweeping through the player. Side service opening remains unchanged. Door state is local to the visit; no wallet transaction. CI and device validation pending.

### Rear gate clearance regression

Moved the rear return lane center from z=-20.0 to -20.7 and extended both connecting paths. The fully open 1.565-unit leaf plus collision thickness and player radius requires more than 2.1 units behind the threshold. The route test now derives its center from the actual road data and checks the entire turn and doorway approach. No gate collision or test bypass. Fresh CI pending.

### 2026-12-08 — Chicken coop redesign

Replaced closed-front sheds with a shaded open-front three-nest hen house, grain and water troughs, articulated walking/pecking hens, visible eggs, and a working hinged entrance. Player care at the corresponding station supports preview feed, water, treatment and egg collection with local-only state and a 45-second practice production cycle. Live FeedHen/CollectHen continue to use canonical ownership and transaction checks; water and illness are preview only. Capacity remains three hens. CI and device verification pending.

### 2026-12-08 — Hen brooding and egg proportions

Smaller eggs, four in each sample nest (canonical production remains two), and a staggered hen routine with approach, ramp climb, seated brooding and descent. Active feeding, drinking, illness and empty nests take precedence. Animation runs locally without generating rewards or changing the NFT/contract. Regression tests cover elevation and return to the yard. CI and device verification pending.

### 2026-12-08 — Active hens and accessible chicken gate

Chicken entrance uses two sliding leaves with matching collision, avoiding the outward swing obstruction at the normal player approach. Healthy hens cycle through a wide yard lane, feed, water and brooding; preview sick hens rest until treated or given care. Filling the shared troughs in preview attracts all three hens for fourteen seconds, taking priority over nest visits; they descend the ramp before moving to the trough. The player performs the existing feed/water animation. Live feed remains one contract-authorized animal action, with a visual flock response only after confirmation; no extra production or inventory rewards. CI and device verification pending.

### 2026-12-08 — Chicken coop visual cleanup and litter

All sample hens begin healthy rather than forcing the third hen into permanent sickness. Sick hens can still move intermittently; flock care takes precedence. Added a bounded 18-patch cosmetic chicken litter pool with a short dropping pose, kept away from troughs and the door. Refined timber framing, continuous roof panels, ramp access, and a smaller physical gate-header sign instead of a large floating label. No new contract rewards or cleaning action. CI and device appearance pending.

### 2026-12-08 — Mobile viewport and chicken gate interaction

Moved the general Chicken Coop care point to z=10.4 and narrowed its radius; chicken gate interaction takes precedence within 2.1 units. Separate feed, water, and nest stations are preserved. Added visual-viewport-driven game sizing, renderer/camera updates, compact shrinkable HUD columns and bottom safe-area padding for mobile browsers. Browser zoom is not disabled. No contract changes. Regression tests added; physical device and CI validation pending.

### 2026-12-08 — Chicken manure pickup

Added proximity-based individual chicken dropping interaction, shovel and separate waste bucket props, scoop particles and one-time local pickup IDs. Gate interaction retains priority. Cleanup is cosmetic in preview and owned ranch visits; no inventory or on-chain manure reward until a dedicated contract action exists. Existing 18-object pool is reused. Regression tests cover pickup, distance, ID reuse and bounded litter. CI/device verification pending.

### 2026-12-08 — Apiary practice gameplay

Six individual hives, a sliding gate, walkable service lanes, flower beds and a shallow water station replace the blocked planned apiary. Eighteen low-poly bees fly between hives and flowers. Per-hive local nectar and health, inspection/care, smoker calming, and honey harvest with lid, frame and jar animations use a 75-second base practice cycle; no honey assets, currency or on-chain actions are created. Existing cattle/hen state is unchanged. CI and device validation pending.

### 2026-12-08 — Bee nutrition, water and colony health

Added a shared refillable drinking station, individual supplemental syrup feeders, hunger/thirst, health deterioration, a sample sick colony with visible marker, and a timed treatment/recovery state. Bee flight routes alternate flowers, water, feeder and near-hive rest. Honey slows under resource stress and stops while ill/recovering. Player uses syrup bottle, water bucket and treatment kit with existing animation rig. All amounts and timers are local practice values only; no SC or wallet inventory changes. Tests added; CI and mobile appearance pending.
