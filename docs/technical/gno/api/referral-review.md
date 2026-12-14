# Manual referral risk review

Manual risk decisions are stored in an AVL index keyed by player ID. The reviewed source sets referralReviewEnabled=true and binds a fixed deployer address as reviewer. That compile-time gate is not proof of public activation, independent security audit, or identity verification. There is no reviewer rotation endpoint in this module. Store no OAuth identifiers, credentials, email addresses, personal-data hashes or provider attestations. A positive decision lasts at most 86400 seconds; at expiry it is stale. Sequence numbers prevent replay; a new decision must increment sequence by exactly one. A qualified/rewarded referral is no longer reviewable by this path.

Source: [`modules/progression/identity-review.gno`](../../../../contracts/gno/modules/progression/identity-review.gno). Reviewed against [source commit a9263ce](https://github.com/ntfound-dev/Growhaven/tree/a9263ce9d540939968ad38582149dd539f8ece65). All source exports in this module are covered. `cur realm` is runtime-provided. Shared guards may propagate. This is not an assembled ABI or live availability proof. Native tests were not run in this pass.

[Release status](../current-status.md) · [Invariants](../invariants.md) · [V013 builder](../../../../tools/release/prepare/prepare-v013-release.py) · [V014 builder](../../../../tools/release/prepare/prepare-v014-release.py)

## Function index

- [RecordReferralReview](#recordreferralreview)
- [ReferralReview](#referralreview)

## RecordReferralReview

```go
func RecordReferralReview(cur realm,id,sequence int,decision string,expires int64)
```

**Access:** Fixed reviewer; direct user call in current realm.

**Parameters and requirements:** id for existing referred player, not qualified/rewarded; sequence previous+1 within bounds, valid chain time; approved requires now < expires <= now+86400; invalid/pending require expires=0.

**Result and state effects:** Set decision, sequence and expiry. No mint, reward or qualification occurs.

**Failure and integration notes:** referral review pending audit; unauthorized referral reviewer; referral review unavailable; invalid review sequence; stale review sequence; invalid review expiry; invalid review decision.

## ReferralReview

```go
func ReferralReview(owner address)string
```

**Access:** Read.

**Parameters and requirements:** owner

**Result and state effects:** v1|decision|sequence|expires. Default pending,0,0; expired approval reads as pending with original sequence and expiry.

**Failure and integration notes:** uncreated if no profile. Public minimal risk decision only; not proof of account linkage or a unique human.
