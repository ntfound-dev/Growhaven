# Daily NPC requests

V016 candidate. Normal daily quest and NPC request share a completion flag. Production plus settled cross-profession trade (including qualifying paid repair) and daily work progress are required. Requests rotate by UTC day and profile ID. NPC sale pays immediately; normal daily quest registers deferred entitlement. The displayed 3 Coin is a maximum, not guaranteed.

Source: [`unified/daily-requests.gno`](../../../../contracts/gno/unified/daily-requests.gno). Reviewed against [source commit 69da466](https://github.com/ntfound-dev/Growhaven/tree/69da4661278ff8c6be161889e9514cc512cf9019). This is a source-module reference, not a verified assembled ABI or public activation. Runtime supplies `cur realm`; it is not a user argument. Guard messages below exclude shared authentication/initialization and lower-level errors unless stated. Failed signed mutations must be checked for rollback in native execution; this review did not run tests.

[Release status](../current-status.md) · [Invariants](../invariants.md) · [Tokenomics audit](../tokenomics-release-audit.md)

## Function index

- [DailyNPCRequest](#dailynpcrequest)
- [CompleteDailyNPCRequest](#completedailynpcrequest)

## DailyNPCRequest

```go
func DailyNPCRequest(owner address)string
```

**Access:** Read.

**Parameters and requirements:** owner

**Result and state effects:** v1|day|item|quantity (1)|sale Coin|max quest Coin (3)|production|trade|ready|claimed.

**Failure and integration notes:** unclaimed for absent starter/profile. Ready incorporates current stock, quota, price and balance checks.

## CompleteDailyNPCRequest

```go
func CompleteDailyNPCRequest(cur realm,expectedDay int64,item string)
```

**Access:** Authenticated caller.

**Parameters and requirements:** Completed starter/profile; expected day matches; production and trade evidence; required work; not already claimed; exact requested item; stock >= 1; positive price; NPC sale and Coin quotas and balance headroom.

**Result and state effects:** Register normal quest entitlement, sell one item, then evaluate eligible staking bonus. Failed subsequent operation must roll back signed transaction.

**Failure and integration notes:** claim profession starter first; daily request expired; daily request evidence incomplete or claimed; daily request item changed; daily request stock or NPC quota unavailable; daily request balance limit; propagated quest/sale errors.
