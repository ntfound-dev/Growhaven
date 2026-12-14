# Profession earnings

Coin cash-flow projection across all role buckets, not another ledger. NFT capital transfers and GROW flows are excluded from operating revenue.

Source: [`modules/onboarding/earnings.gno`](../../../../contracts/gno/modules/onboarding/earnings.gno), [source commit 0b0cb88](https://github.com/ntfound-dev/Growhaven/tree/0b0cb882471fd7a141169e0d095646597e65e69f). All source exports covered. `cur realm` is runtime-provided. Not assembled ABI or live verification. Native tests not run for this documentation pass.

[Release status](../current-status.md) · [Invariants](../invariants.md)

## Function index

- [ProfessionEarnings](#professionearnings)

## ProfessionEarnings

```go
func ProfessionEarnings(owner address)string
```

**Access:** Read.

**Parameters and requirements:** owner

**Result and state effects:** v1|profession|grants|NPC sales|player sales|purchases|maintenance|investment|operating net|current weekly operating cash|available Coin|locked Coin. Operating net = sales minus purchases and maintenance; investments separate.

**Failure and integration notes:** unclaimed. Weekly value zero outside recorded epoch. Not audited net profit or claimable balance.
