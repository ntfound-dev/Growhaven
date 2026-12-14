# Deferred normal daily reward ledger

V016 candidate. Day index floor(Unix seconds/86400)+1. Register once on qualifying work; day closes on checkpoint after UTC boundary. Closed allocation reserves recycled funding and outstanding liability; actual Coin credited only on claim. No carry-forward reuse of reserved recycled amount. Unclaimed entitlements retained indefinitely; compaction only after every participant including zero award claims and 30 days elapsed. Global tombstone is not individual payment proof.

Source: [`unified/daily-ledger.gno`](../../../../contracts/gno/unified/daily-ledger.gno), [source commit 0b0cb88](https://github.com/ntfound-dev/Growhaven/tree/0b0cb882471fd7a141169e0d095646597e65e69f). All source exports covered. `cur realm` is runtime-provided. Not assembled ABI or live verification. Native tests not run for this documentation pass.

[Release status](../current-status.md) · [Invariants](../invariants.md)

## Function index

- [DailyRewardState](#dailyrewardstate)
- [DailyRewardAccounting](#dailyrewardaccounting)
- [ClaimDailyReward](#claimdailyreward)
- [CompactDailyRewardDay](#compactdailyrewardday)

## DailyRewardState

```go
func DailyRewardState(owner address,day int64)string
```

**Access:** Read.

**Parameters and requirements:** owner,day

**Result and state effects:** v1|day|missing/pending/closable/ready/paid/settled|amount. Only ready/paid amount final.

**Failure and integration notes:** Read never closes day. Settled is global tombstone.

## DailyRewardAccounting

```go
func DailyRewardAccounting()string
```

**Access:** Read.

**Parameters and requirements:** None

**Result and state effects:** v1|latest registered day|cumulative recycled reserved|outstanding|paid.

**Failure and integration notes:** Reserved cumulative does not decrease on payout; outstanding does. Not spendable balance.

## ClaimDailyReward

```go
func ClaimDailyReward(cur realm,day int64)
```

**Access:** Farm caller.

**Parameters and requirements:** day strictly before current day; actual registered participant, not paid/compacted; checkpoint closes elapsed day; balance and reserve headroom.

**Result and state effects:** Mark paid including zero award; reduce outstanding and remaining; credit positive Coin via quest helper and increase cumulative paid.

**Failure and integration notes:** daily period still open; daily reward pending; daily participant missing; daily reward already claimed; daily reward day settled; daily reward balance limit; daily reserve invariant; daily paid limit.

## CompactDailyRewardDay

```go
func CompactDailyRewardDay(cur realm,day int64)
```

**Access:** Authenticated settlement wallet.

**Parameters and requirements:** Closed day at least 30 days old; every participant claimed, remaining zero, not compacted.

**Result and state effects:** Clear participant and paid roots; preserve permanent settled tombstone. No payout or guaranteed storage refund.

**Failure and integration notes:** daily reward retention period; daily reward day settled; daily reward claims outstanding.
