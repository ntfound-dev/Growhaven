# Referral production and trade evidence

Only successful terminal primary production after claiming the matching profession title contributes to bounded production counters. V013 starterComplete requires wheat harvest/sale plus matching title/claim; V014 removes tutorial requirements and changes the first ReferralActivity boolean to starterComplete. V016 adds daily NPC production tracking; that does not replace the referral evidence policy. Referral trade evidence is seller-side only from settled escrowed Coin orders: positive quantity/reward, completed starters on both sides, seller has completed primary production, commodity role matches seller profession, both profiles/registration records exist, seller has a parent, and peers are distinct and independent under the limited relationship rule. Direct parent/child and siblings sharing a nonzero parent are excluded. Only two distinct peer IDs are retained; barter, NPC purchases, direct transfers and GROW volume do not count for this evidence. Fungible stock provenance and unique human identity are not established; collusion remains possible.

Source: [`modules/progression/activity.gno`](../../../../contracts/gno/modules/progression/activity.gno). Reviewed against [source commit a9263ce](https://github.com/ntfound-dev/Growhaven/tree/a9263ce9d540939968ad38582149dd539f8ece65). All source exports in this module are covered. `cur realm` is runtime-provided. Shared guards may propagate. This is not an assembled ABI or live availability proof. Native tests were not run in this pass.

[Release status](../current-status.md) · [Invariants](../invariants.md) · [V013 builder](../../../../tools/release/prepare/prepare-v013-release.py) · [V014 builder](../../../../tools/release/prepare/prepare-v014-release.py)

## Function index

- [ReferralActivity](#referralactivity)
- [PrimaryProductionActivity](#primaryproductionactivity)

## ReferralActivity

```go
func ReferralActivity(owner address)string
```

**Access:** Read.

**Parameters and requirements:** owner

**Result and state effects:** v1|tutorialComplete (V013; starterComplete in V014+)|profession|starterComplete|completed primary jobs|distinct qualifying peer count|evidenceReady. Evidence requires starterComplete, production >0 and exactly two peers.

**Failure and integration notes:** uncreated or unclaimed. Evidence readiness alone does not authorize qualification; fresh review and eligible parent are also required.

## PrimaryProductionActivity

```go
func PrimaryProductionActivity(owner address)string
```

**Access:** Read.

**Parameters and requirements:** owner

**Result and state effects:** v1|profession|current epoch|current-week completed primary jobs|lifetime completed primary jobs. Weekly value projects zero outside recorded epoch.

**Failure and integration notes:** unclaimed. Counters saturate at maxBalance; not revenue, score or independent identity evidence.
