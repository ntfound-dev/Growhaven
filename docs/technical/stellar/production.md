# Production and facilities

This guide describes the role-specific contract workflows. The player's warehouse, needs, tools, assets and timed jobs are on-chain state. Animations and facility panels help the player discover actions; they are not a source of goods or proof of ownership.

For every supported crop, recipe, equipment item and NPC quote, consult the [complete Rules catalog](catalog.md).

## General transaction pattern

Read the player and the current Rules catalog. Check profession, ownership, inventory and destination capacity. Submit one typed operation with user-approved fee and manual signature. Resolve its receipt before refreshing state. For a timed job, read its on-chain ready timestamp and collect only when ledger time reaches it. A local countdown must not create an item by itself.

The contract tracks energy, satiety, hydration and happiness. Work reduces needs; production may take longer if energy, satiety or hydration is below 20. Tools and productive asset grades can reduce timing or improve selected effects. Their charges and ownership are part of game state, not client-side bonuses. The exact catalog and role handlers determine whether an action succeeds.

## Farmer

The starter includes one field and the three farming tools. Read crop terms from Rules: seed symbol, base seconds and base output. Use crop_action(action, crop) for the primary field and field_action(slot, action, crop) for other fields. Supported actions are Plant, Water, Fertilize, Harvest, Spray, Treat and HarvestStraw.

Example: plant wheat, whose base catalog is one seed, 45 seconds and two wheat. Check the resulting crop state, water or apply permitted treatment, then harvest when ready. Watering requires water and is not repeatable for the same crop. Weather, soil and care can change the final outcome. refill_water sets field water to six. expand_land costs 60 Coin and mints a land NFT; listed or occupied assets constrain use.

