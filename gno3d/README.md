# Growhaven 3D — Valley (local vertical slice)

Growhaven is a genuine WebGL 3D scene: movable third-person farmer, rotating camera, procedural village and six crop fields, market stall, plant/water/harvest/sell/buy loop, keyboard and touch input, and local save. The mobile HUD uses a 360-degree analog joystick with dead zone and proportional speed. Drag the world to orbit the camera, or use the rotate/zoom buttons. Movement, facing, animation and camera follow use frame-rate-independent smoothing. Existing browser save data is preserved.

## Run
From the root, run `npm run dev` and visit `http://localhost:4173/` or `http://localhost:4173/gno3d/`. If the existing server does not support directory indexes, use `/gno3d/index.html` instead. Internet access is needed to load the pinned Three.js 0.170.0 ESM from jsDelivr. Run `node --test tests/growhaven3d.test.mjs` for the local farming logic tests.

## Status
Local play only; all Coin and crop balances are simulated. The Onyx realm is live and the separate network transaction panel is configured. Live browser wallet and player transaction testing is pending; the 3D world is still local-only. This is not a qualifying Gnome Tavern submission yet. No real financial value. Procedural geometry, not final game art. One furnished farmhouse and one warehouse now have continuous indoor/outdoor movement, animated doors, wall/furniture/fence collision and automatic roof/wall cutaway. Open the door using Interact, then walk through with the joystick. Close it after stepping clear; open it again to leave. Door state is local to the session. The collision model is planar, not a full physics engine. Multiplayer, player-to-player market, Adena and Gno realm sync remain future milestones. The verified Gno realm under `gno3d/realm` is a separate six-plot wheat implementation; never treat the browser save as a chain balance.

## Gno milestone
Verify Gno toolchain, namespace and chain ID using https://docs.gno.land/builders/getting-started/ and https://docs.gno.land/resources/gnoland-networks/. Compile and test realm, deploy to testnet with a funded signer, confirm transactions, integrate Adena and authoritative queries, then record a working demo. Do not publish a deployment claim before verification.

## Layout and collision
Road and fence geometry shares a tested layout. Farm and cottage access paths remain open. Room boundaries use a larger player radius plus an independent doorway crossing guard. Cutaway walls retain a visible low solid boundary; only the open doorway permits entry or exit.

## Farming & building update
Plant, Water and Harvest now lock movement during a short character work animation, with seed/water/harvest particles and tool props. The local ledger changes only when work completes. Crop beds use textured soil, raised furrows, wet soil and staged instanced plants. Build > Fence: walk near an existing segment to Remove, or an empty slot to Rebuild (free; cannot rebuild on the player). Build > Land: approach the outlined next field and Add field for 60 Coin. Six initial plots can expand to twelve; old saves migrate automatically. Fence editing is restricted to preplanned segments to preserve road access; it is not free-form placement. These features are local-only; the Gno realm is unchanged.

## Row-by-row field work
The farm entrance now meets the aisle between beds. Plant, Water and Harvest first walk to the nearest starting lane and then travel both crop aisles with work animation. An obstructed route is rejected rather than teleporting. The back basket displays wheat from the local inventory, including visual filling during harvest, and empties after sale. Existing field IDs and inventory are retained; front fence slots have been redistributed to fit the new entrance.

## Warehouse and documentation
The former guest cottage is now a warehouse. Store or retrieve seeds and wheat at the interior counter; the basket auto-equips when carrying wheat and can be manually equipped or removed when empty. See [the illustrated gameplay guide](../docs/growhaven-3d.md) for all 3D updates and limitations.

## Pasture update
Cut tall grass, feed two cows at the cattle trough, and chop designated regrowing trees. Local inventory persists; see the illustrated guide for scope and timing. Interaction markers are smaller; unowned fields no longer show Plant.

## Valley perimeter
The playable area now extends to ±25, bounded by visible timber rails, with cuttable resources near the edge and decorative woodland outside. See the illustrated perimeter guide.

## Pond & irrigation
Refill the watering can at the pond's east bank (six charges). Each successful watering uses one. Water state is saved locally; fish are decorative. See the illustrated guide.

## Separate shops
Seed & Supply sells seeds; Harvest Exchange buys carried wheat. Both have individual counters and quantity panels. Prices remain 4 Coin per seed and 6 Coin per wheat. All transactions remain local.

## Cattle stalls
Individual tethered cows, independent feeding troughs and an automatic safety-closing double gate. See the illustrated guide.

## Dairy
Feed, wait, milk from the central aisle, then store or sell milk. Tethers can be removed at the individual feed points; cows remain within their stalls.

## Tool Shed
Buy persistent equipment at a third roadside shop. The seven upgrades change sowing speed, gathering time, dairy access and carrying capacities. Legacy saves retain access and inventory. See the illustrated guide.

## Connected roads
The farm path ends at its gate, the pond has a dry approach, and every road connects to the main network with one seamless road mesh. See the illustrated guide.

## Poultry village
Feed three hens, collect and store eggs, buy or sell at Egg & Poultry, and purchase short walking-speed boosts at The Farm Kitchen. The new district connects to the existing roads.

## Mixed crops
Eight crops, individual seed selection, distinct 3D growth, watering, harvesting, warehouse storage and market sales. See the illustrated crop catalogue.

The main menu is `index.html` (launcher); `play.html` loads the same 3D game through `play-entry.mjs`. Onyx uses an account revalidation gate before scene startup. Local mode retains the original save.
