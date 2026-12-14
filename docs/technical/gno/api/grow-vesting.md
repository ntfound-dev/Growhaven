# Original vesting and reserve custody

Original allocation amounts in whole GROW: player rewards 40M, public presale 15M, developer 10M, liquidity 10M, marketing 10M, private investor 5M, treasury 5M, partnership 5M. Month = 30 days. Generic release excludes individual pools and disabled reserves. Vesting pays initial percentage at launch then linear remainder after cliff, capped at allocation. Reserve monthly release begins at later of launch or acceptance; no TGE tranche. Never apply candidate nine-pool schedules to this token.

Source: [`grow/token.gno`](../../../../contracts/gno/grow/token.gno), [source commit 68ca665](https://github.com/ntfound-dev/Growhaven/tree/68ca665466c7f3c0e35400007098f150bedcc96a). Companion pages cover all original token exports. `cur realm` is runtime-provided. Shared guards and library errors may propagate. Source only; no native tests or assembled ABI verification in this pass.

[Release status](../current-status.md) · [Tokenomics audit](../tokenomics-release-audit.md) · [Invariants](../invariants.md)

## Function index

- [ConfigureAllocation](#configureallocation)
- [SetLaunch](#setlaunch)
- [Release](#release)
- [Allocation](#allocation)
- [RegisterSaleGrant](#registersalegrant)
- [ClaimSale](#claimsale)
- [SaleGrant](#salegrant)
- [SalePool](#salepool)
- [ProposeReserve](#proposereserve)
- [AcceptReserve](#acceptreserve)
- [ReleaseReserve](#releasereserve)
- [ReserveState](#reservestate)

## ConfigureAllocation

```go
func ConfigureAllocation(cur realm,name string,beneficiary address)
```

**Access:** Controller.

**Parameters and requirements:** Known enabled nonindividual pool, valid nonvault beneficiary, not previously configured.

**Result and state effects:** Fix immutable beneficiary.

**Failure and integration notes:** invalid allocation configuration; not initialized.

## SetLaunch

```go
func SetLaunch(cur realm,at int64)
```

**Access:** Controller.

**Parameters and requirements:** Initialized, launch unset, future timestamp at most 365 days away.

**Result and state effects:** Fix launch once.

**Failure and integration notes:** invalid launch time.

## Release

```go
func Release(cur realm,name string)int64
```

**Access:** Any valid realm caller.

**Parameters and requirements:** Known pool, configured beneficiary, positive vested minus released.

**Result and state effects:** Pay fixed recipient and increase released; return atomic amount.

**Failure and integration notes:** unknown allocation; nothing releasable; ledger errors.

## Allocation

```go
func Allocation(name string)string
```

**Access:** Read.

**Parameters and requirements:** name.

**Result and state effects:** v1|name|amount|initialPercent|cliff seconds|duration seconds|enabled|beneficiary|released|releasable.

**Failure and integration notes:** missing unknown; generic releasable excludes individual and reserve routes.

## RegisterSaleGrant

```go
func RegisterSaleGrant(cur realm,name string,buyer address,amount int64)
```

**Access:** Controller.

**Parameters and requirements:** public_presale or private_investor; valid nonvault buyer; positive unassigned pool headroom; one grant per buyer/pool; before launch; no configured paid presale for public grants.

**Result and state effects:** Record individual grant, increase assigned; no immediate transfer or payment verification.

**Failure and integration notes:** paid presale only; invalid sale grant; sale grants frozen at launch; sale allocation exhausted; sale grant already registered.

## ClaimSale

```go
func ClaimSale(cur realm,name string)int64
```

**Access:** Grant recipient.

**Parameters and requirements:** Known sale pool; positive vested unpaid grant, accounting headroom; configured paid presale must be finalized.

**Result and state effects:** Pay caller from vault, increase grant and pool released; return atomic amount.

**Failure and integration notes:** invalid sale pool; nothing releasable; sale accounting mismatch; ledger errors.

## SaleGrant

```go
func SaleGrant(name string,buyer address)string
```

**Access:** Read.

**Parameters and requirements:** name,buyer.

**Result and state effects:** v1|amount|released|releasable.

**Failure and integration notes:** missing absent/invalid.

## SalePool

```go
func SalePool(name string)string
```

**Access:** Read.

**Parameters and requirements:** name.

**Result and state effects:** v1|cap|assigned|released|unassigned.

**Failure and integration notes:** missing invalid; unassigned not mint authority.

## ProposeReserve

```go
func ProposeReserve(cur realm,name string,recipient address)
```

**Access:** Controller.

**Parameters and requirements:** liquidity or treasury; nominee valid, distinct from vault/controller; no accepted recipient.

**Result and state effects:** Set pending nominee (replaceable until acceptance).

**Failure and integration notes:** invalid reserve recipient; reserve already accepted.

## AcceptReserve

```go
func AcceptReserve(cur realm,name string)
```

**Access:** Pending nominee.

**Parameters and requirements:** Valid pool/time, matching pending caller, no accepted recipient.

**Result and state effects:** Fix recipient and accepted time; clear pending.

**Failure and integration notes:** invalid reserve acceptance; reserve acceptance denied.

## ReleaseReserve

```go
func ReleaseReserve(cur realm,name string)int64
```

**Access:** Any valid realm caller.

**Parameters and requirements:** Accepted recipient, launch, positive matured monthly tranche and pool headroom.

**Result and state effects:** Pay fixed recipient, update released, return atomic amount; 24 months liquidity, 36 treasury.

**Failure and integration notes:** invalid reserve pool; nothing releasable; reserve accounting mismatch; ledger errors.

## ReserveState

```go
func ReserveState(name string)string
```

**Access:** Read.

**Parameters and requirements:** name.

**Result and state effects:** v1|cap|months|pending|recipient|acceptedAt|released|releasable.

**Failure and integration notes:** missing invalid; acceptance not multisig proof.

## Historical schedule

| Pool | Initial % | Cliff months | Duration months |
|---|---:|---:|---:|
| player_rewards | 0 | 0 | 60 |
| public_presale | 10 | 3 | 12 |
| developer | 0 | 12 | 36 |
| liquidity | 0 | 0 | 24 (reserve) |
| marketing | 5 | 0 | 36 |
| private_investor | 5 | 6 | 24 |
| treasury | 0 | 0 | 36 (reserve) |
| partnership | 0 | 6 | 24 |
