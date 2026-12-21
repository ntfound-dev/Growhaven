# Production and economy catalog

This reference lists the Stellar Rules catalog extracted from the Rust definitions at revision `5b71c1c`. Item symbols are case-sensitive. These are base parameters; World applies authorization, tools, asset grades, needs, care, weather, capacity and cooldowns. A catalog entry is not authorization to produce or purchase it.

Use Rules.crop, Rules.recipe, Rules.equipment and Rules.quote for current terms. The public wallet exposes recipe_terms, equipment_recipe and npc_quote. Direct contract reads and the public adapter allowlist differ; see [API reference](api-reference.md).

## Crops

| Crop symbol | Seed symbol | Base duration (s) | Base output |
|---|---|---:|---:|
| `wheat` | `seed` | 45 | 2 |
| `corn` | `cornSeed` | 70 | 3 |
| `vegetables` | `vegetableSeed` | 55 | 2 |
| `tomato` | `tomatoSeed` | 60 | 3 |
| `cabbage` | `cabbageSeed` | 55 | 2 |
| `carrot` | `carrotSeed` | 40 | 3 |
| `lettuce` | `lettuceSeed` | 35 | 2 |
| `bellPepper` | `bellPepperSeed` | 60 | 2 |
| `pumpkin` | `pumpkinSeed` | 80 | 2 |
| `herbal` | `herbalSeed` | 120 | 3 |
| `coffee` | `coffeeSeed` | 180 | 3 |
| `grass` | `grassSeed` | 90 | 4 |
| `flower` | `flowerSeed` | 120 | 3 |
| `fiber` | `fiberSeed` | 140 | 3 |

