# Settled GROW trade accounting

Gross settled GROW purchases and sales are recorded separately from Coin, conversion, unsold inventory and rewards. The private recorder rejects self trades, nonpositive amounts, unknown categories and int64 overflow. No price discovery, profit, APY or DEX volume is implied.

Source: [`settlement/telemetry.gno`](../../../../contracts/gno/settlement/telemetry.gno). Reviewed against [source commit 3628b8b](https://github.com/ntfound-dev/Growhaven/tree/3628b8b7ec1e1dfb87428ecfb2d240232b8fd325). All exports of this source module are described. `cur realm` is runtime-provided; shared actor, lower-level and release-specific errors may propagate. This is not a verified assembled ABI or live availability proof. Native tests were not run in this pass.

[Release status](../current-status.md) · [Invariants](../invariants.md) · [Unified builder](../../../../tools/release/prepare/prepare-unified-economy-release.py)

## Function index

- [GrowTradeCashFlow](#growtradecashflow)

## GrowTradeCashFlow

```go
func GrowTradeCashFlow(owner address)string
```

**Access:** Read.

**Parameters and requirements:** owner

**Result and state effects:** v1|commodity purchases,sales|NFT purchases,sales|Cafe purchases,sales|repair purchases,sales; all atomic GROW.

**Failure and integration notes:** No history defaults to zeros. Gross sales minus purchases is not net profit because costs and inventory changes are omitted.
