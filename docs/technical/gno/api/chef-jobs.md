# Kitchen job settlement and facility capacity

Selected shared business exports. Jobs use zero-based slots and Unix seconds. V015 adds starter-property check at meal finish and disables second business routes. V016 source candidate is not an active public signing route. Base batch limit three; bit i selects slot i. A failed signed batch must not commit partial stock or jobs; verify on native execution.

Source: [`world/continuation.gno`](../../../../contracts/gno/world/continuation.gno). Reviewed against [source commit 061b637](https://github.com/ntfound-dev/Growhaven/tree/061b637ecfb6a26292ebeaf0d79c2d8a7bc5d05a). Selected exports only. `cur realm` is runtime-provided. Shared guard and lower-level errors may propagate. Native tests and assembled ABI verification were not performed in this documentation pass.

[Release status](../current-status.md) · [Invariants](../invariants.md) · [Economy builder](../../../../tools/release/prepare/prepare-economy-release.py) · [Unified builder](../../../../tools/release/prepare/prepare-unified-economy-release.py)

## Function index

- [StartMeal](#startmeal)
- [FinishMeal](#finishmeal)
- [EatMeal](#eatmeal)
- [UpgradeFacility](#upgradefacility)
- [FacilityState](#facilitystate)
- [StartRecipeBatch](#startrecipebatch)
- [FinishMealBatch](#finishmealbatch)
- [BusinessBatchLimit](#businessbatchlimit)

## StartMeal

```go
func StartMeal(cur realm,slot int)
```

**Access:** Farm caller.

**Parameters and requirements:** Same requirements as StartRecipe for breakfast.

**Result and state effects:** Start breakfast job through canonical recipe path; no parallel legacy output ledger.

**Failure and integration notes:** Recipe and shared guards.

## FinishMeal

```go
func FinishMeal(cur realm,slot int)
```

**Access:** Farm caller.

**Parameters and requirements:** Valid Chef slot with due nonzero timer; warehouse room for one; stored nonempty recipe and valid output; V015 starter title requirement.

**Result and state effects:** Credit one stored output, set achievement, clear job and recipe, record daily work and work.

**Failure and integration notes:** meal not ready or warehouse full; invalid meal job; invalid meal output; title guard.

## EatMeal

```go
func EatMeal(cur realm)
```

**Access:** Farm caller.

**Parameters and requirements:** Breakfast stock >=1, satiety or hydration not already full.

**Result and state effects:** Consume one breakfast, restore 35 satiety and 15 hydration with cap 100 in base source.

**Failure and integration notes:** meal unavailable.

## UpgradeFacility

```go
func UpgradeFacility(cur realm,role string)
```

**Access:** Farm caller.

**Parameters and requirements:** Valid matching primary role; facility below max; sufficient Coin and NFT sequence capacity; property purchase guards.

**Result and state effects:** Initialize property ledger and buy matching expansion NFT; canonical property path updates capacity.

**Failure and integration notes:** facility upgrade unavailable; underlying property guards.

## FacilityState

```go
func FacilityState(owner address,role string)string
```

**Access:** Read.

**Parameters and requirements:** owner, role

**Result and state effects:** v1|capacity followed by rows: Farmer ready,fertilized; Rancher ready; Chef ready; Craftsman ready,item.

**Failure and integration notes:** unclaimed or invalid. Chef rows do not expose recipe kind; use ExtendedProduction.

## StartRecipeBatch

```go
func StartRecipeBatch(cur realm,item string,mask int)
```

**Access:** Farm caller.

**Parameters and requirements:** Nonzero mask within capacity, <=3 slots, all idle; valid Chef recipe, applicable license/fees and aggregate ingredients.

**Result and state effects:** Preflight and start recipe in ascending slot order at same network timestamp.

**Failure and integration notes:** invalid business mask; recipe unavailable; slot occupied; business batch limit; meal inputs unavailable; shared fee/title guards.

## FinishMealBatch

```go
func FinishMealBatch(cur realm,mask int)
```

**Access:** Farm caller.

**Parameters and requirements:** Valid mask <=3; each job due and valid Chef recipe; aggregate storage room; individual title guards.

**Result and state effects:** Preflight then settle every selected job through FinishMeal helper.

**Failure and integration notes:** invalid business mask; job not ready; invalid meal output; business batch limit; warehouse/individual settlement errors.

## BusinessBatchLimit

```go
func BusinessBatchLimit()int
```

**Access:** Read.

**Parameters and requirements:** None

**Result and state effects:** Base maximum number of selected slots, 3.

**Failure and integration notes:** Not facility capacity.
