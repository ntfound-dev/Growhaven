# Fixed GROW packs and delivery eligibility

V014+ source uses fixed treasury and Onyx chain guard, exact quote and allowance; V016 adds lamp policy gate and catalog version 2. Checkout is closed in current candidate; do not treat eligibility, source or historical local fixture results as purchase authorization. Productive packs require matching free starter and one productive tier per player; cosmetic packs use one claim per cosmetic pack and independent wardrobe capacity. All paid delivery is atomic, no arbitrary recipient or mint entry point. See [release status](../current-status.md) and [lamp NFTs](lamps.md).

Source: [`modules/onboarding/cosmetics.gno`](../../../../contracts/gno/modules/onboarding/cosmetics.gno). Reviewed against [source commit 37f8b2f](https://github.com/ntfound-dev/Growhaven/tree/37f8b2f834d14b333cb62228b674fdc2880d28fc). This page covers a subset; companion pages cover the remaining module exports. `cur realm` is runtime-provided. Shared caller and token parser/library errors may propagate. Source reference only, not assembled ABI or live deployment verification. Native tests were not run in this documentation pass.

[Release status](../current-status.md) · [Invariants](../invariants.md) · [V013 builder](../../../../tools/release/prepare/prepare-v013-release.py) · [V014 builder](../../../../tools/release/prepare/prepare-v014-release.py) · [Unified builder](../../../../tools/release/prepare/prepare-unified-economy-release.py)

## Function index

- [GrowPackTreasury](#growpacktreasury)
- [BuyGrowPack](#buygrowpack)
- [GrowPackEligibility](#growpackeligibility)
- [GrowPackReceipt](#growpackreceipt)
- [GrowPackSales](#growpacksales)
- [ProductivePackClaim](#productivepackclaim)
- [ProductivePackEligibility](#productivepackeligibility)

## GrowPackTreasury

```go
func GrowPackTreasury()address
```

**Access:** Read.

**Parameters and requirements:** None

**Result and state effects:** Fixed source testnet treasury address.

**Failure and integration notes:** Not a mainnet payment instruction; do not send funds directly.

## BuyGrowPack

```go
func BuyGrowPack(cur realm,pack string,version int,amount int64)
```

**Access:** Authenticated profile wallet via gated checkout.

**Parameters and requirements:** pack, exact catalog version, exact positive atomic GROW amount, enabled checkout and Onyx chain; V016 lamp policy approved; category-specific preflight; exact allowance and balance, valid fixed treasury, no previous receipt and accounting headroom.

**Result and state effects:** Transfer exact GROW to configured treasury, deliver all NFTs and stock, persist claim/receipt and gross counters atomically. Currently gated; no bypass.

**Failure and integration notes:** GROW pack purchases disabled; GROW pack testnet only; invalid GROW pack; stale GROW pack quote; preflight, exact allowance and balance, treasury/receipt/accounting/ledger errors.

## GrowPackEligibility

```go
func GrowPackEligibility(owner address,pack string)string
```

**Access:** Read.

**Parameters and requirements:** owner,pack

**Result and state effects:** eligible, invalid, or category preflight rejection string.

**Failure and integration notes:** Not checkout, allowance, funds or delivery authorization.

## GrowPackReceipt

```go
func GrowPackReceipt(owner address,pack string)string
```

**Access:** Read.

**Parameters and requirements:** owner,pack

**Result and state effects:** v1|pack|paid atomic amount.

**Failure and integration notes:** missing when no receipt.

## GrowPackSales

```go
func GrowPackSales()string
```

**Access:** Read.

**Parameters and requirements:** None

**Result and state effects:** v1|paid count|gross atomic GROW amount.

**Failure and integration notes:** Gross settlement, not net revenue, approved funding or profit.

## ProductivePackClaim

```go
func ProductivePackClaim(owner address)string
```

**Access:** Read.

**Parameters and requirements:** owner

**Result and state effects:** Claimed productive pack ID or missing.

**Failure and integration notes:** Free starter remains independent.

## ProductivePackEligibility

```go
func ProductivePackEligibility(owner address,pack string)string
```

**Access:** Read.

**Parameters and requirements:** owner,pack

**Result and state effects:** eligible, invalid, or productive preflight rejection.

**Failure and integration notes:** Requires matching starter, no previous productive claim and full NFT/stock/capacity preflight. Does not enable checkout.
