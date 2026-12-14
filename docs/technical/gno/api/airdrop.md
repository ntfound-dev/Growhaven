# Direct airdrop campaigns

Separate unsigned nine-pool token candidate, not original GROW or V016 World. Amounts atomic GROW; category IDs 0–4; campaign IDs 1–256. Category caps in order: 2M, 1M, 750k, 750k, 500k GROW. Snapshot digest is 64 lowercase hex characters and not all zero; it does not prove human eligibility. No Merkle airdrop mode.

Source: [`tokenomics/airdrop.gno`](../../../../contracts/gno/tokenomics/airdrop.gno). Reviewed against [source commit 69da466](https://github.com/ntfound-dev/Growhaven/tree/69da4661278ff8c6be161889e9514cc512cf9019). This is a source-module reference, not a verified assembled ABI or public activation. Runtime supplies `cur realm`; it is not a user argument. Guard messages below exclude shared authentication/initialization and lower-level errors unless stated. Failed signed mutations must be checked for rollback in native execution; this review did not run tests.

[Release status](../current-status.md) · [Invariants](../invariants.md) · [Tokenomics audit](../tokenomics-release-audit.md)

## Function index

- [CreateAirdrop](#createairdrop)
- [RegisterAirdropGrant](#registerairdropgrant)
- [ClaimAirdrop](#claimairdrop)
- [CloseAirdrop](#closeairdrop)
- [AirdropCount](#airdropcount)
- [AirdropCategory](#airdropcategory)
- [AirdropStatus](#airdropstatus)
- [AirdropGrant](#airdropgrant)

## CreateAirdrop

```go
func CreateAirdrop(cur realm,category int,budget,limit,opens,closes int64,snapshot string)int
```

**Access:** Controller.

**Parameters and requirements:** Initialized token; valid category; campaign capacity; opens >= launch and strictly future; closes > opens; positive budget and wallet limit <= budget; valid digest; category headroom.

**Result and state effects:** Reserve category budget and create campaign; returns new one-based ID.

**Failure and integration notes:** invalid campaign; category budget exceeded.

## RegisterAirdropGrant

```go
func RegisterAirdropGrant(cur realm,id int,owner address,amount int64)
```

**Access:** Controller.

**Parameters and requirements:** Valid campaign and recipient (not vault); before opens; not closed; positive amount <= wallet limit and remaining budget; no existing grant.

**Result and state effects:** Register irrevocable grant; increase assigned amount.

**Failure and integration notes:** invalid grant; grant unavailable; grant already assigned.

## ClaimAirdrop

```go
func ClaimAirdrop(cur realm,id int)int64
```

**Access:** Authenticated recipient.

**Parameters and requirements:** Valid campaign, opens <= now < closes; unclaimed grant; pool, campaign and category accounting headroom.

**Result and state effects:** Transfer from vault to caller; mark claimed; increase paid and released accounting; returns atomic amount.

**Failure and integration notes:** invalid claim; claim window closed; grant unavailable; airdrop accounting limit; ledger error.

## CloseAirdrop

```go
func CloseAirdrop(cur realm,id int)
```

**Access:** Authenticated caller (not controller-only).

**Parameters and requirements:** Valid campaign; now >= closes; not already closed; unused reservation consistent.

**Result and state effects:** Release budget minus paid from category reservation, mark closed. Unclaimed grants expire.

**Failure and integration notes:** invalid campaign; campaign not closable; reservation accounting error.

## AirdropCount

```go
func AirdropCount()int
```

**Access:** Read.

**Parameters and requirements:** None

**Result and state effects:** Number of configured campaigns, including closed.

**Failure and integration notes:** Not number active.

## AirdropCategory

```go
func AirdropCategory(category int)string
```

**Access:** Read.

**Parameters and requirements:** category

**Result and state effects:** v1|cap|reserved|paid (atomic).

**Failure and integration notes:** missing for invalid category.

## AirdropStatus

```go
func AirdropStatus(id int)string
```

**Access:** Read.

**Parameters and requirements:** id

**Result and state effects:** v1|direct|category|budget|wallet limit|opens|closes|assigned|paid|closed|snapshot.

**Failure and integration notes:** missing for invalid ID.

## AirdropGrant

```go
func AirdropGrant(id int,owner address)string
```

**Access:** Read.

**Parameters and requirements:** id, owner

**Result and state effects:** v1|amount|claimed.

**Failure and integration notes:** missing if no grant or invalid campaign.