Planting consumes a seed. Harvest requires a ready crop and available capacity. Base output is not guaranteed final yield. See [Farmer workflow](production.md#farmer).

## Recipes

The catalog comprises 24 Chef and 10 Craftsman entries. The tool column designates the timing tool; it is not necessarily mandatory to start a recipe. Empty tool means no designated tool. Normal collection credits one item; fence completion mints an NFT instead. Inputs are consumed at job start.

### Chef

| Output symbol | Base seconds | Tool | Required inputs |
|---|---:|---|---|
| `bread` | 45 | `oven` | 2 × `wheat` |
| `breakfast` | 60 | `oven` | 1 × `wheat` + 1 × `eggs` + 1 × `milk` |
| `soup` | 75 | `cookingPot` | 2 × `vegetables` + 1 × `milk` |
| `pancake` | 60 | `oven` | 1 × `wheat` + 1 × `eggs` + 1 × `milk` |
| `omelette` | 55 | `chefKnife` | 1 × `eggs` + 1 × `bellPepper` |
| `tomatoSoup` | 65 | `cookingPot` | 1 × `tomato` + 1 × `milk` |
| `cabbageRolls` | 65 | `cookingPot` | 1 × `cabbage` + 1 × `wheat` |
| `carrotSoup` | 65 | `cookingPot` | 1 × `carrot` + 1 × `milk` |
| `gardenSalad` | 45 | `chefKnife` | 1 × `lettuce` + 1 × `tomato` + 1 × `carrot` |
| `stuffedPepper` | 65 | `cookingPot` | 1 × `bellPepper` + 1 × `corn` |
| `pumpkinPie` | 80 | `oven` | 1 × `pumpkin` + 1 × `wheat` + 1 × `eggs` |
| `cornSoup` | 65 | `cookingPot` | 1 × `corn` + 1 × `milk` |
| `pizza` | 90 | `oven` | 1 × `wheat` + 1 × `tomato` + 1 × `bellPepper` + 1 × `milk` |
| `sandwich` | 45 | `chefKnife` | 1 × `bread` + 1 × `lettuce` + 1 × `eggs` |
| `mineralWater` | 20 | — | 1 × `water` |
| `freshMilk` | 20 | — | 1 × `milk` |
| `carrotJuice` | 35 | `blender` | 1 × `carrot` + 1 × `water` |
| `tomatoJuice` | 35 | `blender` | 1 × `tomato` + 1 × `water` |
| `vegetableSmoothie` | 45 | `blender` | 1 × `lettuce` + 1 × `carrot` + 1 × `tomato` |
| `pumpkinMilkshake` | 45 | `blender` | 1 × `pumpkin` + 1 × `milk` |
| `cornMilk` | 40 | `cookingPot` | 1 × `corn` + 1 × `milk` |
| `herbalTea` | 35 | `cookingPot` | 1 × `herbal` + 1 × `water` |
| `coffeeDrink` | 45 | `coffeeMachine` | 1 × `coffee` + 1 × `water` |
| `honeyDrink` | 35 | `blender` | 1 × `honey` + 1 × `water` |

### Craftsman

| Output symbol | Base seconds | Tool | Required inputs |
|---|---:|---|---|
| `parts` | 60 | `hammer` | 2 × `wood` |
| `fence` | 60 | `saw` | 2 × `wood` |
| `furniture` | 60 | `saw` | 3 × `wood` + 1 × `parts` |
| `plank` | 45 | `saw` | 2 × `wood` |
| `ironIngot` | 90 | `anvil` | 2 × `ironOre` + 1 × `wood` |
| `cloth` | 60 | `hammer` | 2 × `fiber` |
| `leatherStrap` | 45 | `hammer` | 1 × `leather` |
| `henTrough` | 90 | `hammer` | 2 × `plank` + 1 × `ironIngot` + 2 × `stone` |
| `cowTrough` | 90 | `hammer` | 2 × `plank` + 1 × `ironIngot` + 2 × `stone` |
| `cafeTable` | 75 | `saw` | 2 × `plank` + 1 × `cloth` + 1 × `parts` |

## Equipment recipes

Craftsman uses craft_equipment and finish_equipment to mint these tools. Maximum uses apply to crafted equipment, not the initial ten charges of starter tools.

| Equipment | Base seconds | Max uses | Required inputs |
|---|---:|---:|---|
| `hoe` | 60 | 50 | 1 × `plank` + 1 × `ironIngot` + 1 × `parts` |
| `sickle` | 60 | 50 | 1 × `plank` + 1 × `ironIngot` + 1 × `parts` |
| `wateringCan` | 75 | 50 | 1 × `ironIngot` + 1 × `leatherStrap` + 2 × `parts` |
| `sprayer` | 75 | 50 | 1 × `ironIngot` + 1 × `leatherStrap` + 2 × `parts` |
| `irrigationKit` | 90 | 24 | 2 × `plank` + 2 × `ironIngot` + 2 × `parts` |
| `manureShovel` | 60 | 50 | 1 × `plank` + 1 × `ironIngot` + 1 × `parts` |
| `milkBucket` | 60 | 50 | 1 × `ironIngot` + 1 × `leatherStrap` + 1 × `parts` |
| `eggBasket` | 60 | 50 | 1 × `plank` + 1 × `cloth` + 1 × `parts` |
| `beeSmoker` | 75 | 50 | 1 × `ironIngot` + 1 × `leatherStrap` + 2 × `parts` |
| `honeyExtractor` | 120 | 100 | 2 × `plank` + 3 × `ironIngot` + 4 × `parts` |
| `chefKnife` | 60 | 50 | 1 × `plank` + 1 × `ironIngot` + 1 × `parts` |
| `cookingPot` | 60 | 50 | 1 × `plank` + 1 × `ironIngot` + 1 × `parts` |
| `blender` | 90 | 50 | 1 × `plank` + 2 × `ironIngot` + 2 × `parts` |
| `oven` | 120 | 100 | 2 × `plank` + 3 × `ironIngot` + 4 × `parts` |
| `coffeeMachine` | 120 | 100 | 2 × `plank` + 3 × `ironIngot` + 4 × `parts` |

Hammer, saw and anvil are recognized Craftsman tools with maximum 50 uses but are not in this equipment crafting catalog. Do not infer a craft recipe from tool_role alone.

## NPC fallback prices

Prices are Coin per unit, not XLM or TGROW. A zero buy price means NPC will not sell to the player; zero sell price means NPC will not buy from the player. An absent item returns (0,0). Player trades can have different agreed prices. Café prices and NPC café caps are separate rules.

| Item | Player buys (Coin) | Player sells (Coin) |
|---|---:|---:|
| `seed` | 4 | — |
| `cornSeed` | 10 | — |
| `vegetableSeed` | 4 | — |
| `wheat` | 7 | 6 |
| `corn` | 8 | 7 |
| `vegetables` | 7 | 6 |
| `eggs` | 15 | 13 |
| `milk` | 18 | 16 |
| `fertilizer` | 5 | 3 |
| `bread` | — | 30 |
| `breakfast` | — | 52 |
| `soup` | — | 40 |
| `wood` | — | 1 |
| `parts` | — | 10 |
| `furniture` | — | 22 |
| `stone` | 3 | — |
| `ironOre` | 5 | — |
| `leather` | 6 | — |
| `sugarSyrup` | 3 | — |
| `animalMedicine` | 4 | — |
| `pesticide` | 3 | — |
| `cropMedicine` | 4 | — |
| `tomatoSeed` | 6 | — |
| `tomato` | 7 | 5 |
| `cabbageSeed` | 5 | — |
| `cabbage` | 10 | 8 |
| `carrotSeed` | 5 | — |
| `carrot` | 7 | 5 |
| `lettuceSeed` | 4 | — |
| `lettuce` | 7 | 5 |
| `bellPepperSeed` | 6 | — |
| `bellPepper` | 9 | 7 |
| `pumpkinSeed` | 8 | — |
| `pumpkin` | 13 | 11 |
| `herbalSeed` | 5 | — |
| `herbal` | — | — |
| `coffeeSeed` | 8 | — |
| `coffee` | — | — |
| `grassSeed` | 4 | — |
| `grass` | — | — |
| `flowerSeed` | 5 | — |
| `flower` | — | — |
| `fiberSeed` | 6 | — |
| `fiber` | — | — |

NPC transactions must match the current expected unit price. Daily limits, stock and capacity are explained in [economy](economy.md).

## Evidence

All 14 crop, 34 recipe, 15 equipment and 44 quote rows were extracted from [the pinned Rules source](https://github.com/ntfound-dev/Growhaven/blob/5b71c1ce8f4ddc7976421ffe1699defe0d3569ab/contracts/stellar/rules/src/lib.rs). Native coverage includes full_chef_catalog_matches_gno_base_recipes and immutable_rules_catalog_matches_world_consumers in [World tests](../../../contracts/stellar/world/src/test.rs). [Protocol 30 native CI](https://github.com/ntfound-dev/Growhaven/actions/runs/50719451008) passed. [Signed gameplay](testnet-verification.md) verifies selected production workflows, not a live receipt for every catalog entry.
