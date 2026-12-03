# Growhaven 3D — Gameplay & development guide

> **Current status (3 Dec 2026):** see [implementation, deployment and CI evidence](current-status.md). Earlier milestone entries are historical. The signed local continuation and Redis integration passed in [CI #46997637212](https://github.com/ntfound-dev/Growhaven/actions/runs/46997637212); public player signing and configured presence are not verified.

> Current frontend: [Play Growhaven](https://growhaven-pi.vercel.app). This guide primarily describes Local Farm. The launcher also offers the existing Onyx World realm with Adena signing; local saves remain independent. The retired 2D edition is preserved only in Git history. See [device compatibility](device-compatibility.md).

## 1. World and controls

![Illustrated world layout](images/world.svg)

**Figure 1 — schematic, not a screenshot.** One residential farmhouse, one walkable warehouse, six starting fields, six expansion slots, a market and roads. The farm entry is aligned with an aisle between beds. The actual view is rotatable third-person 3D (Three.js/WebGL).

- Drag the 360-degree joystick to move; displacement controls speed. On desktop use WASD or arrows.
- Drag the world to orbit the camera, use rotate and zoom buttons as needed. Camera and avatar movement use smoothing.
- HUD shows Coin, carried Seeds and Wheat, task hint, location and local-play status. The round action button changes based on nearby objects.

## 2. Farming

![Illustrated farm work](images/farming.svg)

**Figure 2 — schematic.** Approach an accessible field, then select Plant, Water or Harvest. The avatar walks to the work lane and follows a U-shaped route through two aisles. Hands animate while walking; seed particles, watering can and water particles, sickle and wheat collection distinguish jobs. The ledger changes only when work completes. If blocked, work is interrupted without awarding items.

Fields feature textured soil, raised furrows, wet soil, sprouts, foliage and golden mature wheat. Each planting consumes one seed; normal growth is 45 seconds. Watering once reduces remaining maturity time by up to 15 seconds. Each completed harvest yields two wheat. Buy seeds for 4 Coin and sell carried wheat for 6 Coin each. All balances are simulated local game units.

## 3. Buildings, collision and camera

![House and warehouse cutaway illustration](images/buildings.svg)

**Figure 3 — schematic.** Open the door using the contextual action, walk through the opening, and close it only after clearing its swing area. Open again to exit. The roof and camera-facing upper walls cut away to reveal the room; visible low walls and collision boundaries remain. Solid furniture, fences and walls block player movement. The farmhouse has bed, dresser, table and rug; the warehouse has racks, crates, sacks and a storage counter, not another bedroom.

## 4. Carrying and storage

![Storage and market transfer illustration](images/storage.svg)

**Figure 4 — schematic.** Harvested wheat is carried in a visible woven basket. The basket automatically equips while harvesting and when wheat is withdrawn. It fills with visible bundles and empties/automatically detaches when all wheat is stored or sold. Use Equip basket / Unequip basket to manually change the empty basket; a loaded basket cannot be removed until unloaded.

1. Walk into Warehouse (the former second cottage).
2. Approach the storage counter and press Storage.
3. Use Store 1 / Store all or Take 1 / Take all for Wheat and Seeds.
4. Close the panel before walking. Only carried wheat can be sold at market, and only carried seeds can be planted.

Storage transfers conserve item totals. Rack props reflect stored item counts up to a visual cap; the exact inventory appears in the panel.

## 5. Building and expansion

![Fence editing and field expansion](images/build.svg)

**Figure 5 — schematic.** Choose Build > Fence, approach a segment and Remove or Rebuild for free. Empty positions are marked in build mode. Positions are predefined, not free placement, so roads remain clear; rebuilding on top of the player is rejected. Choose Build > Land, approach the outlined next slot, and select Add field (60 Coin). Six fields can expand to twelve. Changes persist with the farm save.

## 6. Architecture and persistence

```mermaid
flowchart TD
 A[Mobile or desktop input] --> B[Three.js 3D scene]
 B --> C[Contextual interactions and work route]
 C --> D[Local farm ledger]
 D --> E[Browser localStorage]
 D --> F[Carry inventory and warehouse]
 D --> G[Crop growth and build state]
 F --> B
 G --> B
 H[Gno realm draft - not connected]
```

| Module | Responsibility |
|---|---|
| game.mjs | World, HUD, animations, interactions, storage room |
| controls.mjs | Analog input and smoothing |
| rooms.mjs | Collision, door and room boundary logic |
| layout.mjs / build.mjs | Roads, fences and field slots |
| workpath.mjs | Row-by-row field routes and visual harvest |
| farm.mjs | Local economy, storage transfers, save migration and work commits |

Save key: `growhaven-3d-v1`. Existing saves migrate to include storage and equipment. Browser data is not blockchain state; clearing site data can remove it. Local Farm needs no wallet and never converts browser balances to on-chain assets. The separate World mode uses the verified Onyx realm; public signed wallet testing and configured shared presence remain outstanding. No real-token economy.

## 7. Development history

| Release | Changes | Commit |
|---|---|---|
| 3D foundation | Real WebGL world, farmer, local farming loop, Gno draft | [875238d](https://github.com/ntfound-dev/Growhaven/commit/875238d5059a050d02eb6b759030ea508f4a202d) |
| Mobile HUD | Analog joystick, smooth movement, orbit and zoom | [494b9cb](https://github.com/ntfound-dev/Growhaven/commit/494b9cb1f4849d0124939c3e50b79e10c1f9b233) |
| Interiors | Walkable rooms, animated doors and cutaway | [35f6eb8](https://github.com/ntfound-dev/Growhaven/commit/35f6eb8be487c71d253e158bd72a69b21f0d04b3) |
| Layout fix | Clear roads, wall collision, door guard | [6e87111](https://github.com/ntfound-dev/Growhaven/commit/6e87111f4e79b9af87c2db58c5ba5fa8a766fb0e) |
| Build & farm | Textured beds, work animation, removable fences, expansion | [37df96f](https://github.com/ntfound-dev/Growhaven/commit/37df96fe61779cf6cb5c308c608903e1b52e8715) |
| Farm life | Row-by-row work, aligned farm entrance, harvest basket | [838b590](https://github.com/ntfound-dev/Growhaven/commit/838b590e25a773b24f9f03e9ed2d2fc6721b4bc2) |
| Warehouse | One house, storage counter, carry/storage transfer and removable basket | Current update |

## 8. Verification

Run `npm run check` from the repository root; the Node tests cover farm ledger, collision, layout, work routes, storage conservation, save migration and equipment rules. Visual diagrams above are explanatory drawings, not evidence of browser rendering. Physical Android testing of the current 3D release is still required.

Gnome Tavern eligibility remains unmet until a real Gno component is compiled, deployed to testnet, integrated and demonstrated with the public repository and demo video.

## 9. Pasture, cattle and woodland

![Pasture and woodland gameplay schematic](images/pasture.svg)

**Figure 6 — schematic, not a screenshot.** Short grass is instanced across the meadow; designated tall patches sway, grow and can be cut with a sickle. Each cut yields 2 grass and grass reaches full height in 90 seconds (cuttable at 80%). Enter the cattle pen through its interactive gate, approach the trough and use Feed cow. Two cows wander, animate and can each consume 1 grass per 60-second feeding interval. The selected woodland trees can be chopped with an axe for 3 wood and regrow in 4 minutes; background trees sway but are decorative. Grass and wood balances and growth/feeding timestamps persist locally; these materials are not yet integrated with warehouse storage or the Gno realm. The smaller interaction marker and owned-field-only targeting improve navigation. Milk, breeding and wood crafting are not implemented.

### Visual refinement — pasture art pass
The original reference is a concept image, not the actual WebGL scene. The art pass adds a painted meadow texture, dense instanced short grass, larger cuttable tufts with tapered blades, wildflowers, varied tree crowns and roots, roof shingles, timber trim, gate hardware, a cattle sign, lantern, straw, hay stacks and a bucket. A clear path leads from the road to the cattle gate. Existing mowing, feeding, timber and save rules are unchanged. This is procedural low-poly art, not an exact reproduction of the concept. Android rendering and frame rate still require playtesting.

## 10. Valley perimeter

![World perimeter and resource ring](images/perimeter.svg)

**Figure 7 — schematic.** The old invisible movement limit at 21 world units was inside the visible terrain. The playable half-width is now 25 units, with low timber rails aligned to the collision perimeter. Harvestable trees and tall grass occupy a reachable inner border band (22.5–25 units); decorative trees and hills are beyond the fence. Ground extends behind the forest to avoid a visible plane edge. Short grass remains sparse in the central valley, with roads, buildings and future field slots kept clear. Camera-obstructing tree crowns are hidden while their trunks remain. Existing nature inventory and per-slot growth timers are preserved; the locations of those resource slots changed. These are local gameplay changes, not Gno deployments.

## 11. Pond and irrigation

![Pond and watering workflow](images/pond.svg)

**Figure 8 — schematic, not a screenshot.** The pond uses an irregular shoreline, layered colored water, animated ripple rings, swimming decorative fish, reeds, stones, water lilies and a bank-side timber platform. Walk to the east bank near the platform and select **Fill water**. The farmer animates filling the can for 1.9 seconds, then receives six watering charges. Each completed field watering uses one charge; an empty can must be refilled. Existing saves start with an empty can and retain other inventory. The pond outline is also used for collision strips to prevent walking into the water. Fish are decorative for now; fishing, swimming and on-chain irrigation are not implemented. Android visual and FPS testing remains outstanding.

## 12. Separate seed shop and harvest exchange

![Two independent trading locations](images/trading.svg)

**Figure 9 — schematic, not a gameplay screenshot.** The former combined market is replaced by two separate walk-up shops with timber structures, distinct awnings, signs, stocked counters, crates, sacks and merchant characters. Seed & Supply is on the left of the valley road and sells wheat seeds for 4 Coin each. Harvest Exchange is on the right and buys carried wheat for 6 Coin each. Approach the front counter to open the relevant panel; select a quantity or Max and confirm. Transactions validate the correct counter, amount and balance, then persist inventory locally. Neither shop offers the other shop's action. Existing prices and saves remain unchanged. Merchant dialogue and on-chain trading are not implemented; Android visual testing remains outstanding.

## 13. Cattle stalls and automatic gate

![Cattle stalls and automatic gate](images/cattle-stalls.svg)

**Figure 10 — schematic, not a screenshot.** Two cows now occupy individual stalls under the shed roof, with slack visible tethers attached to posts, feed troughs and solid stall boundaries. They breathe, blink, move their ears and tails, shift weight and chew for a short interval after feeding. Approach either trough to feed that individual cow using one grass; the existing 60-second feeding cooldown and saved inventory remain. The gate has two inward-swinging leaves, opens on interaction from either side and closes automatically after the player passes and clears the swing zone. It reopens if the closing sweep is occupied. Milk production and untethering are not implemented. Android rendering still requires verification.

## 14. Dairy production and removable tethers

![Dairy production loop](images/dairy.svg)

**Figure 11 — schematic, not a screenshot.** Feed each cow one grass, wait 20 seconds, then enter the central service aisle and approach its side to use Milk cow. A three-second milking animation produces one milk per feeding cycle. The basket carries a visible milk jug; milk can be stored or retrieved at the warehouse, or sold at Harvest Exchange for 10 Coin each. The feed station also offers Tie cow / Untie cow. Untethered cows have limited extra movement within their own stall, not free roaming outside the stall. Existing saves retain inventory and default to tied cows and zero milk. The 60-second feeding interval remains. No spoilage, breeding or blockchain integration is included. Android visual testing remains outstanding.

## 15. Tool Shed and rustic interface

![Tool Shed equipment catalogue](images/tool-shed.svg)

**Figure 12 — schematic, not a screenshot.** A separate workshop counter on the western main road sells seven persistent equipment upgrades. Field Hoe (18 Coin) reduces sowing time by 25%; Steel Sickle (22) and Steel Axe (26) reduce grass/tree work durations; Milk Pail (20) unlocks milking on new farms; Copper Watering Can (30) expands capacity from 6 to 10; Reinforced Basket (35) expands combined wheat and milk carry capacity from 12 to 24; Canvas Feed Bag (24) expands grass capacity from 12 to 24. Basic sickle, axe and watering can are included. Existing saves retain milking access and all inventory, even if initially over the new carry limits; store or sell excess before collecting more. The shop has All, Tools, Upgrades and Owned filters. Purchases are validated at the counter, charged once and saved locally. Titles use warm serif typography with brass-toned accents and readable compact labels. The hoe improves sowing rather than introducing mandatory tilling. No sprinklers, separate grass storage or blockchain integration in this update. Android visual testing remains outstanding.

## 16. Connected valley roads

![Connected road layout](images/road-network.svg)

**Figure 13 — schematic, not a screenshot.** The farm approach stops at the entrance instead of extending through the cultivated enclosure. The former long road to the empty southern boundary has been removed. A new branch reaches the pond's dry refill platform. The main road ends at the outer destination branches, and each spur overlaps it at the junction. All road rectangles are rendered as a single non-overlapping mesh with world-space texture coordinates to remove grass seams and overlapping surface flicker. Field IDs, fence slots, building positions and local saves are unchanged. Automated tests cover connectivity, endpoints, geometry, and clearance from fields, buildings, fences and water. Android visual playtesting is still required.

## 17. Poultry and village kitchen

![Poultry and kitchen](images/poultry-village.svg)

**Figure 14 — schematic, not a gameplay screenshot.** The new connected village lane serves three animated hens in a walk-in fenced chicken run, an Egg & Poultry merchant, and The Farm Kitchen. Feed the flock one chicken feed, wait 30 seconds, then collect two eggs from the nesting shelf. Collect before feeding again. The merchant sells feed for 2 Coin and eggs for 7 Coin, and buys carried eggs for 5 Coin. Eggs use the existing produce basket capacity and can be stored at the warehouse. Bread costs 5 Coin and grants +10% walking speed for 60 seconds; stew costs 9 Coin and grants +20% for 90 seconds. Meals are eaten at purchase, replace rather than stack bonuses, and do not change farming work speed. Three feed units are granted when migrating saves without poultry data. Buildings, inventory, counters, timers and progress remain local. The chicken entrance is permanently open; there is no breeding or meat production. Android rendering remains unverified.

## 18. Mixed vegetable farming

![Crop catalogue](images/crop-catalogue.svg)

Eight crop types now share the farm: wheat, tomato, cabbage, carrot, lettuce, corn, bell pepper and pumpkin. Buy a specific seed at Seed & Supply, walk to an empty field and choose a seed in the selector. Each plot has its own crop, growth timer and watering status. Watering reduces the timer by 15 seconds. Harvested units share basket capacity and can be stored or sold individually at Harvest Exchange. Vegetable models use instanced leaves, stems and fruit; wheat rendering and old wheat saves are preserved. The HUD shows total seeds and crops. Prices are per unit; each harvest consumes one seed. No recurring harvests or seasonal constraints in this release. All state remains local. Android rendering is not yet verified.

| Crop | Seed Coin | Sell Coin | Growth seconds | Yield |
|---|---:|---:|---:|---:|
| Wheat | 4 | 6 | 45 | 2 |
| Tomato | 6 | 5 | 60 | 3 |
| Cabbage | 5 | 8 | 55 | 2 |
| Carrot | 5 | 5 | 40 | 3 |
| Lettuce | 4 | 5 | 35 | 2 |
| Corn | 7 | 7 | 70 | 3 |
| Bell pepper | 6 | 7 | 60 | 2 |
| Pumpkin | 8 | 11 | 80 | 2 |

## 19. Illustrated market and seed satchel

![Illustrated market and seed satchel](images/crop-ui.svg)

The native Android select menu has been replaced with a styled in-game seed dialog. Each crop has original inline SVG artwork, seed count, growth time and yield. Unavailable seeds cannot be selected; the current selection is highlighted. The dialog pauses player movement, supports Escape and close, and returns to the existing planting interaction. The market has illustrated cards with price and held stock, a selected crop preview, growth/harvest/stock facts and the existing quantity and confirmation controls. Milk, eggs, feed and meals also receive distinct illustrations. No changes to crop economics, transactions or save schema. The figure is a schematic, not a screenshot. Mobile visual validation remains necessary.

## 20. Always-visible market checkout

The market catalogue and item details now scroll independently of the header and checkout footer. Quantity, total, and Buy/Sell remain in the footer. Growth facts are restricted to the seed shop. Each sale or purchase shows a receipt (or an actionable error) inside the panel. The first affordable or sellable item is selected on entry. No changes to inventory schema or prices. Regression coverage reproduces the reported 54 Coin, two wheat and two cabbage inventory and verifies the checkout markup and layout rules. Real Android viewport testing is still needed.

## Launcher branding

![Growhaven logo](../gno3d/assets/growhaven-logo.webp)

The illustrated brand is displayed on the launcher. The favicon uses a simplified sprout mark for small displays. Both play modes and the existing 3D save are unchanged.
