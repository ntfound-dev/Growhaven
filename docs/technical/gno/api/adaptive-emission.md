# Adaptive seasonal emissions

Separate unsigned nine-pool candidate. 60 seasons; 40M GROW lifetime reward allocation; no carry-forward. All amounts atomic. Policy commits once during the historical post-season assignment window; no committed policy means zero effective budget. Zero-cap commitment is valid and immutable.

Source: [`tokenomics/emission.gno`](../../../../contracts/gno/tokenomics/emission.gno). Reviewed against [source commit 69da466](https://github.com/ntfound-dev/Growhaven/tree/69da4661278ff8c6be161889e9514cc512cf9019). This is a source-module reference, not a verified assembled ABI or public activation. Runtime supplies `cur realm`; it is not a user argument. Guard messages below exclude shared authentication/initialization and lower-level errors unless stated. Failed signed mutations must be checked for rollback in native execution; this review did not run tests.

[Release status](../current-status.md) · [Invariants](../invariants.md) · [Tokenomics audit](../tokenomics-release-audit.md)

## Function index

- [CommitSeasonPolicy](#commitseasonpolicy)
- [EffectiveSeasonBudget](#effectiveseasonbudget)
- [EffectiveSeasonWalletLimit](#effectiveseasonwalletlimit)
- [SeasonPolicyState](#seasonpolicystate)
- [RewardLifetimeState](#rewardlifetimestate)

## CommitSeasonPolicy

```go
func CommitSeasonPolicy(cur realm,season int,cap,conversionCap,walletCap int64,version int,snapshot string)
```

**Access:** Controller.

**Parameters and requirements:** Initialized; valid assignment window/digest; positive version; cap within hard seasonal and lifetime limit; wallet cap <= cap and historical limit, positive if cap positive; no prior policy, assignment, root or conversion budget. Public conversionCap must be zero.

**Result and state effects:** Record version, caps, timestamp and snapshot; increase total committed cap. No immediate payout.

**Failure and integration notes:** candidate conversion not integrated; invalid season policy; invalid season caps; wallet cap required; season already committed; lifetime policy cap exhausted.

## EffectiveSeasonBudget

```go
func EffectiveSeasonBudget(season int)int64
```

**Access:** Read.

**Parameters and requirements:** season

**Result and state effects:** Committed cap (atomic).

**Failure and integration notes:** 0 for invalid or unconfigured season; use SeasonPolicyState to distinguish zero-cap commitment.

## EffectiveSeasonWalletLimit

```go
func EffectiveSeasonWalletLimit(season int)int64
```

**Access:** Read.

**Parameters and requirements:** season

**Result and state effects:** Committed wallet cap (atomic).

**Failure and integration notes:** 0 for invalid or unconfigured season.

## SeasonPolicyState

```go
func SeasonPolicyState(season int)string
```

**Access:** Read.

**Parameters and requirements:** season

**Result and state effects:** v1|version|hard cap|effective cap|conversion cap|wallet cap|committed timestamp|snapshot digest.

**Failure and integration notes:** missing for invalid season; unconfigured for valid uncommitted season.

## RewardLifetimeState

```go
func RewardLifetimeState()string
```

**Access:** Read.

**Parameters and requirements:** None

**Result and state effects:** v1|lifetime pool cap|total committed caps|assigned including paid|paid|outstanding.

**Failure and integration notes:** Fixed 60-season scan, not player scan; includes historical conversion assigned/paid fields.
