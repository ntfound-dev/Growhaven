# Order-statistic AVL ranking

Nine candidate categories: Farmer, Rancher, Community, Chef, Craftsman, Wealth, Weekly Earnings, Weekly Referral, All-time Referral. Wealth and All-time Referral use period 0; others use epoch = floor(Unix seconds / 604800), not ISO calendar weeks. Each farm/category has at most one active entry in its current period. Comparator orders points descending then owner address ascending. Each node stores height and subtree size; balanced rotations maintain both. Updating score removes exact old key and inserts the new key, including falling and negative scores. Missing old index panics instead of duplicating entry. With N active entries, valid AVL update, rank and rank-at-position operations are O(log N); top ten retrieval is O(10 log N). These are algorithmic bounds, not gas or storage measurements. Period rollover stores only previous active top ten and counts a positive first-place winner; it does not synthesize winners for skipped empty periods. Reads do not finalize a week.

Source: [`modules/progression/ranking.gno`](../../../../contracts/gno/modules/progression/ranking.gno). Reviewed against [source commit a9263ce](https://github.com/ntfound-dev/Growhaven/tree/a9263ce9d540939968ad38582149dd539f8ece65). All source exports in this module are covered. `cur realm` is runtime-provided. Shared guards may propagate. This is not an assembled ABI or live availability proof. Native tests were not run in this pass.

[Release status](../current-status.md) · [Invariants](../invariants.md) · [V013 builder](../../../../tools/release/prepare/prepare-v013-release.py) · [V014 builder](../../../../tools/release/prepare/prepare-v014-release.py)

## Function index

- [RankedLeaderboard](#rankedleaderboard)
- [RankedPlayer](#rankedplayer)
- [RankedWeekHistory](#rankedweekhistory)
- [RankedWins](#rankedwins)

## RankedLeaderboard

```go
func RankedLeaderboard(category string)string
```

**Access:** Read.

**Parameters and requirements:** category exact string

**Result and state effects:** v1|period|owner,points,playerID,username,gender,appearance,role for up to ten ranked entries.

**Failure and integration notes:** invalid category; empty header if current period has no active board. Profile fields are current public display values, not social-provider identifiers. Not an arbitrary-page endpoint.

## RankedPlayer

```go
func RankedPlayer(owner address,category string)string
```

**Access:** Read.

**Parameters and requirements:** owner,category

**Result and state effects:** v1|period|position|points|participants. Position is one-based, zero means not ranked; participant count is subtree size.

**Failure and integration notes:** invalid or unclaimed; rank zero is distinct from a ranked zero-point entry.

## RankedWeekHistory

```go
func RankedWeekHistory(category string,week int64)string
```

**Access:** Read.

**Parameters and requirements:** category,week

**Result and state effects:** v1|week|owner,points for up to ten historical entries, including elapsed board not yet finalized.

**Failure and integration notes:** invalid category, lifetime category, negative week or current/future epoch. Header only if no recorded board. Historical rows exclude identity fields.

## RankedWins

```go
func RankedWins(owner address,category string)int
```

**Access:** Read.

**Parameters and requirements:** owner,category

**Result and state effects:** Integer count of finalized positive first-place weekly wins.

**Failure and integration notes:** 0 for invalid/lifetime category or no wins. Elapsed but unfinalized history does not increment count yet.

## Category semantics and correctness

| Category | Metric |
|---|---|
| Farmer / Rancher / Community | Existing weekly action scores, capped at 10000 in legacy scoring |
| Chef / Craftsman | Weekly completed primary jobs, score capped at 10000 |
| Wealth | Available Coin + locked Coin; excludes GROW and NFT value |
| Weekly Earnings | Signed cash-basis operating Coin flow, not audited net profit; excludes grants, personal transfers, capital assets, escrow locks and GROW |
| Weekly Referral | Qualified referral count for current epoch |
| All-time Referral | Lifetime qualified referral count |

Equal points use address ordering, so positions remain distinct, not shared ranks. No full-farm scan is needed to locate a player's position. Old roots are discarded from active boards on advancement; historical top-ten summaries and winner counts persist. No token issuance is implied by rank.

## Verification references

The [ranking test source](../../../../contracts/gno/modules/progression/ranking_test.gno) defines scale fixtures for 1k, 10k, 100k and 1M synthetic entries, plus tie ordering and referral index tests. [Historical performance report](../performance.md) records the dated results, not a V016 capacity guarantee. Do not equate synthetic keys with a million concurrent signed players.
