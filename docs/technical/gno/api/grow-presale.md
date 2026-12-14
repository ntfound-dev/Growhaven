# Original Onyx presale governance and custody

Onyx-only paid presale candidate, not proof of an open sale. Prices in ugnot per whole GROW. Three distinct council addresses exclude controller/vault, all accept; two matching irreversible votes finalize/cancel; finalize only after close, unresolved outcome at launch means canceled. Separately accepted fixed treasury, no arbitrary recipient or controller withdrawal. Independent keys and legal compliance not established by source.

Source: [`grow/token.gno`](../../../../contracts/gno/grow/token.gno), [source commit 68ca665](https://github.com/ntfound-dev/Growhaven/tree/68ca665466c7f3c0e35400007098f150bedcc96a). Companion pages cover all original token exports. `cur realm` is runtime-provided. Shared guards and library errors may propagate. Source only; no native tests or assembled ABI verification in this pass.

[Release status](../current-status.md) · [Tokenomics audit](../tokenomics-release-audit.md) · [Invariants](../invariants.md)

## Function index

- [ConfigurePresale](#configurepresale)
- [PresaleQuote](#presalequote)
- [PresaleState](#presalestate)
- [BuyPresale](#buypresale)
- [ConfigurePresaleCouncil](#configurepresalecouncil)
- [AcceptPresaleCouncil](#acceptpresalecouncil)
- [VotePresale](#votepresale)
- [PresaleDecision](#presaledecision)
- [PresaleCouncilState](#presalecouncilstate)
- [PresaleNativeBalance](#presalenativebalance)
- [PresaleRefunded](#presalerefunded)
- [PresaleRefundable](#presalerefundable)
- [RefundPresale](#refundpresale)
- [ProposePresaleTreasury](#proposepresaletreasury)
- [AcceptPresaleTreasury](#acceptpresaletreasury)
- [PresaleProceedsAvailable](#presaleproceedsavailable)
- [PresaleCustodyState](#presalecustodystate)
- [ReleasePresaleProceeds](#releasepresaleproceeds)

## ConfigurePresale

```go
func ConfigurePresale(cur realm,price,limit,closes int64)
```

**Access:** Controller.

**Parameters and requirements:** Onyx; council ready, treasury accepted; price unset, no public grants, future close before future launch, positive price and limit, proceeds fit int64.

**Result and state effects:** Set price, whole-token wallet limit, close.

**Failure and integration notes:** presale testnet only; invalid presale configuration; presale price overflow.

## PresaleQuote

```go
func PresaleQuote(whole int64)int64
```

**Access:** Read.

**Parameters and requirements:** whole GROW quantity.

**Result and state effects:** Required ugnot or zero unavailable.

**Failure and integration notes:** Does not check prior buyer grant.

## PresaleState

```go
func PresaleState()string
```

**Access:** Read.

**Parameters and requirements:** None.

**Result and state effects:** v1|price ugnot per whole GROW|wallet limit whole|closes|gross proceeds ugnot.

**Failure and integration notes:** Not current native balance.

## BuyPresale

```go
func BuyPresale(cur realm,whole,expectedPayment int64)
```

**Access:** Direct wallet.

**Parameters and requirements:** Onyx direct MsgCall; exact positive quote, sole attached denom ugnot exact amount; grant unused and capacity/accounting headroom.

**Result and state effects:** Record vested public grant and increase proceeds; verify native custody, no immediate liquid GROW.

**Failure and integration notes:** presale testnet only; direct wallet call required; invalid presale quote; incorrect presale payment; presale proceeds overflow; grant errors; native balance deficit.

## ConfigurePresaleCouncil

```go
func ConfigurePresaleCouncil(cur realm,a,b,c address)
```

**Access:** Controller.

**Parameters and requirements:** Onyx, initialized, council and sale unset, three distinct valid addresses not vault/controller.

**Result and state effects:** Fix council seats.

**Failure and integration notes:** invalid presale council.

## AcceptPresaleCouncil

```go
func AcceptPresaleCouncil(cur realm)
```

**Access:** Direct nominated wallet.

**Parameters and requirements:** Onyx, member unaccepted, sale unset.

**Result and state effects:** Accept own seat.

**Failure and integration notes:** council acceptance denied.

## VotePresale

```go
func VotePresale(cur realm,finalize bool)
```

**Access:** Accepted direct council wallet.

**Parameters and requirements:** Onyx configured sale, pending outcome, no prior vote, finalize only at/after close.

**Result and state effects:** Vote 1 finalize or 2 cancel; two matching votes fix outcome.

**Failure and integration notes:** presale vote denied; presale still open.

## PresaleDecision

```go
func PresaleDecision()int
```

**Access:** Read.

**Parameters and requirements:** None.

**Result and state effects:** 0 pending, 1 finalized, 2 canceled; unresolved at launch projects canceled.

**Failure and integration notes:** No mutation.

## PresaleCouncilState

```go
func PresaleCouncilState()string
```

**Access:** Read.

**Parameters and requirements:** None.

**Result and state effects:** v1|address,accepted,vote per seat|effective decision.

**Failure and integration notes:** Not proof of independent key control.

## PresaleNativeBalance

```go
func PresaleNativeBalance()int64
```

**Access:** Read.

**Parameters and requirements:** None.

**Result and state effects:** Actual vault ugnot or zero uninitialized.

**Failure and integration notes:** Not necessarily tracked proceeds.

## PresaleRefunded

```go
func PresaleRefunded()int64
```

**Access:** Read.

**Parameters and requirements:** None.

**Result and state effects:** Cumulative refunded ugnot.

**Failure and integration notes:** Not GROW.

## PresaleRefundable

```go
func PresaleRefundable(buyer address)int64
```

**Access:** Read.

**Parameters and requirements:** buyer.

**Result and state effects:** Refundable ugnot or zero; canceled, unrefunded, unreleased valid paid grant required.

**Failure and integration notes:** No automatic refund.

## RefundPresale

```go
func RefundPresale(cur realm)
```

**Access:** Direct buyer wallet.

**Parameters and requirements:** Onyx, positive refundable amount and tracked proceeds headroom; actual native balance covers remaining obligations.

**Result and state effects:** Mark refunded, increment total, send exact ugnot to buyer; grant not recycled or sale reopened.

**Failure and integration notes:** direct wallet call required; nothing refundable; presale native balance deficit; banker errors.

## ProposePresaleTreasury

```go
func ProposePresaleTreasury(cur realm,recipient address)
```

**Access:** Controller.

**Parameters and requirements:** Onyx; council ready, sale/treasury unset, valid nominee distinct from vault/controller/council.

**Result and state effects:** Fix treasury nominee.

**Failure and integration notes:** invalid presale treasury.

## AcceptPresaleTreasury

```go
func AcceptPresaleTreasury(cur realm)
```

**Access:** Direct nominated wallet.

**Parameters and requirements:** Onyx; matching nonempty nominee, unaccepted, sale unset.

**Result and state effects:** Accept treasury.

**Failure and integration notes:** presale treasury acceptance denied.

## PresaleProceedsAvailable

```go
func PresaleProceedsAvailable()int64
```

**Access:** Read.

**Parameters and requirements:** None.

**Result and state effects:** Gross ugnot proceeds only if finalized, launch passed >=7 days, accepted treasury, no refund or prior withdrawal; otherwise zero.

**Failure and integration notes:** Not unrestricted balance.

## PresaleCustodyState

```go
func PresaleCustodyState()string
```

**Access:** Read.

**Parameters and requirements:** None.

**Result and state effects:** v1|treasury|accepted|delay seconds|withdrawn ugnot|available ugnot.

**Failure and integration notes:** No arbitrary sweep.

## ReleasePresaleProceeds

```go
func ReleasePresaleProceeds(cur realm)int64
```

**Access:** Any direct wallet.

**Parameters and requirements:** Onyx; positive available proceeds and native balance covers amount.

**Result and state effects:** Mark withdrawn, pay exact amount to fixed treasury; return ugnot.

**Failure and integration notes:** direct wallet call required; nothing releasable; presale native balance deficit; banker errors.
