# Free profession starter

The base source requires first wheat harvest and sale before starter eligibility (V013 route). The V014 builder removes those two checks from profession selection, starter state and preflight, and extracts an internal claim helper; V015 and later assembly inherit release-specific modifications. V016 is not a public route. Read the exact assembled rules before calling. One permanent base property NFT is not the same as one planting slot; metadata capacity and current usable capacity are different.

Source: [`modules/starter/starter.gno`](../../../../contracts/gno/modules/starter/starter.gno). Reviewed against [source commit df52af1](https://github.com/ntfound-dev/Growhaven/tree/df52af167f815a56eb4425ad45df163237d5f69f). This is a source-module reference, not verified assembled ABI. `cur realm` is runtime-provided. Shared guard errors may propagate. No native tests were run in this review.

[Release status](../current-status.md) · [Invariants](../invariants.md) · [V014 builder](../../../../tools/release/prepare/prepare-v014-release.py) · [V015 builder](../../../../tools/release/prepare/prepare-v015-release.py)

## Function index

- [StarterPackTerms](#starterpackterms)
- [StarterPackState](#starterpackstate)
- [ClaimProfessionStarter](#claimprofessionstarter)
- [StarterPropertyID](#starterpropertyid)
- [StarterLandID](#starterlandid)
- [CraftsmanEquipmentState](#craftsmanequipmentstate)

## StarterPackTerms

```go
func StarterPackTerms(role string)string
```

**Access:** Read.

**Parameters and requirements:** role: exact Farmer/Rancher/Chef/Craftsman

**Result and state effects:** v1|role|comma-separated tool/property/animal kinds|semicolon-separated item,quantity pairs.

**Failure and integration notes:** invalid for unsupported role; catalog can change during assembly.

## StarterPackState

```go
func StarterPackState(owner address)string
```

**Access:** Read.

**Parameters and requirements:** owner

**Result and state effects:** unclaimed without farm; v1|CLAIMED|role if recorded; v1|LOCKED| if ineligible; v1|AVAILABLE|role otherwise.

**Failure and integration notes:** Base eligibility includes first wheat harvest/sale; builder removes those for V014+ candidate.

## ClaimProfessionStarter

```go
func ClaimProfessionStarter(cur realm)
```

**Access:** Direct authenticated wallet.

**Parameters and requirements:** Farm and permanent primary role; base tutorial flags (see version note); no prior claim; stock, warehouse, tool/property NFT capacity and empty equipment slots; Rancher animal capacity and two free slots.

**Result and state effects:** Mint role tools, permanent base property, Rancher hen and cow; add supplies; persist one-time claim. No GROW payment. Starter tool charges min(10, tool maximum) in base source.

**Failure and integration notes:** direct starter wallet required; starter requires primary profession; starter already claimed; starter stock unavailable; starter warehouse capacity; starter NFT supply limit; starter equipment slot occupied; starter property unavailable; starter animal capacity; starter animal slots unavailable; underlying mint failures.

## StarterPropertyID

```go
func StarterPropertyID(owner address)int
```

**Access:** Read.

**Parameters and requirements:** owner

**Result and state effects:** Positive base property ID only when actual property kind and ownership agree with farm; otherwise 0.

**Failure and integration notes:** Not expansion NFT count.

## StarterLandID

```go
func StarterLandID(owner address)int
```

**Access:** Read.

**Parameters and requirements:** owner

**Result and state effects:** Farmer base land ID, otherwise 0.

**Failure and integration notes:** Does not encode number of usable planting slots.

## CraftsmanEquipmentState

```go
func CraftsmanEquipmentState(owner address)string
```

**Access:** Read.

**Parameters and requirements:** owner

**Result and state effects:** Delegates to typedEquipmentState for equipment indexes 15–17 (see linked implementation for wire format).

**Failure and integration notes:** Do not assume every tool is owned or usable.
