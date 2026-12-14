# Workspace lamp NFTs

V016 candidate. GH_LAMP is an optional GRC721 collection; free scene lighting remains. The paid pack policy constant is false. There is no public mint function. All token IDs and placement slots have distinct meanings: token IDs are positive; slots are zero-based; -1 means removed.

Source: [`unified/lamps.gno`](../../../../contracts/gno/unified/lamps.gno). Reviewed against [source commit 69da466](https://github.com/ntfound-dev/Growhaven/tree/69da4661278ff8c6be161889e9514cc512cf9019). This is a source-module reference, not a verified assembled ABI or public activation. Runtime supplies `cur realm`; it is not a user argument. Guard messages below exclude shared authentication/initialization and lower-level errors unless stated. Failed signed mutations must be checked for rollback in native execution; this review did not run tests.

[Release status](../current-status.md) · [Invariants](../invariants.md) · [Tokenomics audit](../tokenomics-release-audit.md)

## Function index

- [PlaceLamp](#placelamp)
- [RemoveLamp](#removelamp)
- [TransferLamp](#transferlamp)
- [LampCollectionID](#lampcollectionid)
- [LampTotalSupply](#lamptotalsupply)
- [LampOwnerOf](#lampownerof)
- [LampState](#lampstate)
- [LampImageURI](#lampimageuri)
- [LampMetadataJSON](#lampmetadatajson)
- [LampTokenURI](#lamptokenuri)
- [GrowPackCatalogVersion](#growpackcatalogversion)

## PlaceLamp

```go
func PlaceLamp(cur realm,id int,area string,slot int)
```

**Access:** Authenticated profile actor.

**Parameters and requirements:** Completed starter; positive ID; owner index and NFT owner agree; role and current slot capacity valid.

**Result and state effects:** Set area and slot (can reposition). Farmer plot must be unlocked; Rancher coop/barn/apiary use usable capacity; Chef kitchen and Craftsman workshop use role slots.

**Failure and integration notes:** lamp placement unavailable.

## RemoveLamp

```go
func RemoveLamp(cur realm,id int)
```

**Access:** NFT owner.

**Parameters and requirements:** Positive ID and matching indexes; currently placed (slot >= 0).

**Result and state effects:** Clear area and set slot to -1; ownership unchanged.

**Failure and integration notes:** lamp removal unavailable.

## TransferLamp

```go
func TransferLamp(cur realm,to address,id int)
```

**Access:** NFT owner.

**Parameters and requirements:** Valid distinct recipient, matching profession and completed starter; recipient has no lamp; lamp removed first.

**Result and state effects:** Transfer token; clear sender index and set recipient index; retain role record.

**Failure and integration notes:** lamp transfer unavailable; NFT ledger error.

## LampCollectionID

```go
func LampCollectionID()string
```

**Access:** Read.

**Parameters and requirements:** None

**Result and state effects:** Collection ID string, or empty before initialization.

**Failure and integration notes:** Empty does not prove an RPC outage.

## LampTotalSupply

```go
func LampTotalSupply()int64
```

**Access:** Read.

**Parameters and requirements:** None

**Result and state effects:** Number of minted lamps, or 0 before initialization.

**Failure and integration notes:** Not number currently placed.

## LampOwnerOf

```go
func LampOwnerOf(tid string)address
```

**Access:** Read.

**Parameters and requirements:** tid: token ID string

**Result and state effects:** Owner address.

**Failure and integration notes:** lamp missing or token parsing failure.

## LampState

```go
func LampState(owner address)string
```

**Access:** Read.

**Parameters and requirements:** owner

**Result and state effects:** v1|token id|profession|area|zero-based slot|valid placement.

**Failure and integration notes:** missing if no indexed lamp; lamp ownership index inconsistent if ledger disagrees.

## LampImageURI

```go
func LampImageURI(tid string)string
```

**Access:** Read.

**Parameters and requirements:** tid

**Result and state effects:** Base64 data:image/svg+xml URI.

**Failure and integration notes:** lamp missing or token parsing failure.

## LampMetadataJSON

```go
func LampMetadataJSON(tid string)string
```

**Access:** Read.

**Parameters and requirements:** tid

**Result and state effects:** JSON with name, description, image and collection/profession/token_id properties.

**Failure and integration notes:** lamp missing or token parsing failure.

## LampTokenURI

```go
func LampTokenURI(tid string)string
```

**Access:** Read.

**Parameters and requirements:** tid

**Result and state effects:** Base64 data:application/json URI containing metadata.

**Failure and integration notes:** Propagates metadata lookup errors.

## GrowPackCatalogVersion

```go
func GrowPackCatalogVersion()int
```

**Access:** Read.

**Parameters and requirements:** None

**Result and state effects:** Integer catalog version.

**Failure and integration notes:** Version is not proof of checkout availability.
