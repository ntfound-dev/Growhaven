# Growhaven V0.1 — World Full source extension

Status: development source only; no deployment or state migration. Existing package path and live GROW token are unchanged.

## Foundation
- Primary profession is locked after selection. The legacy ChangeProfession entry rejects all requests; existing secondary-business lifecycle is separate.
- EstateState projects each profession's license and usable capacity from existing property/facility and warehouse records. This is not a new land NFT or a new owner ledger. Private estate construction and individual expansion rights still need implementation.
- CharacterNeeds exposes energy, hunger (100 minus existing satiety), hydration and happiness from canonical player state. Existing Recover, EatFood, EatMeal and Leisure remain the recovery routes.
- Wheat fertilizer consumes one existing fertilizer per growing plot, once, increases yield from two to three, and resets on harvest. Single and bounded batch commands share validation; harvest preflight uses actual yield.
- NPC purchase/sale quota already limits 12 units per UTC day across commodities; player orders and barter are separate. Trade location is enforced by the game client, not a trusted blockchain position.
- New gameplay calls will need explicit Adena session action allowlisting, exact new realm scope and regression tests. No unlimited authorization or client-trusted rewards.

## Remaining work
Rancher nutrition, health, sanitation, compost, colony NFT and honey; Farmer weather/pests, land and crop expansion; Chef full recipes and café orders; Craftsman specific equipment, installations and repair orders; private estate construction; SDK and UI integration; migration and release audit. Keep the existing source of ownership, inventory, accounting and production, avoiding duplicate claims.

## Kitchen source extension
18 additional recipes (11 foods and 7 drinks) share Chef production slots, bounded batches, warehouse, player orders/barter and character needs. Three legacy recipes remain; honey milk, herbal tea and coffee require upstream commodity production. New goods use a separate additive KitchenCatalog and KitchenInventory read ABI; RecipeTerms emits v2 for new recipes. NPC pricing remains disabled for new products until balancing. Durations, portions, recovery and 60-second water gathering are provisional. Kitchen equipment gating and café orders still pending. The primary profession switch UI is removed; the previous deployed immutable realm is unchanged.

## Farmer source extension
- Maximum wheat plot rights expanded from 12 to 24 (six initial; one additional plot per GH_PROPERTY expansion), 60 Coin price unchanged. Commercial named crop capacity remains six; its existing GH_PROPERTY facility rights are independent. 24 is a provisional design cap pending map audit and balancing. Existing frontend still targets the old live realm, so it needs a later 24-slot adapter and scene update.
- Added deterministic 15-minute sunny/rain/drought/heavy-rain gameplay cycle, bounded moisture/pest/disease calculations, soil fertility, pesticide and crop medicine, fence mitigation and shared yield validation for single/batch harvest. Legacy short jobs have a 120-second care grace period. No real weather oracle or randomness claim.
- Additional crops herbal, coffee, grass, flowers and fiber use canonical crop slots and stock. Optional wheat-with-straw settles the same job once. Inputs/outputs use the same warehouse and player market; NPC sells for new outputs remain disabled until balancing. Seed and treatment purchase prices provisional. No new NFT collection.
- Existing NPC cap is 12 units per UTC day; unchanged. Existing GROW, Coin and player needs authorities unchanged. No deployment or migration. New release approval required; historical World Full approval deliberately rejects V0.1 sources. Auto-sign action schema and new realm integration remain pending.

## Farmer economy and organic fertilizer
- Primary Farmer NPC sale quota is 24 units per UTC day, other primary professions and unselected players remain at 12, NPC purchase quota remains 12. Player-to-player orders/barter do not use NPC quota. Provisional pending balancing.
- Fertilizer NPC buy/sell disabled; existing stock remains spendable and tradable. Hen output accrues one raw manure; cow output accrues two; compatibility mixed animal jobs accrue one each, without direct fertilizer. Buffers cap at 24 per kind. CollectManure transfers bounded quantities to warehouse, StartCompost consumes raw manure, CollectCompost produces the same fertilizer key after 60 seconds. One batch at a time, max six, 1:1 provisional yield. Basic NFT owners can compost without changing primary profession; licensed Ranchers also qualify. Manure currently accrues with product settlement; independent timed manure production is a later Rancher refinement. New APIs require future frontend/auto-sign integration. No deployment.

## Farmer/Rancher boundary
Only primary Rancher accrues raw manure from NFT-backed hen and cow production, collects raw manure and starts/settles compost. Farmer (including a secondary Rancher license or livestock NFT ownership) cannot process it and only receives or trades finished fertilizer and applies it. Legacy generic animal jobs preserve eggs/milk but no longer produce manure or fertilizer. Non-Rancher legacy NFT output does not fill manure buffers. Signed local smoke now uses a dedicated Rancher and the player market. No deployment.

## Unified Farmer land
Every owned land plot (up to 24) now supports wheat, corn, vegetables and all named crops under the primary Farmer profession. PlantLandCrop / PlantLandCropBatch consume the actual seed, reuse the existing plot and GH_PROPERTY bounds, and share watering, fertilizer, treatment, weather, harvest and warehouse capacity. Existing Harvest / HarvestBatch settle the stored crop identity rather than blindly minting wheat. LandCropState adds a typed read for the future frontend. Legacy six commercial facility slots remain separate for compatibility; final migration and visual layout must reconcile both. Straw recovery is wheat-only. No deployment.

## Farmer equipment and session ABI candidate
- Corrected typed harvest pointer mismatch. Craftsman can produce `irrigationKit` (4 wood + 2 parts, 90 seconds); it uses canonical stock, market and recipe slots. Primary Farmer installs a purchased kit for 24 watering uses. Each use still spends one watering-can charge, reduces the growth deadline by 20 seconds instead of 15 and records an extra 10 moisture for that crop. A depleted kit falls back to ordinary watering; replacement requires another crafted kit. Standard kit is non-NFT. Existing unique tool durability remains unchanged; paid repair orders and specialized advanced tools are deferred to Craftsman. All values provisional.
- Added an isolated unsigned Farmer V0.1 action builder and tests for 24 slots, bounded masks, treatments, recovery and explicit new namespace; rejects old live realms, financial and NFT actions. Not wired to live Adena grants or production UI. New realm activation, actual wallet signing and gas proof remain release gates. Pollination deferred by design. No deployment.
