# Property NFT rights and Coin market

GH_PROPERTY represents portable capacity rights, not coordinates. V012 adds nontransferable starter property, V013 changes base farmland from six to one and adds fence NFTs, V013 also adds nontransferable referral cosmetics. Paid expansion must be tail slot, empty/idle and within recipient capacity; Rancher tiers require remaining capacity, hive must be empty, fence must be removed. Listed tail rights reserve capacity and prevent further expansion until closed. Base title cannot be sold. Slot encoding is class-specific; do not treat every numeric slot as farmland.

Source: [`world/productive-nft.gno`](../../../../contracts/gno/world/productive-nft.gno). Reviewed against [source commit 37f8b2f](https://github.com/ntfound-dev/Growhaven/tree/37f8b2f834d14b333cb62228b674fdc2880d28fc). This page covers a subset; companion pages cover the remaining module exports. `cur realm` is runtime-provided. Shared caller and token parser/library errors may propagate. Source reference only, not assembled ABI or live deployment verification. Native tests were not run in this documentation pass.

[Release status](../current-status.md) · [Invariants](../invariants.md) · [V013 builder](../../../../tools/release/prepare/prepare-v013-release.py) · [V014 builder](../../../../tools/release/prepare/prepare-v014-release.py) · [Unified builder](../../../../tools/release/prepare/prepare-unified-economy-release.py)

## Function index

- [TransferProperty](#transferproperty)
- [PropertyCollectionID](#propertycollectionid)
- [PropertyTotalSupply](#propertytotalsupply)
- [PropertyExists](#propertyexists)
- [PropertyOwnerOf](#propertyownerof)
- [PropertyState](#propertystate)
- [PropertyPortfolio](#propertyportfolio)
- [PropertyMetadataJSON](#propertymetadatajson)
- [PropertyTokenURI](#propertytokenuri)
- [ListProperty](#listproperty)
- [CancelPropertyListing](#cancelpropertylisting)
- [ExpirePropertyListing](#expirepropertylisting)
- [BuyListedProperty](#buylistedproperty)
- [PropertyMarketTerms](#propertymarketterms)
- [PropertyListing](#propertylisting)
- [PropertyMarketPage](#propertymarketpage)

## TransferProperty

```go
func TransferProperty(cur realm,to address,tid string)
```

**Access:** Actual owner.

**Parameters and requirements:** to,tid; distinct farms, owned unlisted property; tail expansion only, empty tail plots or idle matching facilities; recipient room and free index; class-specific hive/ranch/fence constraints. V012+ starter title and V013 referral cosmetic forbidden.

**Result and state effects:** Transfer same NFT; update capacity and indexes atomically, clear applicable listing lock. No land coordinate transfer.

**Failure and integration notes:** property transfer unavailable; property capacity; only last expansion may transfer; plot occupied; facility transfer requires idle primary businesses; class/ledger errors.

## PropertyCollectionID

```go
func PropertyCollectionID()string
```

**Access:** Read.

**Parameters and requirements:** None

**Result and state effects:** Collection ID or empty.

**Failure and integration notes:** No mutation.

## PropertyTotalSupply

```go
func PropertyTotalSupply()int64
```

**Access:** Read.

**Parameters and requirements:** None

**Result and state effects:** Ledger supply int64.

**Failure and integration notes:** No mutation.

## PropertyExists

```go
func PropertyExists(tid string)bool
```

**Access:** Read.

**Parameters and requirements:** tid

**Result and state effects:** Boolean owner exists.

**Failure and integration notes:** Invalid token ID panics.

## PropertyOwnerOf

```go
func PropertyOwnerOf(tid string)address
```

**Access:** Read.

**Parameters and requirements:** tid

**Result and state effects:** Actual owner address.

**Failure and integration notes:** property missing or parser errors.

## PropertyState

```go
func PropertyState(tid string)string
```

**Access:** Read.

**Parameters and requirements:** tid

**Result and state effects:** v1|id|class|owner|class-specific slot or tier|usable. Starter slot 0, fence slot 0 stored or 1–12 installed in later modules.

**Failure and integration notes:** missing or index inconsistency; use class-specific reads.

## PropertyPortfolio

```go
func PropertyPortfolio(owner address)string
```

**Access:** Read.

**Parameters and requirements:** owner

**Result and state effects:** v1|id,kind,slot/tier repeated for indexed rights; later modules include starter/fence/referral rows.

**Failure and integration notes:** unclaimed; index mismatch panics.

## PropertyMetadataJSON

```go
func PropertyMetadataJSON(tid string)string
```

**Access:** Read.

**Parameters and requirements:** tid

**Result and state effects:** JSON with class artwork and capacity-unit attributes; later assembly includes starter/fence metadata.

**Failure and integration notes:** property missing; invalid property class; parser errors. Static metadata not authority for usable capacity.

## PropertyTokenURI

```go
func PropertyTokenURI(tid string)string
```

**Access:** Read.

**Parameters and requirements:** tid

**Result and state effects:** Base64 JSON data URI.

**Failure and integration notes:** Metadata errors propagate.

## ListProperty

```go
func ListProperty(cur realm,tid string,price int,ttl int64)int
```

**Access:** Actual NFT owner.

**Parameters and requirements:** tid, price 1–100000 Coin, TTL 60–604800 seconds; valid unlisted asset, nonce headroom; only eligible tail, idle/empty and class-specific conditions; no starter title or installed fence

**Result and state effects:** Advance listing nonce, record price and deadline, return nonce. Owner retains NFT; listing locks applicable use/transfer.

**Failure and integration notes:** Listing unavailable, class-specific guard or index errors.

## CancelPropertyListing

```go
func CancelPropertyListing(cur realm,tid string,nonce int)
```

**Access:** Current owner.

**Parameters and requirements:** tid and exact active nonce; current owner matches.

**Result and state effects:** Clear listing price/deadline; retain nonce. No payment or NFT movement.

**Failure and integration notes:** Listing unavailable or listing owner required. Expiry does not prevent owner cancellation in base source.

## ExpirePropertyListing

```go
func ExpirePropertyListing(cur realm,tid string,nonce int)
```

**Access:** Authenticated caller.

**Parameters and requirements:** tid and exact active nonce, now >= deadline.

**Result and state effects:** Clear listing lock, retain nonce, no payment or ownership change.

**Failure and integration notes:** Listing unavailable or listing not expired.

## BuyListedProperty

```go
func BuyListedProperty(cur realm,tid string,nonce,price int)
```

**Access:** Buyer farm caller.

**Parameters and requirements:** tid, exact active nonce and price; before deadline; distinct seller, sufficient Coin and seller balance headroom; class transfer eligibility and recipient capacity

**Result and state effects:** Perform canonical ownership transfer, debit buyer Coin, credit seller, clear listing and record cashflow. No issuance.

**Failure and integration notes:** Purchase/listing unavailable; class transfer guard or ledger error.

## PropertyMarketTerms

```go
func PropertyMarketTerms()string
```

**Access:** Read.

**Parameters and requirements:** None

**Result and state effects:** v1|min Coin price|max Coin price|min TTL|max TTL. Base 1|100000|60|604800.

**Failure and integration notes:** Bounds are shared with AssetMarketTerms; verify selected release.

## PropertyListing

```go
func PropertyListing(tid string)string
```

**Access:** Read.

**Parameters and requirements:** tid

**Result and state effects:** v1|kind|owner|nonce|price|deadline

**Failure and integration notes:** missing for absent record. Zero price means unlocked; expired nonzero price remains a lock until explicit closure.

## PropertyMarketPage

```go
func PropertyMarketPage(start,limit int)string
```

**Access:** Read.

**Parameters and requirements:** start,limit (1–25)

**Result and state effects:** v1|next cursor|id,kind,owner,nonce,price,deadline

**Failure and integration notes:** invalid range; cursor zero ends scan; sparse pages can contain no matches. Only unexpired listed rows.
