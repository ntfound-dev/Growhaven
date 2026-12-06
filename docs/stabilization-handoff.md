# Stabilization checkpoint

Base commit c1715d15. The fertilizer source-text regression was reproduced on the clean checkout. The particle renderer now samples around the worker and the replacement test compares landing positions along both aisles. A rejected request stops the visual action. Wallet acceptance opens the visible Wallet control, checks explicit consent and counts fixture submissions.

Local validation: 12 farm tests passed and npm run check passed. Browser, CI and device results are recorded separately. No public signing. Continue with responsive launcher and HUD verification.

## 6 December 2026 · UI and browser verification

The launcher now uses photographs captured from the rendered game and the two existing avatar models. The World Full objective lives in the journal. Main menu is under Wallet. The shared bag retains authoritative Coin, seed and crop totals. Opening a gameplay-session dialog suspends movement and closing it returns focus to Wallet.

Checked locally with pinned Playwright and Three.js: commercial planting, watering, fertilizer and harvest changed world coordinates, displayed the appropriate tools and tolerated fixture rejection. Each action produced one fixture request after repeated input. Wallet consent, modal input and bag focus restoration passed. The mobile portrait visual acceptance shard passed. The first all-shards local run timed out during desktop navigation. Full exact-commit CI remains the release gate.

[Viewport comparisons](evidence/world-full-ui/) cover 360×800, 390×844, 430×932, 844×390, 768×1024, 1280×720 and 1440×900. Columns show before and after; rows show launcher, farm, Wallet and pending. Values and addresses in screenshots are fixtures. Read-only Onyx RPC returned chain onyx-1, height 1654696 and World Full FarmCount 1. Real player receipts, physical Android performance and the reported 11 Coin remain unverified.

## Frontend packaging

The local UI checkpoint is ee86ef7 followed by 0d63404 on main. Full CI for 0d63404 identified a path-filter mismatch. The next build explicitly runs both suites for shared modules and packaging changes and validates that routing. The static output now contains the game under dist/gno3d and the root redirect. Vercel still discovers the presence function under api. Development serving uses the same public-path allowlist. Dependencies are pinned in the npm lockfile.

Verified a clean npm ci, 208 passing JavaScript tests, workflow policy checks, two matching SDK bundle hashes, and the bundled SDK in Chromium. Local HTTP returned 200 for the launcher, farm, Village, NFT catalog and SDK. Docs, package lock, contracts and Git metadata returned 404. Direct handler testing returned 405 on GET for presence. These results concern the local build. Check the deployed API and production alias after exact-commit CI.

Additional local Chromium checks exercised Plant, Water and Harvest on starter wheat at 390×844. A temporary obstacle spanning both aisles prevented dispatch for each action. Removing that fixture obstacle allowed movement and exactly one wallet request. The fixture declined each request. Controller input during work did not submit again. Captures are in docs/evidence/world-full-ui/mobile-portrait-work-*.jpg.

## Released frontend · 6 December 2026 WITA

Release SHA b068b2838f46ee6badcf79b6c302574b97b50bbb. Both workflows succeeded at this exact commit. All 14 full-CI jobs and all 8 browser/SDK jobs passed. The browser workflow published seven viewport/scenario evidence archives.

