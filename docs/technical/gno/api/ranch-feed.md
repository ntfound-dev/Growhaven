# Feed processing and colony splitting

One feed job per Rancher; 1–3 batches. Base recipes per batch: hay = 2 grass to 2 hay in 60 seconds; poultryFeed = 1 corn + 1 wheat to 2 feed in 90 seconds; cattleFeed = 2 hay + 1 corn to 2 feed in 120 seconds. Duration scales by batch count. Colony splitting uses existing productive NFT ownership, not a second bee ledger.

Source: [`world/v01-ranch-feed.gno`](../../../../contracts/gno/world/v01-ranch-feed.gno). Reviewed against [source commit ac36bcb](https://github.com/ntfound-dev/Growhaven/tree/ac36bcbbd0b56ce785ebe307097f1dbf46bd6377). All exports in this source module are covered. This is not an assembled ABI or deployment verification. `cur realm` is supplied by runtime; common caller and lower-level errors may propagate. Amounts are integer game units, times Unix seconds. Native tests were not run in this pass.

[Release status](../current-status.md) · [Invariants](../invariants.md) · [Unified builder](../../../../tools/release/prepare/prepare-unified-economy-release.py)

## Function index

- [StartRanchFeed](#startranchfeed)
- [CollectRanchFeed](#collectranchfeed)
- [RanchFeedState](#ranchfeedstate)
- [SplitColony](#splitcolony)

## StartRanchFeed

```go
func StartRanchFeed(cur realm,kind string,batches int)
```

**Access:** Farm caller.

**Parameters and requirements:** Primary Rancher; supported kind; batches 1–3; idle job; all inputs available.

**Result and state effects:** Consume ingredients and store output amount and ready time; work.

**Failure and integration notes:** feed processing unavailable; feed ingredient unavailable.

## CollectRanchFeed

```go
func CollectRanchFeed(cur realm)
```

**Access:** Farm caller.

**Parameters and requirements:** Primary Rancher; active due job; amount 1–6; warehouse and output stock headroom.

**Result and state effects:** Credit processed feed, clear job, record daily work.

**Failure and integration notes:** feed not ready or warehouse full; feed inventory limit.

## RanchFeedState

```go
func RanchFeedState(owner address)string
```

**Access:** Read.

**Parameters and requirements:** owner

**Result and state effects:** v1|job kind,amount,ready|hay,n|poultryFeed,n|cattleFeed,n.

**Failure and integration notes:** unclaimed; idle job uses zero ready.

## SplitColony

```go
func SplitColony(cur realm,id,hive int)int
```

**Access:** Colony owner.

**Parameters and requirements:** Parent assigned to matching hive; distinct owned unlisted empty destination hive; idle, no wax pending; healthy, health/strength >=80, population >=1600, hunger/thirst <=35; 7-day cooldown; colony and NFT capacity, free slot, 2 sugarSyrup and 10 Coin in base source.

**Result and state effects:** Mint child NFT, charge supplies/Coin, move half parent population (integer floor) to child, lower parent strength by 15, set both cooldowns, assign child to destination; return ID.

**Failure and integration notes:** colony split unavailable; colony split capacity or supplies; asset capacity; colony split payment; owner/ledger errors.
