# Workshop materials, installations and services

The Workshop shares canonical stock, jobs, escrow and NFT ledgers. Wood is gathered; stone, ironOre and leather are limited NPC imports in base source; fiber is Farmer output. V012 adds Craftsman starter property guards, hammer/saw/anvil recipes and repair eligibility restrictions. V013 adds accounting hooks and fence NFT settlement; V016 adds estate/trait effects, daily repair evidence and private GROW delivery callbacks. Installation goods are fungible stock, not additional land titles. Quotes and base costs must be rechecked for the selected release.

Source: [`world/v01-workshop.gno`](../../../../contracts/gno/world/v01-workshop.gno). Reviewed against [source commit 0a53cf1](https://github.com/ntfound-dev/Growhaven/tree/0a53cf14fbeb78789c151040120d017a3fc7bb28). All exports in this source module are covered. `cur realm` is runtime-provided. Shared guard and lower-level errors may propagate. This is not an assembled or live ABI; native tests were not run in this documentation pass.

[Release status](../current-status.md) · [Invariants](../invariants.md) · [V012 builder](../../../../tools/release/prepare/prepare-v012-release.py) · [V013 builder](../../../../tools/release/prepare/prepare-v013-release.py) · [Unified builder](../../../../tools/release/prepare/prepare-unified-economy-release.py)

## Function index

- [WorkshopRecipeTerms](#workshoprecipeterms)
- [WorkshopInventory](#workshopinventory)
- [WorkshopCatalog](#workshopcatalog)
- [WorkshopEstateState](#workshopestatestate)
- [InstallWorkshopItem](#installworkshopitem)
- [RemoveWorkshopItem](#removeworkshopitem)
- [WorkshopInstallationState](#workshopinstallationstate)
- [SetWorkshopRepairPrice](#setworkshoprepairprice)
- [BuyWorkshopRepair](#buyworkshoprepair)
- [WorkshopRepairQuote](#workshoprepairquote)
- [CreateWorkshopOrder](#createworkshoporder)
- [WorkshopOrder](#workshoporder)
- [GrowRepairEligible](#growrepaireligible)
- [GrowRepairSnapshot](#growrepairsnapshot)
- [MarketRepairTool](#marketrepairtool)

## WorkshopRecipeTerms

```go
func WorkshopRecipeTerms(item string)string
```

**Access:** Read.

**Parameters and requirements:** item

**Result and state effects:** v2|item|Craftsman|true|seconds|ingredient,quantity pairs separated by semicolon|1.

**Failure and integration notes:** invalid for unknown workshop-specific recipe. Use RecipeTerms for legacy recipes.

## WorkshopInventory

```go
func WorkshopInventory(owner address)string
```

**Access:** Read.

**Parameters and requirements:** owner

**Result and state effects:** v1|wood,n|parts,n|fiber,n then 10 workshop stock keys and quantities.

**Failure and integration notes:** unclaimed; not NFT portfolio or escrow.

## WorkshopCatalog

```go
func WorkshopCatalog()string
```

**Access:** Read.

**Parameters and requirements:** None

**Result and state effects:** v1|item,NPC buy price,0,true per workshop stock key.

**Failure and integration notes:** Zero sell placeholder is not a guarantee of tradability; query current NPC and market terms.

## WorkshopEstateState

```go
func WorkshopEstateState(owner address)string
```

**Access:** Read.

**Parameters and requirements:** owner

**Result and state effects:** v1|land capacity|Craftsman slots|warehouse capacity|inventory used.

**Failure and integration notes:** unclaimed or not-craftsman.

## InstallWorkshopItem

```go
func InstallWorkshopItem(cur realm,item string)
```

**Access:** Farm caller.

**Parameters and requirements:** Recognized henTrough/cowTrough for primary Rancher or cafeTable for primary Chef; corresponding fixed installation not already present; one item in available stock.

**Result and state effects:** Consume one stock item and set installed bit. Base trough +6 water; cafeTable +2 seats capped at 12.

**Failure and integration notes:** invalid installation; installation unavailable; installation item unavailable.

## RemoveWorkshopItem

```go
func RemoveWorkshopItem(cur realm,item string)
```

**Access:** Farm caller.

**Parameters and requirements:** Matching profession and existing installation; room for one item; trough water <= base cap; extra Cafe seats not occupied.

**Result and state effects:** Clear installation bit and return one item to stock. No new mint.

**Failure and integration notes:** invalid installation; installation unavailable; warehouse full; drain excess trough water first; extra cafe seats occupied.

## WorkshopInstallationState

```go
func WorkshopInstallationState(owner address)string
```

**Access:** Read.

**Parameters and requirements:** owner

**Result and state effects:** v1|hen installed,capacity|cow installed,capacity|cafe installed,capacity.

**Failure and integration notes:** unclaimed. Read effective capacity, not nominal constants.

## SetWorkshopRepairPrice

```go
func SetWorkshopRepairPrice(cur realm,price int)
```

**Access:** Primary Craftsman.

**Parameters and requirements:** Integer price 0–100 Coin in base source.

**Result and state effects:** Set current price; zero disables paid quote.

**Failure and integration notes:** invalid repair price.

## BuyWorkshopRepair

```go
func BuyWorkshopRepair(cur realm,maker address,tid string,price,nonce,uses int)
```

**Access:** Tool owner.

**Parameters and requirements:** Distinct maker with primary Craftsman and assembled starter title; actual tool ownership; exact current positive price, repair nonce and remaining uses; not listed, repairable; buyer Coin, seller balance headroom, maker parts >=1.

**Result and state effects:** Consume maker part, transfer Coin to maker, restore up to 10 charges (cap at max), increment repair nonce and account for trade. V016 qualifying repair may record daily cooperation evidence. No ownership transfer or mint.

**Failure and integration notes:** repair participants unavailable; repair quote unavailable; repair balance or parts unavailable; shared title/parser guards.

## WorkshopRepairQuote

```go
func WorkshopRepairQuote(maker address,tid string)string
```

**Access:** Read.

**Parameters and requirements:** maker, tid (token ID string)

**Result and state effects:** v1|maker|tid|price|repairNonce|remaining uses|max charges.

**Failure and integration notes:** unavailable if invalid maker, disabled price, insufficient parts, absent/listed/full tool, exhausted nonce, or maker owns tool; parser errors may propagate. Quote is not reserved.

## CreateWorkshopOrder

```go
func CreateWorkshopOrder(cur realm,item string,quantity,reward int,ttl int64)int
```

**Access:** Buyer.

**Parameters and requirements:** Tradeable item with Craftsman recipe, quantity <= business batch limit; canonical order guards validate positive quantity/reward, TTL, funds, capacity.

**Result and state effects:** Create order through common market escrow and set workshop flag; return order ID. Professional NFT trades use NFT marketplace.

**Failure and integration notes:** invalid custom workshop order; canonical order errors.

## WorkshopOrder

```go
func WorkshopOrder(id int)string
```

**Access:** Read.

**Parameters and requirements:** id

**Result and state effects:** Canonical Order(id) representation for flagged workshop order.

**Failure and integration notes:** missing for absent or unflagged order.

## GrowRepairEligible

```go
func GrowRepairEligible(owner address)bool
```

**Access:** Read.

**Parameters and requirements:** owner

**Result and state effects:** True for existing primary Craftsman; V012 builder also requires starter property.

**Failure and integration notes:** Does not establish parts availability or active GROW service quote.

## GrowRepairSnapshot

```go
func GrowRepairSnapshot(owner address,id int)string
```

**Access:** Read.

**Parameters and requirements:** owner, id

**Result and state effects:** kind,uses,repairNonce (unversioned comma-separated snapshot).

**Failure and integration notes:** unavailable for invalid ID, missing/wrong owner, listed/full or invalid durability, exhausted nonce.

## MarketRepairTool

```go
func MarketRepairTool(cur realm,buyer,maker address,id int,snapshot string)
```

**Access:** Pre-unification authorized settlement realm; private callback in V016.

**Parameters and requirements:** Exact configured World/Market paths, distinct buyer/maker, buyer farm, maker eligibility, exact current non-unavailable repair snapshot, maker parts >=1.

**Result and state effects:** Consume part, restore up to 10 charges, increment repair nonce. GROW payment handled by settlement caller; V016 records qualifying daily repair evidence.

**Failure and integration notes:** unauthorized GROW market; GROW repair quote unavailable; GROW repair parts unavailable. Not a direct player call. See [GROW services](grow-services.md).

## Recipe catalog

One output per completed job. Durations are base seconds before tool, needs or estate adjustment. The base source contains 22 workshop recipes; the V012 builder adds three typed tools. Four legacy Craftsman recipes use RecipeTerms. Output settlement differs by release and NFT type.

| Item | Inputs | Base seconds | Settlement |
|---|---|---:|---|
| plank | wood ×2 | 45 | FinishCraft |
| ironIngot | ironOre ×2, wood ×1 | 90 | FinishCraft |
| cloth | fiber ×2 | 60 | FinishCraft |
| leatherStrap | leather ×1 | 45 | FinishCraft |
| henTrough | plank ×2, ironIngot ×1, stone ×2 | 90 | FinishCraft |
| cowTrough | plank ×2, ironIngot ×1, stone ×2 | 90 | FinishCraft |
| cafeTable | plank ×2, cloth ×1, parts ×1 | 75 | FinishCraft |
| hoe | plank ×1, ironIngot ×1, parts ×1 | 60 | FinishFarmTool |
| sickle | plank ×1, ironIngot ×1, parts ×1 | 60 | FinishFarmTool |
| wateringCan | ironIngot ×1, leatherStrap ×1, parts ×2 | 75 | FinishFarmTool |
| sprayer | ironIngot ×1, leatherStrap ×1, parts ×2 | 75 | FinishFarmTool |
| irrigationKit | plank ×2, ironIngot ×2, parts ×2 | 90 | FinishFarmTool |
| manureShovel | plank ×1, ironIngot ×1, parts ×1 | 60 | FinishFarmTool |
| milkBucket | ironIngot ×1, leatherStrap ×1, parts ×1 | 60 | FinishFarmTool |
| eggBasket | plank ×1, cloth ×1, parts ×1 | 60 | FinishFarmTool |
| beeSmoker | ironIngot ×1, leatherStrap ×1, parts ×2 | 75 | FinishFarmTool |
| honeyExtractor | plank ×2, ironIngot ×3, parts ×4 | 120 | FinishFarmTool |
| chefKnife | plank ×1, ironIngot ×1, parts ×1 | 60 | FinishFarmTool |
| cookingPot | plank ×1, ironIngot ×1, parts ×1 | 60 | FinishFarmTool |
| blender | plank ×1, ironIngot ×2, parts ×2 | 90 | FinishFarmTool |
| oven | plank ×2, ironIngot ×3, parts ×4 | 120 | FinishFarmTool |
| coffeeMachine | plank ×2, ironIngot ×3, parts ×4 | 120 | FinishFarmTool |
| hammer (V012+) | plank ×1, ironIngot ×1, parts ×1 | 60 | FinishFarmTool |
| saw (V012+) | plank ×1, ironIngot ×1, parts ×1 | 60 | FinishFarmTool |
| anvil (V012+) | ironIngot ×3, stone ×2, parts ×2 | 90 | FinishFarmTool |
| tool (legacy) | wood ×3 | 60 | FinishCraft |
| parts (legacy) | wood ×2 | 60 | FinishCraft |
| fence | wood ×2 | 60 | FinishFenceNFT (V013+); legacy FinishCraft |
| furniture (legacy) | wood ×3, parts ×1 | 60 | FinishCraft |

Legacy rows from [production.gno](../../../../contracts/gno/world/production.gno); three additional recipes from V012 builder. Use live release terms, not this table as a quote. See [craft jobs](craft-jobs.md), [typed tools](farmer-tools.md) and [fences](fence.md).
