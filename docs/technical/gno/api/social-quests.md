# Leisure, seasonal contributions and asset details

Base seasonal schedule is fixed 28-day Unix periods, alternating corn/wheat. Base contribution 5 goods for 6 Coin, base budget 300 plus bounded recycling. V016 release policies can disable or alter legacy rewards; read assembly. No economic reward from leisure.

Source: [`world/social-assets.gno`](../../../../contracts/gno/world/social-assets.gno), [source commit 7536639](https://github.com/ntfound-dev/Growhaven/tree/7536639564a62ed42f22846a11b778f1cac03f4c). Selected source exports; companion references cover other declarations. `cur realm` is runtime-provided. Not assembled ABI or live verification. Native tests not run in this documentation pass.

[Release status](../current-status.md) · [Invariants](../invariants.md)

## Function index

- [Leisure](#leisure)
- [Happiness](#happiness)
- [CompleteSeasonalQuest](#completeseasonalquest)
- [SeasonalQuest](#seasonalquest)
- [AssetDetails](#assetdetails)

## Leisure

```go
func Leisure(cur realm,activity string)
```

**Access:** Farm caller.

**Parameters and requirements:** townFeed (+4 mood) or relax (+6); happiness <100, daily restore <12, 300-second shared cooldown.

**Result and state effects:** Restore bounded happiness, record day and next cooldown.

**Failure and integration notes:** invalid leisure; leisure recovery unavailable.

## Happiness

```go
func Happiness(owner address)string
```

**Access:** Read.

**Parameters and requirements:** owner.

**Result and state effects:** v1|happiness|next leisure Unix timestamp.

**Failure and integration notes:** unclaimed.

## CompleteSeasonalQuest

```go
func CompleteSeasonalQuest(cur realm)
```

**Access:** Farm caller.

**Parameters and requirements:** Current period not previously completed; required stock, reward budget and total Coin headroom.

**Result and state effects:** Consume 5 scheduled goods, credit reward, record issuance/grants and community score; single claim per period.

**Failure and integration notes:** season already completed; season contribution unavailable; release gates.

## SeasonalQuest

```go
func SeasonalQuest()string
```

**Access:** Read.

**Parameters and requirements:** None.

**Result and state effects:** v1|period|item|quantity|reward|remaining budget|period end Unix seconds.

**Failure and integration notes:** Not entitlement; competing claims and policy affect availability.

## AssetDetails

```go
func AssetDetails(id int)string
```

**Access:** Read.

**Parameters and requirements:** id.

**Result and state effects:** v1|id|kind|owner|level (1)|ready.

**Failure and integration notes:** missing absent; live care and ownership checks remain separate.
