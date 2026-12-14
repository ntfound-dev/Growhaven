# Cafe menu, queues and dining

Cafe menu prices quote actual warehouse stock; no separate restaurant inventory. Base source has 24 items, price 0 hides an item, 1–100 Coin lists it. Base NPC limits: 6 served visits and 60 Coin per owner per UTC day, global 240 Coin, service interval 120 seconds. The economy builder replaces fixed global admission with shared NPC Coin headroom, world budget max(240, total farms × 60), per-owner count and revenue caps, and revised item price ceilings; queue does not reserve funds. Base seat capacity is 2 per Chef facility, +2 for installed cafeTable, capped at 12. Tickets are unpaid quotes; ready after 15 seconds, expire after 600, arrivals separated by 30, dining occupies seat 60 seconds. Use actual release reads rather than hardcoded terms. V016 makes MarketServeCafe a private internal callback; the source declaration below describes only the pre-unification interface.

Source: [`world/v01-cafe.gno`](../../../../contracts/gno/world/v01-cafe.gno). Reviewed against [source commit 061b637](https://github.com/ntfound-dev/Growhaven/tree/061b637ecfb6a26292ebeaf0d79c2d8a7bc5d05a). All exports of this source module are described. `cur realm` is runtime-provided. Shared guard and lower-level errors may propagate. Native tests and assembled ABI verification were not performed in this documentation pass.

[Release status](../current-status.md) · [Invariants](../invariants.md) · [Economy builder](../../../../tools/release/prepare/prepare-economy-release.py) · [Unified builder](../../../../tools/release/prepare/prepare-unified-economy-release.py)

## Function index

- [SetCafeOpen](#setcafeopen)
- [SetCafeMenu](#setcafemenu)
- [BuyCafeMeal](#buycafemeal)
- [ServeCafeNPC](#servecafenpc)
- [CafeState](#cafestate)
- [CafeMenu](#cafemenu)
- [CafeDemand](#cafedemand)
- [ChefMenuCatalog](#chefmenucatalog)
- [ChefEstateState](#chefestatestate)
- [QueueCafeNPC](#queuecafenpc)
- [ServeCafeTicket](#servecafeticket)
- [CancelCafeTicket](#cancelcafeticket)
- [DineAtCafe](#dineatcafe)
- [CafeQueue](#cafequeue)
- [GrowCafeEligible](#growcafeeligible)
- [MarketServeCafe](#marketservecafe)

## SetCafeOpen

```go
func SetCafeOpen(cur realm,open bool)
```

**Access:** Farm caller.

**Parameters and requirements:** Primary Chef; requested open flag differs from current.

**Result and state effects:** Set open flag. Existing tickets not automatically paid or deleted.

**Failure and integration notes:** cafe state unavailable.

## SetCafeMenu

```go
func SetCafeMenu(cur realm,item string,price int)
```

**Access:** Farm caller.

**Parameters and requirements:** Primary Chef, known menu item, price 0–100 in base source.

**Result and state effects:** Set price; 0 hides listing. Pending tickets retain old quote and may fail if price changes.

**Failure and integration notes:** invalid cafe menu.

## BuyCafeMeal

```go
func BuyCafeMeal(cur realm,chef address,item string,price int)
```

**Access:** Buyer.

**Parameters and requirements:** Distinct buyer/chef farms; Cafe open, exact positive current menu price, stock >=1, buyer Coin and storage headroom; seller balance headroom.

**Result and state effects:** Transfer one item to buyer inventory and Coin to Chef; update player sale/purchase counters. No Coin mint or reputation grant.

**Failure and integration notes:** invalid cafe buyer; cafe closed or stale price; menu sold out; cafe purchase unavailable.

## ServeCafeNPC

```go
func ServeCafeNPC(cur realm,item string,price int)
```

**Access:** Disabled compatibility export.

**Parameters and requirements:** None: every invocation rejected.

**Result and state effects:** No state change. Use queued ticket flow.

**Failure and integration notes:** use queued Cafe ticket.

## CafeState

```go
func CafeState(owner address)string
```

**Access:** Read.

**Parameters and requirements:** owner

**Result and state effects:** v1|open|reputation|cumulative Coin revenue|player orders|NPC count today|NPC revenue today|nextNPC.

**Failure and integration notes:** unclaimed; daily counts projected to zero on new UTC day. GROW service revenue is separate.

## CafeMenu

```go
func CafeMenu(owner address)string
```

**Access:** Read.

**Parameters and requirements:** owner

**Result and state effects:** v1|item,price,available stock,NPC price cap per nonzero-priced item.

**Failure and integration notes:** unclaimed; quote can become stale and does not reserve stock.

## CafeDemand

```go
func CafeDemand()string
```

**Access:** Read.

**Parameters and requirements:** None

**Result and state effects:** v1|owner daily visit limit|owner daily Coin limit|remaining world daily budget|service interval seconds.

**Failure and integration notes:** Remaining world budget is not a guaranteed owner entitlement; shared NPC headroom may apply.

## ChefMenuCatalog

```go
func ChefMenuCatalog()string
```

**Access:** Read.

**Parameters and requirements:** None

**Result and state effects:** v1|item,food or drink,NPC cap for each of 24 items.

**Failure and integration notes:** Raw recipe water is excluded.

## ChefEstateState

```go
func ChefEstateState(owner address)string
```

**Access:** Read.

**Parameters and requirements:** owner

**Result and state effects:** v1|land capacity|Chef facility slots|seat capacity|warehouse capacity|inventory used.

**Failure and integration notes:** unclaimed or not-chef.

## QueueCafeNPC

```go
func QueueCafeNPC(cur realm,item string,price int)int
```

**Access:** Cafe owner.

**Parameters and requirements:** Open Cafe with exact valid price/stock; free seat, arrival interval elapsed, sequence headroom, current NPC budget/count and item cap checks; no pending ticket for same dish.

**Result and state effects:** Create unpaid ticket with ID, item, quote, ready/expiry and update next arrival. No stock deduction or Coin payment.

**Failure and integration notes:** cafe closed or stale price; menu sold out; NPC queue unavailable; dish already queued.

## ServeCafeTicket

```go
func ServeCafeTicket(cur realm,id int)
```

**Access:** Cafe owner.

**Parameters and requirements:** Primary Chef, existing unexpired ticket, not served, NPC guest, ready time reached; current menu, stock, service cooldown and NPC budgets rechecked.

**Result and state effects:** Consume one dish; issue bounded NPC Coin; update revenue, reputation (max100), count and next service; mark served and hold seat for 60 seconds.

**Failure and integration notes:** cafe ticket unavailable; cafe ticket not ready; cafe closed or stale price; menu sold out; NPC cafe demand unavailable.

## CancelCafeTicket

```go
func CancelCafeTicket(cur realm,id int)
```

**Access:** Cafe owner.

**Parameters and requirements:** Primary Chef; existing unexpired unserved ticket.

**Result and state effects:** Clear seat. No refund needed because ticket unpaid.

**Failure and integration notes:** cafe cancellation unavailable.

## DineAtCafe

```go
func DineAtCafe(cur realm,chef address,item string,price int)
```

**Access:** Buyer.

**Parameters and requirements:** Distinct farms; buyer not already dining; Cafe open, exact price/stock; free seat and ID capacity; sufficient Coin and seller balance room; meal can restore a need.

**Result and state effects:** Consume Chef dish, apply needs directly to buyer, transfer Coin, create served dining seat, set buyer dining cooldown. No inventory item to buyer.

**Failure and integration notes:** invalid or already dining customer; cafe closed or stale price; menu sold out; cafe dine-in unavailable; meal-needs guard.

## CafeQueue

```go
func CafeQueue(owner address)string
```

**Access:** Read.

**Parameters and requirements:** owner

**Result and state effects:** v1|capacity|occupied|nextArrival|seat index,id,guest,item,price,ready,until,served per active seat.

**Failure and integration notes:** unclaimed or not-chef. Empty guest = NPC; zero Coin price may denote a paid GROW seat. Existing valid tickets survive capacity reduction.

## GrowCafeEligible

```go
func GrowCafeEligible(owner address,item string)bool
```

**Access:** Read.

**Parameters and requirements:** owner, item

**Result and state effects:** True for existing primary Chef farm and recognized menu item.

**Failure and integration notes:** Not proof Cafe is open, has stock or has an active GROW offer.

## MarketServeCafe

```go
func MarketServeCafe(cur realm,buyer,chef address,item string,dine bool)
```

**Access:** Pre-unification authorized settlement realm only; private callback in V016.

**Parameters and requirements:** Exact configured World/Market package paths; distinct buyer/chef; eligible open Cafe; stock. Takeaway requires storage; dine-in requires free seat, no active buyer dining and restorable need.

**Result and state effects:** Deliver inventory item or apply needs and create served zero-Coin-price seat. GROW payment is handled by settlement caller; no Coin revenue counters.

**Failure and integration notes:** unauthorized GROW market; GROW cafe unavailable; GROW cafe sold out; GROW cafe capacity unavailable; GROW cafe seat unavailable; meal-needs guard. Never call directly as player in split release.

## Client integration

For the Chef owner, read ChefEstateState, CafeState, CafeMenu and CafeQueue. Set menu prices only for supported goods; prepare actual stock via StartRecipe and FinishMeal. Queue NPC only when current demand allows; wait until ready, serve by ticket ID and refresh all state after confirmation. For a visitor, expose takeaway or dine-in as separate actions, not Chef controls. Use the quoted price and re-read after rejection. For GROW settlement, see [service offers](grow-services.md).
