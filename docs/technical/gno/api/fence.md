# Fence NFT fabrication and installation

V013+ GH_PROPERTY fence module. One NFT represents one reusable segment. The ledger is the ownership authority; owner and installed-slot indexes are bounded. Physical slots are zero-based 0–11. Portfolio wire encoding uses 0 for stored and physical slot+1 for installed. Installed or listed fences cannot be moved through ordinary transfer/listing. The V013 builder disables the fungible fence decoration path for new calls.

Source: [`modules/progression/fence.gno`](../../../../contracts/gno/modules/progression/fence.gno). Reviewed against [source commit 0a53cf1](https://github.com/ntfound-dev/Growhaven/tree/0a53cf14fbeb78789c151040120d017a3fc7bb28). All exports in this source module are covered. `cur realm` is runtime-provided. Shared guard and lower-level errors may propagate. This is not an assembled or live ABI; native tests were not run in this documentation pass.

[Release status](../current-status.md) · [Invariants](../invariants.md) · [V012 builder](../../../../tools/release/prepare/prepare-v012-release.py) · [V013 builder](../../../../tools/release/prepare/prepare-v013-release.py) · [Unified builder](../../../../tools/release/prepare/prepare-unified-economy-release.py)

## Function index

- [FinishFenceNFT](#finishfencenft)
- [InstallFenceNFT](#installfencenft)
- [RemoveFenceNFT](#removefencenft)
- [FencePortfolio](#fenceportfolio)

## FinishFenceNFT

```go
func FinishFenceNFT(cur realm,slot int)int
```

**Access:** Primary Craftsman.

**Parameters and requirements:** Valid starter property, facility slot, initialized property ledger, sequence headroom, due fence job, free fence portfolio index.

**Result and state effects:** Mint fence property NFT, record kind and owner index, clear job, record primary production and daily work; return ID.

**Failure and integration notes:** fence craft unavailable; fence not ready or portfolio full; ledger errors.

## InstallFenceNFT

```go
func InstallFenceNFT(cur realm,tid string,slot int)
```

**Access:** Farmer NFT owner.

**Parameters and requirements:** Starter land title, valid owned fence ID and index, unlisted; valid empty physical slot; NFT not installed elsewhere; fewer than 12 installed.

**Result and state effects:** Set installed NFT index and slot flag, increment placed fence count. Ownership unchanged.

**Failure and integration notes:** fence ownership or slot unavailable; fence already installed or slot occupied; parser errors.

## RemoveFenceNFT

```go
func RemoveFenceNFT(cur realm,tid string,slot int)
```

**Access:** Farmer NFT owner.

**Parameters and requirements:** Same title/ownership checks; actual installed slot must match both indexes and flag; positive placed count.

**Result and state effects:** Clear installed slot and flag, decrement count; NFT remains owned and can be reused. No fungible fence credit.

**Failure and integration notes:** fence ownership or slot unavailable; fence not installed at slot; parser errors.

## FencePortfolio

```go
func FencePortfolio(owner address)string
```

**Access:** Read.

**Parameters and requirements:** owner

**Result and state effects:** v1|id,fence,encoded slot for each owned fence.

**Failure and integration notes:** unclaimed; fence index inconsistent if actual ledger disagrees. Encoded 0 is stored, 1–12 installed.
