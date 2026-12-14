# Estate and land care foundation

Canonical profession, capacity, needs and title ledgers. Inactive rights may remain owned without granting usable slots. Release assembly changes starter capacity and title guards; base land care applies to growing unlocked slots, including unified crops after later assembly.

Source: [`world/v01-foundation.gno`](../../../../contracts/gno/world/v01-foundation.gno), [source commit 0b0cb88](https://github.com/ntfound-dev/Growhaven/tree/0b0cb882471fd7a141169e0d095646597e65e69f). All source exports covered. `cur realm` is runtime-provided. Not assembled ABI or live verification. Native tests not run for this documentation pass.

[Release status](../current-status.md) · [Invariants](../invariants.md)

## Function index

- [PrimaryProfessionChangeEnabled](#primaryprofessionchangeenabled)
- [EstateState](#estatestate)
- [CharacterNeeds](#characterneeds)
- [WheatCareState](#wheatcarestate)
- [FertilizeWheat](#fertilizewheat)
- [FertilizeWheatBatch](#fertilizewheatbatch)

## PrimaryProfessionChangeEnabled

```go
func PrimaryProfessionChangeEnabled() bool
```

**Access:** Read.

**Parameters and requirements:** None

**Result and state effects:** false.

**Failure and integration notes:** Compatibility mutation endpoints are separate; check assembled gates.

## EstateState

```go
func EstateState(owner address, role string) string
```

**Access:** Read.

**Parameters and requirements:** owner,role

**Result and state effects:** v1|role|licensed|usable slots|owned capacity|warehouse capacity|warehouse used.

**Failure and integration notes:** unclaimed or invalid role; inactive usable zero.

## CharacterNeeds

```go
func CharacterNeeds(owner address) string
```

**Access:** Read.

**Parameters and requirements:** owner

**Result and state effects:** v1|energy|hunger (100 minus satiety)|hydration|happiness.

**Failure and integration notes:** unclaimed; hunger higher is worse.

## WheatCareState

```go
func WheatCareState(owner address) string
```

**Access:** Read.

**Parameters and requirements:** owner

**Result and state effects:** v1 followed by ready,watered,fertilized rows over actual land capacity.

**Failure and integration notes:** unclaimed. No crop kind; use LandCropState.

## FertilizeWheat

```go
func FertilizeWheat(cur realm,slot int)
```

**Access:** Farm caller.

**Parameters and requirements:** Valid unlocked land slot, growing job, not fertilized, fertilizer >=1; release title guard.

**Result and state effects:** Consume one fertilizer, mark fertilized and record work.

**Failure and integration notes:** fertilizer unavailable; shared guard.

## FertilizeWheatBatch

```go
func FertilizeWheatBatch(cur realm,mask int)
```

**Access:** Farm caller.

**Parameters and requirements:** Valid nonzero mask, at most three eligible growing slots, enough aggregate fertilizer.

**Result and state effects:** Preflight then fertilize selected plots; record work through batch helper.

**Failure and integration notes:** invalid mask; fertilizer unavailable; batch limit; shared guard.
