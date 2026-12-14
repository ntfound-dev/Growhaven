# Original seasonal rewards

60 seasons of 30 days; 40M whole GROW lifetime pool. Budget is difference of cumulative integer entitlements, without carry-forward. Assignment window starts at season end and lasts 30 days. Original wallet cap 500 GROW, reduced by 10 if a conversion policy exists. Assigned grants have no claim deadline. Controller attestation does not establish unique human identity.

Source: [`grow/rewards.gno`](../../../../contracts/gno/grow/rewards.gno), [source commit a7d669d](https://github.com/ntfound-dev/Growhaven/tree/a7d669de0905a4661b79f2911e44528ebaf7ace2). All module source exports covered. `cur realm` is runtime-provided. Shared guards and library errors may propagate. No assembled ABI or native execution verification in this pass.

[Release status](../current-status.md) · [Tokenomics audit](../tokenomics-release-audit.md) · [Invariants](../invariants.md) · [Unified builder](../../../../tools/release/prepare/prepare-unified-economy-release.py)

## Function index

- [RewardSeasonBudget](#rewardseasonbudget)
- [RewardWalletLimit](#rewardwalletlimit)
- [RegisterReward](#registerreward)
- [ClaimReward](#claimreward)
- [RewardSeason](#rewardseason)
- [RewardGrant](#rewardgrant)

## RewardSeasonBudget

```go
func RewardSeasonBudget(season int)int64
```

**Access:** Read.

**Parameters and requirements:** season 1–60.

**Result and state effects:** Atomic hard budget = floor(pool×season/60) minus floor(pool×(season−1)/60).

**Failure and integration notes:** Invalid returns zero.

## RewardWalletLimit

```go
func RewardWalletLimit()int64
```

**Access:** Read.

**Parameters and requirements:** None.

**Result and state effects:** 500 GROW in atomic units.

**Failure and integration notes:** Effective cap may be lower.

## RegisterReward

```go
func RegisterReward(cur realm,season int,player address,amount int64)
```

**Access:** Controller.

**Parameters and requirements:** Initialized; open assignment window, no root, valid nonvault player, positive amount within effective wallet cap and remaining budget, no existing grant.

**Result and state effects:** Record award and increase assigned; no payout.

**Failure and integration notes:** invalid reward grant; season budget exhausted; reward already assigned.

## ClaimReward

```go
func ClaimReward(cur realm,season int)int64
```

**Access:** Grant recipient.

**Parameters and requirements:** Season ended, valid unclaimed positive grant, assigned and pool headroom.

**Result and state effects:** Transfer from vault, mark claimed, increase paid and released, return atomic amount.

**Failure and integration notes:** invalid reward season; reward unavailable; reward accounting mismatch; ledger errors.

## RewardSeason

```go
func RewardSeason(season int)string
```

**Access:** Read.

**Parameters and requirements:** season.

**Result and state effects:** v1|hard budget|assigned|paid|window open.

**Failure and integration notes:** missing invalid; hard budget not regular available budget.

## RewardGrant

```go
func RewardGrant(season int,player address)string
```

**Access:** Read.

**Parameters and requirements:** season,player.

**Result and state effects:** v1|amount|claimed.

**Failure and integration notes:** missing absent or invalid.
