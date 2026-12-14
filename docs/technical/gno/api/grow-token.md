# Original GROW and GRC20 facade

Original eight-pool token, distinct from the unsigned nine-pool candidate. Six decimals; 100,000,000 whole GROW = 100,000,000,000,000 atomic units. One-time mint to realm vault; no public mint, burn, arbitrary vault withdrawal or private ledger handle. Registry key is realm path plus symbol, not scalar Token.ID. Wrapper guards do not establish identical restrictions for all external registry paths; independently review registry integration. V016 imports the original token.

Source: [`grow/token.gno`](../../../../contracts/gno/grow/token.gno), [source commit 68ca665](https://github.com/ntfound-dev/Growhaven/tree/68ca665466c7f3c0e35400007098f150bedcc96a). Companion pages cover all original token exports. `cur realm` is runtime-provided. Shared guards and library errors may propagate. Source only; no native tests or assembled ABI verification in this pass.

[Release status](../current-status.md) · [Tokenomics audit](../tokenomics-release-audit.md) · [Invariants](../invariants.md)

## Function index

- [Initialize](#initialize)
- [GetName](#getname)
- [GetSymbol](#getsymbol)
- [GetDecimals](#getdecimals)
- [MaxSupply](#maxsupply)
- [TotalSupply](#totalsupply)
- [ID](#id)
- [RegisterGROW](#registergrow)
- [RegistryKey](#registrykey)
- [BalanceOf](#balanceof)
- [Allowance](#allowance)
- [Vault](#vault)
- [LaunchAt](#launchat)
- [Transfer](#transfer)
- [Approve](#approve)
- [TransferFrom](#transferfrom)

## Initialize

```go
func Initialize(cur realm)
```

**Access:** Controller.

**Parameters and requirements:** Uninitialized token, current realm, valid vault and allocation sum equals maximum supply.

**Result and state effects:** Create GRC20 ledger and mint maximum supply to vault once.

**Failure and integration notes:** unauthorized controller; already initialized or invalid realm; invalid vault; allocation mismatch; library errors.

## GetName

```go
func GetName()string
```

**Access:** Read.

**Parameters and requirements:** None.

**Result and state effects:** Growhaven.

**Failure and integration notes:** Constant.

## GetSymbol

```go
func GetSymbol()string
```

**Access:** Read.

**Parameters and requirements:** None.

**Result and state effects:** GROW.

**Failure and integration notes:** Not sufficient token identity.

## GetDecimals

```go
func GetDecimals()int
```

**Access:** Read.

**Parameters and requirements:** None.

**Result and state effects:** 6.

**Failure and integration notes:** Amounts are atomic integers.

## MaxSupply

```go
func MaxSupply()int64
```

**Access:** Read.

**Parameters and requirements:** None.

**Result and state effects:** 100000000000000 atomic.

**Failure and integration notes:** Fixed cap.

## TotalSupply

```go
func TotalSupply()int64
```

**Access:** Read.

**Parameters and requirements:** None.

**Result and state effects:** Current token supply or zero uninitialized.

**Failure and integration notes:** Not circulating supply.

## ID

```go
func ID()string
```

**Access:** Read.

**Parameters and requirements:** None.

**Result and state effects:** Scalar library ID or empty.

**Failure and integration notes:** Not registry key.

## RegisterGROW

```go
func RegisterGROW(cur realm)
```

**Access:** Controller.

**Parameters and requirements:** Initialized, registry key unset, exact returned realm path plus .GROW.

**Result and state effects:** Register token and persist key; no mint.

**Failure and integration notes:** not initialized; GROW already registered; registry key mismatch; registry errors.

## RegistryKey

```go
func RegistryKey()string
```

**Access:** Read.

**Parameters and requirements:** None.

**Result and state effects:** Stored key or empty.

**Failure and integration notes:** Not live registry verification.

## BalanceOf

```go
func BalanceOf(owner address)int64
```

**Access:** Read.

**Parameters and requirements:** owner.

**Result and state effects:** Atomic balance or zero uninitialized.

**Failure and integration notes:** Library read.

## Allowance

```go
func Allowance(owner,spender address)int64
```

**Access:** Read.

**Parameters and requirements:** owner, spender.

**Result and state effects:** Atomic allowance or zero uninitialized.

**Failure and integration notes:** Not balance.

## Vault

```go
func Vault()address
```

**Access:** Read.

**Parameters and requirements:** None.

**Result and state effects:** Realm vault address.

**Failure and integration notes:** Unset before initialization.

## LaunchAt

```go
func LaunchAt()int64
```

**Access:** Read.

**Parameters and requirements:** None.

**Result and state effects:** Launch Unix timestamp or zero.

**Failure and integration notes:** Not a deployment timestamp.

## Transfer

```go
func Transfer(cur realm,to address,amount int64)
```

**Access:** Immediate caller.

**Parameters and requirements:** to, positive amount; initialized; neither sender nor recipient vault.

**Result and state effects:** Move existing GROW.

**Failure and integration notes:** invalid realm; not initialized; invalid transfer; ledger errors.

## Approve

```go
func Approve(cur realm,spender address,amount int64)
```

**Access:** Immediate caller.

**Parameters and requirements:** spender, nonnegative amount; owner and spender not vault.

**Result and state effects:** Set allowance through ledger; zero revokes.

**Failure and integration notes:** invalid approval; ledger errors.

## TransferFrom

```go
func TransferFrom(cur realm,owner,to address,amount int64)
```

**Access:** Immediate caller as spender.

**Parameters and requirements:** owner,to,positive amount; owner/to/spender not vault; allowance/balance per library.

**Result and state effects:** Transfer existing tokens through allowance.

**Failure and integration notes:** invalid transfer; ledger errors. Re-read exact allowance before settlement.
