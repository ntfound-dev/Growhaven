# Staking and deferred bonuses

V016 candidate; amounts are atomic GROW (six decimals), Coin is integer, timestamps are Unix seconds. Day ID is floor(Unix seconds / 86400) + 1. Benefits apply only during the warmup-to-maturity interval. Principal, order liabilities and conversion funding are distinct obligations against the same custody balance.

Source: [`unified/staking.gno`](../../../../contracts/gno/unified/staking.gno). Reviewed against [source commit 69da466](https://github.com/ntfound-dev/Growhaven/tree/69da4661278ff8c6be161889e9514cc512cf9019). This is a source-module reference, not a verified assembled ABI or public activation. Runtime supplies `cur realm`; it is not a user argument. Guard messages below exclude shared authentication/initialization and lower-level errors unless stated. Failed signed mutations must be checked for rollback in native execution; this review did not run tests.

[Release status](../current-status.md) · [Invariants](../invariants.md) · [Tokenomics audit](../tokenomics-release-audit.md)

## Function index

- [StakeGROW](#stakegrow)
- [UnstakeGROW](#unstakegrow)
- [ClaimStakeDailyReward](#claimstakedailyreward)
- [CompactStakeDailyRewardDay](#compactstakedailyrewardday)
- [StakeDailyRewardState](#stakedailyrewardstate)
- [StakeDailyRewardAccounting](#stakedailyrewardaccounting)
- [GrowStakeCoinPolicy](#growstakecoinpolicy)
- [GrowStakeTerms](#growstaketerms)
- [GrowStakeState](#growstakestate)
- [GrowStakeCustody](#growstakecustody)
- [DailyRewardRecycleState](#dailyrewardrecyclestate)
- [GrowStakeBonusState](#growstakebonusstate)
- [GrowStakeBonusByProfession](#growstakebonusbyprofession)

## StakeGROW

```go
func StakeGROW(cur realm,amount int64)
```

**Access:** Authenticated settlement wallet.

**Parameters and requirements:** Completed starter; no existing position; 10–10,000 GROW; exact allowance and sufficient balance; custody capacity and valid clock.

**Result and state effects:** Transfer principal to realm, record start and unlock (604800 seconds later), increase tracked principal; recheck custody.

**Failure and integration notes:** stake unavailable; exact GROW allowance required; GROW custody capacity; invalid stake clock; underlying transfer/custody failures.

## UnstakeGROW

```go
func UnstakeGROW(cur realm,expectedAmount,expectedUnlock int64)
```

**Access:** Position owner.

**Parameters and requirements:** Expected principal and unlock must match stored values; current time at or after unlock; sufficient tracked principal and custody.

**Result and state effects:** Clear position, decrement principal and transfer full amount to owner; recheck custody. Earned deferred rights survive withdrawal.

**Failure and integration notes:** stake withdrawal unavailable; underlying custody/transfer failures.

## ClaimStakeDailyReward

```go
func ClaimStakeDailyReward(cur realm,day int64)
```

**Access:** Authenticated farm owner.

**Parameters and requirements:** Valid permanent role and ranking owner; closed eligible earning day; unclaimed entitlement and accounting/balance headroom.

**Result and state effects:** Checkpoint reward books, redeem entitlement (0 or 1 Coin); positive payout increments Coin, issuance, role and grant telemetry; zero claim is terminal.

**Failure and integration notes:** stake reward owner unavailable; stake reward accounting limit; stake reward mismatch; deferred-ledger errors.

## CompactStakeDailyRewardDay

```go
func CompactStakeDailyRewardDay(cur realm,day int64)
```

**Access:** Authenticated settlement wallet.

**Parameters and requirements:** Closed, fully redeemed day past retention (see deferred ledger).

**Result and state effects:** Compact day record into tombstone; no payout or forfeiture of outstanding rights.

**Failure and integration notes:** Deferred-ledger rejection propagated by must.

## StakeDailyRewardState

```go
func StakeDailyRewardState(owner address,day int64)string
```

**Access:** Read.

**Parameters and requirements:** owner, day

**Result and state effects:** Returns shared deferred reward-state encoding; see daily ledger source and curated API. No write.

**Failure and integration notes:** Do not treat missing/unclosed/claimed state as an available reward.

## StakeDailyRewardAccounting

```go
func StakeDailyRewardAccounting()string
```

**Access:** Read.

**Parameters and requirements:** None

**Result and state effects:** v1|latest day|cumulative reserved|outstanding|paid (Coin).

**Failure and integration notes:** Reserved includes paid and outstanding; not a wallet balance.

## GrowStakeCoinPolicy

```go
func GrowStakeCoinPolicy()string
```

**Access:** Read.

**Parameters and requirements:** None

**Result and state effects:** v1|maximum earned per day|unreserved recycled Coin|actual redeemed today.

**Failure and integration notes:** Redeemed-today count can include prior earning days.

## GrowStakeTerms

```go
func GrowStakeTerms()string
```

**Access:** Read.

**Parameters and requirements:** None

**Result and state effects:** v1|min atomic|max atomic|lock seconds|warmup seconds|energy per day.

**Failure and integration notes:** Provisional values, not launch terms.

## GrowStakeState

```go
func GrowStakeState(owner address)string
```

**Access:** Read.

**Parameters and requirements:** owner

**Result and state effects:** v1|principal|started|unlock|bonus eligible|withdrawable.

**Failure and integration notes:** An expired position may be withdrawable but not eligible; zero position is not an RPC error.

## GrowStakeCustody

```go
func GrowStakeCustody()string
```

**Access:** Read.

**Parameters and requirements:** None

**Result and state effects:** v1|conversion|orders|staked principal|actual balance|unallocated (atomic GROW).

**Failure and integration notes:** Returns invalid when combined liability is invalid or exceeds balance; surplus is not a withdrawal authorization.

## DailyRewardRecycleState

```go
func DailyRewardRecycleState()string
```

**Access:** Read.

**Parameters and requirements:** None

**Result and state effects:** v1|normal recycled spent|stake recycled spent|normal available|stake available (Coin).

**Failure and integration notes:** Separate 24% normal and 1% stake shares; conversion excluded.

## GrowStakeBonusState

```go
func GrowStakeBonusState(owner address)string
```

**Access:** Read.

**Parameters and requirements:** owner

**Result and state effects:** v1|last bonus day|cumulative paid Coin|currently eligible|withdrawable.

**Failure and integration notes:** unclaimed when farm absent; last bonus day marks benefit attempt, not necessarily a Coin payout.

## GrowStakeBonusByProfession

```go
func GrowStakeBonusByProfession()string
```

**Access:** Read.

**Parameters and requirements:** None

**Result and state effects:** v1|Farmer|Rancher|Chef|Craftsman (cumulative paid bonus Coin).

**Failure and integration notes:** Telemetry only, not balances or proof of profit parity.
