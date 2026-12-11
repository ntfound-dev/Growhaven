# Professions and facilities

| Profession | Outputs | Inputs |
| --- | --- | --- |
| Farmer | Crops, food ingredients, fiber | Seeds, tools, fertilizer |
| Rancher | Milk, eggs, honey, wax, fertilizer | Feed, water, care supplies |
| Chef | Meals and drinks | Farmer and Rancher goods, tools |
| Craftsman | Processed materials, tools and infrastructure | Wood, fiber, minerals, leather |

Permanent profession selection and one-time starter claims are V015 candidate rules. Check [release status](teknis/current-status.md).

Farmer works at Starter Farm. The one-land-NFT-per-plot policy must be distinguished from earlier native slot limits. Rancher has separate cattle, poultry and apiary care areas.

## Chef — Culinary Estate

| Location | Activity |
| --- | --- |
| Kitchen | Meal recipes and collection |
| Café | Dining, drinks and customer service |
| Drinks Pavilion | Drink recipes |
| Water Well | GatherKitchenWater |
| Outdoor Pantry | Shared inventory access |
| Garden Dining | Sitting and standing |
| Home | Recovery |

## Craftsman — Workshop Estate

| Location | Activity |
| --- | --- |
| Timber Yard | GatherWood |
| Outdoor Sawmill | Plank production |
| Iron Forge | Iron ingot production |
| Workshop | Tools, assembly, furniture |
| Material Warehouse | Shared inventory access |
| Craft Pickup | Finished goods collection |
| Home | Recovery |

Outdoor facilities depend on collision-safe placement. Costs, durations, capacity, inputs and outputs follow the contract; scenery does not create extra inventory or NFTs. Physical-wallet gameplay still requires verification.

Source: [layout](../app/world/profession-estates.mjs), [fixtures](../app/world/estate-landscape.mjs), [recipes](../app/chain/production-v012-catalog.mjs).
