# Historical vault-funded conversion

Original conversion reserves a subset of seasonal player rewards: 1 GROW minimum budget, at most 10% hard seasonal budget; rate 1000–100000 Coin per whole GROW; wallet one quote of 1–10 whole GROW. Regular reward cap falls by 10 and budget falls by conversion reserve. Only exact historical World realm may settle. V016 disables the legacy World route. Not a guaranteed redemption.

Source: [`grow/conversion.gno`](../../../../contracts/gno/grow/conversion.gno), [source commit a7d669d](https://github.com/ntfound-dev/Growhaven/tree/a7d669de0905a4661b79f2911e44528ebaf7ace2). All module source exports covered. `cur realm` is runtime-provided. Shared guards and library errors may propagate. No assembled ABI or native execution verification in this pass.

[Release status](../current-status.md) · [Tokenomics audit](../tokenomics-release-audit.md) · [Invariants](../invariants.md) · [Unified builder](../../../../tools/release/prepare/prepare-unified-economy-release.py)

## Function index

- [OpenConversion](#openconversion)
- [RegisterConversion](#registerconversion)
- [SettleConversion](#settleconversion)
- [ConversionSeason](#conversionseason)
- [ConversionQuote](#conversionquote)

## OpenConversion

```go
func OpenConversion(cur realm,season int,budget,rate int64)
```

**Access:** Controller.

**Parameters and requirements:** Initialized, open reward window, valid rate and budget, no existing policy, assignment or root.

**Result and state effects:** Commit seasonal policy once.

**Failure and integration notes:** invalid conversion policy; season policy already committed.

## RegisterConversion

```go
func RegisterConversion(cur realm,season int,player address,coins int)
```

**Access:** Controller.

**Parameters and requirements:** Open window, valid nonvault player, positive Coin exact multiple of rate, committed policy, 1–10 whole GROW, budget and unique grant.

**Result and state effects:** Store quote and increase assigned.

**Failure and integration notes:** invalid conversion grant; invalid conversion quote; conversion wallet limit; conversion budget exhausted; conversion already assigned.

## SettleConversion

```go
func SettleConversion(cur realm,season int,player address,coins int,expectedGrow int64)int64
```

**Access:** Exact historical World realm.

**Parameters and requirements:** Current token realm, previous configured World path; active window, valid player, matching unsettled quote and accounting headroom.

**Result and state effects:** Pay vault GROW to player, mark settled, update paid and pool released; return amount. World must debit Coin in same transaction.

**Failure and integration notes:** unauthorized conversion realm; conversion unavailable; invalid conversion quote; conversion accounting mismatch; ledger errors.

## ConversionSeason

```go
func ConversionSeason(season int)string
```

**Access:** Read.

**Parameters and requirements:** season.

**Result and state effects:** v1|budget|Coin rate|assigned|paid|window open.

**Failure and integration notes:** missing invalid.

## ConversionQuote

```go
func ConversionQuote(season int,player address)string
```

**Access:** Read.

**Parameters and requirements:** season,player.

**Result and state effects:** v1|Coin amount|atomic GROW amount|settled.

**Failure and integration notes:** missing invalid or absent.
