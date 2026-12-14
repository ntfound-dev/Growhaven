# GROW service offers and settlement

Split Market source (historical original GROW dependency); V016 unifies World and Market, makes delivery callbacks private and adjusts actor/custody boundaries. GROW amounts are atomic (six decimals). One offer per provider and known Cafe item, plus repair. TTL 60–604800 seconds for positive quotes; amount 0 and TTL 0 cancel. Revisions are monotonic, preventing stale offer replay. No public activation or new canonical token authorization implied.

Source: [`settlement/services.gno`](../../../../contracts/gno/settlement/services.gno). Reviewed against [source commit 061b637](https://github.com/ntfound-dev/Growhaven/tree/061b637ecfb6a26292ebeaf0d79c2d8a7bc5d05a). All exports of this source module are described. `cur realm` is runtime-provided. Shared guard and lower-level errors may propagate. Native tests and assembled ABI verification were not performed in this documentation pass.

[Release status](../current-status.md) · [Invariants](../invariants.md) · [Economy builder](../../../../tools/release/prepare/prepare-economy-release.py) · [Unified builder](../../../../tools/release/prepare/prepare-unified-economy-release.py)

## Function index

- [SetGrowCafeMenu](#setgrowcafemenu)
- [SetGrowRepairOffer](#setgrowrepairoffer)
- [GrowServiceOffer](#growserviceoffer)
- [BuyGrowCafeMeal](#buygrowcafemeal)
- [BuyGrowRepair](#buygrowrepair)

## SetGrowCafeMenu

```go
func SetGrowCafeMenu(cur realm,item string,amount,ttl int64)
```

**Access:** Authenticated provider wallet.

**Parameters and requirements:** Item not repair; Cafe eligibility; amount within listing limit; valid TTL/cancellation; revision headroom.

**Result and state effects:** Set quote amount/deadline, increment revision; record market actor. No stock reservation.

**Failure and integration notes:** invalid Cafe item; invalid GROW service offer; service revision exhausted.

## SetGrowRepairOffer

```go
func SetGrowRepairOffer(cur realm,amount,ttl int64)
```

**Access:** Authenticated provider wallet.

**Parameters and requirements:** Repair eligibility; same amount, TTL and revision guards.

**Result and state effects:** Set repair quote or cancel; increment revision.

**Failure and integration notes:** invalid GROW service offer; service revision exhausted.

## GrowServiceOffer

```go
func GrowServiceOffer(provider address,item string)string
```

**Access:** Read.

**Parameters and requirements:** provider, item

**Result and state effects:** v1|amountMicroGrow|deadline|revision.

**Failure and integration notes:** Unset defaults to zeros; a nonzero quote may be expired.

## BuyGrowCafeMeal

```go
func BuyGrowCafeMeal(cur realm,chef address,item string,dine bool,amount,deadline,revision int64)
```

**Access:** Authenticated buyer wallet.

**Parameters and requirements:** Known non-repair item; distinct provider; exact positive amount, deadline and revision match unexpired offer; exact allowance and enough GROW; actual delivery guards.

**Result and state effects:** Transfer GROW to Chef, deliver takeaway/dine-in and record GROW trade category 2. Failed delivery must roll back payment in signed transaction.

**Failure and integration notes:** invalid Cafe item; GROW service quote unavailable; exact GROW allowance required; callback and token errors.

## BuyGrowRepair

```go
func BuyGrowRepair(cur realm,maker address,id int,snapshot string,amount,deadline,revision int64)
```

**Access:** Authenticated buyer wallet.

**Parameters and requirements:** Distinct provider; exact active quote, allowance and balance; tool ID and repair snapshot must satisfy delivery guards.

**Result and state effects:** Transfer GROW, execute repair and record GROW trade category 3. No Coin purchase.

**Failure and integration notes:** GROW service quote unavailable; exact GROW allowance required; repair snapshot/delivery and token errors.
