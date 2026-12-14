# Productive estate and livestock traits

V016 candidate. Grade is deterministic 1+(id−1)%3 for valid positive IDs. Supported transferable land, Chef and Craftsman expansion slots can reduce duration by grade seconds only on that slot; minimum 10 seconds for base duration above 10, shorter base unchanged. Starter titles have no added effect. Listed or mismatched expansion rights cannot confer slot benefit. Nonstarter hen/cow/colony grants grade energy on successful collection, not more milk, eggs or honey. Neither trait changes issuance or quotas.

Source: [`unified/estate-traits.gno`](../../../../contracts/gno/unified/estate-traits.gno). Reviewed against [source commit 0a53cf1](https://github.com/ntfound-dev/Growhaven/tree/0a53cf14fbeb78789c151040120d017a3fc7bb28). All exports in this source module are covered. `cur realm` is runtime-provided. Shared guard and lower-level errors may propagate. This is not an assembled or live ABI; native tests were not run in this documentation pass.

[Release status](../current-status.md) · [Invariants](../invariants.md) · [V012 builder](../../../../tools/release/prepare/prepare-v012-release.py) · [V013 builder](../../../../tools/release/prepare/prepare-v013-release.py) · [Unified builder](../../../../tools/release/prepare/prepare-unified-economy-release.py)

## Function index

- [ProductiveEstateTrait](#productiveestatetrait)
- [ProductiveLivestockTrait](#productivelivestocktrait)

## ProductiveEstateTrait

```go
func ProductiveEstateTrait(id int)string
```

**Access:** Read.

**Parameters and requirements:** id

**Result and state effects:** v1|property kind|duration reduction seconds; zero for unsupported kinds.

**Failure and integration notes:** missing for invalid/unowned property. Grade alone does not establish valid active placement or ownership.

## ProductiveLivestockTrait

```go
func ProductiveLivestockTrait(id int)string
```

**Access:** Read.

**Parameters and requirements:** id

**Result and state effects:** v1|asset kind|energy per successful collection; zero for starter or unsupported kind.

**Failure and integration notes:** missing for invalid/nonexistent/unowned asset. No extra output or feed discount.
