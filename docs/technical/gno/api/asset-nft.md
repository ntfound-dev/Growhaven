# Productive NFT ownership and approvals

GH_ASSET uses private GRC721 ledger ownership as authority; farm portfolio, counts and gameplay state are bookkeeping, not alternative owners. Canonical token IDs are positive decimal strings without leading zero, up to 1 billion. No raw Token or PrivateLedger handle or public registry/teller is exposed in this module. Approval is not a bypass of gameplay transfer checks. Managed animals require a Rancher recipient, and pending production, manure, assigned hive, breeding locks and Coin listings block ordinary transfer. Source metadata is class-level, not a promise of production or live realm support.

Source: [`world/productive-nft.gno`](../../../../contracts/gno/world/productive-nft.gno). Reviewed against [source commit 37f8b2f](https://github.com/ntfound-dev/Growhaven/tree/37f8b2f834d14b333cb62228b674fdc2880d28fc). This page covers a subset; companion pages cover the remaining module exports. `cur realm` is runtime-provided. Shared caller and token parser/library errors may propagate. Source reference only, not assembled ABI or live deployment verification. Native tests were not run in this documentation pass.

[Release status](../current-status.md) · [Invariants](../invariants.md) · [V013 builder](../../../../tools/release/prepare/prepare-v013-release.py) · [V014 builder](../../../../tools/release/prepare/prepare-v014-release.py) · [Unified builder](../../../../tools/release/prepare/prepare-unified-economy-release.py)

## Function index

- [GetName](#getname)
- [GetSymbol](#getsymbol)
- [CollectionID](#collectionid)
- [TotalSupply](#totalsupply)
- [OwnerOf](#ownerof)
- [BalanceOf](#balanceof)
- [GetApproved](#getapproved)
- [IsApprovedForAll](#isapprovedforall)
- [Approve](#approve)
- [SetApprovalForAll](#setapprovalforall)
- [TransferFrom](#transferfrom)
- [OwnerAssets](#ownerassets)
- [ApprovedOperators](#approvedoperators)
- [RevokeApproval](#revokeapproval)
- [AssetMetadata](#assetmetadata)
- [Exists](#exists)
- [AssetImageURI](#assetimageuri)
- [TokenMetadataJSON](#tokenmetadatajson)
- [TokenURI](#tokenuri)
- [ListAsset](#listasset)
- [CancelAssetListing](#cancelassetlisting)
- [ExpireAssetListing](#expireassetlisting)
- [BuyListedAsset](#buylistedasset)
- [AssetListing](#assetlisting)
- [AssetMarketTerms](#assetmarketterms)
- [ID](#id)
- [AssetTerms](#assetterms)
- [AssetPortfolio](#assetportfolio)
- [AssetMarketPage](#assetmarketpage)

## GetName

```go
func GetName()string
```

**Access:** Read.

**Parameters and requirements:** None

**Result and state effects:** Growhaven productive assets.

**Failure and integration notes:** No mutation.

## GetSymbol

```go
func GetSymbol()string
```

**Access:** Read.

**Parameters and requirements:** None

**Result and state effects:** GH_ASSET.

**Failure and integration notes:** No mutation.

## CollectionID

```go
func CollectionID()string
```

**Access:** Read.

**Parameters and requirements:** None

**Result and state effects:** GRC721 collection ID or empty if not initialized.

**Failure and integration notes:** No mutation.

## TotalSupply

```go
func TotalSupply()int64
```

**Access:** Read.

**Parameters and requirements:** None

**Result and state effects:** Ledger supply int64 or 0 before initialization.

**Failure and integration notes:** No mutation.

## OwnerOf

```go
func OwnerOf(tid string)address
```

**Access:** Read.

**Parameters and requirements:** tid

**Result and state effects:** Current ledger owner address.

**Failure and integration notes:** asset missing or invalid token id.

## BalanceOf

```go
func BalanceOf(owner address)int64
```

**Access:** Read.

**Parameters and requirements:** owner

**Result and state effects:** Ledger token count (int64); 0 before initialization.

**Failure and integration notes:** Ledger validation errors may propagate.

## GetApproved

```go
func GetApproved(tid string)address
```

**Access:** Read.

**Parameters and requirements:** tid

**Result and state effects:** Approved address, empty if no approval/library returns error.

**Failure and integration notes:** asset missing or invalid token id.

## IsApprovedForAll

```go
func IsApprovedForAll(owner,operator address)bool
```

**Access:** Read.

**Parameters and requirements:** owner,operator

**Result and state effects:** Boolean operator approval; false before initialization.

**Failure and integration notes:** No mutation.

## Approve

```go
func Approve(cur realm,to address,tid string)
```

**Access:** Actual owner.

**Parameters and requirements:** Existing token, actual owner, valid target per ledger.

**Result and state effects:** Set single-token approval; empty address is revocation in helper.

**Failure and integration notes:** approval unavailable; invalid token id; library approval errors.

## SetApprovalForAll

```go
func SetApprovalForAll(cur realm,operator address,approved bool)
```

**Access:** Farm owner.

**Parameters and requirements:** Initialized ledger, farm, valid distinct operator; at most eight tracked operators.

**Result and state effects:** Add/remove operator approval and bounded owner index; repeating same requested state is idempotent.

**Failure and integration notes:** approval unavailable; operator approval limit; ledger errors.

## TransferFrom

```go
func TransferFrom(cur realm,from,to address,tid string)
```

**Access:** Owner or ledger-authorized spender.

**Parameters and requirements:** Canonical tid; from actual owner; distinct recipient farm; idle animal, no pending manure/hive/breeding/listing; valid source and destination slots/species counts; managed recipient Rancher.

**Result and state effects:** Transfer via ledger with actual caller as spender, update indexes and species counts.

**Failure and integration notes:** asset transfer unavailable; asset index unavailable; managed livestock requires Rancher recipient; species capacity or ledger approval error.

## OwnerAssets

```go
func OwnerAssets(owner address)string
```

**Access:** Read.

**Parameters and requirements:** owner

**Result and state effects:** v1|id repeated for owned indexed assets.

**Failure and integration notes:** unclaimed; checks ledger ownership.

## ApprovedOperators

```go
func ApprovedOperators(owner address)string
```

**Access:** Read.

**Parameters and requirements:** owner

**Result and state effects:** v1|operator address repeated.

**Failure and integration notes:** unclaimed; use ledger approval read for effective authority.

## RevokeApproval

```go
func RevokeApproval(cur realm,tid string)
```

**Access:** Actual owner.

**Parameters and requirements:** Existing canonical token and ownership.

**Result and state effects:** Clear token approval using empty target.

**Failure and integration notes:** approval unavailable; token parser/ledger errors.

## AssetMetadata

```go
func AssetMetadata(tid string)string
```

**Access:** Read.

**Parameters and requirements:** tid

**Result and state effects:** v1|kind|level|base feed description|base seconds|base output description.

**Failure and integration notes:** missing for absent record; not live health or production quote.

## Exists

```go
func Exists(tid string)bool
```

**Access:** Read.

**Parameters and requirements:** tid

**Result and state effects:** Boolean actual ownership exists.

**Failure and integration notes:** Malformed ID panics rather than false.

## AssetImageURI

```go
func AssetImageURI(tid string)string
```

**Access:** Read.

**Parameters and requirements:** tid

**Result and state effects:** data:image/svg+xml;base64 URI for fixed class artwork.

**Failure and integration notes:** asset missing or token parser error.

## TokenMetadataJSON

```go
func TokenMetadataJSON(tid string)string
```

**Access:** Read.

**Parameters and requirements:** tid

**Result and state effects:** JSON name, class image, schema/realm/token ID and static class attributes.

**Failure and integration notes:** asset missing; excludes live owner, approval, timer and listing. Historical realm literal is not canonical deployment proof.

## TokenURI

```go
func TokenURI(tid string)string
```

**Access:** Read.

**Parameters and requirements:** tid

**Result and state effects:** Base64 data:application/json URI wrapping metadata.

**Failure and integration notes:** Propagates metadata errors.

## ListAsset

```go
func ListAsset(cur realm,id,price int,ttl int64)int
```

**Access:** Actual owner.

**Parameters and requirements:** id, Coin price 1–100000, TTL 60–604800; owned idle animal, no pending manure/hive/breeding, not listed, nonce headroom.

**Result and state effects:** Advance nonce, set price/deadline/status OPEN; return nonce. Retain ownership and lock asset.

**Failure and integration notes:** asset listing unavailable.

## CancelAssetListing

```go
func CancelAssetListing(cur realm,id,nonce int)
```

**Access:** Current owner.

**Parameters and requirements:** id, exact active nonce.

**Result and state effects:** Set CANCELLED, clear price/deadline; nonce retained.

**Failure and integration notes:** listing unavailable; listing owner required.

## ExpireAssetListing

```go
func ExpireAssetListing(cur realm,id,nonce int)
```

**Access:** Authenticated caller.

**Parameters and requirements:** id, exact active nonce, now >= deadline.

**Result and state effects:** Set EXPIRED, clear price/deadline; nonce retained.

**Failure and integration notes:** listing unavailable; listing not expired.

## BuyListedAsset

```go
func BuyListedAsset(cur realm,id,nonce,price int)
```

**Access:** Buyer farm caller.

**Parameters and requirements:** id, exact nonce and price, unexpired; distinct seller, Coin and balance headroom; recipient capacity and transfer locks rechecked.

**Result and state effects:** Move NFT via canonical sale path, transfer Coin, record cashflow, mark COMPLETED and unlock.

**Failure and integration notes:** listing unavailable; asset payment unavailable; canonical transfer errors.

## AssetListing

```go
func AssetListing(id int)string
```

**Access:** Read.

**Parameters and requirements:** id

**Result and state effects:** v1|nonce|status|current owner|price|deadline.

**Failure and integration notes:** missing; NONE for never-listed. Elapsed OPEN remains locked until closed.

## AssetMarketTerms

```go
func AssetMarketTerms()string
```

**Access:** Read.

**Parameters and requirements:** None

**Result and state effects:** v1|min price|max price|min TTL|max TTL; base 1|100000|60|604800.

**Failure and integration notes:** No mutation.

## ID

```go
func ID()string
```

**Access:** Read.

**Parameters and requirements:** None

**Result and state effects:** Alias for CollectionID, scalar string only.

**Failure and integration notes:** No mutation.

## AssetTerms

```go
func AssetTerms(kind string)string
```

**Access:** Read.

**Parameters and requirements:** kind

**Result and state effects:** v1|base purchase Coin|class maximum|base feed quantity|seconds|output,quantity pairs.

**Failure and integration notes:** invalid unknown kind. Effective species capacity and care may differ.

## AssetPortfolio

```go
func AssetPortfolio(owner address)string
```

**Access:** Read.

**Parameters and requirements:** owner

**Result and state effects:** v1|id,kind,ready,listingNonce,listingPrice,listingDeadline per owned asset.

**Failure and integration notes:** unclaimed; ledger ownership checked.

## AssetMarketPage

```go
func AssetMarketPage(start,limit int)string
```

**Access:** Read.

**Parameters and requirements:** start,limit (1–25)

**Result and state effects:** v1|next cursor|id,kind,owner,nonce,price,deadline per unexpired listed asset.

**Failure and integration notes:** invalid range; cursor 0 ends; sparse pages possible.
