# Tool NFT ownership, durability and Coin market

GH_TOOL has generic activated tools and typed professional tools under one ledger. Generic tools burn at zero charges; typed tools remain owned at zero and can be repaired. V013 adds equipped-bit restrictions for typed listing/transfer and charge use; V016 adds endurance. Generic transfers/listing require idle farms as applicable; typed ownership limited to one per kind; typed transfer clears equip bit in V013+. Listing price locks repair/use/ordinary transfer even after deadline until explicit closure. See [typed equipment](farmer-tools.md) and [equip state](equipment.md).

Source: [`world/productive-nft.gno`](../../../../contracts/gno/world/productive-nft.gno). Reviewed against [source commit 37f8b2f](https://github.com/ntfound-dev/Growhaven/tree/37f8b2f834d14b333cb62228b674fdc2880d28fc). This page covers a subset; companion pages cover the remaining module exports. `cur realm` is runtime-provided. Shared caller and token parser/library errors may propagate. Source reference only, not assembled ABI or live deployment verification. Native tests were not run in this documentation pass.

[Release status](../current-status.md) · [Invariants](../invariants.md) · [V013 builder](../../../../tools/release/prepare/prepare-v013-release.py) · [V014 builder](../../../../tools/release/prepare/prepare-v014-release.py) · [Unified builder](../../../../tools/release/prepare/prepare-unified-economy-release.py)

## Function index

- [TransferTool](#transfertool)
- [ToolCollectionID](#toolcollectionid)
- [ToolTotalSupply](#tooltotalsupply)
- [ToolOwnerOf](#toolownerof)
- [ToolExists](#toolexists)
- [EquippedTool](#equippedtool)
- [ToolDurability](#tooldurability)
- [ToolMetadataJSON](#toolmetadatajson)
- [ToolTokenURI](#tooltokenuri)
- [ListTool](#listtool)
- [CancelToolListing](#canceltoollisting)
- [ExpireToolListing](#expiretoollisting)
- [BuyListedTool](#buylistedtool)
- [ToolMarketTerms](#toolmarketterms)
- [ToolListing](#toollisting)
- [ToolMarketPage](#toolmarketpage)

## TransferTool

```go
func TransferTool(cur realm,to address,tid string)
```

**Access:** Actual owner.

**Parameters and requirements:** to, tid; distinct farms, ledger ownership; generic tool has positive charges, both farms idle and recipient generic slot empty; typed recipient kind slot empty, valid indexes; unlisted and unequipped if required.

**Result and state effects:** Transfer same NFT and durability; generic nonce follows token; clear sender index and update recipient. No mint.

**Failure and integration notes:** tool transfer unavailable; NFT tool transfer unavailable; NFT tool portfolio full or inconsistent; ledger/parser errors.

## ToolCollectionID

```go
func ToolCollectionID()string
```

**Access:** Read.

**Parameters and requirements:** None

**Result and state effects:** Collection ID or empty before initialization.

**Failure and integration notes:** No mutation.

## ToolTotalSupply

```go
func ToolTotalSupply()int64
```

**Access:** Read.

**Parameters and requirements:** None

**Result and state effects:** Current ledger supply, not lifetime sequence (burns possible).

**Failure and integration notes:** No mutation.

## ToolOwnerOf

```go
func ToolOwnerOf(tid string)address
```

**Access:** Read.

**Parameters and requirements:** tid

**Result and state effects:** Owner address.

**Failure and integration notes:** tool missing or parser errors.

## ToolExists

```go
func ToolExists(tid string)bool
```

**Access:** Read.

**Parameters and requirements:** tid

**Result and state effects:** Boolean ownership exists.

**Failure and integration notes:** Malformed ID panics.

## EquippedTool

```go
func EquippedTool(owner address)string
```

**Access:** Read.

**Parameters and requirements:** owner

**Result and state effects:** v1|generic token ID|remaining charges|maximum charges (10).

**Failure and integration notes:** unclaimed or none; tool ledger inconsistent. Typed equipment uses separate reads.

## ToolDurability

```go
func ToolDurability(tid string)int
```

**Access:** Read.

**Parameters and requirements:** tid

**Result and state effects:** Remaining integer charges, generic or typed.

**Failure and integration notes:** tool missing or parser errors. Zero is valid for a broken typed tool.

## ToolMetadataJSON

```go
func ToolMetadataJSON(tid string)string
```

**Access:** Read.

**Parameters and requirements:** tid

**Result and state effects:** JSON with static artwork and schema, maximum durability; typed metadata includes kind.

**Failure and integration notes:** tool missing; live remaining charges must be queried separately.

## ToolTokenURI

```go
func ToolTokenURI(tid string)string
```

**Access:** Read.

**Parameters and requirements:** tid

**Result and state effects:** Base64 JSON data URI.

**Failure and integration notes:** Metadata errors propagate.

## ListTool

```go
func ListTool(cur realm,tid string,price int,ttl int64)int
```

**Access:** Actual NFT owner.

**Parameters and requirements:** tid, price 1–100000 Coin, TTL 60–604800 seconds; valid unlisted asset, nonce headroom; generic tool positive charges and idle farm; typed record owned, V013+ unequipped

**Result and state effects:** Advance listing nonce, record price and deadline, return nonce. Owner retains NFT; listing locks applicable use/transfer.

**Failure and integration notes:** Listing unavailable, class-specific guard or index errors.

## CancelToolListing

```go
func CancelToolListing(cur realm,tid string,nonce int)
```

**Access:** Current owner.

**Parameters and requirements:** tid and exact active nonce; current owner matches.

**Result and state effects:** Clear listing price/deadline; retain nonce. No payment or NFT movement.

**Failure and integration notes:** Listing unavailable or listing owner required. Expiry does not prevent owner cancellation in base source.

## ExpireToolListing

```go
func ExpireToolListing(cur realm,tid string,nonce int)
```

**Access:** Authenticated caller.

**Parameters and requirements:** tid and exact active nonce, now >= deadline.

**Result and state effects:** Clear listing lock, retain nonce, no payment or ownership change.

**Failure and integration notes:** Listing unavailable or listing not expired.

## BuyListedTool

```go
func BuyListedTool(cur realm,tid string,nonce,price int)
```

**Access:** Buyer farm caller.

**Parameters and requirements:** tid, exact active nonce and price; before deadline; distinct seller, sufficient Coin and seller balance headroom; generic buyer slot empty and farms idle, or typed kind slot free and valid indexes

**Result and state effects:** Perform canonical ownership transfer, debit buyer Coin, credit seller, clear listing and record cashflow. No issuance.

**Failure and integration notes:** Purchase/listing unavailable; class transfer guard or ledger error.

## ToolMarketTerms

```go
func ToolMarketTerms()string
```

**Access:** Read.

**Parameters and requirements:** None

**Result and state effects:** v1|min Coin price|max Coin price|min TTL|max TTL. Base 1|100000|60|604800.

**Failure and integration notes:** Bounds are shared with AssetMarketTerms; verify selected release.

## ToolListing

```go
func ToolListing(tid string)string
```

**Access:** Read.

**Parameters and requirements:** tid

**Result and state effects:** v1|owner|charges|nonce|price|deadline

**Failure and integration notes:** missing for absent record. Zero price means unlocked; expired nonzero price remains a lock until explicit closure.

## ToolMarketPage

```go
func ToolMarketPage(start,limit int)string
```

**Access:** Read.

**Parameters and requirements:** start,limit (1–25)

**Result and state effects:** v1|next cursor|id,owner,charges,nonce,price,deadline

**Failure and integration notes:** invalid range; cursor zero ends scan; sparse pages can contain no matches. Only unexpired listed rows.
