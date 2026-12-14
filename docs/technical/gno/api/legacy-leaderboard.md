# Legacy score facade and weekly finalization

The original World score API retains three categories Farmer, Rancher, Community and fixed top-ten rows; it is distinct from the nine-category ranked API. Weekly period is floor(Unix seconds / 604800). Each score caps at 10000. The original community scoring helper limits unique trade peers to ten per farm per week, rejects self-trade and repeat pairs; qualifying settled trade awards one point to both parties. This is not Sybil resistance. V013 builder extends finalization to ranked boards and connects score updates to AVL ranking; old wire shapes remain for compatibility.

Source: [`world/leaderboard.gno`](../../../../contracts/gno/world/leaderboard.gno). Reviewed against [source commit a9263ce](https://github.com/ntfound-dev/Growhaven/tree/a9263ce9d540939968ad38582149dd539f8ece65). All source exports in this module are covered. `cur realm` is runtime-provided. Shared guards may propagate. This is not an assembled ABI or live availability proof. Native tests were not run in this pass.

[Release status](../current-status.md) · [Invariants](../invariants.md) · [V013 builder](../../../../tools/release/prepare/prepare-v013-release.py) · [V014 builder](../../../../tools/release/prepare/prepare-v014-release.py)

## Function index

- [FinalizeLeaderboard](#finalizeleaderboard)
- [Leaderboard](#leaderboard)
- [Scores](#scores)

## FinalizeLeaderboard

```go
func FinalizeLeaderboard(cur realm)
```

**Access:** Authenticated caller.

**Parameters and requirements:** No user-supplied period or winner. Current chain time determines elapsed week.

**Result and state effects:** Finalize elapsed legacy board once, grant nonmonetary winner achievement for positive first-ranked score, clear board for current epoch; V013+ also finalizes ranked weekly boards.

**Failure and integration notes:** Shared caller guard; no-op if period has not advanced. No Coin/GROW payout or scheduler.

## Leaderboard

```go
func Leaderboard(category string) string
```

**Access:** Read.

**Parameters and requirements:** category: Farmer, Rancher or Community

**Result and state effects:** v1|current epoch|owner,points up to ten positive-scoring rows.

**Failure and integration notes:** invalid category; header only when legacy board not current. Use RankedLeaderboard for newer categories and address tie-break semantics.

## Scores

```go
func Scores(owner address) string
```

**Access:** Read.

**Parameters and requirements:** owner

**Result and state effects:** v1|current epoch|Farmer,Rancher,Community scores; zeros when stale.

**Failure and integration notes:** unclaimed. Not an exact player rank or earnings balance.
