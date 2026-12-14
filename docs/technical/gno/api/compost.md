# Manure collection and compost

Primary Rancher only. Legacy settled paid-feed production may accrue manure in bounded species buffers (24 each); managed animals instead expose their own manure timer through CollectAnimalManure. Do not double-credit both paths. One compost job, 1–6 input units, base 60 seconds, one fertilizer per manure unit.

Source: [`world/v01-compost.gno`](../../../../contracts/gno/world/v01-compost.gno). Reviewed against [source commit ac36bcb](https://github.com/ntfound-dev/Growhaven/tree/ac36bcbbd0b56ce785ebe307097f1dbf46bd6377). All exports in this source module are covered. This is not an assembled ABI or deployment verification. `cur realm` is supplied by runtime; common caller and lower-level errors may propagate. Amounts are integer game units, times Unix seconds. Native tests were not run in this pass.

[Release status](../current-status.md) · [Invariants](../invariants.md) · [Unified builder](../../../../tools/release/prepare/prepare-unified-economy-release.py)

## Function index

- [CollectManure](#collectmanure)
- [StartCompost](#startcompost)
- [CollectCompost](#collectcompost)
- [CompostState](#compoststate)

## CollectManure

```go
func CollectManure(cur realm,kind string,amount int)
```

**Access:** Farm caller.

**Parameters and requirements:** Primary Rancher; kind henManure or cowManure; amount 1–6, pending stock and warehouse/stock headroom.

**Result and state effects:** Move units from pending legacy buffer to inventory; work.

**Failure and integration notes:** primary Rancher required; manure collection unavailable; invalid manure kind; insufficient manure.

## StartCompost

```go
func StartCompost(cur realm,hen,cow int)
```

**Access:** Farm caller.

**Parameters and requirements:** Primary Rancher; nonnegative hen/cow counts, total 1–6; no existing job; sufficient stored manure.

**Result and state effects:** Consume inputs, set amount and 60-second deadline; work.

**Failure and integration notes:** primary Rancher required; compost unavailable; insufficient manure.

## CollectCompost

```go
func CollectCompost(cur realm)
```

**Access:** Farm caller.

**Parameters and requirements:** Primary Rancher; valid mature job, warehouse and fertilizer headroom.

**Result and state effects:** Clear job, credit equal fertilizer amount, record daily work.

**Failure and integration notes:** primary Rancher required; compost not ready or warehouse full.

## CompostState

```go
func CompostState(owner address)string
```

**Access:** Read.

**Parameters and requirements:** owner

**Result and state effects:** v1|pending hen|pending cow|stored hen|stored cow|ready|amount|fertilizer.

**Failure and integration notes:** unclaimed. Pending managed manure is not this legacy buffer.
