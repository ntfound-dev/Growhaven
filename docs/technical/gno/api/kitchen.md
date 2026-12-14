# Kitchen ingredients, recipes and equipment

The kitchen module adds 21 prepared products and one raw water stock key; together with breakfast, bread and soup there are 24 Cafe menu items. All stock and jobs use the canonical farm ledger. Recipe water is distinct from personal hydration, irrigation and livestock trough water. Base equipment is usable without paid NFTs. In base source, eligible typed Chef equipment consumes one charge and shortens its applicable job by five seconds (minimum ten); V013 adds equipment activation and V016 adds traits and estate duration adjustments. Do not hardcode these as deployed terms.

Source: [`world/v01-kitchen.gno`](../../../../contracts/gno/world/v01-kitchen.gno). Reviewed against [source commit 061b637](https://github.com/ntfound-dev/Growhaven/tree/061b637ecfb6a26292ebeaf0d79c2d8a7bc5d05a). All exports of this source module are described. `cur realm` is runtime-provided. Shared guard and lower-level errors may propagate. Native tests and assembled ABI verification were not performed in this documentation pass.

[Release status](../current-status.md) · [Invariants](../invariants.md) · [Economy builder](../../../../tools/release/prepare/prepare-economy-release.py) · [Unified builder](../../../../tools/release/prepare/prepare-unified-economy-release.py)

## Function index

- [GatherKitchenWater](#gatherkitchenwater)
- [KitchenRecipeTerms](#kitchenrecipeterms)
- [KitchenCatalog](#kitchencatalog)
- [KitchenInventory](#kitcheninventory)
- [ChefEquipmentTerms](#chefequipmentterms)

## GatherKitchenWater

```go
func GatherKitchenWater(cur realm)
```

**Access:** Farm caller.

**Parameters and requirements:** Existing farm, current time >= nextKitchenWater, warehouse capacity for one.

**Result and state effects:** Add one water and set next gather time to now +60 seconds. No Coin issuance, no automatic accumulation.

**Failure and integration notes:** water unavailable; shared farm/caller guard.

## KitchenRecipeTerms

```go
func KitchenRecipeTerms(item string) string
```

**Access:** Read.

**Parameters and requirements:** item: exact prepared product key

**Result and state effects:** v2|item|Chef|true|base seconds|ingredient,qty pairs separated by semicolon|output quantity (1)|satiety,hydration,energy,happiness.

**Failure and integration notes:** invalid for unsupported item, including raw water and legacy breakfast/bread/soup. Use RecipeTerms for those.

## KitchenCatalog

```go
func KitchenCatalog() string
```

**Access:** Read.

**Parameters and requirements:** None

**Result and state effects:** v1 followed by item,0,0,true for each of 22 kitchen stock keys.

**Failure and integration notes:** Zero placeholders are not free purchase or sale quotes.

## KitchenInventory

```go
func KitchenInventory(owner address) string
```

**Access:** Read.

**Parameters and requirements:** owner

**Result and state effects:** v1|nextKitchenWater Unix timestamp|item,quantity per stock key.

**Failure and integration notes:** unclaimed for absent farm. Prepared inventory is not a separate Cafe stock.

## ChefEquipmentTerms

```go
func ChefEquipmentTerms(item string)string
```

**Access:** Read.

**Parameters and requirements:** item

**Result and state effects:** v1|item|applicable tool kind (may be empty)|5.

**Failure and integration notes:** invalid if not a Cafe menu item. Value 5 is base duration reduction, not a promise of actual benefit. See [equipment](equipment.md).

## Base recipe catalog

Each input listed is one unit unless specified. Each completed recipe gives one output. Needs effects are satiety/hydration/energy/happiness, not financial rewards. Base duration does not include work, equipment or estate modifiers.

| Item | Inputs | Seconds | Needs effects | Optional tool |
|---|---|---:|---|---|
| breakfast | wheat, eggs, milk | 60 | 35/15/0/0 | oven |
| bread | wheat ×2 | 45 | 30/0/0/0 | oven |
| soup | vegetables ×2, milk | 75 | 40/30/0/0 | cookingPot |
| pancake | wheat, eggs, milk | 60 | 35/5/10/3 | oven |
| omelette | eggs, bellPepper | 55 | 30/0/8/2 | chefKnife |
| tomatoSoup | tomato, milk | 65 | 30/25/5/2 | cookingPot |
| cabbageRolls | cabbage, wheat | 65 | 35/0/8/2 | cookingPot |
| carrotSoup | carrot, milk | 65 | 30/25/5/2 | cookingPot |
| gardenSalad | lettuce, tomato, carrot | 45 | 30/10/5/2 | chefKnife |
| stuffedPepper | bellPepper, corn | 65 | 35/0/8/2 | cookingPot |
| pumpkinPie | pumpkin, wheat, eggs | 80 | 40/0/12/4 | oven |
| cornSoup | corn, milk | 65 | 30/25/5/2 | cookingPot |
| pizza | wheat, tomato, bellPepper, milk | 90 | 45/0/12/4 | oven |
| sandwich | bread, lettuce, eggs | 45 | 40/0/10/2 | chefKnife |
| mineralWater | water | 20 | 0/35/0/0 | — |
| freshMilk | milk | 20 | 10/35/5/1 | — |
| carrotJuice | carrot, water | 35 | 5/35/5/2 | blender |
| tomatoJuice | tomato, water | 35 | 5/35/5/2 | blender |
| vegetableSmoothie | lettuce, carrot, tomato | 45 | 15/30/8/2 | blender |
| pumpkinMilkshake | pumpkin, milk | 45 | 15/30/10/3 | blender |
| cornMilk | corn, milk | 40 | 15/30/8/2 | cookingPot |
| herbalTea | herbal, water | 35 | 0/35/5/5 | cookingPot |
| coffeeDrink | coffee, water | 45 | 0/20/20/3 | coffeeMachine |
| honeyDrink | honey, water | 35 | 8/35/10/5 | blender |

Legacy rows cross-checked against [production.gno](../../../../contracts/gno/world/production.gno) and the local meal-needs helper; typed rows extracted from kitchenRecipeFor. Use RecipeTerms and ChefEquipmentTerms for current assembly. See [production](chef-production.md) and [job settlement](chef-jobs.md).
