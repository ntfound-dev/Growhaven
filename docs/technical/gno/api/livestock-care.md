# Livestock care and production

Managed chickens and cattle reuse the GH_ASSET ledger. All animal writes require primary Rancher ownership and an unlisted animal unless noted. Care projects elapsed time in 300-second steps, capped at 288 steps per update; reads do not persist the projection. Hunger rises 5, thirst 7 and cleanliness falls 2 per step; neglect can reduce health and trigger sickness. Feeding uses actual inventory; milk/egg collection and manure collection are independent, single-settlement outputs from a paid feed cycle. Base duration is 60 seconds for hens and 120 for cows, with nutrition and work adjustments. Collection yields 2, or 1 when sick/low quality/low health. V016 adds livestock trait effects at collection. Base trough cap is 12; actual refill uses livestockTroughCapacity, not the constant alone.

Source: [`world/v01-ranch-care.gno`](../../../../contracts/gno/world/v01-ranch-care.gno). Reviewed against [source commit ac36bcb](https://github.com/ntfound-dev/Growhaven/tree/ac36bcbbd0b56ce785ebe307097f1dbf46bd6377). All exports in this source module are covered. This is not an assembled ABI or deployment verification. `cur realm` is supplied by runtime; common caller and lower-level errors may propagate. Amounts are integer game units, times Unix seconds. Native tests were not run in this pass.

[Release status](../current-status.md) · [Invariants](../invariants.md) · [Unified builder](../../../../tools/release/prepare/prepare-unified-economy-release.py)

## Function index

- [EnableLivestockCare](#enablelivestockcare)
- [FillLivestockWater](#filllivestockwater)
- [WaterLivestock](#waterlivestock)
- [FeedLivestock](#feedlivestock)
- [CollectAnimalManure](#collectanimalmanure)
- [CleanLivestock](#cleanlivestock)
- [TreatLivestock](#treatlivestock)
- [LivestockStatus](#livestockstatus)
- [LivestockWaterState](#livestockwaterstate)

## EnableLivestockCare

```go
func EnableLivestockCare(cur realm,id int)
```

**Access:** Owner.

**Parameters and requirements:** Owned unlisted non-bee animal, idle, care not already enabled.

**Result and state effects:** Initialize health/cleanliness/happiness/quality 100, hunger/thirst 20 and timestamps.

**Failure and integration notes:** animal care unavailable; shared owner guard.

## FillLivestockWater

```go
func FillLivestockWater(cur realm,kind string,amount int)
```

**Access:** Farm caller.

**Parameters and requirements:** Primary Rancher; kind hen or cow; positive amount within actual trough headroom; water stock.

**Result and state effects:** Transfer water from warehouse to species trough.

**Failure and integration notes:** trough capacity; water unavailable.

## WaterLivestock

```go
func WaterLivestock(cur realm,id int)
```

**Access:** Owner.

**Parameters and requirements:** Care enabled; species trough has >=1; now >= wateredUntil.

**Result and state effects:** Consume one trough water, reset thirst, set wateredUntil = now + 300; record work.

**Failure and integration notes:** animal water unavailable.

## FeedLivestock

```go
func FeedLivestock(cur realm,id int,feed string)
```

**Access:** Owner.

**Parameters and requirements:** Care enabled, idle, no pending manure, not sick, health >=40, thirst <=35, active water window, feed cooldown elapsed; sufficient valid feed; usable ranch capacity.

**Result and state effects:** Consume feed, reset hunger, set 120-second feed cooldown. Male/juvenile/breeding-locked animals produce manure but not eggs/milk; juvenile feed count increases up to 3. Eligible females start output timer. Manure becomes available after 30 seconds (hen 1, cow 2); cleanliness falls 8.

**Failure and integration notes:** livestock feed or care unavailable; ranch capacity unavailable.

## CollectAnimalManure

```go
func CollectAnimalManure(cur realm,id int)
```

**Access:** Owner.

**Parameters and requirements:** Care enabled; manure timer due; amount 1–2; warehouse/stock headroom.

**Result and state effects:** Credit species manure, clear pending manure, improve cleanliness by 10 plus 10 if applicable shovel is used.

**Failure and integration notes:** animal manure unavailable; inventory limit.

## CleanLivestock

```go
func CleanLivestock(cur realm,id int)
```

**Access:** Owner.

**Parameters and requirements:** Care enabled; cleanliness below 100; no pending manure.

**Result and state effects:** Set cleanliness to 100; record work.

**Failure and integration notes:** care not enabled; collect manure first or already clean.

## TreatLivestock

```go
func TreatLivestock(cur realm,id int)
```

**Access:** Owner.

**Parameters and requirements:** Care enabled; medicine stock >=1; sick or health below 100.

**Result and state effects:** Consume medicine, clear sick flag, restore up to 35 health.

**Failure and integration notes:** care not enabled; medicine unavailable.

## LivestockStatus

```go
func LivestockStatus(id int)string
```

**Access:** Read.

**Parameters and requirements:** id

**Result and state effects:** v1|kind|health,hunger,thirst,happiness,cleanliness,quality|sick|ready|manureReady|manureAmount|fedUntil|wateredUntil.

**Failure and integration notes:** missing if absent, legacy if care disabled. Times are Unix seconds; projected read does not mutate.

## LivestockWaterState

```go
func LivestockWaterState(owner address)string
```

**Access:** Read.

**Parameters and requirements:** owner

**Result and state effects:** v1|hen trough water|cow trough water|base trough cap.

**Failure and integration notes:** unclaimed; actual upgraded capacity is a separate read.

## Base feed table

| Species | Feed | Units | Nutrition |
|---|---|---:|---:|
| hen | corn | 1 | 100 |
| hen | wheat | 2 | 85 |
| hen | poultryFeed | 1 | 100 |
| cow | corn | 2 | 100 |
| cow | grass | 2 | 90 |
| cow | straw | 3 | 75 |
| cow | hay | 2 | 90 |
| cow | cattleFeed | 1 | 100 |

Nutrition below 90 adds 20 seconds to base output duration. Use exact assembled terms and stock, not a promised return. See [hen](hens.md) and [cow](cattle.md) collection entry points.