Verified: [plant wheat](https://stellar.expert/explorer/testnet/tx/93a81190882edeb54ca0ec77471b2e6af48c2b056626dcbc9a9ecdcb32923c2e), [harvest](https://stellar.expert/explorer/testnet/tx/405406d9953af8b03fbd31460b192eb50849fd70aa901bae24569e2933a7c2dd).

## Rancher

The starter provides a hen and cow in slots 0 and 1. animal_action(slot, action, feed) supports Water, Feed, Collect, Manure, Clean and Treat. The handler uses the actual owned animal, feed stock, health and readiness. Read animal_nfts and animals together; a slot is not the token ID. Capacity rights support tiers 3, 6, 12 and 24; query ranch_capacity rather than guessing free slots.

Breeding uses owned compatible mother/father NFT IDs (not animal slots) and a timed job; locked animals cannot be moved arbitrarily. Bee colonies and hives are distinct owned assets; assign a colony to a hive before applicable production/care actions. BeeAction variants: Feed, Honey, Wax, Water, Supplement, Clean, Smoke, Treat, Queen. Splitting requires an eligible colony and hive. The signed gameplay test verifies basic hen care and collection, not every breeding or apiary path.

### Feed and compost

| Job | Inputs per batch | Output | Duration per batch |
|---|---|---|---|
| hay | 2 grass | 2 hay | 60 s |
| poultryFeed | 1 corn + 1 wheat | 2 poultryFeed | 90 s |
| cattleFeed | 2 hay + 1 corn | 2 cattleFeed | 120 s |
| compost | 1–6 total henManure/cowManure | Same number fertilizer | 60 s total |

Start_feed accepts 1–3 batches. One feed job and one compost job may exist at a time. Inputs are consumed when the job starts; collection requires ready ledger time and enough warehouse capacity. The output is credited and job removed atomically. Use collect_feed or collect_compost, not an ordinary recipe slot.

Verified: [water hen](https://stellar.expert/explorer/testnet/tx/3bb96c950b4d083787766df1cd9cace90fac87314bf12da410eb7bc7dd95151f), [feed hen](https://stellar.expert/explorer/testnet/tx/5d7d1e93b3014a38c944e256bd260a9f2f5275aa54380df45503a01357582628), [collect eggs](https://stellar.expert/explorer/testnet/tx/355480c7795547fd2b9d7f0668a81aeb99943775585736dbae775446161a3669).

## Chef and Craftsman recipe jobs

Both use start_job(slot, output_item), then collect_job(slot). The slot must be usable and empty. Recipe inputs are debited at start. The base time increases by ten seconds for low needs; a usable tool can subtract five seconds (minimum ten), and an expansion asset grade can reduce time within the floor. The job stores item and ready timestamp. See [Job and Player structures](storage.md). Collection credits one additional output unit, removes the job and records production. For example, a Craftsman starts with two parts in starter inventory; collecting one new part results in three total, not a three-part recipe yield. An occupied slot, wrong role, missing inputs, premature collection or insufficient capacity fails without granting output. Fence jobs require finish_fence instead.

Chef recipes include bread (two wheat, oven, 45 seconds base), breakfast and soup. Craftsman recipes and equipment use the current Rules catalog; craft_equipment and finish_equipment are separate from commodity recipes and return asset IDs on completion.

Verified: [Chef start bread](https://stellar.expert/explorer/testnet/tx/9821b211ce3ee22ab877e9bb0c6a5aed311bb224921bf900fca72315a5702bd5), [collect bread](https://stellar.expert/explorer/testnet/tx/419030d6cbcd6200006a9134944c282d582487a517c5adfe38ae730c5779b7c4), [Craftsman start parts](https://stellar.expert/explorer/testnet/tx/a12982e5dff45cefbc560b5ab0cbd032018fc49b16864aa979a8fb63687fe998), [collect parts](https://stellar.expert/explorer/testnet/tx/f9dc44e8fdebd5cc792f4314a18eee7637d8e334778c88e620fa240f93cc0aa9).

### Café operation

A Chef must open the café, list a recipe item at a nonzero menu price (at most 100 Coin), and hold finished stock. Other players can buy or dine at the matching quote. NPC tickets are not autonomous income: queue, wait for the ready timestamp, then serve with a matching price and item in stock.

A ticket is ready after 15 seconds and expires after 600 seconds if unserved. Arrival cooldown is 30 seconds, serving cooldown 120 seconds. Limits: six NPC servings and 60 café NPC Coin per Chef per UTC day, shared 240 NPC Coin earnings cap, item-specific NPC price cap, and global café budget max(240, farm_count × 60). Serving consumes one item and issues Coin, updates reputation and revenue and marks the ticket served. An already served or expired ticket cannot pay twice. These are source rules, not new live café test results.

### Workshop and capacity

Warehouse upgrades cost 40 Coin and add 24 units up to 240. Chef/Craftsman facility expansions cost 50 Coin, create a property NFT and add a slot up to six. Listing a capacity asset can reduce usable space. Repair services quote maker, token ID, price, nonce, current uses and maximum uses; a buyer submits matching quote data. This protects against silently paying for a changed asset or price.

## Recovery and player needs

All four professions use recover(action). Rest and Sleep share next_rest; Drink uses next_drink. A recovery at full energy/hydration returns without increasing that stat or setting a fresh cooldown. Otherwise a premature repeat fails Cooldown. All restored stats are capped at 100.

| Action | State change | Requirements / cooldown |
|---|---|---|
| Rest | Energy +15 | 15 seconds on shared rest timer |
| Sleep | Energy +60 | 60 seconds on shared rest timer |
| Drink | Hydration +35 | 20 seconds on drink timer |
| EmergencyMeal | Satiety set to 15 | Satiety below 15, 60-second meal timer |
| Bread | Satiety +30 | Consume one bread, satiety below 100 |
| Egg | Satiety +30 | Consume one eggs, satiety below 100 |
| Milk | Hydration +40, satiety +10 | Consume one milk, at least one stat below 100 |

These are the exact source-defined Recovery variants; eat_meal handles the separate meal catalog. A manual recovery is authorized like any other gameplay action. The isolated smart-account lab allows only Rest, Sleep and Drink. See [session authorization](session-authorization.md) for proof and restrictions. The public Auto-sign feature remains disabled.

## Developer references

- [World production](../../../contracts/stellar/world/src/production.rs)
- [Rules catalog](../../../contracts/stellar/rules/src/lib.rs)
- [Ranch](../../../contracts/stellar/world/src/ranch.rs), [apiary](../../../contracts/stellar/world/src/apiary.rs), [processing](../../../contracts/stellar/world/src/processing.rs)
- [Café](../../../contracts/stellar/world/src/cafe.rs), [equipment](../../../contracts/stellar/world/src/equipment.rs), [estate](../../../contracts/stellar/world/src/estate.rs)
- [API reference](api-reference.md), [economy](economy.md), [signed Testnet evidence](testnet-verification.md)

The 26-receipt proof verifies four basic production paths and trade, not all advanced facilities. For extensions, test invalid role, ownership, locked assets, premature collection, input/output conservation and rollback. Do not present a source-defined action as independently live-tested unless a matching receipt exists.
