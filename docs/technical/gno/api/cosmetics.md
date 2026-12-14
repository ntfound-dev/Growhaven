# Cosmetic wardrobe and ownership

V014+ GH_COS candidate: 64 owned items maximum, six equip slots hair/head/top/bottom/feet/accessory. Character NFT identity required for recipient and wardrobe reads. One equipped token per slot; equipping a different token replaces slot selection, not ownership. Founder Badge is nontransferable; other supported wearable items grant no production bonus. Cosmetic revision bumps on a new equip selection or transfer, preventing an old pre-equip/transfer quote from becoming valid after a cycle; unequip/restore merely clears slot selection. No public arbitrary mint.

Source: [`modules/onboarding/cosmetics.gno`](../../../../contracts/gno/modules/onboarding/cosmetics.gno). Reviewed against [source commit 37f8b2f](https://github.com/ntfound-dev/Growhaven/tree/37f8b2f834d14b333cb62228b674fdc2880d28fc). This page covers a subset; companion pages cover the remaining module exports. `cur realm` is runtime-provided. Shared caller and token parser/library errors may propagate. Source reference only, not assembled ABI or live deployment verification. Native tests were not run in this documentation pass.

[Release status](../current-status.md) · [Invariants](../invariants.md) · [V013 builder](../../../../tools/release/prepare/prepare-v013-release.py) · [V014 builder](../../../../tools/release/prepare/prepare-v014-release.py) · [Unified builder](../../../../tools/release/prepare/prepare-unified-economy-release.py)

## Function index

- [CosmeticOwnerOf](#cosmeticownerof)
- [CosmeticEquip](#cosmeticequip)
- [CosmeticUnequip](#cosmeticunequip)
- [CosmeticRestoreDefault](#cosmeticrestoredefault)
- [CosmeticTransfer](#cosmetictransfer)
- [CosmeticWardrobe](#cosmeticwardrobe)
- [CosmeticPortfolio](#cosmeticportfolio)
- [CosmeticMetadataJSON](#cosmeticmetadatajson)
- [CosmeticTokenURI](#cosmetictokenuri)

## CosmeticOwnerOf

```go
func CosmeticOwnerOf(tid string)address
```

**Access:** Read.

**Parameters and requirements:** tid

**Result and state effects:** Actual cosmetic owner address.

**Failure and integration notes:** cosmetic missing; parser errors.

## CosmeticEquip

```go
func CosmeticEquip(cur realm,id int)
```

**Access:** Authenticated profile actor.

**Parameters and requirements:** id, recognized kind/slot, actual ownership and owner index.

**Result and state effects:** Set matching equip slot to ID; bump that token revision if selection changes. Does not consume NFT or grant productivity.

**Failure and integration notes:** cosmetic not owned; cosmetic revision exhausted.

## CosmeticUnequip

```go
func CosmeticUnequip(cur realm,slot int)
```

**Access:** Authenticated profile actor.

**Parameters and requirements:** slot 0–5; inventory and nonzero equipped token.

**Result and state effects:** Clear slot only.

**Failure and integration notes:** cosmetic slot empty.

## CosmeticRestoreDefault

```go
func CosmeticRestoreDefault(cur realm)
```

**Access:** Authenticated profile actor.

**Parameters and requirements:** No user arguments.

**Result and state effects:** Clear all six equip slots if inventory exists; no transfer/burn.

**Failure and integration notes:** Shared actor guard.

## CosmeticTransfer

```go
func CosmeticTransfer(cur realm,to address,id int)
```

**Access:** Authenticated actual owner.

**Parameters and requirements:** to,id; distinct recipient with Character NFT, valid slot and owned indexed token; not founderBadge, not equipped, recipient free capacity.

**Result and state effects:** Transfer NFT, bump revision, remove sender index and add recipient index. Ownership and revision move with ID.

**Failure and integration notes:** cosmetic transfer unavailable; unequip cosmetic first; cosmetic recipient capacity; revision/ledger errors.

## CosmeticWardrobe

```go
func CosmeticWardrobe(owner address)string
```

**Access:** Read.

**Parameters and requirements:** owner

**Result and state effects:** v1|hair,id|head,id|top,id|bottom,id|feet,id|accessory,id; 0 means default.

**Failure and integration notes:** uncreated without Character NFT.

## CosmeticPortfolio

```go
func CosmeticPortfolio(owner address)string
```

**Access:** Read.

**Parameters and requirements:** owner

**Result and state effects:** v1|id,kind,slot name,equipped per owned token.

**Failure and integration notes:** uncreated; cosmetic index inconsistent.

## CosmeticMetadataJSON

```go
func CosmeticMetadataJSON(tid string)string
```

**Access:** Read.

**Parameters and requirements:** tid

**Result and state effects:** JSON artwork, class kind/slot and transferable flag; false for founderBadge.

**Failure and integration notes:** cosmetic missing or invalid token ID.

## CosmeticTokenURI

```go
func CosmeticTokenURI(tid string)string
```

**Access:** Read.

**Parameters and requirements:** tid

**Result and state effects:** Base64 JSON data URI.

**Failure and integration notes:** Metadata errors propagate.
