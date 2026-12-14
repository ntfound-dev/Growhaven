# World read facades and legacy installations

Source-compatible reads use canonical stock and property indexes. V013 replaces fungible fence placement with fence NFT operations and adds typed equipment. Legacy generic tools are distinct from typed tool NFTs. Overview and catalog schemas can expand at release assembly; use the exact reader for the verified realm.

Source: [`world/production.gno`](../../../../contracts/gno/world/production.gno), [source commit a644802](https://github.com/ntfound-dev/Growhaven/tree/a644802690cc6c581e2a75798833d78da5537f5b). Selected source exports; companion pages cover remaining declarations. `cur realm` is runtime-provided. Not assembled ABI or live verification. Native tests not run in this documentation pass.

[Release status](../current-status.md) · [Invariants](../invariants.md)

## Function index

- [Achievements](#achievements)
- [CommodityStockPage](#commoditystockpage)
- [DecorationState](#decorationstate)
- [EquipTool](#equiptool)
- [ExtendedInventory](#extendedinventory)
- [ExtendedProduction](#extendedproduction)
- [FarmOverview](#farmoverview)
- [FarmPage](#farmpage)
- [ItemCatalog](#itemcatalog)
- [NPCQuota](#npcquota)
- [NPCQuote](#npcquote)
- [PlaceDecoration](#placedecoration)
- [PlaceDecorationAt](#placedecorationat)
- [ProfessionTerms](#professionterms)
- [RemoveDecoration](#removedecoration)
- [RemoveDecorationAt](#removedecorationat)
- [RepairTool](#repairtool)

## Achievements

```go
func Achievements(owner address)string
```

**Access:** Read.

**Parameters and requirements:** owner.

**Result and state effects:** v1 followed by awarded labels from ten base bits, including first harvest, production, contributor, expansion and weekly winners.

**Failure and integration notes:** unclaimed. Not proof of claimable token rewards.

## CommodityStockPage

```go
func CommodityStockPage(item string,start,limit int)string
```

**Access:** Read.

**Parameters and requirements:** known item,start,limit bounded by pageRange.

**Result and state effects:** v1|next cursor|available total|escrow total|installed total|farms scanned for this page.

**Failure and integration notes:** invalid item/range; not global total until all pages aggregated at same height.

## DecorationState

```go
func DecorationState(owner address)string
```

**Access:** Read.

**Parameters and requirements:** owner.

**Result and state effects:** v1|12 fence occupancy bits|6 furniture occupancy bits.

**Failure and integration notes:** unclaimed; later fence occupancy is NFT-backed; no token IDs in this read.

## EquipTool

```go
func EquipTool(cur realm)
```

**Access:** Farm caller.

**Parameters and requirements:** At least one generic tool good, no equipped generic NFT/charges, ID headroom.

**Result and state effects:** Initialize tool ledger, activate unique generic NFT via helper consuming stock.

**Failure and integration notes:** tool unavailable; mint/ledger guards. Not typed EquipProfessionalTool.

## ExtendedInventory

```go
func ExtendedInventory(owner address) string
```

**Access:** Read.

**Parameters and requirements:** owner.

**Result and state effects:** v1|vegetable seeds,vegetables,bread,soup,parts,furniture,generic tool uses,placed fences,placed furniture.

**Failure and integration notes:** unclaimed; not full stock or typed durability.

## ExtendedProduction

```go
func ExtendedProduction(owner address) string
```

**Access:** Read.

**Parameters and requirements:** owner.

**Result and state effects:** v1 followed by rows vegetableReady,fertilized,Chef recipe,Chef ready for fixed maxFacility.

**Failure and integration notes:** unclaimed; fixed rows not current usable capacity.

## FarmOverview

```go
func FarmOverview(owner address)string
```

**Access:** Read.

**Parameters and requirements:** owner.

**Result and state effects:** v1;name=value sections wrapping existing inventory, warehouse, land, business, profession, role slots, jobs, needs, NPC, quest, orders, assets, operators, decor, visits, achievements, tutorial, irrigation, crop and cashflow reads.

**Failure and integration notes:** unclaimed. Release-specific section set; reject unknown/inconsistent schema, public data only.

## FarmPage

```go
func FarmPage(start,limit int)string
```

**Access:** Read.

**Parameters and requirements:** start,limit bounded by pageRange.

**Result and state effects:** v1|next cursor|owner addresses in claim ordinal order.

**Failure and integration notes:** invalid range; zero cursor ends; not active users.

## ItemCatalog

```go
func ItemCatalog()string
```

**Access:** Read.

**Parameters and requirements:** None.

**Result and state effects:** v1|item,NPC buy price,NPC sale price,tradeable repeated for base 29 keys.

**Failure and integration notes:** Zero price means unavailable on that side; later catalogs extend keys. No guarantee of funds or quota.

## NPCQuota

```go
func NPCQuota(owner address)string
```

**Access:** Read.

**Parameters and requirements:** owner.

**Result and state effects:** v1|remaining purchase units|remaining sale units|next UTC reset.

**Failure and integration notes:** unclaimed; candidate separate fertilizer and gross Coin budget additional.

## NPCQuote

```go
func NPCQuote(item string)string
```

**Access:** Read.

**Parameters and requirements:** item.

**Result and state effects:** v1|NPC buy price|NPC sale price.

**Failure and integration notes:** Unknown/unsupported side zero; no reservation or guaranteed trade.

## PlaceDecoration

```go
func PlaceDecoration(cur realm,item string)
```

**Access:** Farm caller.

**Parameters and requirements:** Supported fungible decoration; first empty slot, available stock; V013 rejects fungible fence path.

**Result and state effects:** Consume one stock and set placement bit/count.

**Failure and integration notes:** invalid decoration; decoration unavailable; placement unavailable; fence NFT gate.

## PlaceDecorationAt

```go
func PlaceDecorationAt(cur realm,item string,slot int)
```

**Access:** Farm caller.

**Parameters and requirements:** item and zero-based free slot within 12 fence/6 furniture slots; available stock; V013 fence restriction.

**Result and state effects:** Consume one stock and set selected placement bit/count.

**Failure and integration notes:** invalid decoration slot; placement unavailable; fence NFT gate.

## ProfessionTerms

```go
func ProfessionTerms(owner address)string
```

**Access:** Read.

**Parameters and requirements:** owner.

**Result and state effects:** v1|primary|secondary|roleChanged plus cooldown|Farmer,Rancher,Chef,Craftsman usable facility counts.

**Failure and integration notes:** unclaimed; cooldown is legacy metadata, not permission to change primary role.

## RemoveDecoration

```go
func RemoveDecoration(cur realm,item string)
```

**Access:** Farm caller.

**Parameters and requirements:** Supported placed fungible decoration, first occupied slot, storage room and positive count; V013 fence restriction.

**Result and state effects:** Clear placement bit/count, credit one fungible stock.

**Failure and integration notes:** invalid decoration; decoration unavailable; removal unavailable; fence NFT gate.

## RemoveDecorationAt

```go
func RemoveDecorationAt(cur realm,item string,slot int)
```

**Access:** Farm caller.

**Parameters and requirements:** Supported occupied slot, storage headroom and positive placed count; V013 fence restriction.

**Result and state effects:** Clear specified slot and return one stock.

**Failure and integration notes:** invalid decoration slot; removal unavailable; fence NFT gate.

## RepairTool

```go
func RepairTool(cur realm)
```

**Access:** Farm caller.

**Parameters and requirements:** Generic equipped tool, 1–5 charges, one part, not listed.

**Result and state effects:** Consume part and add five charges, same NFT; generic zero-charge burn cannot be repaired.

**Failure and integration notes:** repair unavailable. Typed tools use RepairFarmTool.
