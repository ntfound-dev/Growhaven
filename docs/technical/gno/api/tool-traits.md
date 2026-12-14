# Productive tool endurance

V016 unsigned/inert candidate. Crafted tool endurance is deterministic 1+(id−1)%3 energy per successful tool use; starter tools retain existing effects without added trait. Charge consumption requires equipped, unlisted, positive uses and a valid trait. Depletion clears equip bit. The trait persists on repair and transfer. No random rarity, extra output, Coin grant or guaranteed income.

Source: [`unified/productive-traits.gno`](../../../../contracts/gno/unified/productive-traits.gno). Reviewed against [source commit 0a53cf1](https://github.com/ntfound-dev/Growhaven/tree/0a53cf14fbeb78789c151040120d017a3fc7bb28). All exports in this source module are covered. `cur realm` is runtime-provided. Shared guard and lower-level errors may propagate. This is not an assembled or live ABI; native tests were not run in this documentation pass.

[Release status](../current-status.md) · [Invariants](../invariants.md) · [V012 builder](../../../../tools/release/prepare/prepare-v012-release.py) · [V013 builder](../../../../tools/release/prepare/prepare-v013-release.py) · [Unified builder](../../../../tools/release/prepare/prepare-unified-economy-release.py)

## Function index

- [ProductiveToolTrait](#productivetooltrait)

## ProductiveToolTrait

```go
func ProductiveToolTrait(id int)string
```

**Access:** Read.

**Parameters and requirements:** id

**Result and state effects:** v1|kind|endurance energy per successful use|remaining charges|equipped.

**Failure and integration notes:** missing for invalid ID or absent typed record. Energy restoration is capped by needs; not a yield multiplier.
