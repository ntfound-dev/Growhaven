# Sponsor-funded Coin to GROW settlement

Split candidate: 1000 Coin → 100000 atomic GROW (0.1 GROW), 1000–10000 Coin in steps of 1000; 1 GROW/wallet, 100 GROW globally per fixed 30-day epoch, 100 GROW pool cap. V016 changes step to 1 Coin → 100 atomic GROW; removes artificial quota/pool caps in favor of combined custody headroom. V016 compile-time unifiedConversionApproved=false closes funding and conversion, and remaining reads return zero. No mint, reverse conversion, guaranteed redemption or arbitrary sponsor refund.

Source: [`settlement/conversion.gno`](../../../../contracts/gno/settlement/conversion.gno), [source commit a7d669d](https://github.com/ntfound-dev/Growhaven/tree/a7d669de0905a4661b79f2911e44528ebaf7ace2). All module source exports covered. `cur realm` is runtime-provided. Shared guards and library errors may propagate. No assembled ABI or native execution verification in this pass.

[Release status](../current-status.md) · [Tokenomics audit](../tokenomics-release-audit.md) · [Invariants](../invariants.md) · [Unified builder](../../../../tools/release/prepare/prepare-unified-economy-release.py)

## Function index

- [ConversionPeriod](#conversionperiod)
- [FundConversion](#fundconversion)
- [ConvertCoinV01](#convertcoinv01)
- [ConversionPoolState](#conversionpoolstate)
- [ConversionWalletState](#conversionwalletstate)

## ConversionPeriod

```go
func ConversionPeriod()int64
```

**Access:** Read.

**Parameters and requirements:** None.

**Result and state effects:** floor(Unix seconds/2592000).

**Failure and integration notes:** Not calendar month.

## FundConversion

```go
func FundConversion(cur realm,amount int64)
```

**Access:** Direct sponsor wallet.

**Parameters and requirements:** Positive amount, pool/accounting headroom, exact allowance/balance, valid custody; V016 approval gate currently false.

**Result and state effects:** Transfer GROW to custody, update tracked pool and funded, recheck custody.

**Failure and integration notes:** invalid conversion funding; exact GROW allowance required; GROW custody invariant; conversion policy unavailable (V016); token errors.

## ConvertCoinV01

```go
func ConvertCoinV01(cur realm,coins int,expectedGrow,expectedPeriod,expectedUsed int64)
```

**Access:** Direct wallet.

**Parameters and requirements:** Exact quote, expected period and used amount, split quota, pool and accounting headroom, valid custody and Coin debit; V016 closed.

**Result and state effects:** Debit Coin, update usage and paid, reduce pool, transfer GROW, recheck custody. Failed signed operation must roll back.

**Failure and integration notes:** conversion quote unavailable; conversion quota unavailable (split); conversion pool unavailable; conversion accounting limit; conversion policy unavailable (V016); debit/token errors.

## ConversionPoolState

```go
func ConversionPoolState()string
```

**Access:** Read.

**Parameters and requirements:** None.

**Result and state effects:** v1|period|tracked available|global remaining|lifetime funded|lifetime paid.

**Failure and integration notes:** V016 remaining zero while closed.

## ConversionWalletState

```go
func ConversionWalletState(owner address)string
```

**Access:** Read.

**Parameters and requirements:** owner.

**Result and state effects:** v1|period|wallet used|wallet remaining|min Coin step|min atomic GROW step.

**Failure and integration notes:** V016 remaining zero and steps 1/100.

The V016 builder generates `UnifiedConversionEnabled() bool`, returning false in the reviewed assembly source. This is not counted as an original source export. See [staking custody](staking.md#growstakecustody) and [GROW orders](grow-orders.md).
