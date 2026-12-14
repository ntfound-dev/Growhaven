# Barter item escrow

Barter is a whole-lot exchange of two different fungible trade items, not a Coin or GROW sale. Base quantities 1–100 per side, TTL 60–604800 seconds, at most ten active offers per maker. The maker's goods leave available stock and enter tracked item escrow, still occupying warehouse capacity. The taker's goods remain available until acceptance. One atomic acceptance completes trade; no accepted intermediary state, partial fill or price oracle.

Source: [`world/continuation.gno`](../../../../contracts/gno/world/continuation.gno). Reviewed against [source commit 3628b8b](https://github.com/ntfound-dev/Growhaven/tree/3628b8b7ec1e1dfb87428ecfb2d240232b8fd325). Selected source exports. `cur realm` is runtime-provided; shared actor, lower-level and release-specific errors may propagate. This is not a verified assembled ABI or live availability proof. Native tests were not run in this pass.

[Release status](../current-status.md) · [Invariants](../invariants.md) · [Unified builder](../../../../tools/release/prepare/prepare-unified-economy-release.py)

## Function index

- [CreateBarter](#createbarter)
- [AcceptBarter](#acceptbarter)
- [CancelBarter](#cancelbarter)
- [ExpireBarter](#expirebarter)
- [BarterCount](#bartercount)
- [Barter](#barter)
- [MarketBarters](#marketbarters)
- [OwnerBarters](#ownerbarters)
- [BarterParticipant](#barterparticipant)
- [BarterLedgerPage](#barterledgerpage)

## CreateBarter

```go
func CreateBarter(cur realm,give,want string,giveQty,wantQty int,ttl int64)int
```

**Access:** Maker farm caller.

**Parameters and requirements:** Distinct valid trade items, valid quantities/TTL, active-index and ID headroom; sufficient available give stock.

**Result and state effects:** Debit give stock, increment barterLocked and per-item escrow, allocate OPEN ID and index; return ID.

**Failure and integration notes:** invalid barter; insufficient goods; index failures.

## AcceptBarter

```go
func AcceptBarter(cur realm,id int)
```

**Access:** Distinct taker farm caller.

**Parameters and requirements:** OPEN unexpired offer, both farms; enough taker want stock, matching maker escrow and net post-swap capacity for both.

**Result and state effects:** Debit taker want, credit maker want and taker give, reduce maker escrow, remove active index, set taker and COMPLETED, record trade score. No Coin mint.

**Failure and integration notes:** barter unavailable; claim first; insufficient goods or capacity; index failures.

## CancelBarter

```go
func CancelBarter(cur realm,id int)
```

**Access:** Maker.

**Parameters and requirements:** OPEN offer before deadline; valid escrow and output stock key.

**Result and state effects:** Restore give stock to maker, clear escrow/index, mark CANCELLED.

**Failure and integration notes:** barter unavailable; cancel unavailable; invalid escrow; invalid stock.

## ExpireBarter

```go
func ExpireBarter(cur realm,id int)
```

**Access:** Authenticated caller.

**Parameters and requirements:** OPEN offer at/after deadline; valid maker escrow.

**Result and state effects:** Restore goods to actual maker, clear escrow/index, mark EXPIRED.

**Failure and integration notes:** barter unavailable; not expired; invalid escrow; invalid stock.

## BarterCount

```go
func BarterCount()int
```

**Access:** Read.

**Parameters and requirements:** None

**Result and state effects:** Lifetime allocated ID count.

**Failure and integration notes:** Not open count.

## Barter

```go
func Barter(id int)string
```

**Access:** Read.

**Parameters and requirements:** id

**Result and state effects:** v1|id|status|maker|give|giveQty|want|wantQty|deadline.

**Failure and integration notes:** missing if absent. Taker is exposed by BarterParticipant, not this payload.

## MarketBarters

```go
func MarketBarters(start,limit int,item string)string
```

**Access:** Read.

**Parameters and requirements:** start,limit,item (empty for all)

**Result and state effects:** v1|next cursor|rows id,status,maker,taker,give,giveQty,want,wantQty,deadline for OPEN unexpired matches on either side.

**Failure and integration notes:** invalid item/range; bounded ID scan, not matching count.

## OwnerBarters

```go
func OwnerBarters(owner address,start,limit int)string
```

**Access:** Read.

**Parameters and requirements:** valid owner,start,limit

**Result and state effects:** Same rows, includes maker/taker matches and terminal/elapsed records.

**Failure and integration notes:** invalid owner or range.

## BarterParticipant

```go
func BarterParticipant(id int)string
```

**Access:** Read.

**Parameters and requirements:** id

**Result and state effects:** v1|maker|taker.

**Failure and integration notes:** missing if absent; taker empty before completion.

## BarterLedgerPage

```go
func BarterLedgerPage(start,limit int)string
```

**Access:** Read.

**Parameters and requirements:** start,limit

**Result and state effects:** v1|next cursor|full ledger rows including terminal.

**Failure and integration notes:** invalid range; page max 25; cursor zero ends.

## Escrow invariant

Per-item locked stock and total barterLocked must account for all unresolved maker offers. On completion, capacity is checked after subtracting the outgoing quantity and adding incoming quantity on each side. Cancellation/expiry restores already-owned goods; it must not create extra stock. Use [ActiveTradeState](coin-orders.md#activetradestate) to discover elapsed but unrefunded offers. No automatic expiry transaction occurs just because time passes.
