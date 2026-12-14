# Coin orders and escrow

Coin orders are buyer-funded requests, not seller listings or an exchange order-matching engine. Base terms: quantity 1–100, total reward 1–100000 Coin, TTL 60–604800 seconds, at most 10 active buyer orders and 3 seller acceptances per farm, monotonic IDs up to 1 billion. Creation locks buyer Coin and incoming warehouse capacity, not seller stock. Delivery moves existing goods and Coin; no new Coin or commodity issuance. Order records use AVL-backed orderTable; fixed owner indexes expose unresolved obligations without a global history scan. Release-specific guards and economic hooks may differ.

Source: [`world/market.gno`](../../../../contracts/gno/world/market.gno). Reviewed against [source commit 3628b8b](https://github.com/ntfound-dev/Growhaven/tree/3628b8b7ec1e1dfb87428ecfb2d240232b8fd325). Selected source exports. `cur realm` is runtime-provided; shared actor, lower-level and release-specific errors may propagate. This is not a verified assembled ABI or live availability proof. Native tests were not run in this pass.

[Release status](../current-status.md) · [Invariants](../invariants.md) · [Unified builder](../../../../tools/release/prepare/prepare-unified-economy-release.py)

## Function index

- [CreateOrder](#createorder)
- [AcceptOrder](#acceptorder)
- [DeliverOrder](#deliverorder)
- [CancelOrder](#cancelorder)
- [ExpireOrder](#expireorder)
- [OrderCount](#ordercount)
- [Order](#order)
- [ReleaseAcceptance](#releaseacceptance)
- [OrderCapacity](#ordercapacity)
- [MarketStats](#marketstats)
- [MarketOrders](#marketorders)
- [OwnerOrders](#ownerorders)
- [MarketTerms](#marketterms)
- [ActiveTradeIDs](#activetradeids)
- [ActiveTradeState](#activetradestate)
- [ExpireActiveTrades](#expireactivetrades)
- [OrderLedgerPage](#orderledgerpage)

## CreateOrder

```go
func CreateOrder(cur realm,item string,quantity int,reward int,ttl int64) int
```

**Access:** Buyer farm caller.

**Parameters and requirements:** Known trade item, valid quantity/reward/TTL; enough available Coin and warehouse space; buyer active-index and ID headroom.

**Result and state effects:** Debit available Coin, credit locked Coin, reserve quantity, allocate OPEN ID, insert buyer index, increment creation telemetry; return ID.

**Failure and integration notes:** claim first; invalid order terms; insufficient coin or order limit; index invariants.

## AcceptOrder

```go
func AcceptOrder(cur realm,id int)
```

**Access:** Seller farm caller.

**Parameters and requirements:** Existing OPEN order, before deadline, distinct buyer, seller farm, primary Craftsman for workshop order, fewer than 3 accepted orders.

**Result and state effects:** Set seller and ACCEPTED status, add seller index and count. No stock or payment transfer.

**Failure and integration notes:** accept unavailable; primary Craftsman required; accepted order limit.

## DeliverOrder

```go
func DeliverOrder(cur realm,id int)
```

**Access:** Accepted seller.

**Parameters and requirements:** Before deadline, both farms present, workshop role if applicable, adequate seller stock, buyer reservation/locked reward, both balances and capacity valid.

**Result and state effects:** Transfer goods and locked reward, release reservation, remove both active indexes, mark COMPLETED, update market metrics, cash flows and trade score. No mint.

**Failure and integration notes:** delivery unavailable; missing participant; primary Craftsman required; insufficient stock or balance limit; index invariant failures.

## CancelOrder

```go
func CancelOrder(cur realm,id int)
```

**Access:** Original buyer.

**Parameters and requirements:** OPEN order before deadline, valid escrow and refund balance.

**Result and state effects:** Refund locked Coin to buyer, release warehouse reservation and buyer index, mark CANCELLED, increment cancellation count.

**Failure and integration notes:** cancel unavailable; invalid escrow; index errors. Accepted order cannot be cancelled directly.

## ExpireOrder

```go
func ExpireOrder(cur realm,id int)
```

**Access:** Authenticated caller.

**Parameters and requirements:** OPEN or ACCEPTED order at or after deadline; valid escrow and indexes.

**Result and state effects:** Refund actual buyer, clear reservation and buyer index; remove seller acceptance if applicable, mark EXPIRED and count expiry.

**Failure and integration notes:** expire unavailable; invalid escrow; invalid accepted order; index errors. Caller cannot redirect refund.

## OrderCount

```go
func OrderCount() int
```

**Access:** Read.

**Parameters and requirements:** None

**Result and state effects:** Lifetime allocated order count, not current open count.

**Failure and integration notes:** Terminal records remain.

## Order

```go
func Order(id int) string
```

**Access:** Read.

**Parameters and requirements:** id

**Result and state effects:** v1|id|status|buyer|seller|item|quantity|total reward|deadline.

**Failure and integration notes:** missing for absent order; empty seller before acceptance or after release. Elapsed time alone does not mutate status.

## ReleaseAcceptance

```go
func ReleaseAcceptance(cur realm,id int)
```

**Access:** Accepted seller.

**Parameters and requirements:** ACCEPTED order before deadline, caller is seller and accepted count valid.

**Result and state effects:** Remove seller index/count, clear seller, return to OPEN; buyer Coin and capacity remain reserved.

**Failure and integration notes:** release unavailable; index errors.

## OrderCapacity

```go
func OrderCapacity(owner address)string
```

**Access:** Read.

**Parameters and requirements:** owner

**Result and state effects:** v1|reserved incoming units|active buyer count|accepted seller count.

**Failure and integration notes:** unclaimed; reservation field can include GROW custom orders in integrated releases.

## MarketStats

```go
func MarketStats(item string)string
```

**Access:** Read.

**Parameters and requirements:** item

**Result and state effects:** v1|created,completed,cancelled,expired,active|settled units,Coin volume|median milli-Coin per unit,sample count. Median from up to nine recent sales.

**Failure and integration notes:** invalid for unknown trade item; zero sample means no observation. Active includes elapsed but unrefunded orders. Not an oracle, not profit; excludes barter and GROW.

## MarketOrders

```go
func MarketOrders(start,limit int,item string)string
```

**Access:** Read.

**Parameters and requirements:** start,limit,item (empty for all)

**Result and state effects:** v1|next cursor|comma-delimited rows id,status,buyer,seller,item,quantity,reward,deadline for unexpired OPEN matches.

**Failure and integration notes:** invalid cursor/item; page scans IDs, not matching-row count. Empty page with nonzero next is possible.

## OwnerOrders

```go
func OwnerOrders(owner address,start,limit int)string
```

**Access:** Read.

**Parameters and requirements:** valid owner,start,limit

**Result and state effects:** Same row format, includes matching buyer/seller records including terminal/elapsed.

**Failure and integration notes:** invalid owner or cursor. Released seller is no longer stored on the order.

## MarketTerms

```go
func MarketTerms()string
```

**Access:** Read.

**Parameters and requirements:** None

**Result and state effects:** v1|max quantity|max total reward|max buyer orders|max seller acceptances|min TTL|max TTL|max page.

**Failure and integration notes:** Base page max 25; verify current release terms.

## ActiveTradeIDs

```go
func ActiveTradeIDs(owner address)string
```

**Access:** Read.

**Parameters and requirements:** owner

**Result and state effects:** v1|comma-separated buyer IDs|seller accepted IDs|maker barter IDs.

**Failure and integration notes:** unclaimed; includes elapsed obligations until explicit refund.

## ActiveTradeState

```go
func ActiveTradeState(owner address)string
```

**Access:** Read.

**Parameters and requirements:** owner

**Result and state effects:** v1|side,id,status,elapsed repeated for indexed obligations (buy/sell/barter).

**Failure and integration notes:** unclaimed; buyer/seller/barter index invariant panic on inconsistent state.

## ExpireActiveTrades

```go
func ExpireActiveTrades(cur realm,owner address,limit int)int
```

**Access:** Authenticated caller.

**Parameters and requirements:** owner to inspect, limit 1–3; only elapsed indexed obligations qualify.

**Result and state effects:** Process buyer orders, seller orders, then maker barters until limit; return number expired, refund rightful owners only.

**Failure and integration notes:** invalid cleanup limit; underlying refund/index errors. Missing farm returns zero.

## OrderLedgerPage

```go
func OrderLedgerPage(start,limit int)string
```

**Access:** Read.

**Parameters and requirements:** start,limit

**Result and state effects:** v1|next cursor|full order rows including terminal records.

**Failure and integration notes:** invalid range; cursor zero ends scan. Indexers should pin chain height across pages.

## Lifecycle and accounting

```text
OPEN --accept--> ACCEPTED --deliver--> COMPLETED
OPEN <--release-- ACCEPTED
OPEN --buyer cancel before deadline--> CANCELLED
OPEN / ACCEPTED --expiry at or after deadline--> EXPIRED
```

The reward is total Coin, not unit price. At creation, available Coin decreases by reward and locked Coin increases equally; incoming reservation grows by quantity. Delivery reduces locked Coin and reservation while crediting seller Coin and buyer stock. Cancellation and expiry reverse the original reservation. Active IDs must agree with live status; inconsistent indexes reject rather than silently dropping obligations. See [barter](barter.md) and [GROW orders](grow-orders.md).
