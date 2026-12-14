# Fixed pack catalog and preview

Base catalog v1 contains three cosmetic and twelve productive offers; V016 candidate adds a lamp to each productive pack and increments catalog version. Prices atomic GROW. Availability is policy, not payment proof; V016 checkout closed. No public write in this module.

Source: [`modules/onboarding/grow-pack-catalog.gno`](../../../../contracts/gno/modules/onboarding/grow-pack-catalog.gno), [source commit 0b0cb88](https://github.com/ntfound-dev/Growhaven/tree/0b0cb882471fd7a141169e0d095646597e65e69f). All source exports covered. `cur realm` is runtime-provided. Not assembled ABI or live verification. Native tests not run for this documentation pass.

[Release status](../current-status.md) · [Invariants](../invariants.md)

## Function index

- [GrowPackTerms](#growpackterms)
- [GrowPackCatalog](#growpackcatalog)
- [GrowPackPreview](#growpackpreview)

## GrowPackTerms

```go
func GrowPackTerms(id string)string
```

**Access:** Read.

**Parameters and requirements:** id

**Result and state effects:** v1|availability|id|category|role|title|atomic price|NFT count|NFT kind,qty pairs|stock kind,qty pairs. Pairs separated by semicolons.

**Failure and integration notes:** invalid unknown ID; version is release dependent.

## GrowPackCatalog

```go
func GrowPackCatalog()string
```

**Access:** Read.

**Parameters and requirements:** None

**Result and state effects:** v1|availability header, followed by newline-delimited rows without version/availability per row; 15 offers in base.

**Failure and integration notes:** Read exact selected release; do not infer enabled checkout from catalog.

## GrowPackPreview

```go
func GrowPackPreview(owner address,id string)string
```

**Access:** Read.

**Parameters and requirements:** owner,id

**Result and state effects:** character required if no Character NFT, otherwise eligibility rejection, coming soon if disabled, or eligible.

**Failure and integration notes:** Does not check sufficient GROW or allowance; no mint or reservation.
