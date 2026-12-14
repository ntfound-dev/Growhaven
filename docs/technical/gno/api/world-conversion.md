# World Coin debit and legacy cosmetics

Canonical debit removes spendable Coin and increments spentCoin, convertedCoin and personal conversion investment. Converted Coin is excluded from reward recycling. Base eligibility requires tutorial and profession, <=1M Coin; V016 uses completed starter and maxBalance and closes both public conversion paths. Legacy cosmetic entitlement selection is separate from wardrobe; V013 adds referral achievements.

Source: [`world/conversion.gno`](../../../../contracts/gno/world/conversion.gno), [source commit a7d669d](https://github.com/ntfound-dev/Growhaven/tree/a7d669de0905a4661b79f2911e44528ebaf7ace2). All module source exports covered. `cur realm` is runtime-provided. Shared guards and library errors may propagate. No assembled ABI or native execution verification in this pass.

[Release status](../current-status.md) · [Tokenomics audit](../tokenomics-release-audit.md) · [Invariants](../invariants.md) · [Unified builder](../../../../tools/release/prepare/prepare-unified-economy-release.py)

## Function index

- [ConvertCoin](#convertcoin)
- [CoinConversionState](#coinconversionstate)
- [SelectCosmetic](#selectcosmetic)
- [CosmeticState](#cosmeticstate)
- [MarketDebitConversion](#marketdebitconversion)

## ConvertCoin

```go
func ConvertCoin(cur realm,season,coins int,expectedGrow int64)int64
```

**Access:** Historical farm caller; disabled V016.

**Parameters and requirements:** Season 1–60, expected atomic amount positive <=10M, canonical Coin debit, exact token quote.

**Result and state effects:** Debit Coin then invoke historical token settlement atomically; check return.

**Failure and integration notes:** invalid conversion quote; conversion debit unavailable; conversion accounting limit; conversion settlement mismatch; token errors; legacy conversion unavailable (V016).

## CoinConversionState

```go
func CoinConversionState(owner address)string
```

**Access:** Read.

**Parameters and requirements:** owner.

**Result and state effects:** v1|personal converted Coin|global converted Coin.

**Failure and integration notes:** unclaimed absent farm.

## SelectCosmetic

```go
func SelectCosmetic(cur realm,item string)
```

**Access:** Farm caller.

**Parameters and requirements:** Owned legacy entitlement or default.

**Result and state effects:** Set selected cosmetic only.

**Failure and integration notes:** cosmetic unavailable.

## CosmeticState

```go
func CosmeticState(owner address)string
```

**Access:** Read.

**Parameters and requirements:** owner.

**Result and state effects:** v1|active cosmetic|available legacy items.

**Failure and integration notes:** unclaimed; invalid selection falls back to default.

## MarketDebitConversion

```go
func MarketDebitConversion(cur realm,owner address,coins int)
```

**Access:** Configured split Market realm; private V016.

**Parameters and requirements:** Exact World and Market paths, canonical debit eligibility.

**Result and state effects:** Debit Coin and record conversion accounting; caller settles GROW.

**Failure and integration notes:** unauthorized GROW market; conversion debit unavailable; conversion accounting limit.
