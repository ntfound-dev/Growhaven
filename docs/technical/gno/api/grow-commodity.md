# GROW fixed-price commodity listings

Split settlement source uses original GROW token (six decimals). Whole-lot price is atomic GROW; max 10 active seller listings, 1 billion IDs, price 1–1e12 atomic, TTL 60–604800 seconds. Listing only checks current stock; it does NOT lock goods or reserve buyer capacity. A seller can use inventory before purchase, so the authoritative delivery must recheck stock. Public activation is not established by these source declarations; V016 merges settlement with World.

Source: [`settlement/market.gno`](../../../../contracts/gno/settlement/market.gno). Reviewed against [source commit 3628b8b](https://github.com/ntfound-dev/Growhaven/tree/3628b8b7ec1e1dfb87428ecfb2d240232b8fd325). All exports of this source module are described. `cur realm` is runtime-provided; shared actor, lower-level and release-specific errors may propagate. This is not a verified assembled ABI or live availability proof. Native tests were not run in this pass.

[Release status](../current-status.md) · [Invariants](../invariants.md) · [Unified builder](../../../../tools/release/prepare/prepare-unified-economy-release.py)

## Function index

- [ListCommodity](#listcommodity)
- [BuyCommodity](#buycommodity)
- [CancelCommodity](#cancelcommodity)
- [ExpireCommodity](#expirecommodity)
- [InitializeMarket](#initializemarket)
- [MarketActor](#marketactor)
- [ListingCount](#listingcount)
- [ActiveListings](#activelistings)
- [Listing](#listing)
- [Listings](#listings)

## ListCommodity

```go
func ListCommodity(cur realm,item string,quantity int,amount,ttl int64)int
```

**Access:** Direct wallet seller.

**Parameters and requirements:** ID and seller active-count headroom; positive bounded atomic amount, valid TTL, currently available trade item/quantity.

**Result and state effects:** Create OPEN record, increase count and sequence; return ID. No stock escrow or payment.

**Failure and integration notes:** invalid GROW listing; direct wallet required.

## BuyCommodity

```go
func BuyCommodity(cur realm,id int,seller address,item string,quantity int,amount,deadline int64)
```

**Access:** Direct wallet buyer.

**Parameters and requirements:** OPEN unexpired record; distinct buyer; exact seller,item,quantity,amount,deadline; exact allowance and sufficient token balance; delivery stock/capacity valid.

**Result and state effects:** Transfer GROW directly to seller, deliver goods, record commodity GROW trade, end listing SOLD and decrement count. Rejected signed delivery must roll back payment and allowance.

**Failure and integration notes:** GROW quote unavailable; exact GROW allowance required; callback/token/index errors.

## CancelCommodity

```go
func CancelCommodity(cur realm,id int)
```

**Access:** Direct wallet original seller.

**Parameters and requirements:** Existing OPEN listing, caller matches seller.

**Result and state effects:** Mark CANCELLED and decrement count. No refund because no escrow; source does not require pre-expiry cancellation.

**Failure and integration notes:** GROW cancellation unavailable; listing invariant.

## ExpireCommodity

```go
func ExpireCommodity(cur realm,id int)
```

**Access:** Any direct wallet.

**Parameters and requirements:** OPEN listing at or after deadline.

**Result and state effects:** Mark EXPIRED and decrement active count.

**Failure and integration notes:** GROW expiry unavailable; listing invariant.

## InitializeMarket

```go
func InitializeMarket(cur realm)
```

**Access:** Any direct wallet.

**Parameters and requirements:** Actor unset or already matches actual current realm address.

**Result and state effects:** Record actual realm address, idempotently. No role assignment, mint or withdrawal.

**Failure and integration notes:** market actor mismatch; direct wallet required.

## MarketActor

```go
func MarketActor()string
```

**Access:** Read.

**Parameters and requirements:** None

**Result and state effects:** Recorded actor address as string.

**Failure and integration notes:** Empty until initialized or recorded by applicable write.

## ListingCount

```go
func ListingCount()int
```

**Access:** Read.

**Parameters and requirements:** None

**Result and state effects:** Lifetime sequence.

**Failure and integration notes:** Not active count.

## ActiveListings

```go
func ActiveListings(owner address)int
```

**Access:** Read.

**Parameters and requirements:** owner

**Result and state effects:** Count of unresolved OPEN listings.

**Failure and integration notes:** Elapsed but unclosed records still count.

## Listing

```go
func Listing(id int)string
```

**Access:** Read.

**Parameters and requirements:** id

**Result and state effects:** v1|id|status|seller|item|quantity|atomic amount|deadline.

**Failure and integration notes:** missing if invalid/absent.

## Listings

```go
func Listings(start,limit int)string
```

**Access:** Read.

**Parameters and requirements:** start,limit (1–25)

**Result and state effects:** Header v1|next cursor followed by newline-separated Listing rows for OPEN unexpired records.

**Failure and integration notes:** invalid range; bounded ID scan may return no rows despite next cursor.
