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
