# Original premium entitlements and vault accounting

Historical cosmetic flags, not GH_COS or productive packs: garden_theme 5, farm_banner 10, festival_decor 20 whole GROW. Purchase revenue remains in original vault and never extends allocation caps. No gameplay or competitive benefits; no arbitrary withdrawal.

Source: [`grow/premium.gno`](../../../../contracts/gno/grow/premium.gno), [source commit a7d669d](https://github.com/ntfound-dev/Growhaven/tree/a7d669de0905a4661b79f2911e44528ebaf7ace2). All module source exports covered. `cur realm` is runtime-provided. Shared guards and library errors may propagate. No assembled ABI or native execution verification in this pass.

[Release status](../current-status.md) · [Tokenomics audit](../tokenomics-release-audit.md) · [Invariants](../invariants.md) · [Unified builder](../../../../tools/release/prepare/prepare-unified-economy-release.py)

## Function index

- [PremiumPrice](#premiumprice)
- [OwnsPremium](#ownspremium)
- [BuyPremium](#buypremium)
- [PremiumCatalog](#premiumcatalog)
- [PremiumPortfolio](#premiumportfolio)
- [PremiumRevenue](#premiumrevenue)
- [PremiumSales](#premiumsales)
- [VaultAccounting](#vaultaccounting)
- [VaultSurplus](#vaultsurplus)

## PremiumPrice

```go
func PremiumPrice(item string)int64
```

**Access:** Read.

**Parameters and requirements:** item.

**Result and state effects:** Atomic price or zero unknown.

**Failure and integration notes:** No sale authorization.

## OwnsPremium

```go
func OwnsPremium(owner address,item string)bool
```

**Access:** Read.

**Parameters and requirements:** owner,item.

**Result and state effects:** Boolean entitlement.

**Failure and integration notes:** No token ownership implication.

## BuyPremium

```go
func BuyPremium(cur realm,item string,expectedPrice int64)
```

**Access:** Wallet caller.

**Parameters and requirements:** Initialized, launched, valid nonvault owner, known item, exact positive quote, not already owned, balance and telemetry headroom.

**Result and state effects:** Pay vault, set entitlement, increase sold/revenue.

**Failure and integration notes:** premium unavailable; price mismatch; premium already owned; premium accounting limit; ledger errors.

## PremiumCatalog

```go
func PremiumCatalog()string
```

**Access:** Read.

**Parameters and requirements:** None.

**Result and state effects:** v1|item,price repeated.

**Failure and integration notes:** Atomic prices.

## PremiumPortfolio

```go
func PremiumPortfolio(owner address)string
```

**Access:** Read.

**Parameters and requirements:** owner.

**Result and state effects:** v1|owned item names.

**Failure and integration notes:** Not NFT portfolio.

## PremiumRevenue

```go
func PremiumRevenue()int64
```

**Access:** Read.

**Parameters and requirements:** None.

**Result and state effects:** Cumulative atomic revenue.

**Failure and integration notes:** Not withdrawable cash.

## PremiumSales

```go
func PremiumSales(item string)int64
```

**Access:** Read.

**Parameters and requirements:** item.

**Result and state effects:** Count sold or zero unknown.

**Failure and integration notes:** Not resale volume.

## VaultAccounting

```go
func VaultAccounting()string
```

**Access:** Read.

**Parameters and requirements:** None.

**Result and state effects:** v1|total supply|released allocations|premium revenue|actual vault balance.

**Failure and integration notes:** Distinct counters.

## VaultSurplus

```go
func VaultSurplus()int64
```

**Access:** Read.

**Parameters and requirements:** None.

**Result and state effects:** Balance minus (max supply − released + premium revenue); zero uninitialized.

**Failure and integration notes:** Negative = deficit, positive unsolicited deposits not withdrawal authority.
