# Primary profession, base production and NPC trade

V013 requires actual first wheat harvest and sale to select permanent primary profession. V014+ removes tutorial prerequisites in candidate onboarding. V013 blocks new primary Farmer commercial plantings; use NFT land. Generic livestock jobs reject primary Rancher; managed NFT care is canonical. NPC base limits 12 purchases and 12 sales per UTC day, Farmer 24 sales; later economy source adds gross budget and fertilizer quota. Read release terms before signing.

Source: [`world/profession.gno`](../../../../contracts/gno/world/profession.gno), [source commit 7536639](https://github.com/ntfound-dev/Growhaven/tree/7536639564a62ed42f22846a11b778f1cac03f4c). Selected source exports; companion references cover other declarations. `cur realm` is runtime-provided. Not assembled ABI or live verification. Native tests not run in this documentation pass.

[Release status](../current-status.md) · [Invariants](../invariants.md)

## Function index

- [SelectProfession](#selectprofession)
- [PlantCorn](#plantcorn)
- [FertilizeCorn](#fertilizecorn)
- [HarvestCorn](#harvestcorn)
- [Feed](#feed)
- [Collect](#collect)
- [BuySupply](#buysupply)
- [SellProduce](#sellproduce)
- [Profession](#profession)
- [Inventory](#inventory)
- [Production](#production)
- [TutorialState](#tutorialstate)

## SelectProfession

```go
func SelectProfession(cur realm, role string)
```

**Access:** Farm caller.

**Parameters and requirements:** Exact role, no existing profession; base tutorial harvest and sale complete (removed in V014+).

**Result and state effects:** Set role and roleChanged timestamp; starter claim separate in base.

**Failure and integration notes:** invalid profession; profession already selected; complete first wheat harvest and sale.

## PlantCorn

```go
func PlantCorn(cur realm, slot int)
```

**Access:** Farm caller.

**Parameters and requirements:** Valid commercial slot, corn seed, empty corn/vegetable jobs, applicable fee; later primary Farmer restriction.

**Result and state effects:** Consume seed, start 70-second base job with work modifiers; work.

**Failure and integration notes:** plant unavailable; slot occupied; fee/title guards.

## FertilizeCorn

```go
func FertilizeCorn(cur realm, slot int)
```

**Access:** Farm caller.

**Parameters and requirements:** Valid growing unfertilized commercial corn slot and fertilizer.

**Result and state effects:** Consume one fertilizer, mark fertilized, record work.

**Failure and integration notes:** fertilizer unavailable.

## HarvestCorn

```go
func HarvestCorn(cur realm, slot int)
```

**Access:** Farm caller.

**Parameters and requirements:** Valid mature commercial corn job, storage headroom.

**Result and state effects:** Yield base 3 or 4 fertilized, adjusted by field care; credit stock, clear job, update soil, tools, daily work and score.

**Failure and integration notes:** invalid slot; not ready; inventory limit.

## Feed

```go
func Feed(cur realm, slot int)
```

**Access:** Farm caller.

**Parameters and requirements:** Nonprimary Rancher, valid idle generic slot, corn >=1, shared job capacity and fees.

**Result and state effects:** Consume corn and start base 60-second job, work.

**Failure and integration notes:** primary Rancher requires owned livestock NFT; feed unavailable; slot occupied; capacity/fee guards.

## Collect

```go
func Collect(cur realm, slot int)
```

**Access:** Farm caller.

**Parameters and requirements:** Valid mature generic animal job, room for 3 goods and stock limits.

**Result and state effects:** Credit 2 eggs and 1 milk, clear job, daily work and score.

**Failure and integration notes:** invalid slot; not ready; inventory limit.

## BuySupply

```go
func BuySupply(cur realm, item string, quantity int)
```

**Access:** Farm caller.

**Parameters and requirements:** Known NPC buy item, positive quantity within remaining quota, sufficient Coin/storage/stock headroom.

**Result and state effects:** Spend Coin, credit stock and record NPC purchases and quota.

**Failure and integration notes:** NPC supply limit or invalid item; insufficient coin or inventory limit; candidate quota guards.

## SellProduce

```go
func SellProduce(cur realm, item string, quantity int)
```

**Access:** Farm caller.

**Parameters and requirements:** Known NPC sale item, positive quantity within quota, actual stock and total Coin headroom; candidate shared budget.

**Result and state effects:** Debit goods, issue Coin at canonical price, record sales/quota; wheat sale after harvest sets tutorial flag.

**Failure and integration notes:** NPC purchase limit or invalid item; insufficient stock or coin limit; candidate budget guards.

## Profession

```go
func Profession(owner address) string
```

**Access:** Read.

**Parameters and requirements:** owner.

**Result and state effects:** Role string or empty if not chosen.

**Failure and integration notes:** unclaimed absent farm.

## Inventory

```go
func Inventory(owner address) string
```

**Access:** Read.

**Parameters and requirements:** owner.

**Result and state effects:** v2|role|coins,locked,seeds,wheat,cornSeeds,corn,eggs,milk,fertilizer.

**Failure and integration notes:** unclaimed. Not complete inventory.

## Production

```go
func Production(owner address) string
```

**Access:** Read.

**Parameters and requirements:** owner.

**Result and state effects:** v1 with three base commercial rows: cornReady,fertilized,animalReady.

**Failure and integration notes:** unclaimed; fixed legacy rows not usable NFT slots.

## TutorialState

```go
func TutorialState(owner address)string
```

**Access:** Read.

**Parameters and requirements:** owner.

**Result and state effects:** v1|harvested|sold|both.

**Failure and integration notes:** unclaimed. Buying wheat alone does not unlock base tutorial.
