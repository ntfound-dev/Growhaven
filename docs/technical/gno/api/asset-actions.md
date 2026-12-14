# Animal portfolio and legacy batch operations

GH_ASSET shares one monotonic ID sequence across species. Managed animals use individual care operations, not generic batch feed. Source transfer guards and recipient capacity apply regardless of client UI.

Source: [`world/assets.gno`](../../../../contracts/gno/world/assets.gno), [source commit 7536639](https://github.com/ntfound-dev/Growhaven/tree/7536639564a62ed42f22846a11b778f1cac03f4c). Selected source exports; companion references cover other declarations. `cur realm` is runtime-provided. Not assembled ABI or live verification. Native tests not run in this documentation pass.

[Release status](../current-status.md) · [Invariants](../invariants.md)

## Function index

- [TransferAsset](#transferasset)
- [AssetCount](#assetcount)
- [Asset](#asset)
- [RanchCapacity](#ranchcapacity)
- [FeedAssetsBatch](#feedassetsbatch)
- [CollectAssetsBatch](#collectassetsbatch)

## TransferAsset

```go
func TransferAsset(cur realm,id int,recipient address)
```

**Access:** Owner.

**Parameters and requirements:** id, distinct recipient farm; actual ownership, idle/unlisted, no managed manure, hive or breeding locks, recipient capacity.

**Result and state effects:** Canonical NFT transfer and index/count changes; no payment.

**Failure and integration notes:** asset missing; transfer unavailable; managed recipient and ledger guards.

## AssetCount

```go
func AssetCount()int
```

**Access:** Read.

**Parameters and requirements:** None.

**Result and state effects:** Lifetime shared animal ID sequence.

**Failure and integration notes:** Not current animal count by species.

## Asset

```go
func Asset(id int)string
```

**Access:** Read.

**Parameters and requirements:** id.

**Result and state effects:** v1|id|kind|owner|ready timestamp.

**Failure and integration notes:** missing absent; no care data.

## RanchCapacity

```go
func RanchCapacity(owner address)string
```

**Access:** Read.

**Parameters and requirements:** owner.

**Result and state effects:** v1|active jobs|Rancher facility capacity|owned hens|owned cows.

**Failure and integration notes:** unclaimed; elapsed uncollected jobs count active; not species expansion capacity.

## FeedAssetsBatch

```go
func FeedAssetsBatch(cur realm,first,second,third int)
```

**Access:** Owner.

**Parameters and requirements:** One to three distinct positive IDs, trailing zero sentinels only; owned idle unlisted unmanaged hen/cow, not primary Rancher, aggregate corn and job/fee capacity.

**Result and state effects:** Start each eligible legacy job at same chain time; consume 1 corn per hen, 2 per cow.

**Failure and integration notes:** invalid productive batch IDs; duplicate productive ID; asset unavailable; managed animals use individual care actions; asset busy or listed; empty productive batch; ranch feed or shared capacity unavailable.

## CollectAssetsBatch

```go
func CollectAssetsBatch(cur realm,first,second,third int)
```

**Access:** Owner.

**Parameters and requirements:** Same ID rules; unmanaged mature jobs, aggregate warehouse, stock and manure buffer headroom.

**Result and state effects:** Settle individual legacy outputs and manure once per job.

**Failure and integration notes:** asset not ready; inventory limit; shared ID/owner guards.
