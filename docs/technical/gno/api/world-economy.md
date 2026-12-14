# World accounting and compatibility business actions

Base World source; V015 disables secondary business open/change/close, primary profession change already rejects in base. Historical immediate quests are not the V016 deferred daily allocation. V016 normal and stake recycling shares are separate; inspect the assembled policy. Counters are Coin, not GROW. No read proves profitability or a supply cap.

Source: [`world/continuation.gno`](../../../../contracts/gno/world/continuation.gno), [source commit a644802](https://github.com/ntfound-dev/Growhaven/tree/a644802690cc6c581e2a75798833d78da5537f5b). Selected source exports; companion pages cover remaining declarations. `cur realm` is runtime-provided. Not assembled ABI or live verification. Native tests not run in this documentation pass.

[Release status](../current-status.md) · [Invariants](../invariants.md)

## Function index

- [BusinessCashFlow](#businesscashflow)
- [BusinessState](#businessstate)
- [BusinessTerms](#businessterms)
- [ChangeProfession](#changeprofession)
- [ChangeSecondBusiness](#changesecondbusiness)
- [CloseSecondBusiness](#closesecondbusiness)
- [OpenSecondBusiness](#opensecondbusiness)
- [CoinSupply](#coinsupply)
- [CollectBatch](#collectbatch)
- [FeedBatch](#feedbatch)
- [CompleteQuest](#completequest)
- [DailyTask](#dailytask)
- [EconomySupplyAudit](#economysupplyaudit)
- [NPCEconomyExposure](#npceconomyexposure)
- [QuestBudget](#questbudget)
- [QuestState](#queststate)
- [RecoverCapital](#recovercapital)
- [RewardTreasury](#rewardtreasury)
- [SecondaryTerms](#secondaryterms)
- [WorldRules](#worldrules)

## BusinessCashFlow

```go
func BusinessCashFlow(owner address)string
```

**Access:** Read.

**Parameters and requirements:** owner.

**Result and state effects:** v1 with five rows General,Farmer,Rancher,Chef,Craftsman: role,grants,NPC sales,player sales,NPC purchases,player purchases,investment,maintenance,net; final net,spendable,locked. Net includes grants and subtracts investment.

**Failure and integration notes:** unclaimed. Escrow lock/refund not revenue or expense; differs from ProfessionEarnings operating net.

## BusinessState

```go
func BusinessState(owner address)string
```

**Access:** Read.

**Parameters and requirements:** owner.

**Result and state effects:** v1|primary|secondary|warehouse capacity,used,wood,breakfast,tools,fences.

**Failure and integration notes:** unclaimed; partial inventory.

## BusinessTerms

```go
func BusinessTerms(owner address)string
```

**Access:** Read.

**Parameters and requirements:** owner.

**Result and state effects:** v1|secondary cost|max slots|batch fee|next change timestamp|secondary exists and idle.

**Failure and integration notes:** unclaimed; not proof secondary is enabled or cooldown satisfied.

## ChangeProfession

```go
func ChangeProfession(cur realm,role string)
```

**Access:** Farm caller.

**Parameters and requirements:** role; existing farm.

**Result and state effects:** Always rejects; no role mutation.

**Failure and integration notes:** primary profession change disabled.

## ChangeSecondBusiness

```go
func ChangeSecondBusiness(cur realm,role string)
```

**Access:** Historical farm caller; disabled V015+.

**Parameters and requirements:** Base: existing secondary, distinct valid nonprimary role, cooldown, idle former role, sufficient Coin.

**Result and state effects:** Base pays cost, records investment, changes secondary and timestamp. Later releases reject.

**Failure and integration notes:** second business change unavailable; insufficient coin; release gate.

## CloseSecondBusiness

```go
func CloseSecondBusiness(cur realm)
```

**Access:** Historical farm caller; disabled V015+.

**Parameters and requirements:** Base: secondary exists, cooldown elapsed, role idle.

**Result and state effects:** Base clears secondary license and records timestamp without transferring property or refunding Coin.

**Failure and integration notes:** second business close unavailable; release gate.

## OpenSecondBusiness

```go
func OpenSecondBusiness(cur realm,role string)
```

**Access:** Historical farm caller; disabled V015+.

**Parameters and requirements:** Base: selected primary, no secondary, different valid role, cooldown and Coin.

**Result and state effects:** Base pays cost, records investment and sets secondary and timestamp.

**Failure and integration notes:** second business unavailable; insufficient coin; release gate.

## CoinSupply

```go
func CoinSupply() string
```

**Access:** Read.

**Parameters and requirements:** None.

**Result and state effects:** v1|cumulative issued|cumulative spent|issued minus spent.

**Failure and integration notes:** Not total GROW or audited sum of all balances.

## CollectBatch

```go
func CollectBatch(cur realm,mask int)
```

**Access:** Farm caller.

**Parameters and requirements:** Nonzero mask within Rancher facility slots, at most three jobs, all mature, aggregate capacity/stock headroom.

**Result and state effects:** Settle generic jobs; each yields two eggs and one milk; clear timers and record work.

**Failure and integration notes:** invalid business mask; job not ready; business batch limit; inventory limit; warehouse full; release guards.

## FeedBatch

```go
func FeedBatch(cur realm,mask int)
```

**Access:** Farm caller.

**Parameters and requirements:** Nonprimary Rancher; valid nonzero mask up to three idle slots; aggregate corn, capacity and historical fee headroom.

**Result and state effects:** Start generic jobs and consume corn through shared helper.

**Failure and integration notes:** primary Rancher requires owned livestock NFT; slot occupied; ranch feed or shared capacity unavailable; batch/fee guards.

## CompleteQuest

```go
func CompleteQuest(cur realm,kind string)
```

**Access:** Farm caller.

**Parameters and requirements:** kind daily or community; base daily requires completed work and unclaimed day, community requires 3 wood and unclaimed day; budget and balance headroom. V016 daily path registers deferred reward instead.

**Result and state effects:** Base immediate daily 3 or community 4 Coin; consume wood for community, update counters/score; release-specific policy can reject or defer.

**Failure and integration notes:** daily work incomplete or already claimed; community contribution unavailable; invalid quest; quest unavailable; candidate guards.

## DailyTask

```go
func DailyTask(owner address)string
```

**Access:** Read.

**Parameters and requirements:** owner.

**Result and state effects:** v1|daily work progress|required|max reward 3|claimed/registered today.

**Failure and integration notes:** unclaimed; timed successful production, not purchases. V016 registration is not payment.

## EconomySupplyAudit

```go
func EconomySupplyAudit()string
```

**Access:** Read.

**Parameters and requirements:** None.

**Result and state effects:** v1|issued|spent|circulating|converted|eligible spent max(0,spent-converted).

**Failure and integration notes:** Accounting summary, not independent ledger reconciliation.

## NPCEconomyExposure

```go
func NPCEconomyExposure()string
```

**Access:** Read.

**Parameters and requirements:** None.

**Result and state effects:** v1|max unit sale price|Farmer upper bound|other upper bound|world upper bound. Base bound assumes every existing farm has Farmer quota.

**Failure and integration notes:** Excludes new farms/other faucets; candidate shared NPC cap changes bound; not global hard cap.

## QuestBudget

```go
func QuestBudget()string
```

**Access:** Read.

**Parameters and requirements:** None.

**Result and state effects:** v1|day index|combined remaining daily and community budget.

**Failure and integration notes:** Not personal entitlement; deferred release changes semantics.

## QuestState

```go
func QuestState(owner address)string
```

**Access:** Read.

**Parameters and requirements:** owner.

**Result and state effects:** v1|next UTC reset|daily remaining|community remaining|daily flag|community flag|season flag.

**Failure and integration notes:** unclaimed; V016 daily flag can mean registration, not settlement.

## RecoverCapital

```go
func RecoverCapital(cur realm)
```

**Access:** Farm caller.

**Parameters and requirements:** Once per day, spendable Coin <4, no wheat or seeds, room for one seed.

**Result and state effects:** Credit one seed and record recovery day. No Coin issuance.

**Failure and integration notes:** recovery unavailable.

## RewardTreasury

```go
func RewardTreasury()string
```

**Access:** Read.

**Parameters and requirements:** None.

**Result and state effects:** v1|spent Coin|daily,community,season recycled|remaining recycled allowances. Base shares 25/15/10%.

**Failure and integration notes:** Not token vault or arbitrary withdrawable funds. V016 normal/stake split requires separate reads.

## SecondaryTerms

```go
func SecondaryTerms(owner address)string
```

**Access:** Read.

**Parameters and requirements:** owner.

**Result and state effects:** v1|secondary role|max slots|batch fee.

**Failure and integration notes:** unclaimed; historical terms not permission to open secondary.

## WorldRules

```go
func WorldRules()string
```

**Access:** Read.

**Parameters and requirements:** None.

**Result and state effects:** v1|land cost,max land|warehouse cost,base,max|facility cost,max|role cooldown seconds.

**Failure and integration notes:** Source constants, not proof of active secondary/primary change or current NFT price.
