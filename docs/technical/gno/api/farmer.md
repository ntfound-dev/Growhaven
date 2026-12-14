# Farmer land crops and field care

Use NFT farmland for the permanent Farmer profession. V013 builder rejects new primary Farmer plantings in the separate commercial fields and changes base land from six slots to one; V015 strengthens the primary Farmer title requirement; V016 applies estate duration traits. These are source and assembly observations, not a live ABI. The weather clock is deterministic chain-time gameplay, not a real-world oracle. Each 900-second period rotates sunny, rain, drought, heavyRain. Soil starts at 70; harvest subtracts 3 and fertilizer adds 12, clamped to 20–100. Neglect, low moisture, pests, disease or low unfertilized soil can reduce yield by one (not below one).

Source: [`world/v01-farmer.gno`](../../../../contracts/gno/world/v01-farmer.gno). Reviewed against [source commit f91f4c6](https://github.com/ntfound-dev/Growhaven/tree/f91f4c6527eddb32301a93da531c4bb0a8331219). All exports in this source module are described. `cur realm` is runtime-provided. Shared guard errors may propagate. No native tests or assembled ABI verification were performed in this documentation pass.

[Release status](../current-status.md) · [Invariants](../invariants.md) · [V013 builder](../../../../tools/release/prepare/prepare-v013-release.py) · [V015 builder](../../../../tools/release/prepare/prepare-v015-release.py) · [Unified builder](../../../../tools/release/prepare/prepare-unified-economy-release.py)

## Function index

- [WeatherState](#weatherstate)
- [SprayCrop](#spraycrop)
- [TreatCrop](#treatcrop)
- [FieldCareState](#fieldcarestate)
- [HarvestWheatWithStraw](#harvestwheatwithstraw)
- [FarmerExtraInventory](#farmerextrainventory)
- [FarmerExtraCatalog](#farmerextracatalog)
- [PlantLandCrop](#plantlandcrop)
- [PlantLandCropBatch](#plantlandcropbatch)
- [LandCropState](#landcropstate)

## WeatherState

```go
func WeatherState() string
```

**Access:** Read.

**Parameters and requirements:** None

**Result and state effects:** v1|weather|next interval Unix timestamp.

**Failure and integration notes:** No write, oracle or real meteorology.

## SprayCrop

```go
func SprayCrop(cur realm,area string,slot int)
```

**Access:** Farm caller.

**Parameters and requirements:** area wheat/land or commercial; valid slot; existing crop; pesticide >=1; not previously sprayed.

**Result and state effects:** Consume pesticide, set sprayed flag, attempt sprayer use, record work.

**Failure and integration notes:** invalid wheat plot; invalid field; no crop; pesticide unavailable.

## TreatCrop

```go
func TreatCrop(cur realm,area string,slot int)
```

**Access:** Farm caller.

**Parameters and requirements:** Same area and slot checks; crop medicine >=1; not already treated.

**Result and state effects:** Consume crop medicine, set treated flag, attempt sprayer use, record work.

**Failure and integration notes:** invalid wheat plot; invalid field; no crop; crop medicine unavailable.

## FieldCareState

```go
func FieldCareState(owner address,area string,slot int) string
```

**Access:** Read.

**Parameters and requirements:** owner, area, zero-based slot

**Result and state effects:** v1|ready Unix seconds|moisture|fertility|pests|disease|sprayed|treated.

**Failure and integration notes:** unclaimed without farm; invalid for inaccessible slot. Unplanted care has neutral moisture.

## HarvestWheatWithStraw

```go
func HarvestWheatWithStraw(cur realm,slot int)
```

**Access:** Farm caller.

**Parameters and requirements:** Valid plot; wheat crop; mature; aggregate capacity for wheat and one straw and stock headroom.

**Result and state effects:** Settle same crop, add one straw, record work and award score. No second harvest.

**Failure and integration notes:** invalid plot; straw requires wheat; not ready; inventory limit; harvest guard failures.

## FarmerExtraInventory

```go
func FarmerExtraInventory(owner address) string
```

**Access:** Read.

**Parameters and requirements:** owner

**Result and state effects:** v1|straw,n|pesticide,n|cropMedicine,n|name,seeds,produce for named crop indexes 6 onward.

**Failure and integration notes:** unclaimed; does not replace base inventory.

## FarmerExtraCatalog

```go
func FarmerExtraCatalog() string
```

**Access:** Read.

**Parameters and requirements:** None

**Result and state effects:** v1 followed by comma-separated additive catalog rows (item,buy price,sell price,flag); see source.

**Failure and integration notes:** Zero quote is not free tradability. Confirm NPCQuote for settlement.

## PlantLandCrop

```go
func PlantLandCrop(cur realm,slot int,kind string)
```

**Access:** Farm caller.

**Parameters and requirements:** Primary Farmer, valid unlocked empty plot; supported nonempty crop kind; at least one matching seed; assembled land title guard.

**Result and state effects:** Consume one seed, initialize job using network time and tool-adjusted duration, record work. V016 applies estate duration adjustment.

**Failure and integration notes:** primary Farmer required; plant unavailable; invalid crop; seed unavailable; title/actor guards from assembly.

## PlantLandCropBatch

```go
func PlantLandCropBatch(cur realm,kind string,mask int)
```

**Access:** Farm caller.

**Parameters and requirements:** Primary Farmer, valid nonzero in-range bitmask; supported kind; every selected plot empty/unlocked; <=3 plots and sufficient aggregate seeds.

**Result and state effects:** Plant each selected plot in ascending order at same timestamp and record work for each; signed failures must roll back.

**Failure and integration notes:** invalid land batch; invalid crop; plant unavailable; batch limit or seed unavailable.

## LandCropState

```go
func LandCropState(owner address)string
```

**Access:** Read.

**Parameters and requirements:** owner

**Result and state effects:** v1|capacity|kind,ready,watered,fertilized repeated per plot; empty kind means idle.

**Failure and integration notes:** unclaimed; capacity is slots, not NFT count; verify ownership separately.

## Integration sequence

Read StarterLandID, LandCropState, CropTerms and ItemStock. For an empty owned slot, sign PlantLandCrop with the selected crop. After confirmation refresh LandCropState. If still growing, Water can shorten the timer; fertilizer and care use the current release rules. Harvest only after network readiness and warehouse headroom. Refresh inventory and land after confirmation; do not issue a second harvest from an old client snapshot. For batched planting, construct mask as the sum of 2^slot for distinct eligible slots, maximum three. See [core land actions](farm-actions.md), [storage](land-storage.md) and [equipment](equipment.md).
