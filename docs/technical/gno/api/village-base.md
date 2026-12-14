# Farm balance, village visits and basic trade

Visit permission is gameplay consent, not data confidentiality. Public chain reads remain possible. Legacy render text is not a current financial policy or deployment guarantee.

Source: [`world/valley.gno`](../../../../contracts/gno/world/valley.gno), [source commit 7536639](https://github.com/ntfound-dev/Growhaven/tree/7536639564a62ed42f22846a11b778f1cac03f4c). Selected source exports; companion references cover other declarations. `cur realm` is runtime-provided. Not assembled ABI or live verification. Native tests not run in this documentation pass.

[Release status](../current-status.md) · [Invariants](../invariants.md)

## Function index

- [BuySeed](#buyseed)
- [SellWheat](#sellwheat)
- [FarmCount](#farmcount)
- [Balance](#balance)
- [Render](#render)
- [SetVisitPermission](#setvisitpermission)
- [CanVisit](#canvisit)

## BuySeed

```go
func BuySeed(cur realm)
```

**Access:** Farm caller.

**Parameters and requirements:** Existing farm and canonical seed purchase guard (Coin, capacity, quota as assembled).

**Result and state effects:** Buy seed via helper; no production job.

**Failure and integration notes:** invalid realm; claim first; purchase guards.

## SellWheat

```go
func SellWheat(cur realm)
```

**Access:** Farm caller.

**Parameters and requirements:** Existing farm, positive wheat stock and quota; quantity chosen as min(stock, remaining sale units).

**Result and state effects:** Sell via canonical NPC sale path, issue Coin and update tutorial if eligible.

**Failure and integration notes:** invalid realm; claim first; sale and budget guards.

## FarmCount

```go
func FarmCount() int
```

**Access:** Read.

**Parameters and requirements:** None.

**Result and state effects:** Lifetime claimed farm count.

**Failure and integration notes:** Not active or unique human users.

## Balance

```go
func Balance(owner address) string
```

**Access:** Read.

**Parameters and requirements:** owner.

**Result and state effects:** coins,seeds,wheat without version prefix.

**Failure and integration notes:** unclaimed; excludes locked Coin.

## Render

```go
func Render(path string) string
```

**Access:** Read.

**Parameters and requirements:** path (ignored).

**Result and state effects:** Markdown realm summary with farm count.

**Failure and integration notes:** Static text; not an API schema or financial authorization.

## SetVisitPermission

```go
func SetVisitPermission(cur realm,allowed bool)
```

**Access:** Farm caller.

**Parameters and requirements:** allowed boolean, existing farm.

**Result and state effects:** Set own gameplay visit flag; no ownership transfer.

**Failure and integration notes:** Shared caller guard.

## CanVisit

```go
func CanVisit(owner address)bool
```

**Access:** Read.

**Parameters and requirements:** owner.

**Result and state effects:** True if farm exists and allows visits.

**Failure and integration notes:** False otherwise; not a privacy or security boundary.
