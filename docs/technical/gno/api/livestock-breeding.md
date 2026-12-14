# Livestock breeding and growth

One breeding job per species per farm; parent NFTs are locked until settlement and capacity includes the reserved offspring. No offspring mint at start. Base hen incubation is 3600 seconds, cooldown 86400 seconds, cost 6 Coin and one egg. Cow gestation is 86400 seconds, cooldown 604800 seconds, cost 12 Coin and one cattleFeed. Offspring sex is deterministic by token ID parity, not randomness. Maturity requires the timestamp and at least three growth feeds; base juvenile duration is 86400 seconds for hens and 172800 for cows.

Source: [`world/v01-ranch-breeding.gno`](../../../../contracts/gno/world/v01-ranch-breeding.gno). Reviewed against [source commit ac36bcb](https://github.com/ntfound-dev/Growhaven/tree/ac36bcbbd0b56ce785ebe307097f1dbf46bd6377). All exports in this source module are covered. This is not an assembled ABI or deployment verification. `cur realm` is supplied by runtime; common caller and lower-level errors may propagate. Amounts are integer game units, times Unix seconds. Native tests were not run in this pass.

[Release status](../current-status.md) · [Invariants](../invariants.md) · [Unified builder](../../../../tools/release/prepare/prepare-unified-economy-release.py)

## Function index

- [BuyBreedingMale](#buybreedingmale)
- [StartLivestockBreeding](#startlivestockbreeding)
- [FinishLivestockBreeding](#finishlivestockbreeding)
- [BreedingState](#breedingstate)
- [AnimalGrowthState](#animalgrowthstate)

## BuyBreedingMale

```go
func BuyBreedingMale(cur realm,kind string)int
```

**Access:** Primary Rancher.

**Parameters and requirements:** kind hen or cow; underlying animal purchase funds, capacity and NFT mint conditions.

**Result and state effects:** Buy animal through canonical purchase and initialize male care; return NFT ID.

**Failure and integration notes:** primary Rancher required; invalid breeding species; purchase errors.

## StartLivestockBreeding

```go
func StartLivestockBreeding(cur realm,mother,father int)
```

**Access:** Parent owner.

**Parameters and requirements:** Distinct owned unlisted same-species parents, female mother and male father; idle, no pending manure, no existing species job or parent lock; free capacity; adult, enabled, not sick, health >=80, hunger/thirst <=35, cleanliness >=50, cooldown elapsed; Coin and input stock.

**Result and state effects:** Consume input and Coin, update parent cooldowns, reserve job and offspring capacity, record work.

**Failure and integration notes:** breeding capacity or parents unavailable; breeding care or funds unavailable; breeding supplies unavailable; breeding payment; ownership guard.

## FinishLivestockBreeding

```go
func FinishLivestockBreeding(cur realm,kind string)int
```

**Access:** Primary Rancher.

**Parameters and requirements:** Valid species; initialized ledger and NFT headroom; due job; parents still owned; capacity including reservation valid; free animal slot.

**Result and state effects:** Mint juvenile NFT, initialize care and growth deadline, record ownership, clear job; return ID.

**Failure and integration notes:** breeding unavailable; offspring not ready; offspring capacity; ledger error.

## BreedingState

```go
func BreedingState(owner address)string
```

**Access:** Read.

**Parameters and requirements:** owner

**Result and state effects:** v1|hen mother,father,ready|cow mother,father,ready.

**Failure and integration notes:** unclaimed; zero ready denotes no job.

## AnimalGrowthState

```go
func AnimalGrowthState(id int)string
```

**Access:** Read.

**Parameters and requirements:** id

**Result and state effects:** v1|sex|stage (adult/juvenile)|matureAt|growthFeeds|lastBreed.

**Failure and integration notes:** missing for absent or bee colony. Stage uses network clock and feed count.
