# World and GROW settlement boundary

The pre-unification World exposes narrowly authorized callbacks for the configured Market realm. They are not player endpoints and cannot be called with fabricated actor context. The V016 builder turns the four mutation callbacks below into private internal helpers and removes the crossing authorization interface. The three eligibility/terms reads are source declarations; verify their exact assembled names. GROW stock delivery uses shared warehouse accounting, not Coin orders or Coin escrow.

Source: [`world/market.gno`](../../../../contracts/gno/world/market.gno). Reviewed against [source commit 3628b8b](https://github.com/ntfound-dev/Growhaven/tree/3628b8b7ec1e1dfb87428ecfb2d240232b8fd325). Selected source exports. `cur realm` is runtime-provided; shared actor, lower-level and release-specific errors may propagate. This is not a verified assembled ABI or live availability proof. Native tests were not run in this pass.

[Release status](../current-status.md) · [Invariants](../invariants.md) · [Unified builder](../../../../tools/release/prepare/prepare-unified-economy-release.py)

## Function index

- [MarketDeliverCommodity](#marketdelivercommodity)
- [GrowCommodityAvailable](#growcommodityavailable)
- [GrowOrderTermsValid](#growordertermsvalid)
- [GrowOrderSellerEligible](#growordersellereligible)
- [MarketReserveOrder](#marketreserveorder)
- [MarketReleaseOrder](#marketreleaseorder)
- [MarketDeliverOrder](#marketdeliverorder)

## MarketDeliverCommodity

```go
func MarketDeliverCommodity(cur realm,buyer,seller address,item string,quantity int)
```

**Access:** Configured settlement realm only in split source; private in V016.

**Parameters and requirements:** Exact current World and previous Market package paths; distinct participants; recognized item; quantity 1–100; both farms; seller stock and buyer capacity/headroom.

**Result and state effects:** Move existing commodity stock from seller to buyer. Payment is managed by settlement caller.

**Failure and integration notes:** unauthorized GROW market; invalid GROW goods; claim first; GROW goods or capacity unavailable.

## GrowCommodityAvailable

```go
func GrowCommodityAvailable(owner address,item string,quantity int)bool
```

**Access:** Read.

**Parameters and requirements:** owner,item,quantity

**Result and state effects:** True when farm exists, item tradeable, quantity in bounds and available stock >= quantity.

**Failure and integration notes:** False otherwise; no reservation or buyer capacity guarantee.

## GrowOrderTermsValid

```go
func GrowOrderTermsValid(item string,quantity int,workshop bool)bool
```

**Access:** Read.

**Parameters and requirements:** item,quantity,workshop

**Result and state effects:** True for tradeable item and quantity 1–100; workshop additionally needs Craftsman recipe and quantity <= business batch limit.

**Failure and integration notes:** Does not verify funds or farm capacity.

## GrowOrderSellerEligible

```go
func GrowOrderSellerEligible(owner address,workshop bool)bool
```

**Access:** Read.

**Parameters and requirements:** owner,workshop

**Result and state effects:** True for existing farm; workshop requires primary Craftsman.

**Failure and integration notes:** Not stock or settlement readiness proof.

## MarketReserveOrder

```go
func MarketReserveOrder(cur realm,buyer address,item string,quantity int,workshop bool)
```

**Access:** Configured Market realm; private in V016.

**Parameters and requirements:** Authorized context, buyer farm, valid terms and warehouse capacity.

**Result and state effects:** Increase buyer orderReserved by quantity.

**Failure and integration notes:** unauthorized GROW market; GROW order capacity unavailable.

## MarketReleaseOrder

```go
func MarketReleaseOrder(cur realm,buyer address,quantity int)
```

**Access:** Configured Market realm; private in V016.

**Parameters and requirements:** Authorized context, buyer farm, positive quantity and sufficient reserved amount.

**Result and state effects:** Decrease orderReserved by quantity; payment/refund handled by Market.

**Failure and integration notes:** unauthorized GROW market; GROW order reservation unavailable.

## MarketDeliverOrder

```go
func MarketDeliverOrder(cur realm,buyer,seller address,item string,quantity int,workshop bool)
```

**Access:** Configured Market realm; private in V016.

**Parameters and requirements:** Authorized context; distinct existing participants; valid terms and eligible seller; buyer reservation >= quantity; canonical stock-transfer guards.

**Result and state effects:** Release this order's quantity reservation then transfer commodity. Rejected signed delivery must roll back reservation and all payment changes.

**Failure and integration notes:** unauthorized GROW market; GROW order delivery unavailable; canonical delivery errors.
