# Professions and facilities

| Profession | Outputs | Inputs |
| --- | --- | --- |
| Farmer | Crops, food ingredients, fiber | Seeds, tools, fertilizer |
| Rancher | Milk, eggs, honey, wax, manure and supported fertilizer products | Feed, water, care supplies |
| Chef | Meals and drinks | Farmer and Rancher goods, tools |
| Craftsman | Processed materials, tools and infrastructure | Wood, fiber, minerals, leather |

One-time starter claims exist in the earlier starter module; strict permanent primary-profession operation without a second business is the V015 candidate rule. Check [release status](technical/gno/current-status.md).

Farmer works at Starter Farm. One starter property title is distinct from the number of usable plots; capacity must be verified against the assembled release. Rancher has separate cattle, poultry and apiary care areas.

## Farmer — Starter Farm

Prepare seeds and tools, choose an available plot, plant, water and fertilize as supported, then harvest once ready. Check moisture, fertility and crop health. Store harvested goods or sell to players and eligible NPC traders. Wheat, corn, named vegetables, fiber and other crops follow current crop terms. One starter property entitlement must not be confused with the number of usable plots; verify the selected release's capacity.

## Rancher — Ranch Estate

Care for owned animals and colonies in the supported workspace.

| Area | Activity |
| --- | --- |
| Cattle | Feed, water, clean, treat and collect milk and manure |
| Poultry | Feed, water, clean, treat and collect eggs and manure |
| Apiary | Assign eligible colonies to hives, maintain care, collect honey and beeswax |
| Storage | Inspect supplies and available inventory capacity |

Animal health and nutrition affect production. Feed recipes, water availability and care costs depend on contract terms. The candidate starter includes one hen and one cow; additional animals and apiary equipment require their own eligibility and capacity.

## Chef — Culinary Estate

Each physical workstation opens its own panel. Recipes are filtered by the station being used; all production slots and ingredients still use the same contract-backed kitchen queue and shared inventory.

| Workstation | Activity |
| --- | --- |
| Prep Table | Prepare food that uses the prep station |
| Stove | Cook stove recipes in its assigned production slot |
| Oven | Bake oven recipes in its assigned production slot |
| Drinks Counter | Prepare drink recipes |
| Pantry | View and manage shared inventory |
| Café | Manage opening hours, menu prices, customer queue and orders |
| Sink / Water Well | Collect water for recipes |
| Dining | Eat prepared meals and view character needs |
| Garden Dining | Sitting and standing |
| Home | Recovery |

## Craftsman — Workshop Estate

| Location | Activity |
| --- | --- |
| Timber Yard | Gather wood |
| Outdoor Sawmill | Plank production |
| Iron Forge | Iron ingot production |
| Workshop | Tools, assembly, furniture |
| Material Warehouse | Shared inventory access |
| Craft Pickup | Finished goods collection |
| Home | Recovery |

Outdoor facilities depend on collision-safe placement. Costs, durations, capacity, inputs and outputs follow the contract; scenery does not create extra inventory or NFTs. Physical-wallet gameplay still requires verification.

Source: [layout](../app/world/profession-estates.mjs), [fixtures](../app/world/estate-landscape.mjs), [recipes](../app/chain/production-v012-catalog.mjs).
