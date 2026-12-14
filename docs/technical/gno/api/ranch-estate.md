# Ranch expansion and capacity

GH_PROPERTY expansion kinds coopExpansion, barnExpansion and apiaryLand. Base capacities by tier are 3, 6, 12, 24; base expansion prices 60, 120, 240 Coin respectively. These source constants may differ from assembled release terms. Only tail expansion may leave and only if remaining capacity covers usage. Listing tail expansion reserves its capacity. Chicken/cattle usage includes pending breeding reservation; apiary usage is max(hives, colonies).

Source: [`world/v01-ranch-property.gno`](../../../../contracts/gno/world/v01-ranch-property.gno). Reviewed against [source commit ac36bcb](https://github.com/ntfound-dev/Growhaven/tree/ac36bcbbd0b56ce785ebe307097f1dbf46bd6377). All exports in this source module are covered. This is not an assembled ABI or deployment verification. `cur realm` is supplied by runtime; common caller and lower-level errors may propagate. Amounts are integer game units, times Unix seconds. Native tests were not run in this pass.

[Release status](../current-status.md) · [Invariants](../invariants.md) · [Unified builder](../../../../tools/release/prepare/prepare-unified-economy-release.py)

## Function index

- [BuyRanchExpansion](#buyranchexpansion)
- [RanchEstateCapacity](#ranchestatecapacity)

## BuyRanchExpansion

```go
func BuyRanchExpansion(cur realm,kind string)int
```

**Access:** Primary Rancher.

**Parameters and requirements:** Recognized kind; initialized property ledger, NFT headroom; tier below 3 expansions; existing tail not listed; sufficient Coin for current tier.

**Result and state effects:** Mint property NFT, pay Coin, record investment and append expansion ID; return ID.

**Failure and integration notes:** ranch expansion unavailable; ranch expansion limit or funds; ranch expansion payment; ledger error.

## RanchEstateCapacity

```go
func RanchEstateCapacity(owner address)string
```

**Access:** Read.

**Parameters and requirements:** owner

**Result and state effects:** v1|coopExpansion,tier,usage,usable|barnExpansion,tier,usage,usable|apiaryLand,tier,usage,usable. Tier begins at 1.

**Failure and integration notes:** unclaimed. Usable can be lower than nominal while tail listed. Not a count of empty slots.
