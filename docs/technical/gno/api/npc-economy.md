# NPC budgets and reference economics

Candidate source. NPC gross commodity sales plus Cafe revenue share a 240 Coin daily wallet limit, with separate item and Cafe caps. UTC day rollover uses chain time. Player trade does not consume NPC budget. Farmer has a separate four-unit fertilizer purchase quota. Reference costs exclude time, wear, needs and actual player prices; unknown prices are not zero. No profit parity or issuance guarantee.

Source: [`modules/economy/npc.gno`](../../../../contracts/gno/modules/economy/npc.gno), [source commit 0b0cb88](https://github.com/ntfound-dev/Growhaven/tree/0b0cb882471fd7a141169e0d095646597e65e69f). All source exports covered. `cur realm` is runtime-provided. Not assembled ABI or live verification. Native tests not run for this documentation pass.

[Release status](../current-status.md) · [Invariants](../invariants.md)

## Function index

- [FoodRecoveryTerms](#foodrecoveryterms)
- [NPCFertilizerQuota](#npcfertilizerquota)
- [CafeEconomyQuote](#cafeeconomyquote)
- [NPCDailyCoinBudget](#npcdailycoinbudget)
- [FarmerEconomyQuote](#farmereconomyquote)
- [RancherEconomyQuote](#ranchereconomyquote)
- [CraftsmanEconomyQuote](#craftsmaneconomyquote)

## FoodRecoveryTerms

```go
func FoodRecoveryTerms()string
```

**Access:** Read.

**Parameters and requirements:** None

**Result and state effects:** v1|15|60|20: emergency satiety ceiling, cooldown seconds, low-needs threshold.

**Failure and integration notes:** Candidate emergency food does not restore normal productivity.

## NPCFertilizerQuota

```go
func NPCFertilizerQuota(owner address)string
```

**Access:** Read.

**Parameters and requirements:** owner

**Result and state effects:** v1|limit|remaining|next UTC reset; Farmer limit 4, other roles 0.

**Failure and integration notes:** unclaimed for absent farm.

## CafeEconomyQuote

```go
func CafeEconomyQuote(item string)string
```

**Access:** Read.

**Parameters and requirements:** item

**Result and state effects:** v1|reference ingredient cost or -1|NPC ceiling. For typed dishes known cost, ceiling uses max(previous cap,cost+max(2,ceil(cost/5))), capped by menu and daily Cafe limits.

**Failure and integration notes:** invalid unknown menu; water valued at zero Coin, bread at sale opportunity cost. Not net profit.

## NPCDailyCoinBudget

```go
func NPCDailyCoinBudget(owner address)string
```

**Access:** Read.

**Parameters and requirements:** owner

**Result and state effects:** v1|gross cap|earned|remaining|next UTC reset. Earned includes commodity and Cafe NPC revenue.

**Failure and integration notes:** unclaimed; remaining clamped to zero, no reservation or guaranteed payout.

## FarmerEconomyQuote

```go
func FarmerEconomyQuote(item string)string
```

**Access:** Read.

**Parameters and requirements:** item

**Result and state effects:** v1|seed cost|NPC sale per unit (-1 unavailable)|normal yield|base seconds.

**Failure and integration notes:** invalid unknown crop; actual care and prices can differ.

## RancherEconomyQuote

```go
func RancherEconomyQuote(kind,feed string)string
```

**Access:** Read.

**Parameters and requirements:** kind,feed

**Result and state effects:** v1|feed quantity|reference total feed cost (-1 unknown)|NPC sale/unit|normal output (2)|minimum feed interval (120 seconds).

**Failure and integration notes:** invalid feed; processed poultry feed unit cost rounds up. Health, care and processing time omitted.

## CraftsmanEconomyQuote

```go
func CraftsmanEconomyQuote(item string)string
```

**Access:** Read.

**Parameters and requirements:** item

**Result and state effects:** v1|reference materials cost (-1 unknown)|NPC sale/unit (-1 unavailable)|output quantity (1)|base seconds.

**Failure and integration notes:** invalid non-Craftsman recipe; self-gathered wood carries opportunity cost.
