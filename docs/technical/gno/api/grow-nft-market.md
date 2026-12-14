# GROW NFT fixed-price marketplace

Split settlement source; V016 merges World and Market and privatizes delivery helper. Noncustodial whole-token listings, no NFT or payment escrow at listing. Active seller counter is shared with commodity listings (10 total in base source), independent NFT ID sequence, TTL 60–604800, price 1–1e12 atomic GROW. Listing snapshot plus exact quote checks protect settlement; class-specific delivery may still reject. No claim of public activation.

Source: [`settlement/nft.gno`](../../../../contracts/gno/settlement/nft.gno). Reviewed against [source commit 37f8b2f](https://github.com/ntfound-dev/Growhaven/tree/37f8b2f834d14b333cb62228b674fdc2880d28fc). All exports in this source module are covered. `cur realm` is runtime-provided. Shared caller and token parser/library errors may propagate. Source reference only, not assembled ABI or live deployment verification. Native tests were not run in this documentation pass.

[Release status](../current-status.md) · [Invariants](../invariants.md) · [V013 builder](../../../../tools/release/prepare/prepare-v013-release.py) · [V014 builder](../../../../tools/release/prepare/prepare-v014-release.py) · [Unified builder](../../../../tools/release/prepare/prepare-unified-economy-release.py)

## Function index

- [ListNFT](#listnft)
- [BuyNFT](#buynft)
- [CancelNFT](#cancelnft)
- [ExpireNFT](#expirenft)
- [NFTListingCount](#nftlistingcount)
- [NFTListing](#nftlisting)
- [NFTListings](#nftlistings)

## ListNFT

```go
func ListNFT(cur realm,collection string,tokenID int,amount,ttl int64)int
```

**Access:** Direct seller wallet.

**Parameters and requirements:** collection, tokenID, amount,ttl; valid bounded amount/TTL, sequence and combined seller active-count headroom; current NFT quote not unavailable.

**Result and state effects:** Capture snapshot and OPEN listing, increment sequence and shared seller count; return ID. No NFT lock or payment.

**Failure and integration notes:** invalid GROW NFT listing; GROW NFT unavailable; direct wallet required.

## BuyNFT

```go
func BuyNFT(cur realm,id int,seller address,collection string,tokenID int,snapshot string,amount,deadline int64)
```

**Access:** Direct buyer wallet.

**Parameters and requirements:** id, exact seller,collection,tokenID,snapshot,amount,deadline; OPEN unexpired, distinct buyer, exact allowance and enough GROW; current canonical snapshot and transfer guards.

**Result and state effects:** Transfer GROW directly to seller, deliver same NFT, record NFT trade telemetry and mark SOLD; decrement active count. Rejected signed delivery must roll back payment/allowance.

**Failure and integration notes:** GROW NFT quote unavailable; exact GROW allowance required; delivery/ledger/index errors.

## CancelNFT

```go
func CancelNFT(cur realm,id int)
```

**Access:** Original seller wallet.

**Parameters and requirements:** OPEN record and seller matches.

**Result and state effects:** Mark CANCELLED and decrement active count; no NFT refund because no escrow.

**Failure and integration notes:** GROW NFT cancellation unavailable; NFT listing invariant.

## ExpireNFT

```go
func ExpireNFT(cur realm,id int)
```

**Access:** Any direct wallet.

**Parameters and requirements:** OPEN record, now >= deadline.

**Result and state effects:** Mark EXPIRED and decrement count.

**Failure and integration notes:** GROW NFT expiry unavailable; NFT listing invariant.

## NFTListingCount

```go
func NFTListingCount()int
```

**Access:** Read.

**Parameters and requirements:** None

**Result and state effects:** Lifetime NFT listing sequence.

**Failure and integration notes:** Not active count.

## NFTListing

```go
func NFTListing(id int)string
```

**Access:** Read.

**Parameters and requirements:** id

**Result and state effects:** v1|id|status|seller|collection|tokenID|snapshot|atomic amount|deadline.

**Failure and integration notes:** missing if absent.

## NFTListings

```go
func NFTListings(start,limit int)string
```

**Access:** Read.

**Parameters and requirements:** start,limit (1–25)

**Result and state effects:** v1|next cursor then newline-separated NFTListing rows for OPEN unexpired records.

**Failure and integration notes:** invalid range; sparse page and nonzero next possible.
