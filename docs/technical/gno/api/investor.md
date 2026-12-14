# Investor rounds and vesting

Separate unsigned nine-pool candidate. Five round IDs 1–5, caps 1M, 2M, 3M, 2.5M and 1.5M GROW. Zero TGE, 12 30-day month cliff, 36 30-day month linear duration per existing vesting helper. Payment digest is a unique reference, not proof of payment; the contract does not collect investment. No equity rights.

Source: [`tokenomics/investor.gno`](../../../../contracts/gno/tokenomics/investor.gno). Reviewed against [source commit 69da466](https://github.com/ntfound-dev/Growhaven/tree/69da4661278ff8c6be161889e9514cc512cf9019). This is a source-module reference, not a verified assembled ABI or public activation. Runtime supplies `cur realm`; it is not a user argument. Guard messages below exclude shared authentication/initialization and lower-level errors unless stated. Failed signed mutations must be checked for rollback in native execution; this review did not run tests.

[Release status](../current-status.md) · [Invariants](../invariants.md) · [Tokenomics audit](../tokenomics-release-audit.md)

## Function index

- [ProposeInvestorRegistrar](#proposeinvestorregistrar)
- [AcceptInvestorRegistrar](#acceptinvestorregistrar)
- [InvestorRegistrarState](#investorregistrarstate)
- [OpenInvestorRound](#openinvestorround)
- [RegisterInvestorGrant](#registerinvestorgrant)
- [ClaimInvestorGrant](#claiminvestorgrant)
- [CloseInvestorRound](#closeinvestorround)
- [InvestorRoundState](#investorroundstate)
- [InvestorGrantState](#investorgrantstate)

## ProposeInvestorRegistrar

```go
func ProposeInvestorRegistrar(cur realm,who address)
```

**Access:** Controller.

**Parameters and requirements:** Initialized token; no accepted registrar; valid nominee distinct from vault and controller.

**Result and state effects:** Set pending registrar (can replace pending nominee before acceptance).

**Failure and integration notes:** invalid registrar.

## AcceptInvestorRegistrar

```go
func AcceptInvestorRegistrar(cur realm)
```

**Access:** Pending nominee.

**Parameters and requirements:** Initialized token; no accepted registrar; caller equals nonempty pending nominee.

**Result and state effects:** Set registrar and clear pending value. No replacement route in this module after acceptance.

**Failure and integration notes:** registrar acceptance denied.

## InvestorRegistrarState

```go
func InvestorRegistrarState()string
```

**Access:** Read.

**Parameters and requirements:** None

**Result and state effects:** v1|pending address|accepted address.

**Failure and integration notes:** Empty fields represent unset addresses.

## OpenInvestorRound

```go
func OpenInvestorRound(cur realm,id int,opens,closes int64)
```

**Access:** Controller.

**Parameters and requirements:** Valid unused round; accepted registrar; valid clock; opens >= now; closes > opens.

**Result and state effects:** Store round times once.

**Failure and integration notes:** invalid round; round already configured.

## RegisterInvestorGrant

```go
func RegisterInvestorGrant(cur realm,id int,owner address,amount,start int64,digest string)
```

**Access:** Accepted registrar.

**Parameters and requirements:** Valid owner distinct from vault and registrar; amount > 0; start >= now; valid unique digest; open round; no prior grant in same round; round and pool headroom accounting for sale assignments.

**Result and state effects:** Record grant and digest; increase round and total assigned.

**Failure and integration notes:** unauthorized investor registrar; invalid investor grant; round unavailable; wallet already assigned in round; payment reference already registered; investor allocation exhausted.

## ClaimInvestorGrant

```go
func ClaimInvestorGrant(cur realm,id int)int64
```

**Access:** Authenticated recipient.

**Parameters and requirements:** Valid ID and owner; known grant; positive vested amount minus released; round, aggregate and pool accounting headroom.

**Result and state effects:** Transfer vested amount from vault, update grant/round/pool paid; returns atomic amount. Closing round does not revoke existing claims.

**Failure and integration notes:** invalid claim; unknown grant; nothing releasable; investor accounting mismatch; ledger error.

## CloseInvestorRound

```go
func CloseInvestorRound(cur realm,id int)
```

**Access:** Authenticated caller (not controller-only).

**Parameters and requirements:** Configured valid round; now >= closes; not already closed.

**Result and state effects:** Mark round closed; preserve existing grants and their vesting.

**Failure and integration notes:** invalid round; round not closable.

## InvestorRoundState

```go
func InvestorRoundState(id int)string
```

**Access:** Read.

**Parameters and requirements:** id

**Result and state effects:** v1|name|cap|opens|closes|assigned|paid|closed.

**Failure and integration notes:** missing for invalid ID; valid unconfigured round has zero times.

## InvestorGrantState

```go
func InvestorGrantState(id int,owner address)string
```

**Access:** Read.

**Parameters and requirements:** id, owner

**Result and state effects:** v1|amount|start|cliff seconds|duration seconds|released|currently releasable.

**Failure and integration notes:** missing for absent grant. Releasable is time-dependent.
