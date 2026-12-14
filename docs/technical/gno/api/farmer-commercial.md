# Commercial field compatibility and stock reads

These selected exports cover the old commercial corn/vegetable field and shared warehouse reads. V013 explicitly blocks primary Farmer new commercial planting: use PlantLandCrop or PlantLandCropBatch instead. Existing compatibility exports must not be presented as an alternative production area. V015 disables secondary licenses and tightens validSlot. The source terms are base values, not guaranteed current NPC quotes or net income.

Source: [`world/production.gno`](../../../../contracts/gno/world/production.gno). Reviewed against [source commit f91f4c6](https://github.com/ntfound-dev/Growhaven/tree/f91f4c6527eddb32301a93da531c4bb0a8331219). Selected exports only; other functions in the source module are outside this page. `cur realm` is runtime-provided. Shared guard errors may propagate. No native tests or assembled ABI verification were performed in this documentation pass.

[Release status](../current-status.md) · [Invariants](../invariants.md) · [V013 builder](../../../../tools/release/prepare/prepare-v013-release.py) · [V015 builder](../../../../tools/release/prepare/prepare-v015-release.py) · [Unified builder](../../../../tools/release/prepare/prepare-unified-economy-release.py)

## Function index

- [PlantVegetables](#plantvegetables)
- [PlantNamedCrop](#plantnamedcrop)
- [WaterFarmerCrop](#waterfarmercrop)
- [FertilizeVegetables](#fertilizevegetables)
- [HarvestVegetables](#harvestvegetables)
- [CropInventory](#cropinventory)
- [CropJobs](#cropjobs)
- [CropTerms](#cropterms)
- [PlantFarmerBatch](#plantfarmerbatch)
- [WaterFarmerBatch](#waterfarmerbatch)
- [FertilizeFarmerBatch](#fertilizefarmerbatch)
- [HarvestFarmerBatch](#harvestfarmerbatch)
- [FarmerBatchLimit](#farmerbatchlimit)
- [WarehouseState](#warehousestate)
- [ItemStock](#itemstock)
- [DiscardStock](#discardstock)

## PlantVegetables

```go
func PlantVegetables(cur realm,slot int)
```

**Access:** Farm caller.

**Parameters and requirements:** Valid commercial slot, both crop records idle, vegetable seed, secondary fee if applicable in base source.

**Result and state effects:** Consume seed, start vegetable job, work.

**Failure and integration notes:** vegetable plant unavailable; seed unavailable; fee guard; V013 primary Farmer rejected.

## PlantNamedCrop

```go
func PlantNamedCrop(cur realm,slot int,item string)
```

**Access:** Farm caller.

**Parameters and requirements:** Same as PlantVegetables; valid produce kind, not seed ID.

**Result and state effects:** Consume correct named seed, start stored crop kind, work.

**Failure and integration notes:** invalid crop; vegetable plant unavailable; seed unavailable; release gates.

## WaterFarmerCrop

```go
func WaterFarmerCrop(cur realm,slot int)
```

**Access:** Farm caller.

**Parameters and requirements:** Valid commercial slot, irrigation water >=1, growing and unwatered.

**Result and state effects:** Water vegetable crop or corn fallback; reduce ready time; work.

**Failure and integration notes:** watering unavailable.

## FertilizeVegetables

```go
func FertilizeVegetables(cur realm,slot int)
```

**Access:** Farm caller.

**Parameters and requirements:** Valid commercial slot; fertilizer; active growing vegetable/named crop, not fertilized.

**Result and state effects:** Consume one fertilizer, set flag, work.

**Failure and integration notes:** fertilizer unavailable.

## HarvestVegetables

```go
func HarvestVegetables(cur realm,slot int)
```

**Access:** Farm caller.

**Parameters and requirements:** Valid slot, mature vegetable/named crop, valid stored output, warehouse capacity.

**Result and state effects:** Calculate actual yield, update soil, clear job, credit stock, apply harvest tool, work and award score.

**Failure and integration notes:** invalid slot; vegetables not ready; warehouse full or invalid crop.

## CropInventory

```go
func CropInventory(owner address)string
```

**Access:** Read.

**Parameters and requirements:** owner

**Result and state effects:** v1 followed by name,seeds,produce for first six named vegetables.

**Failure and integration notes:** unclaimed; extra named crops use FarmerExtraInventory.

## CropJobs

```go
func CropJobs(owner address)string
```

**Access:** Read.

**Parameters and requirements:** owner

**Result and state effects:** v1|kind,ready,fertilized,watered repeated per commercial slot; corn fallback.

**Failure and integration notes:** unclaimed; this is not NFT land state. Boolean order differs from LandCropState.

## CropTerms

```go
func CropTerms(item string)string
```

**Access:** Read.

**Parameters and requirements:** item: produce kind

**Result and state effects:** v1|seed item|seed NPC price|NPC sale price|base seconds|base yield.

**Failure and integration notes:** invalid for unsupported or seed ID; price and actual duration may differ after assembly.

## PlantFarmerBatch

```go
func PlantFarmerBatch(cur realm,item string,mask int)
```

**Access:** Farm caller.

**Parameters and requirements:** Valid commercial mask, supported crop, <=3 slots, empty jobs, aggregate seed/fee availability.

**Result and state effects:** Preflight and plant selected jobs.

**Failure and integration notes:** invalid Farmer mask; invalid crop; slot occupied; Farmer batch limit; seed unavailable; fee guard; V013 primary Farmer rejected.

## WaterFarmerBatch

```go
func WaterFarmerBatch(cur realm,mask int)
```

**Access:** Farm caller.

**Parameters and requirements:** Valid mask <=3, growing unwatered crops, enough irrigation water.

**Result and state effects:** Preflight then water each selected slot.

**Failure and integration notes:** invalid Farmer mask; invalid crop state; watering unavailable; Farmer batch limit; refill watering can.

## FertilizeFarmerBatch

```go
func FertilizeFarmerBatch(cur realm,mask int)
```

**Access:** Farm caller.

**Parameters and requirements:** Valid mask <=3, active growing unfertilized crops, enough fertilizer.

**Result and state effects:** Preflight then fertilize stored crop kind.

**Failure and integration notes:** invalid Farmer mask; invalid crop state; fertilizer unavailable; Farmer batch limit.

## HarvestFarmerBatch

```go
func HarvestFarmerBatch(cur realm,mask int)
```

**Access:** Farm caller.

**Parameters and requirements:** Valid mask <=3, mature crops, valid kind, aggregate capacity.

**Result and state effects:** Preflight then settle stored corn or vegetable kind, work and score.

**Failure and integration notes:** invalid Farmer mask; invalid crop state; crop not ready; Farmer batch limit; warehouse full; underlying settlement guard.

## FarmerBatchLimit

```go
func FarmerBatchLimit()int
```

**Access:** Read.

**Parameters and requirements:** None

**Result and state effects:** Maximum commercial selected slots (base 3).

**Failure and integration notes:** Distinct from land capacity.

## WarehouseState

```go
func WarehouseState(owner address)string
```

**Access:** Read.

**Parameters and requirements:** owner

**Result and state effects:** v1|capacity|used excluding orderReserved and barterLocked|orderReserved|barterLocked.

**Failure and integration notes:** unclaimed. Reserved incoming space is not spendable goods.

## ItemStock

```go
func ItemStock(owner address,item string)string
```

**Access:** Read.

**Parameters and requirements:** owner, item

**Result and state effects:** v1|available|barter escrow|installed.

**Failure and integration notes:** unclaimed or invalid. Installed furniture/fence counts are source-specific; NFT inventory is distinct.

## DiscardStock

```go
func DiscardStock(cur realm,item string,n int)
```

**Access:** Farm caller.

**Parameters and requirements:** Known fungible item, 1 <= n <= maxWarehouse, available stock >=n.

**Result and state effects:** Irreversibly subtract available goods; no Coin payout; never consume escrow or installed stock.

**Failure and integration notes:** discard unavailable. Confirm exact item and amount in UI.
