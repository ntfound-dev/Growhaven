# Permanent character NFT

V014+ candidate identity-bound GH_CHAR. Token ID equals permanent player ID. Private ledger has no exposed transfer, approval, operator or marketplace authority in this module. Registration/mint integration is release-assembly dependent. Metadata embeds existing WebP model portrait, not username, private account data or mutable stats.

Source: [`modules/onboarding/character-nft.gno`](../../../../contracts/gno/modules/onboarding/character-nft.gno). Reviewed against [source commit df52af1](https://github.com/ntfound-dev/Growhaven/tree/df52af167f815a56eb4425ad45df163237d5f69f). This is a source-module reference, not verified assembled ABI. `cur realm` is runtime-provided. Shared guard errors may propagate. No native tests were run in this review.

[Release status](../current-status.md) · [Invariants](../invariants.md) · [V014 builder](../../../../tools/release/prepare/prepare-v014-release.py) · [V015 builder](../../../../tools/release/prepare/prepare-v015-release.py)

## Function index

- [CharacterNFTOwnerOf](#characternftownerof)
- [CharacterNFTID](#characternftid)
- [CharacterNFTName](#characternftname)
- [CharacterNFTSymbol](#characternftsymbol)
- [CharacterNFTBalanceOf](#characternftbalanceof)
- [CharacterNFTMetadataJSON](#characternftmetadatajson)
- [CharacterNFTTokenURI](#characternfttokenuri)

## CharacterNFTOwnerOf

```go
func CharacterNFTOwnerOf(tid string)address
```

**Access:** Read.

**Parameters and requirements:** tid: token ID string

**Result and state effects:** Owner address.

**Failure and integration notes:** character NFT missing; token parser errors.

## CharacterNFTID

```go
func CharacterNFTID(owner address)int
```

**Access:** Read.

**Parameters and requirements:** owner

**Result and state effects:** Profile ID if NFT ownership agrees; otherwise 0.

**Failure and integration notes:** Profile alone is not NFT proof.

## CharacterNFTName

```go
func CharacterNFTName()string
```

**Access:** Read.

**Parameters and requirements:** None

**Result and state effects:** Growhaven characters.

**Failure and integration notes:** Constant label, not collection identity proof.

## CharacterNFTSymbol

```go
func CharacterNFTSymbol()string
```

**Access:** Read.

**Parameters and requirements:** None

**Result and state effects:** GH_CHAR.

**Failure and integration notes:** Ticker is not a verified realm or collection ID.

## CharacterNFTBalanceOf

```go
func CharacterNFTBalanceOf(owner address)int
```

**Access:** Read.

**Parameters and requirements:** owner

**Result and state effects:** 1 if matching identity NFT; otherwise 0.

**Failure and integration notes:** Not wardrobe inventory.

## CharacterNFTMetadataJSON

```go
func CharacterNFTMetadataJSON(tid string)string
```

**Access:** Read.

**Parameters and requirements:** tid

**Result and state effects:** JSON name, description, WebP data URI and properties collection/token_id/gender/appearance/transferable=false.

**Failure and integration notes:** character NFT missing if profile, ID or ordinal ownership inconsistent; parser errors.

## CharacterNFTTokenURI

```go
func CharacterNFTTokenURI(tid string)string
```

**Access:** Read.

**Parameters and requirements:** tid

**Result and state effects:** Base64 data:application/json URI from metadata.

**Failure and integration notes:** Propagates metadata errors.
