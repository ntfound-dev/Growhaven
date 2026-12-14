# GROW custom orders and custody

Split source uses real GROW escrow at the settlement address, with separate conversion reserve. V016 adds staking principal to custody and order headroom checks; GrowCustodyState surplus subtracts staking principal in that candidate, while GrowStakeCustody provides the explicit five-field liability breakdown. Base buyer/seller index capacity 10/3, TTL 60–604800 seconds, amount 1–1e12 atomic GROW, combined liability ceiling 1e14 atomic. No administrator sweep, mint or authorization to spend unsolicited deposits. All writes require direct authenticated wallet in split source. V016 is an inert candidate, not public activation.

Source: [`settlement/orders.gno`](../../../../contracts/gno/settlement/orders.gno). Reviewed against [source commit 3628b8b](https://github.com/ntfound-dev/Growhaven/tree/3628b8b7ec1e1dfb87428ecfb2d240232b8fd325). All exports of this source module are described. `cur realm` is runtime-provided; shared actor, lower-level and release-specific errors may propagate. This is not a verified assembled ABI or live availability proof. Native tests were not run in this pass.

[Release status](../current-status.md) · [Invariants](../invariants.md) · [Unified builder](../../../../tools/release/prepare/prepare-unified-economy-release.py)

## Function index

- [CreateGrowOrder](#creategroworder)
- [AcceptGrowOrder](#acceptgroworder)
- [ReleaseGrowOrder](#releasegroworder)
- [DeliverGrowOrder](#delivergroworder)
- [CancelGrowOrder](#cancelgroworder)
- [ExpireGrowOrder](#expiregroworder)
- [GrowOrderCount](#growordercount)
- [GrowOrder](#groworder)
- [GrowOrders](#groworders)
- [ActiveGrowOrders](#activegroworders)
- [GrowCustodyState](#growcustodystate)

## CreateGrowOrder

```go
func CreateGrowOrder(cur realm,item string,quantity int,amount,ttl int64,workshop bool)int
```

**Access:** Buyer wallet.

**Parameters and requirements:** Valid item/quantity/workshop terms, ID and buyer index headroom, positive bounded amount and TTL, liability capacity, exact allowance and sufficient balance; pre-existing custody valid; buyer warehouse room.

**Result and state effects:** Reserve warehouse units, transfer buyer GROW to realm, increase order liability, create OPEN record and buyer index, recheck custody; return ID.

**Failure and integration notes:** invalid GROW order; exact GROW allowance required; GROW custody invariant; capacity/token/index errors.

## AcceptGrowOrder

```go
func AcceptGrowOrder(cur realm,id int,buyer address,item string,quantity int,amount,deadline int64,workshop bool)
```

**Access:** Seller wallet.

**Parameters and requirements:** OPEN unexpired order; distinct buyer; exact buyer,item,quantity,amount,deadline,workshop; seller slot and eligibility.

**Result and state effects:** Set ACCEPTED, record seller and seller index. No payment or seller stock reservation.

**Failure and integration notes:** GROW order acceptance unavailable; index errors.

## ReleaseGrowOrder

```go
func ReleaseGrowOrder(cur realm,id int)
```

**Access:** Accepted seller.

**Parameters and requirements:** ACCEPTED unexpired record, matching seller.

**Result and state effects:** Remove seller index, clear seller, return OPEN; leave buyer escrow and capacity reserved.

**Failure and integration notes:** GROW order release unavailable; index errors.

## DeliverGrowOrder

```go
func DeliverGrowOrder(cur realm,id int)
```

**Access:** Accepted seller.

**Parameters and requirements:** ACCEPTED unexpired order, matching seller; custody valid, actual commodity delivery and capacity valid.

**Result and state effects:** Deliver goods and release reservation; remove active indexes, reduce order liability, mark COMPLETED, transfer escrow to seller, record commodity telemetry and recheck custody.

**Failure and integration notes:** GROW order delivery unavailable; GROW custody invariant; delivery, escrow, token and index errors.

## CancelGrowOrder

```go
func CancelGrowOrder(cur realm,id int)
```

**Access:** Buyer wallet.

**Parameters and requirements:** OPEN unexpired order owned by caller; custody/refund invariants.

**Result and state effects:** Release warehouse reservation, remove index, decrement liability, mark CANCELLED, return exact escrow to buyer and recheck custody.

**Failure and integration notes:** GROW order cancellation unavailable; custody/escrow/index/callback/token errors.

## ExpireGrowOrder

```go
func ExpireGrowOrder(cur realm,id int)
```

**Access:** Any direct wallet.

**Parameters and requirements:** OPEN or ACCEPTED order at/after deadline; valid custody and escrow.

**Result and state effects:** Same refund to recorded buyer, clear seller index if accepted, mark EXPIRED. Caller cannot choose recipient.

**Failure and integration notes:** GROW order expiry unavailable; custody/escrow/index/callback/token errors.

## GrowOrderCount

```go
func GrowOrderCount()int
```

**Access:** Read.

**Parameters and requirements:** None

**Result and state effects:** Lifetime sequence.

**Failure and integration notes:** Not active order count.

## GrowOrder

```go
func GrowOrder(id int)string
```

**Access:** Read.

**Parameters and requirements:** id

**Result and state effects:** v1|id|status|buyer|seller|item|quantity|atomic amount|deadline|workshop.

**Failure and integration notes:** missing if absent; seller empty before acceptance.

## GrowOrders

```go
func GrowOrders(start,limit int)string
```

**Access:** Read.

**Parameters and requirements:** start,limit (1–25)

**Result and state effects:** v1|next cursor then newline-separated unexpired OPEN GrowOrder rows.

**Failure and integration notes:** invalid range; sparse pages possible.

## ActiveGrowOrders

```go
func ActiveGrowOrders(owner address)string
```

**Access:** Read.

**Parameters and requirements:** owner

**Result and state effects:** v1|comma-separated buyer IDs|seller IDs.

**Failure and integration notes:** Elapsed obligations remain indexed until explicit closure.

## GrowCustodyState

```go
func GrowCustodyState()string
```

**Access:** Read.

**Parameters and requirements:** None

**Result and state effects:** v1|conversion reserve|order liability|actual balance|unallocated surplus (atomic). In V016 surplus also subtracts staking principal.

**Failure and integration notes:** Negative surplus indicates inconsistent custody, not available funds; V016 use [GrowStakeCustody](staking.md#growstakecustody) for complete liabilities.

## Settlement invariants

Custody balance must cover conversion reserve plus order liability (and V016 staking principal). Order creation increases token balance and liability equally; delivery/refund reduces both equally. Payment is never directed by an arbitrary caller. Shared World warehouse reservation is released exactly once. The fixed order indexes must track every OPEN/ACCEPTED obligation; terminal records are retained but removed from active indexes. Use the exact token identity and realm address for allowance. See [World boundary](market-boundary.md).
