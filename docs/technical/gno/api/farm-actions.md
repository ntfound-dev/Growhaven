# Core land actions and irrigation

Selected land exports, with behavior implemented in world/farm.gno. Base source Claim creates farm with 20 Coin, six wheat seeds, two corn seeds and irrigation capacity six; release builders may change initialization and actor guards. V013 base land is one plot, not six. V015+ requires primary Farmer land title for ordinary land production; do not infer legacy wheat entry points bypass it. Water and harvest operate on the existing plot, including supported non-wheat crops in unified land.

Source: [`world/valley.gno`](../../../../contracts/gno/world/valley.gno). Reviewed against [source commit f91f4c6](https://github.com/ntfound-dev/Growhaven/tree/f91f4c6527eddb32301a93da531c4bb0a8331219). Selected exports only; other functions in the source module are outside this page. `cur realm` is runtime-provided. Shared guard errors may propagate. No native tests or assembled ABI verification were performed in this documentation pass.

[Release status](../current-status.md) · [Invariants](../invariants.md) · [V013 builder](../../../../tools/release/prepare/prepare-v013-release.py) · [V015 builder](../../../../tools/release/prepare/prepare-v015-release.py) · [Unified builder](../../../../tools/release/prepare/prepare-unified-economy-release.py)

## Function index

- [Claim](#claim)
- [Plant](#plant)
- [Water](#water)
- [Harvest](#harvest)
- [RefillWater](#refillwater)
- [IrrigationState](#irrigationstate)
- [PlotReady](#plotready)
- [PlotWatered](#plotwatered)
- [Snapshot](#snapshot)
- [PlantBatch](#plantbatch)
- [WaterBatch](#waterbatch)
- [HarvestBatch](#harvestbatch)
- [WheatBatchLimit](#wheatbatchlimit)

## Claim

```go
func Claim(cur realm)
```

**Access:** Current realm caller in base source.

**Parameters and requirements:** No farm; total below maxBalance; release-specific profile checks.

**Result and state effects:** Create farm, ordinal and initial stock/needs; account for Coin issuance.

**Failure and integration notes:** invalid realm; already claimed; farm limit reached; release guard errors.

## Plant

```go
func Plant(cur realm, i int)
```

**Access:** Farm caller.

**Parameters and requirements:** Valid plot, empty, unlocked, at least one wheat seed.

**Result and state effects:** Consume seed, start wheat job at chain time with base 45 seconds adjusted by tool/needs; work.

**Failure and integration notes:** invalid realm; invalid plot; plant unavailable.

## Water

```go
func Water(cur realm, i int)
```

**Access:** Farm caller.

**Parameters and requirements:** Valid plot, growing (ready > now), not watered, irrigation water >=1.

**Result and state effects:** Consume water, mark watered, reduce deadline by 15 seconds plus applicable tool benefits; clamp to now; work.

**Failure and integration notes:** invalid realm; invalid plot; watering unavailable; refill watering can.

## Harvest

```go
func Harvest(cur realm, i int)
```

**Access:** Farm caller.

**Parameters and requirements:** Valid mature crop; valid output; warehouse and stock headroom.

**Result and state effects:** Calculate yield from stored kind and care, update soil, clear plot, credit stock, apply tool benefit, record daily work and score; wheat sets tutorial flag.

**Failure and integration notes:** invalid realm; invalid plot; not ready; inventory limit exceeded.

## RefillWater

```go
func RefillWater(cur realm)
```

**Access:** Farm caller.

**Parameters and requirements:** Existing farm.

**Result and state effects:** Set irrigation water to capacity; no Coin cost or personal hydration change.

**Failure and integration notes:** claim a farm first; shared caller guard.

## IrrigationState

```go
func IrrigationState(owner address)string
```

**Access:** Read.

**Parameters and requirements:** owner

**Result and state effects:** v1|current irrigation water|capacity (base 6).

**Failure and integration notes:** unclaimed for missing farm.

## PlotReady

```go
func PlotReady(owner address, i int) int64
```

**Access:** Read.

**Parameters and requirements:** owner, i

**Result and state effects:** Unix ready time, zero for idle.

**Failure and integration notes:** claim a farm first; invalid plot.

## PlotWatered

```go
func PlotWatered(owner address, i int) bool
```

**Access:** Read.

**Parameters and requirements:** owner, i

**Result and state effects:** Boolean watered flag.

**Failure and integration notes:** claim a farm first; invalid plot.

## Snapshot

```go
func Snapshot(owner address) string
```

**Access:** Read.

**Parameters and requirements:** owner

**Result and state effects:** v1|coins,seeds,wheat followed by legacy ready,watered rows for fixed plotCount.

**Failure and integration notes:** unclaimed. Legacy fixed rows are not actual usable capacity; prefer LandCropState.

## PlantBatch

```go
func PlantBatch(cur realm,mask int)
```

**Access:** Farm caller.

**Parameters and requirements:** Valid nonzero bitmask within land capacity; <=3 distinct plots; all empty/unlocked; enough seeds.

**Result and state effects:** Preflight then plant in ascending order at same timestamp.

**Failure and integration notes:** invalid plot mask; plant unavailable; batch limit; insufficient seeds.

## WaterBatch

```go
func WaterBatch(cur realm,mask int)
```

**Access:** Farm caller.

**Parameters and requirements:** Valid mask <=3; all growing and unwatered; enough irrigation water.

**Result and state effects:** Preflight then water each selected plot.

**Failure and integration notes:** invalid plot mask; watering unavailable; batch limit; refill watering can.

## HarvestBatch

```go
func HarvestBatch(cur realm,mask int)
```

**Access:** Farm caller.

**Parameters and requirements:** Valid mask <=3; mature crops with valid outputs; aggregate warehouse and conservative per-output stock headroom.

**Result and state effects:** Preflight then harvest each selected plot and record work/score.

**Failure and integration notes:** invalid plot mask; not ready; invalid land crop; batch limit; inventory limit exceeded.

## WheatBatchLimit

```go
func WheatBatchLimit()int
```

**Access:** Read.

**Parameters and requirements:** None

**Result and state effects:** Maximum number of selected plots (base 3).

**Failure and integration notes:** Bitmask is not a quantity. For slots 0 and 2 use 5, provided capacity permits.
