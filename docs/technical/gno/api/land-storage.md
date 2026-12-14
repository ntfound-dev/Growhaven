# Land expansion and warehouse capacity

Selected property and storage exports. Base source constants: maximum 24 land slots, land cost 60 Coin, base warehouse 48 units, maximum 240, upgrade +24 at 40 Coin. V013 changes base land six to one; later economy assembly can alter prices or capacities. Read release-specific terms and do not hardcode these baseline values for signed purchases. Base property NFT is permanent; expansion property is separate.

Source: [`world/continuation.gno`](../../../../contracts/gno/world/continuation.gno). Reviewed against [source commit f91f4c6](https://github.com/ntfound-dev/Growhaven/tree/f91f4c6527eddb32301a93da531c4bb0a8331219). Selected exports only; other functions in the source module are outside this page. `cur realm` is runtime-provided. Shared guard errors may propagate. No native tests or assembled ABI verification were performed in this documentation pass.

[Release status](../current-status.md) · [Invariants](../invariants.md) · [V013 builder](../../../../tools/release/prepare/prepare-v013-release.py) · [V015 builder](../../../../tools/release/prepare/prepare-v015-release.py) · [Unified builder](../../../../tools/release/prepare/prepare-unified-economy-release.py)

## Function index

- [ExpandLand](#expandland)
- [UpgradeWarehouse](#upgradewarehouse)
- [LandState](#landstate)

## ExpandLand

```go
func ExpandLand(cur realm)
```

**Access:** Farm caller.

**Parameters and requirements:** Capacity below maximum, sufficient Coin, NFT supply headroom; property purchase guards including Farmer starter title in V013+.

**Result and state effects:** Initialize property ledger if required; buy land expansion NFT, charge Coin, update capacity through canonical purchase.

**Failure and integration notes:** land expansion unavailable; property purchase/ownership/title guard failures.

## UpgradeWarehouse

```go
func UpgradeWarehouse(cur realm)
```

**Access:** Farm caller.

**Parameters and requirements:** Warehouse below maximum, sufficient Coin.

**Result and state effects:** Charge cost, record investment, increase warehouse capacity by 24 in base source.

**Failure and integration notes:** warehouse limit; insufficient coin.

## LandState

```go
func LandState(owner address)string
```

**Access:** Read.

**Parameters and requirements:** owner

**Result and state effects:** v1|capacity|ready,watered per land slot.

**Failure and integration notes:** unclaimed; use LandCropState for crop kind/fertilizer.
