# Chicken NFT lifecycle

Selected exports from [assets.gno](../../../../contracts/gno/world/assets.gno), source [commit ac36bcb](https://github.com/ntfound-dev/Growhaven/tree/ac36bcbbd0b56ce785ebe307097f1dbf46bd6377). Base prices are 12 Coin. Release assembly can alter guards and economics. Managed production uses the same NFT and the [livestock care module](livestock-care.md); no parallel livestock ledger. Native execution not verified in this pass.

## Function index

- [BuyHen](#buyhen)
- [FeedHen](#feedhen)
- [CollectHen](#collecthen)

## BuyHen

```go
func BuyHen(cur realm)int
```

**Access:** Farm caller.

**Parameters and requirements:** Existing farm, sufficient Coin, species capacity, NFT and free asset slot headroom; release-specific role/title guards.

**Result and state effects:** Initialize productive ledger, purchase/mint animal and return ID; primary Rancher purchase initializes care.

**Failure and integration notes:** Purchase unavailable, ledger or care initialization errors.

## FeedHen

```go
func FeedHen(cur realm,id int)
```

**Access:** Owner.

**Parameters and requirements:** Existing eligible idle animal; legacy feed conditions only. Managed animals must use FeedLivestock.

**Result and state effects:** Legacy feed starts the production job using canonical stock and clock.

**Failure and integration notes:** Managed care guard or legacy feed rejection. Do not use as a managed feeding shortcut.

## CollectHen

```go
func CollectHen(cur realm,id int)
```

**Access:** Owner.

**Parameters and requirements:** Existing owned mature production job; managed branch requires eligible female, due timer and warehouse/stock headroom.

**Result and state effects:** Collect eggs once, clear job. Managed branch projects care, applies quality-based output and tool benefit; collect manure separately.

**Failure and integration notes:** Ownership/readiness/capacity rejection; managed branch livestock not ready or warehouse full.
