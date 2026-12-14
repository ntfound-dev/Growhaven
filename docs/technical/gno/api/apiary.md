# Apiary ownership and colony care

One colony is GH_ASSET and one hive is GH_PROPERTY; queen is a field inside colony, not a separate NFT. Base prices: hive 20 Coin, colony 18 Coin; use exact assembled terms. All colony mutations require primary Rancher, actual ownership and unlisted colony. Assigned colonies lazily project health in 300-second steps capped at 288 per update; unassigned colonies are dormant. No individual bee transactions. Base honey duration 75 seconds (+15 in heavyRain/drought), yield 2 or 1 with low quality/health or sickness. Wax is a separate once-per-cycle claim; no new production while wax pending. V016 adds colony trait benefit on honey collection.

Source: [`world/v01-apiary.gno`](../../../../contracts/gno/world/v01-apiary.gno). Reviewed against [source commit ac36bcb](https://github.com/ntfound-dev/Growhaven/tree/ac36bcbbd0b56ce785ebe307097f1dbf46bd6377). All exports in this source module are covered. This is not an assembled ABI or deployment verification. `cur realm` is supplied by runtime; common caller and lower-level errors may propagate. Amounts are integer game units, times Unix seconds. Native tests were not run in this pass.

[Release status](../current-status.md) · [Invariants](../invariants.md) · [Unified builder](../../../../tools/release/prepare/prepare-unified-economy-release.py)

## Function index

- [BuyBeehive](#buybeehive)
- [BuyBeeColony](#buybeecolony)
- [AssignColony](#assigncolony)
- [UnassignColony](#unassigncolony)
- [FillApiaryWater](#fillapiarywater)
- [FeedBeeColony](#feedbeecolony)
- [CollectHoney](#collecthoney)
- [CollectBeeswax](#collectbeeswax)
- [TreatColony](#treatcolony)
- [ColonyStatus](#colonystatus)
- [ApiaryState](#apiarystate)
- [WaterBeeColony](#waterbeecolony)
- [SupplementBeeColony](#supplementbeecolony)
- [CleanHive](#cleanhive)
- [SmokeHive](#smokehive)
- [ColonyCareState](#colonycarestate)
- [RenewQueen](#renewqueen)
- [QueenState](#queenstate)

## BuyBeehive

```go
func BuyBeehive(cur realm)int
```

**Access:** Primary Rancher.

**Parameters and requirements:** Property ledger initialized; funds and sequence headroom; free hive slot under usable capacity.

**Result and state effects:** Mint beehive property, pay Coin, set kind and hive index; return ID.

**Failure and integration notes:** hive purchase unavailable; hive capacity; hive cost unavailable; ledger error.

## BuyBeeColony

```go
func BuyBeeColony(cur realm)int
```

**Access:** Primary Rancher.

**Parameters and requirements:** Funds, colony capacity and sequence headroom, free asset slot.

**Result and state effects:** Mint colony NFT, debit Coin, initialize population 1000 and care values; return ID.

**Failure and integration notes:** colony purchase unavailable; asset capacity; mint errors.

## AssignColony

```go
func AssignColony(cur realm,id,hive int)
```

**Access:** Colony owner.

**Parameters and requirements:** Owned unlisted hive in index, empty, colony not assigned, no active job or pending wax.

**Result and state effects:** Set hive link and last update; set reverse index.

**Failure and integration notes:** hive assignment unavailable.

## UnassignColony

```go
func UnassignColony(cur realm,id int)
```

**Access:** Colony owner.

**Parameters and requirements:** Valid assigned reverse index, idle and no pending wax.

**Result and state effects:** Project care, clear hive and reverse index.

**Failure and integration notes:** colony busy or unassigned.

## FillApiaryWater

```go
func FillApiaryWater(cur realm,amount int)
```

**Access:** Farm caller.

**Parameters and requirements:** Primary Rancher; positive amount within 12-unit tank; water stock.

**Result and state effects:** Transfer water to apiary tank.

**Failure and integration notes:** apiary water capacity; water unavailable.

## FeedBeeColony

```go
func FeedBeeColony(cur realm,id int)
```

**Access:** Colony owner.

**Parameters and requirements:** Assigned matching hive, idle/no wax, health >=40, not sick, cleanliness >=25; water if expired or thirst >35; flower >=1; capacity.

**Result and state effects:** Consume flower and water if needed, reset hunger/thirst as applicable, reduce cleanliness, set quality and honey timer.

**Failure and integration notes:** colony production unavailable; colony water unavailable; flower unavailable; apiary capacity unavailable.

## CollectHoney

```go
func CollectHoney(cur realm,id int)
```

**Access:** Colony owner.

**Parameters and requirements:** Due honey job, no pending wax, warehouse/stock headroom for yield.

**Result and state effects:** Credit honey, clear timer, set waxReady, reduce cleanliness, record work; optional extractor restores energy; V016 trait hook.

**Failure and integration notes:** honey unavailable.

## CollectBeeswax

```go
func CollectBeeswax(cur realm,id int)
```

**Access:** Colony owner.

**Parameters and requirements:** waxReady and storage headroom.

**Result and state effects:** Credit one wax, clear wax flag, work.

**Failure and integration notes:** wax unavailable.

## TreatColony

```go
func TreatColony(cur realm,id int)
```

**Access:** Colony owner.

**Parameters and requirements:** Sick or health below 100, medicine >=1, 60-second treatment cooldown elapsed.

**Result and state effects:** Consume medicine, restore up to 35 health, clear sick, set treatment time.

**Failure and integration notes:** colony treatment unavailable.

## ColonyStatus

```go
func ColonyStatus(id int)string
```

**Access:** Read.

**Parameters and requirements:** id

**Result and state effects:** v1|hive ID|health|population|ready|waxReady|lastFeed|wateredUntil.

**Failure and integration notes:** missing for absent/non-colony; projected care not persisted.

## ApiaryState

```go
func ApiaryState(owner address)string
```

**Access:** Read.

**Parameters and requirements:** owner

**Result and state effects:** v1|tank water|honey|beeswax|hive ID,colony ID per owned hive.

**Failure and integration notes:** unclaimed; colony ID 0 denotes empty hive.

## WaterBeeColony

```go
func WaterBeeColony(cur realm,id int)
```

**Access:** Colony owner.

**Parameters and requirements:** Assigned matching hive; tank water >=1; water window expired or thirst >=35.

**Result and state effects:** Consume water, reset thirst, set 300-second window.

**Failure and integration notes:** assigned hive required; water unavailable.

## SupplementBeeColony

```go
func SupplementBeeColony(cur realm,id int)
```

**Access:** Colony owner.

**Parameters and requirements:** Assigned hive; syrup >=1; hunger nonzero; 120-second supplement cooldown.

**Result and state effects:** Consume syrup, reduce hunger by 40, increase strength by 8, set timestamp.

**Failure and integration notes:** assigned hive required; supplement unavailable.

## CleanHive

```go
func CleanHive(cur realm,id int)
```

**Access:** Colony owner.

**Parameters and requirements:** Assigned hive, cleanliness below 100.

**Result and state effects:** Set cleanliness to 100.

**Failure and integration notes:** assigned hive required; already clean.

## SmokeHive

```go
func SmokeHive(cur realm,id int)
```

**Access:** Colony owner.

**Parameters and requirements:** Assigned hive, wood >=1, mature active honey job, not smoked for that job.

**Result and state effects:** Consume wood, increase strength/quality by 5 each, additional 5 each if smoker used, set timestamp.

**Failure and integration notes:** assigned hive required; smoke unavailable.

## ColonyCareState

```go
func ColonyCareState(id int)string
```

**Access:** Read.

**Parameters and requirements:** id

**Result and state effects:** v1|health,hunger,thirst,cleanliness,strength,quality,population|sick|lastSmoke.

**Failure and integration notes:** missing for absent/non-colony; projected state.

## RenewQueen

```go
func RenewQueen(cur realm,id int)
```

**Access:** Colony owner.

**Parameters and requirements:** Assigned hive, idle/no wax, not sick, health >=50, 7-day cooldown; 2 syrup, 1 flower, 8 Coin in base source.

**Result and state effects:** Consume inputs and Coin, record maintenance, add 25 strength (clamped), update queen timestamp. No NFT mint.

**Failure and integration notes:** queen renewal unavailable; queen payment.

## QueenState

```go
func QueenState(id int)string
```

**Access:** Read.

**Parameters and requirements:** id

**Result and state effects:** v1|lastQueen Unix seconds.

**Failure and integration notes:** missing for absent/non-colony; 0 means no renewal recorded.

## Integration sequence

Read RanchEstateCapacity and ApiaryState; acquire hive and colony through separate confirmed purchases; assign using actual IDs. Fill water, inspect care, feed, wait for chain readiness, collect honey then wax. Refresh both inventory and colony state after each receipt. For splitting see [feed and split](ranch-feed.md). Do not claim a queen NFT or a guaranteed honey return.
