# Character needs and recovery

All work shares one needs ledger. Base work reduces happiness 1, energy 3, satiety 1 and hydration 2, clamped 0–100. Rest/sleep share energy cooldown. Economy candidate replaces free basicMeal with emergency ceiling 15; see NPC terms. No offline needs decay in this base module.

Source: [`world/needs.gno`](../../../../contracts/gno/world/needs.gno), [source commit 0b0cb88](https://github.com/ntfound-dev/Growhaven/tree/0b0cb882471fd7a141169e0d095646597e65e69f). All source exports covered. `cur realm` is runtime-provided. Not assembled ABI or live verification. Native tests not run for this documentation pass.

[Release status](../current-status.md) · [Invariants](../invariants.md)

## Function index

- [Needs](#needs)
- [RecoveryState](#recoverystate)
- [Recover](#recover)

## Needs

```go
func Needs(owner address) string
```

**Access:** Read.

**Parameters and requirements:** owner

**Result and state effects:** v1|energy,satiety,hydration.

**Failure and integration notes:** unclaimed; satiety is higher-is-better unlike hunger.

## RecoveryState

```go
func RecoveryState(owner address)string
```

**Access:** Read.

**Parameters and requirements:** owner

**Result and state effects:** v1|next energy recovery|next water recovery|next meal recovery, Unix seconds.

**Failure and integration notes:** unclaimed; cooldown does not imply food inventory.

## Recover

```go
func Recover(cur realm,action string)
```

**Access:** Farm caller.

**Parameters and requirements:** Recognized action: rest +15 energy/15s; sleep +60/60s; water +35 hydration/20s; base basicMeal +20 satiety/60s; egg consumes one +30 satiety; milk consumes one +40 hydration/+10 satiety. Full free recovery can no-op; paid food needs room.

**Result and state effects:** Restore relevant needs clamped to 100; consume egg/milk when applicable; set free cooldown. Candidate emergency basicMeal differs.

**Failure and integration notes:** free recovery cooling down; no egg; no milk; already full; invalid recovery; candidate emergency food guards.
