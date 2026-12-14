# Chef recipe start and consumption

Selected shared production exports. V013 base source distinguishes basic recipes and commercial Chef recipes; V015 disables secondary businesses and later economy/assembly guards must be checked. V016 adds estate duration to both legacy and typed kitchen jobs. Consumption uses the same needs-effect function as dine-in; all needs clamp to 0–100.

Source: [`world/production.gno`](../../../../contracts/gno/world/production.gno). Reviewed against [source commit 061b637](https://github.com/ntfound-dev/Growhaven/tree/061b637ecfb6a26292ebeaf0d79c2d8a7bc5d05a). Selected exports only. `cur realm` is runtime-provided. Shared guard and lower-level errors may propagate. Native tests and assembled ABI verification were not performed in this documentation pass.

[Release status](../current-status.md) · [Invariants](../invariants.md) · [Economy builder](../../../../tools/release/prepare/prepare-economy-release.py) · [Unified builder](../../../../tools/release/prepare/prepare-unified-economy-release.py)

## Function index

- [StartRecipe](#startrecipe)
- [EatFood](#eatfood)
- [RecipeTerms](#recipeterms)

## StartRecipe

```go
func StartRecipe(cur realm,slot int,item string)
```

**Access:** Farm caller.

**Parameters and requirements:** Known Chef recipe; license when required; valid idle facility slot; all recipe ingredients available; applicable base secondary fee and assembled role/title checks.

**Result and state effects:** Debit inputs, store recipe identity and readiness at network time with applicable tool and work duration, record work. No meal credited before finish.

**Failure and integration notes:** invalid meal recipe; commercial recipe requires Chef; meal unavailable; shared fee/title guards.

## EatFood

```go
func EatFood(cur realm,item string)
```

**Access:** Farm caller.

**Parameters and requirements:** Supported prepared food/drink with positive available stock; at least one affected need below 100.

**Result and state effects:** Apply recipe-specific needs restoration, consume one stock item. No Coin or token reward.

**Failure and integration notes:** food unavailable; invalid food; needs already full.

## RecipeTerms

```go
func RecipeTerms(item string)string
```

**Access:** Read.

**Parameters and requirements:** item

**Result and state effects:** Dispatch to WorkshopRecipeTerms or KitchenRecipeTerms when applicable; legacy v1|item|role|commercial|seconds|wheat,eggs,milk,vegetables,wood,parts|1.

**Failure and integration notes:** invalid for unknown recipe. Do not parse v2 as v1. Legacy soup can consume aggregate supported vegetables.
