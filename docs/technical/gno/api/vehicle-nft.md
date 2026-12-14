# Farm cart NFT and logistics market

GH_VEHICLE is the base farm cart feature, not general movement or teleport authority. One cart per farm; craft consumes 8 wood and 4 parts, starts with 10 charges. Successful GatherWood uses one charge, base trip 50 rather than 60 seconds, low needs add ten, no simultaneous generic tool reduction on cart path. Last charge burns cart NFT. Repair adds five charges before exhaustion. Listing locks use/repair/transfer until explicit closure. These are source terms, not verification of a current player route.

Source: [`world/productive-nft.gno`](../../../../contracts/gno/world/productive-nft.gno). Reviewed against [source commit 37f8b2f](https://github.com/ntfound-dev/Growhaven/tree/37f8b2f834d14b333cb62228b674fdc2880d28fc). This page covers a subset; companion pages cover the remaining module exports. `cur realm` is runtime-provided. Shared caller and token parser/library errors may propagate. Source reference only, not assembled ABI or live deployment verification. Native tests were not run in this documentation pass.

[Release status](../current-status.md) · [Invariants](../invariants.md) · [V013 builder](../../../../tools/release/prepare/prepare-v013-release.py) · [V014 builder](../../../../tools/release/prepare/prepare-v014-release.py) · [Unified builder](../../../../tools/release/prepare/prepare-unified-economy-release.py)

## Function index

- [CraftVehicle](#craftvehicle)
- [RepairVehicle](#repairvehicle)
- [TransferVehicle](#transfervehicle)
- [ListVehicle](#listvehicle)
- [CancelVehicleListing](#cancelvehiclelisting)
- [ExpireVehicleListing](#expirevehiclelisting)
- [BuyListedVehicle](#buylistedvehicle)
- [VehicleMarketTerms](#vehiclemarketterms)
- [VehicleListing](#vehiclelisting)
- [VehicleMarketPage](#vehiclemarketpage)
- [VehicleCollectionID](#vehiclecollectionid)
- [VehicleTotalSupply](#vehicletotalsupply)
- [VehicleExists](#vehicleexists)
- [VehicleOwnerOf](#vehicleownerof)
- [VehicleTerms](#vehicleterms)
- [VehicleState](#vehiclestate)
- [VehicleMetadataJSON](#vehiclemetadatajson)
- [VehicleTokenURI](#vehicletokenuri)

## CraftVehicle

```go
func CraftVehicle(cur realm)
```

**Access:** Farm caller.

**Parameters and requirements:** No existing cart or charges; 8 wood, 4 parts, wood trip idle, NFT sequence headroom.

**Result and state effects:** Initialize ledger, mint cart, consume materials, set 10 charges and fresh listing state.

**Failure and integration notes:** vehicle craft unavailable; ledger errors.

## RepairVehicle

```go
func RepairVehicle(cur realm)
```

**Access:** Cart owner.

**Parameters and requirements:** Existing owned unlisted cart, 1–5 charges, one part, wood trip idle.

**Result and state effects:** Consume one part, add five charges, preserve token ID.

**Failure and integration notes:** vehicle repair unavailable.

## TransferVehicle

```go
func TransferVehicle(cur realm,to address,tid string)
```

**Access:** Actual owner.

**Parameters and requirements:** to,tid; distinct existing farms; actual owner and positive valid charges; recipient has no cart, both wood trips idle; unlisted.

**Result and state effects:** Transfer cart, durability and nonce; reset sender state, recipient listing unlocked.

**Failure and integration notes:** vehicle transfer unavailable; ledger/parser errors.

## ListVehicle

```go
func ListVehicle(cur realm,tid string,price int,ttl int64)int
```

**Access:** Actual NFT owner.

**Parameters and requirements:** tid, price 1–100000 Coin, TTL 60–604800 seconds; valid unlisted asset, nonce headroom; owned cart with positive charges and idle wood trip

**Result and state effects:** Advance listing nonce, record price and deadline, return nonce. Owner retains NFT; listing locks applicable use/transfer.

**Failure and integration notes:** Listing unavailable, class-specific guard or index errors.

## CancelVehicleListing

```go
func CancelVehicleListing(cur realm,tid string,nonce int)
```

**Access:** Current owner.

**Parameters and requirements:** tid and exact active nonce; current owner matches.

**Result and state effects:** Clear listing price/deadline; retain nonce. No payment or NFT movement.

**Failure and integration notes:** Listing unavailable or listing owner required. Expiry does not prevent owner cancellation in base source.

## ExpireVehicleListing

```go
func ExpireVehicleListing(cur realm,tid string,nonce int)
```

**Access:** Authenticated caller.

**Parameters and requirements:** tid and exact active nonce, now >= deadline.

**Result and state effects:** Clear listing lock, retain nonce, no payment or ownership change.

**Failure and integration notes:** Listing unavailable or listing not expired.

## BuyListedVehicle

```go
func BuyListedVehicle(cur realm,tid string,nonce,price int)
```

**Access:** Buyer farm caller.

**Parameters and requirements:** tid, exact active nonce and price; before deadline; distinct seller, sufficient Coin and seller balance headroom; both trips idle and buyer cart slot empty

**Result and state effects:** Perform canonical ownership transfer, debit buyer Coin, credit seller, clear listing and record cashflow. No issuance.

**Failure and integration notes:** Purchase/listing unavailable; class transfer guard or ledger error.

## VehicleMarketTerms

```go
func VehicleMarketTerms()string
```

**Access:** Read.

**Parameters and requirements:** None

**Result and state effects:** v1|min Coin price|max Coin price|min TTL|max TTL. Base 1|100000|60|604800.

**Failure and integration notes:** Bounds are shared with AssetMarketTerms; verify selected release.

## VehicleListing

```go
func VehicleListing(tid string)string
```

**Access:** Read.

**Parameters and requirements:** tid

**Result and state effects:** v1|owner|charges|nonce|price|deadline

**Failure and integration notes:** missing for absent record. Zero price means unlocked; expired nonzero price remains a lock until explicit closure.

## VehicleMarketPage

```go
func VehicleMarketPage(start,limit int)string
```

**Access:** Read.

**Parameters and requirements:** start,limit (1–25)

**Result and state effects:** v1|next cursor|id,owner,charges,nonce,price,deadline

**Failure and integration notes:** invalid range; cursor zero ends scan; sparse pages can contain no matches. Only unexpired listed rows.

## VehicleCollectionID

```go
func VehicleCollectionID()string
```

**Access:** Read.

**Parameters and requirements:** None

**Result and state effects:** Collection ID or empty.

**Failure and integration notes:** No mutation.

## VehicleTotalSupply

```go
func VehicleTotalSupply()int64
```

**Access:** Read.

**Parameters and requirements:** None

**Result and state effects:** Ledger supply; lifetime ID sequence may be larger due to burns.

**Failure and integration notes:** No mutation.

## VehicleExists

```go
func VehicleExists(tid string)bool
```

**Access:** Read.

**Parameters and requirements:** tid

**Result and state effects:** Boolean owner exists.

**Failure and integration notes:** Invalid token ID panics.

## VehicleOwnerOf

```go
func VehicleOwnerOf(tid string)address
```

**Access:** Read.

**Parameters and requirements:** tid

**Result and state effects:** Actual owner address.

**Failure and integration notes:** vehicle missing or parser errors.

## VehicleTerms

```go
func VehicleTerms()string
```

**Access:** Read.

**Parameters and requirements:** None

**Result and state effects:** v1|8|4|10|5|10 (wood,parts,max charges,repair charges,wood cooldown reduction seconds).

**Failure and integration notes:** No mutation.

## VehicleState

```go
func VehicleState(owner address)string
```

**Access:** Read.

**Parameters and requirements:** owner

**Result and state effects:** v1|id|uses|nonce|price|deadline|woodReady.

**Failure and integration notes:** unclaimed, none, or vehicle ledger inconsistent.

## VehicleMetadataJSON

```go
func VehicleMetadataJSON(tid string)string
```

**Access:** Read.

**Parameters and requirements:** tid

**Result and state effects:** JSON class artwork and static maximum charge/cooldown attributes.

**Failure and integration notes:** vehicle missing or parser errors.

## VehicleTokenURI

```go
func VehicleTokenURI(tid string)string
```

**Access:** Read.

**Parameters and requirements:** tid

**Result and state effects:** Base64 JSON data URI.

**Failure and integration notes:** Metadata errors propagate.
