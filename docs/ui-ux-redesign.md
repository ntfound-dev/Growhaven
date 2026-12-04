# Growhaven — World-first UI/UX design specification

Date: 2026-12-04 | Status: proposed design baseline, source audit complete, visual/browser acceptance open.
Product baseline: Master GDD v2.2 (private; not republished). Repository baseline: d66b8bd4014c93a394853501defaff2150c653cc.
[CI #199](https://github.com/ntfound-dev/Growhaven/actions/runs/47326100072): all 14 jobs successful; Gno v1.8.1-rc.1. This is not visual or public-wallet acceptance.

## 1. Scope and non-negotiables
Polish the existing farming, business and life simulation, not add systems. The player should enjoy planting, production, trading and reinvestment without a token incentive. Preserve GDD v2.2, all economy numbers, contract sources/ABI, deployed namespaces, release holds, save keys, pending journals and mode isolation. No new branch, mock balances, fake visitors, fabricated NFT ownership, or unsupported buttons. UI copy in English; this spec may use English for consistency with existing technical docs. No README changes.
Do not publish the private GDD. No implementation changes in this design pass. No deployment or approval requested. Production browser rendering could not be retrieved in this session; findings below are code-based, not measured screenshots. Capture actual baseline screenshots before implementation and review the proposed layout against the real scene.

## 2. Audit: observed, not assumed
| Surface | Evidence in main | Problem / decision |
|---|---|---|
| Launcher | gno3d/index.html, launcher.mjs, launcher.css: Local Farm, On-chain Farm, World actions, Legacy Valley, GROW treasury, Asset collection, Network diagnostics | Game entry competes with technical destinations. Lead with Play / Continue and explicit Local or Onyx mode selection; move technical routes to Settings > Network & support. |
| 3D HUD | play.html, style.css: brand/stats, quest, mode, compact chain panel, build tools, nature/poultry/water/basket/carry displays, controls | Many independent absolute-positioned widgets; potential crowding especially short landscape viewport. Consolidate into HUD regions, not another dashboard. |
| Inventory | play.html: storage-grid, per-item Store 1/all and Take 1/all buttons; existing seed and market cards | Replace repetitive presentation with item art grid and one selected-item transfer panel; preserve existing actions, capacity and quantity rules. |
| Farm interaction | game.mjs, controls.mjs, workpath.mjs: smoothed camera/movement, work paths, context action, animated tools, crop and storage visuals | Retain interactions; clarify target, tool and action state. Do not promise new camera modes or tools unsupported by current mode. |
| Character | world-profile-panel.mjs: inventory and needs joined as text | Convert authoritative supported needs to labeled meters and profile, context rest/meal actions. Do not show future happiness as live. |
| Economy | world-play.html, village.html, village-trade.mjs, world-ui.mjs: signed forms, orders, production, recovery; separate World actions page | Move supported actions into coherent station overlays; keep full technical fallback. Do not conflate player orders with NPC quests. |
| NFT | asset-catalog.html, nft-market-ui.mjs, chain/nft-portfolio.mjs, assets/nft/catalog.json | Art catalog is not wallet ownership. Separate item reference, owned, listing and unavailable; render actual asset state with existing reader. Do not imply GRC721/market support in legacy World. |
| Rendering | game.mjs: Three.js, capped pixel ratio, PCF soft shadows, sRGB, ACES; procedural props and existing crop/work animations | Improve art consistency and lighting, not replace engine. Performance unknown on physical devices. |
| Mobile | docs/device-compatibility.md, style.css narrow/short-landscape rules | Preserve touch and wallet-free local play; physical Android and desktop signing not proven. Never call mobile extension support verified. |

Read also current-status.md, world-client.md, public-village.md, growhaven-3d.md, economy-client.md, grow-currency.md and nft-assets.md. Historical status entries do not override newer evidence.

## 3. References and design method
- [Coral Island](https://store.steampowered.com/app/1158160/Coral_Island/): warm stylized 3D farm and community; use place identity and cohesive art direction.
- [Farm Together 2](https://store.steampowered.com/app/2418520/Farm_Together_2/): readable 3D farm layout, farming and expansion as focus.
- [Hay Day shop](https://support.supercell.com/hay-day/en/articles/the-shop.html): approachable item-based touch commerce; use clear item art and selection.
- [Dinkum](https://store.steampowered.com/app/1062520/Dinkum/): exploration and town trade connected to daily activity.
- [Fields of Mistria HUD study](https://playcraft.space/gallery/fields-of-mistria/farm-hud-mistgrove-farm/): edge-aligned vitals, compact hotbar, contextual prompts.
- [TasteSkill docs](https://www.tasteskill.dev/docs) and [skill source](https://github.com/Leonxlnx/taste-skill/blob/main/skills/taste-skill/SKILL.md), version 2.5.1: gaming website, real world imagery, coherent system, reduced motion, actual browser checks, 44px targets and no fabricated facts. Read and adapt principles; do not apply website-only full-screen section rules or generic SaaS layouts to gameplay. Skill CLI and finish gate not executed. References are design studies, not licensed asset sources; do not copy game UI/assets or imply endorsement.

## 4. Proposed identity: a living valley
Cozy farming & business RPG; warm, handcrafted, stylized 3D rather than photorealism or glossy Web3. Terrain: muted sage and moss, golden wheat, terracotta roofs, timber, creamy paper. Silhouettes should make crops, tools and NPC stations readable from existing camera distance. Keep the actual Growhaven world recognizable. No generic neon gradients, glass card walls, speculative token charts, giant badges or crypto-first slogans.
Proposed UI tokens (verify contrast in actual scenes):
- ink #273B2C, forest #304D37, leaf #72945D, parchment #F5E9D2, sand #DCC9A3, brass #D7A34B, clay #A64F42, water #4D8692.
- Warm display serif for titles (e.g. Fraunces, subject to license/performance); readable humanist sans for controls (e.g. Nunito Sans, fallback system sans). Minimum 14px body where practical, 16px on mobile forms, tabular numbers, 44 CSS px touch targets.
- 4/8/12/16/24 spacing; 8-12px radii, tactile thin borders, limited shadows. One icon family with filled illustrated crop/item assets, simple line utility controls. No emoji as final item art. Reuse verified existing NFT art where appropriate; no ownership implied by artwork.
- State feedback uses words and icons, not color alone. Focus rings, high contrast, accessible dialog names and reduced motion.

## 5. Main menu and game HUD
Launcher: full-bleed actual world screenshot or live scene captured from this build (not fake gameplay), logo/title, Continue/Play, Settings. Mode chooser clearly says Local Farm (device-only save, no wallet) or Onyx World (testnet, Adena). Legacy mode remains accessible separately. Returning from a station restores scene/focus. Diagnostics, treasury and explorer reachable through Network & support, not deleted. Do not auto-connect wallet.
Gameplay desktop layout concept (proportions, not screenshot):
```
[Portrait / needs]      [Location]          [Coin | pause]
[one current objective]                      [context only]
                 WORLD / CHARACTER
                 target label + action
             [tools / quick inventory]
```
Touch landscape: top-left portrait/needs compact; top-right Coin/pause; small current task left, collapsible; bottom-left joystick; bottom-center compact item/tool access; bottom-right context action and camera controls, all inside safe areas. Portrait: keep world playable, collapse secondary HUD into drawers, keep joystick/action reachable; never force rotation. No horizontal scrolling or overlapping touch zones. Default HUD should occupy no more than 25% of playable area where feasible (measure at 390x844 and 844x390; adapt based on real device). Keep camera target and character unobscured. Full inventory/market dialogs may occupy more space; they must close predictably and suspend conflicting inputs.
Hotbar represents existing selected tool/item/context; do not introduce new slots, capacity or equip mechanics. Coin shown only from active mode source, GROW only on verified applicable surfaces. No clock, level, XP, weather mechanics or map unless real supporting state exists. Use existing station directory for navigation; no invented waypoint positions.

## 6. Core flow and interaction design
First session: choose mode -> enter existing farm -> inspect actual ready plot -> plant -> existing watering/growth -> harvest -> carry/store/sell -> see real proceeds and next available action. Tutorial hints are derived from existing state, not a new quest/reward system. Respect current claim and profession prerequisites; never change order imposed by contracts. Use a short instruction with one action rather than tutorial modal spam.
Context prompt: show target name and verb (Plant / Water / Harvest / Open / Trade), with explicit reason when unavailable. Selection outline or small ground marker only when reachable. Work animation, tool pose, particles and carried item feedback reflect existing completion events. No repeated animation implying earned items before commit. Local actions show local save result; on-chain actions show pending until receipt + refreshed state.
Inventory: responsive grid of actual item art, counts, categories where applicable; selected detail with Carry / Stored only for supported ledgers, existing transfer quantity and existing capacity. Empty slots only if real capacity model supports them. Keep storage conservation. No drag requirement; tap/select keyboard alternative. Do not map local inventory totals to World.
Character: portrait of current avatar, role and supported needs with numeric value/max only from adapter. Recovery options at appropriate existing stations, actual prices and requirements. No gameplay-affecting cosmetic changes, timers or new stats.
Quest journal: separate tutorial hints, existing player orders and real enabled quest types. Show objective, progress, expiry, status and reward only when authoritative. Distinguish order reward/escrow from daily quest. No manufactured NPC quest completion.
Navigation: signposts and existing physical portal to village, location-aware interaction prompt. Existing directory fallback for no WebGL. No new world geography or teleport economy.

## 7. Village commerce and NFT
Station overlay visual language: illustrated wooden signs, parchment content surface, item art cards, one selected detail, primary action. Existing Market / Order Board / rest / livestock stations retain their semantics.
- Market: NPC shop and player orders clearly separated. Show actual item, stock if available, quantity, price, total, own balance and constraints from same active ledger. Order card includes real ID, status, remaining time estimate, counterparty if publicly available, supported action; confirm escrow terms. No fake listings, volume or 24h activity.
- Barter: design reserved within commerce, item-for-item offer/request preview, quantity and expiry, exact escrow and state; unavailable for legacy World unless verified API supports it. Only enable after World Full source/receipt/activation and appropriate adapter/public test evidence. No placeholder trades or simulated settlement.
- NFT: integrate existing owned productive assets with farm/livestock/property context where supported. Asset catalog distinguishes reference art from actual ownership. Details show real ID, class, owner, productive state, listing and transfer eligibility as supported. Busy/locked assets cannot be presented as transferable. Listing/buy/transfer controls require explicit current capability and verified state. No fake floor price, rarity, earnings, GRC721 compatibility claims.
- GROW: current deployment is inert per last recorded inventory/owner report; no spending, balance, rewards, claim, conversion or premium purchase UI pretending to work. Technical status can be read-only and explicitly unavailable. World Full not deployed per current scope. No economic design or contract changes.

## 8. Transaction trust and mode boundary
Local browser save, existing Onyx World, historical Valley and staged World Full never share balances or ownership. Existing chain/world-reader.mjs, world-wallet.mjs, world-contract.mjs, adena.mjs, pending-journal.mjs and readiness guards remain authority; UI is presentation. State matrix:
| Situation | UI behavior |
|---|---|
| Local mode | Label Local, no wallet prompts or on-chain badges |
| Disconnected | Allow supported public reads, connect on explicit action |
| Loading / unavailable RPC | Skeleton or unavailable; do not use 0 as substitute for unknown |
| Ready | Show actual current values and source; validate action |
| Awaiting signature | Explain action and fee when known; prevent duplicate submit |
| Pending / unknown | Preserve journal, show status/hash if known, review wallet history; no automatic resend |
| Confirmed | Refresh authoritative state; update item and effect only after reconciliation |
| Rejected / failed | Explain, preserve last verified state, explicit retry only when safe |
| Unsupported / inert | Hide action or read-only explanatory state; never use a local/mock substitute |
Public reads may span blocks; freshness and reconciliation matter. Fee/chain details stay accessible in confirmation/receipt. Preserve account revalidation on scene transitions and existing portal lock when pending.

## 9. Art, motion and performance
First art pass targets existing fields, paths, farm buildings, avatar and village stalls: coherent material palette, repeated prop variation without noise, terrain transitions, crop stage readability and grounded shadows. Retain current collision/layout and work path geometry; visual changes cannot alter economy or movement affordances. Improve avatar idle/walk/work blends and action anticipation only using existing states. Use existing work effects, no particle spam; optional audio only if real licensed asset and muted user control. Do not add day/night or weather system. Proposed fixed warm daylight, softer ambient fill and ambient vegetation motion; tune shadow distance/resolution against actual hardware.
Use existing Three.js pipeline, instancing, texture atlases where justified, reuse materials, dispose scene resources, pause inactive animation and respect reduced motion. No extra WebGL context or heavy postprocessing by default. Target stable >=30 FPS on representative midrange physical Android and >=60 FPS on desktop where feasible; these are targets, not results. Capture median/p95 frame time, draw calls, memory trend and load time; reduce quality before reducing input responsiveness. Test low quality and no-WebGL fallback.

## 10. Implementation sequence and verification gates
P0 before code: capture real baseline at 1440x900, 1280x720, 390x844, 844x390, 320px narrow and short landscape; compare launcher, farm HUD, inventory, village and pending state; check actual asset assets and license; review concept against screenshots. Current live retrieval blocked in this session. No visual signoff yet.
P1: establish shared presentation tokens, launcher and HUD hierarchy (gno3d/index.html, launcher.css, play.html, style.css). Preserve DOM/event contracts or update tests deliberately; no economic writes.
P2: inventory/character/quest presentation (game.mjs, crop-ui.mjs, world-profile-panel.mjs), station menus and real interaction affordance; validate local save roundtrip, item totals, camera/joystick and keyboard.
P3: village/commerce/NFT (village.html/css/mjs, village-trade.mjs, nft-market-ui.mjs, existing readers), reuse supported signed actions; no activation of staged methods. Verify disconnect/error/pending/confirmed UI and real receipt-based results on supported Onyx functions with two independent accounts. If unsupported, keep gated.
P4: art/motion/performance refinement, physical Android local play and desktop browser + Adena, keyboard/touch focus, safe areas, reduced motion, text contrast, no overlaps; measure before/after actual world. Retain current browser fallback, no forced rotation. Test same-tab pending recovery, scope change, no duplicate submission, storage migration and no state mixing.
P5: demo readiness: show real gameplay from start to sale, enter village and complete an actually verified player trade if available; no staged feature footage presented as live. Capture actual gameplay for promotional material; clearly identify local versus testnet. CI `npm run check` and existing full CI at final code commit; no contract edits just to make the demo work. Record actual evidence in docs/current-status.md and docs/changelog.md when implementation occurs. Preserve main-only workflow. TasteSkill browser gate applicable to launcher where available; gameplay requires game-specific browser and physical-device checks. A green Node test alone is insufficient.
Exit criteria: no core action hidden behind diagnostics; one coherent visual system; user can understand first farming loop without instruction from developer; no fake balances/actions; local save and contract invariants pass; physical mobile and desktop results documented with any remaining blockers. Do not assert hackathon-ready until relevant actual play and public chain evidence exist.


## 2026-12-04 — Shared HUD first implementation
Owner supplied a real portrait Android screenshot of Local Farm. It shows overlapping farm journal and mode strip, vertically scattered Grass/Wood/Milk, Water, Eggs/Feed and basket status, and a large joystick over a functioning stylized 3D scene. Owner explicitly clarified Onyx looks substantially different; no Onyx screenshot yet. This is the Local Farm visual baseline only, not proof of equivalent World rendering. Both modes share play.html and style.css but have different available actions and ledgers.
First presentation pass uses a normal-flow HUD, readable journal, separate mode/menu strip, collapsible local satchel with existing counts and basket control, independent Build, and a compact scrollable World panel that remains visible for claim/sync/pending check. Unknown initial balances use an em dash. Existing DOM IDs, Onyx gating, wallet guards and game logic remain unchanged; no fake World features. No engine migration, no economy or contract changes. CSS-only art/controls presentation with HTML regrouping and static DOM regression. This is phase one, not completed redesign; actual browser screenshots, physical Android and Onyx signing acceptance still pending. CI result for this commit must be checked separately. Further work: real Onyx baseline, station UX and 3D parity for existing supported actions, then art/animation/performance. Do not enable inert GROW or undeployed World Full.


## 2026-12-04 — Living Valley launcher
Owner supplied three mobile launcher screenshots, showing a static illustration, long stacked product-style cards, and unstyled Legacy Valley button. Replaced the launcher with an original layered SVG valley illustration (not a gameplay screenshot), gentle CSS cloud/windmill/smoke/ripple motion and reduced-motion fallback, a shorter mobile hero and clear farm selection, illustrated mode headers, separate public village entrance, collapsed World tools and wallet help, and tactile button states. Existing Local, World, legacy, wallet/faucet, GROW treasury, collection, diagnostics and source links are retained, including all launcher.mjs IDs. English UI, no invented stats or live availability. Desktop uses a wide art-led hero and two mode cards; mobile uses shorter stacked content. No external art or fonts, no JavaScript animation loop, no contract/economic changes. Browser acceptance expanded for launcher at all four viewports; pending new CI and actual device screenshots. The prior browser acceptance at 887bf93 passed; that does not certify this redesign. Browser forced dark mode may still alter rendering; the page declares its intended light palette. 


## 2026-12-04 — World entry recovery
Owner screenshots show a successful World read in Mises with an unclaimed farm and many disabled controls. No signed receipt supplied; exact reason for arriving in the tools page unknown. Previously a failed resume silently redirected to world-play.html; now the 3D entry screen displays the actual error and an explicit connect button using the same validated World session. Recovery tools remain a voluntary link. No automatic transaction, bypass, or contract change. Browser acceptance checks the wallet-free route stays on the game entry screen; physical signing and 3D World entry are still pending verification.


## 2026-12-04 — Public Village world-first HUD
Owner screenshot showed directory obscuring avatar and scene. Directory is now closed by default, with context button, Phone shortcut, close/Escape and keyboard E, paused movement while open, pending request visible in dock; WebGL failure opens directory. Camera, warm rendering, signs and differentiated station props improved without changing station positions, collision bounds, contracts or ledger. Props are purely decorative, not available stock. Browser tests extend actual village canvas and directory to four screen sizes. Public player signing and full art refinement remain unverified.

World tools remains an explicit fallback with a prominent 3D entrance and an unclaimed-farm onboarding state that hides unavailable sections while Claim is enabled. All existing IDs, links, hash targets and transaction/recovery logic preserved. Full in-world integration of remaining actions is still a separate task.


## 2026-12-04 — Social village expansion and consolidated stations
Owner requested a large gathering place for players instead of a tiny square, and fewer pages. Physical walkable bounds expand from 22×22 to 52.8×52.8 world units (5.76× area); the existing logical station/presence coordinates remain unchanged and are converted in both directions. A central meeting plaza, branching paths, market hall, civic hall, notice board, rest garden, livestock hall, farm arch, benches, lighting, landscaped perimeter and minimap replace the plain tiled field. Station positions in logical space and signed commands unchanged. Decorative products, papers and trophies are not claims of actual stock/orders/scores; no fake visitors. Station actions remain in the village panel; only farm travel is a direct destination; advanced World tools remain accessible via explicit support disclosure. Presence protocol remains opt-in and capped at 40 per room, and deployed Redis presence must still be verified; map size is not multiplayer load capacity. Existing other pages remain as compatibility/fallback routes; private farm and village are still separate scenes. No contract or economy changes. UI/browser test and production validation pending.


## 2026-12-04 — Consolidated visual QA and wallet recovery pass
Owner reports black terrain in Onyx on Android/Mises and unresolved Adena request. The screenshot proves the visual symptom and journal state, not the cause. Replaced CanvasTexture terrain/road/soil paint with explicit opaque RGB DataTexture, and opt out of automatic dark rendering where supported. This targets the suspected canvas recoloring/texture path; physical Mises regression remains necessary. Wallet request without hash now explicitly links to wallet history review, rather than offering a check that cannot resolve it; hash checks remain available. The existing journal and wallet checks are unchanged; no resubmission, clearing or fabricated chain state. Farm/wallet HUD folds away, auto-opens once for new claim/recovery state. Browser acceptance adds screenshot black-surface guard and World tools captures to existing four viewports. TasteSkill 2.5.1 source reviewed (one visual system, real rendered product, equal edges, quiet motion); its own CLI/gate was not executed. Adapted game-specific acceptance rather than treating a game as a marketing site. Remaining QA scope: all secondary pages, claimed/pending Onyx state via isolated test fixtures, real production screenshot review, Mises/desktop signing, network errors and performance. CI and production validation pending. No contract/economy changes.

Expanded acceptance to capture secondary routes (network, economy, GROW, asset catalogue and legacy World) in desktop and portrait mobile, with HTTP availability, horizontal overflow and uncaught error checks. This does not assert wallet transactions or all business actions are successful. Real screenshot review and visual quality assessment remain distinct from automated checks.


## 2026-12-04 — Isolated Onyx browser acceptance
Added real frontend/adapter/parser/browser exercise using an isolated test-only injected provider and intercepted RPC responses on desktop and portrait mobile: unclaimed, claimed, profile dialog, known transaction hash, unknown request, and explicit history review. Fixtures cannot sign transactions and are not shipped in the game. Screenshots carry a fixture prefix; these are UI-state evidence, not live chain or wallet certification. The existing public/read-only and local tests remain. No mainnet/testnet transaction or contract modification. CI pending.


## 2026-12-04 — Player journal, live World UI only
Consolidate the Farm & Character dialog into Satchel, Production and Wellbeing views. Display authoritative Coin, escrow, wheat/corn seeds and produce, eggs, milk and fertilizer as inventory tiles; needs use actual 0–100 values; permanent profession selection appears only when unchosen. Existing production and recovery controls and eligibility are preserved; no new World Full methods or unsupported assets. Tabs remain inside the 3D game; no new pages. Browser fixtures now exercise each view, slot permission and meters. Prior commit 0d221d8 passed desktop/mobile and isolated Onyx scenarios (run 47370721467); production deploy requested for that passing commit. New journal CI pending; no physical wallet proof or contract changes. Owner handles GROW activation separately.
