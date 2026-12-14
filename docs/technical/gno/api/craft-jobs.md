# Crafting jobs and raw wood gathering

Selected shared business exports. V012 adds Craftsman starter property checks and work-tool duration; V013 requires fence NFT settlement; V015 disables secondary profession routes and adds finish title check. V016 applies estate duration traits. All jobs store output identity and readiness, debit inputs on start, and settle only once. Use zero-based slots and network Unix seconds. Base batch limit is three; NFT tools and fences must settle individually.

Source: [`world/continuation.gno`](../../../../contracts/gno/world/continuation.gno). Reviewed against [source commit 0a53cf1](https://github.com/ntfound-dev/Growhaven/tree/0a53cf14fbeb78789c151040120d017a3fc7bb28). Selected exports only. `cur realm` is runtime-provided. Shared guard and lower-level errors may propagate. This is not an assembled or live ABI; native tests were not run in this documentation pass.

[Release status](../current-status.md) · [Invariants](../invariants.md) · [V012 builder](../../../../tools/release/prepare/prepare-v012-release.py) · [V013 builder](../../../../tools/release/prepare/prepare-v013-release.py) · [Unified builder](../../../../tools/release/prepare/prepare-unified-economy-release.py)

## Function index

- [GatherWood](#gatherwood)
- [StartCraft](#startcraft)
- [FinishCraft](#finishcraft)
- [StartCraftBatch](#startcraftbatch)
- [FinishCraftBatch](#finishcraftbatch)

## GatherWood

```go
func GatherWood(cur realm)
```

**Access:** Farm caller.

**Parameters and requirements:** Existing farm, wood cooldown elapsed, warehouse room for two.

**Result and state effects:** Credit two wood, set next woodReady using woodTripDuration, record work. No Coin issuance.

**Failure and integration notes:** wood unavailable.

## StartCraft

```go
func StartCraft(cur realm,slot int,item string)
```

**Access:** Farm caller.

**Parameters and requirements:** Recognized Craftsman recipe; valid idle facility slot; all ingredients; applicable license/title and base fee; for typed NFT primary Craftsman, no owned tool of same kind or same active craft job.

**Result and state effects:** Consume inputs, record output key and deadline with work/equipment/estate modifiers as applicable; work. No output yet.

**Failure and integration notes:** invalid recipe; primary Craftsman required; tool portfolio full; tool already in production; commercial recipe requires Craftsman; craft unavailable; title/fee errors.

## FinishCraft

```go
func FinishCraft(cur realm,slot int)
```

**Access:** Farm caller.

**Parameters and requirements:** Valid due slot, warehouse room, valid fungible output and stock headroom; assembled title check.

**Result and state effects:** Credit one item, clear job, update achievement and work. Typed tools use FinishFarmTool; V013+ fence uses FinishFenceNFT.

**Failure and integration notes:** invalid slot; craft not ready or warehouse full; use FinishFarmTool for NFT output; use FinishFenceNFT (V013+); invalid craft output.

## StartCraftBatch

```go
func StartCraftBatch(cur realm,item string,mask int)
```

**Access:** Farm caller.

**Parameters and requirements:** Valid nonzero in-range mask <=3 slots; recognized recipe; idle jobs, aggregate inputs and applicable fees. Typed NFT tools require one primary Craftsman job.

**Result and state effects:** Preflight, then start selected slots using same chain timestamp. Signed errors must roll back entire batch.

**Failure and integration notes:** invalid business mask; recipe unavailable; slot occupied; business batch limit; craft inputs unavailable; NFT tools require one primary Craftsman job; shared job errors.

## FinishCraftBatch

```go
func FinishCraftBatch(cur realm,mask int)
```

**Access:** Farm caller.

**Parameters and requirements:** Valid mask <=3; every job due and fungible output valid; aggregate warehouse room; title guard. V013+ rejects fence and typed NFT settlement in batch.

**Result and state effects:** Preflight and settle selected jobs; no second output from cleared slot.

**Failure and integration notes:** invalid business mask; job not ready; invalid batch output; NFT tools settle individually; business batch limit; capacity/individual errors.

## Output selection

Read FacilityState(owner, "Craftsman"), RecipeTerms and WorkshopInventory. StartCraft consumes ingredients. After chain readiness, use FinishCraft for fungible products, [FinishFarmTool](farmer-tools.md#finishfarmtool) for typed tools, or [FinishFenceNFT](fence.md#finishfencenft) for V013+ fences. A successful start is not proof of completion. Refresh authoritative stock, slot and NFT portfolio after each confirmed transaction.