- [Full CI](https://github.com/ntfound-dev/Growhaven/actions/runs/47619816671)
- [Browser and SDK acceptance](https://github.com/ntfound-dev/Growhaven/actions/runs/47619816676)
- [Production](https://growhaven-pi.vercel.app/)

Vercel reported deployment dpl_8F2G2pr8Tn8g3zHwayEZowBY2J2f READY on the production alias for that SHA. HTTPS checks returned the new launcher, farm and Village. The deployed gameplay SDK matched the local bundle SHA-256. GET on the presence endpoint returned its expected 405. Docs, lockfile and contract-source URLs returned 404. A Chromium smoke opened Offline Practice, rendered the game canvas and recorded zero page or console errors. The Cloud browser's direct TLS attempt failed local CA trust. The successful check forwarded real HTTPS responses through the system trust store.

Next owner-assisted check: exercise Android with a disposable Onyx account, record account/realm-scoped inventory, grant and revoke receipts, and compare confirmed farm changes. Next engineering check: use the capability table in world-implementation-audit.md to verify a two-player supply, trade and consumption loop. Keep physical and chain results separate from local signed VM and browser fixtures.

## Unified Farmer worksite — 6 December 2026

The separate Farmer Garden route has been removed from the frontend. Starter Farm now mounts wheat and commercial crop geometry together, including a walkable rear aisle. Existing saved `farmer` worksite preferences resolve to `starter`; the Work areas control is hidden when there is only one owned worksite. All wheat plot and commercial slot indexes, existing inventory reads, crop actions, signing, recovery and canonical contracts remain unchanged. A new pure farm-workspaces module owns the client routing and passage geometry. Offline fence indexes are unchanged.

Regression coverage added for role routing, the legacy preference, unchanged bag balances, fence passage geometry, and browser movement to commercial beds. CI and physical Android acceptance must be checked on the exact new commit; no public transaction or new contract deployment is claimed. The remaining physical house/warehouse interactions and named crop sales need a separate focused audit; their existing journal actions are preserved.

## Adena connection latency follow-up

The reported mobile flow shows a permission dialog and success only after returning and retrying. Static audit found redundant Full profile reads across launcher and game navigation and a competing background account read. Full launcher now requests only verified account/permission, preferring existing authorization; play entry revalidates and reads the canonical profile. The returning-player label is a non-authoritative local hint. The adapter allows a bounded late-injection wait and one read-only retry when a successful approval has not yet propagated to GetAccount. No automatic permission or transaction resubmission, no changes to wallet signing or pending journals. Added regression tests; real Android timing and the exact callback failure remain unverified.

## Single field grid (owner feedback)

Removed the separate flat commercial-bed meshes and rear-fence gap. All crop species use the original ridged starter plots and the same movement/animation controls. A pure unified-fields projection preserves native wheat indexes and separate commercial job IDs; active jobs use free physical plots, and client-scoped placement preferences are presentation only. If historical simultaneous wheat and commercial jobs exceed owned physical land, the excess remains accessible in Farm Journal rather than being discarded or overwritten. Empty beds expose one seed selector with verified inventory counts; the command resolver dispatches the existing canonical crop functions. Wheat batches cannot target a physical bed currently displaying a commercial crop. No contract mutation or wallet changes. Browser tests now approach the original fenced beds and assert exact typed command arguments. New batch requires exact-commit CI and production verification; physical-device and live receipt evidence are still pending.

## HUD visual polish

Owner feedback identified the pale native crop and graphics selectors and overly large action button. The World Full HUD now uses shared forest-green control tokens, a consistent chevron, compact action states and accessible touch sizes. Graphics settings preserve existing quality selection and persistence. Empty fields with no eligible crop hide the useless zero-stock selector and show No seeds. No contract commands, crop projection or wallet flow changed in this patch. Added source regression checks and a browser computed-style assertion. Production and physical Android appearance require verification on the exact deployed commit.

## Visible field care and wallet handoff

Owner reported missing watering and fertilizer animations in the unified field view. Existing animations were started before Adena approval; foreground time could be consumed while the extension covered the game. Reserve and validate the walking route at the player gesture, hold it until the existing submission path returns a hash, then animate on rendered frames. The hash is not confirmation and no inventory/plot state is changed by animation. Receipt failures still cancel visuals. Prevent duplicate field gestures and disable travel/journal shortcuts while working. Show a compact work progress label and explicit water/fertilizer shortage hints for growing crops, retaining the deployed distinction that wheat supports water but not fertilizer. Larger water/fertilizer particles improve visibility. Browser regression fixture now approves the wallet request before asserting movement and tool effects; this is not evidence of physical Android performance or real network receipt. No new contract deployment.

## Browser CI recovery — 7 December 2026

Run 47672388448 passed 5/8 jobs. Crops timed out waiting for the submitted visual route to finish, after movement and particle assertions. The 50 ms frame cap discarded most animation time on slow software-rendered frames; submitted crop work now uses a bounded 250 ms foreground frame step, still passing through swept collision checks, and discards the first frame after visibility changes. Normal movement and offline simulation remain unchanged. Reset the action controls and velocity immediately at completion. Gameplay browser shard uses Low graphics independently of visual shards and still checks exact contract commands, a single submission, movement, tool particles and completion. Added low-FPS route and independent care command regressions. Onyx's negative barter assertion was stale after the market fixture gained one Pumpkin; browser test now explicitly proves a valid owned Pumpkin exchange, quantity cap, then refreshes after stock disappears and asserts the post is disabled. No trade restrictions or wallet/contract rules changed. New CI and real Android watering/fertilizing receipts remain unverified.

## Field care access and Android controls

Owner screenshots confirmed Wheat with depleted irrigation and a passive Growing control, a native Android graphics chooser and an empty seed dropdown. The existing RefillWater realm entry has no position or Coin cost; the farm now offers it explicitly from a dry growing field (primary when no other care action is possible, secondary otherwise). No automatic signing or watering occurs; confirmed state must expose Water afterwards. Wheat fertilizer remains unsupported by the deployed contract; named crop fertilizer remains unchanged. The seed chooser now lists only currently eligible seeds in an in-game dialog and hides the native select and unavailable controls explicitly. Graphics uses four in-game quality buttons, with the original quality persistence and diagnostics. Wallet recovery copy is shortened without clearing unresolved requests automatically or bypassing the required confirmation. Regression coverage includes dry, mature, watered and pending states and actual in-game selection. Device receipts and final CI remain pending.

## Farm layout: Village-only crop market and perimeter gate

Owner requested removal of the duplicate Seed & Supply and Harvest Exchange kiosks and relocation of Public Village travel to the fence. World Full now excludes both stalls from scene construction, collision, interaction and road branches; Village Market remains the normal location for buying seeds and selling harvest. Offline practice and the legacy World retain their original shops and portal. The shared World Full lane reaches the new Village Gate at (0, 24.65), with a visible fence opening and the existing bounded movement/explicit travel interaction retained. Decorative grass and flowers reserve the extended path. Other profession buildings, wallet state, farm inventory and contract functions are unchanged. Regression tests cover scene configuration, gate reachability, legacy compatibility and the new road. CI, production and manual Android acceptance remain pending at commit time.

The gate diagnostics use the renderer canvas explicitly, separate from the sign texture canvas.

## Farmhouse relocation and expansion fields

Owner asked to move the house to a road endpoint, following the warehouse approach, and fill vacant farm land near the pond/roads. Full mode now places the farmhouse at (20.5, -6), extends the main road and uses a straight path to the existing door geometry. Storage remains at its original coordinates. Exact screenshot coordinates are not exposed, so the eastern main-road endpoint was chosen from the map data. Six existing base plot IDs and all crop state are preserved; the six paid expansion IDs now occupy vacant land near the pond and village lane. Reserved plots show a fallow outline and open the existing Land & irrigation expansion panel; only chain-owned plots are plantable. No free land, new economic rules, or contract mutations. Legacy and practice layout remain unchanged. Terrain exclusions, geometry and interactions share the same scoped layout. Added layout and browser assertions. Android visual acceptance and exact-commit CI pending.

## Reserved farmland layout

Added six clearly marked Future Fields in the vacant western and eastern strips of the full-mode farm, with two connected pedestrian lanes and terrain exclusion. These are scenery reservations, separate from the twelve authoritative field slots, and cannot submit planting, harvest, or expansion calls. Existing plot coordinates and IDs remain unchanged. Activating additional productive land requires a future smart-contract capacity update and matching frontend integration. Screenshot coordinates are not available; both empty side strips were selected from map data. Offline and legacy layouts are unchanged.

## Gate-side vacant lawn

Owner requested the remaining empty ground along the Village Gate lane be filled, while explicitly retaining the earlier additions. Seven reserve beds and two starter-only pedestrian branches now occupy the gate-side lawn. Existing twelve chain slots and six previous reserve sites are unchanged. Additional beds reuse the presentation-only geometry and terrain exclusion; no planting or expansion calls are enabled for them. The current contract still permits at most twelve productive plots. Exact player coordinates were not visible in the screenshot; the locations were selected from map geometry. Layout tests cover paths, grass/tree positions, facilities and plot overlap. CI and Android validation are pending.

## Eastern meadow reserve

Added six reserve beds in the broad lawn on the eastern side of the Village Gate approach and connected them to the existing eastern branch and main road. All previous 25 visual sites retain their positions; the new total is 31 visual sites, of which only the existing twelve chain slots may become productive. The eastern meadow shares map coordinates with the Rancher barn, but the fields and their access lanes belong exclusively to the Starter workspace; Rancher geometry and collision remain unchanged. Screenshot lacks world coordinates, so placement is inferred from gate/pond orientation and the vacant eastern map strip. Geometry tests cover earlier sites, paths, vegetation, workspace isolation and road connections. No smart-contract changes. Android visual acceptance and exact-commit CI remain pending.
