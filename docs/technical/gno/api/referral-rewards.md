# Qualification, referral points and achievement NFTs

Source gates referralQualificationEnabled and referralRewardEnabled are true in the reviewed module, not evidence of current production activation. Qualification awards one non-spendable point to the referrer, increments valid and weekly counts, and sets both qualifiedAt and rewarded atomically. Thus a successful qualification normally reads Rewarded immediately rather than remaining Qualified. The invitee does not receive Coin/GROW, and there is no spendable referral payout path. Five valid referrals grant an achievement flag; ten unlock referral_banner, twenty-five unlock referral_crest. Cosmetics are nontransferable GH_PROPERTY achievements, not wardrobe GH_COS assets, with zero capacity and no production bonus. Weekly ranking winners are a nonmonetary achievement. Review authority cannot mint arbitrary rewards through its review endpoint.

Source: [`modules/progression/referral-rewards.gno`](../../../../contracts/gno/modules/progression/referral-rewards.gno). Reviewed against [source commit a9263ce](https://github.com/ntfound-dev/Growhaven/tree/a9263ce9d540939968ad38582149dd539f8ece65). All source exports in this module are covered. `cur realm` is runtime-provided. Shared guards may propagate. This is not an assembled ABI or live availability proof. Native tests were not run in this pass.

[Release status](../current-status.md) · [Invariants](../invariants.md) · [V013 builder](../../../../tools/release/prepare/prepare-v013-release.py) · [V014 builder](../../../../tools/release/prepare/prepare-v014-release.py)

## Function index

- [QualifyReferral](#qualifyreferral)
- [ReferralRewards](#referralrewards)
- [ClaimReferralCosmetic](#claimreferralcosmetic)

## QualifyReferral

```go
func QualifyReferral(cur realm)
```

**Access:** Authenticated invitee profile wallet.

**Parameters and requirements:** Qualification gate; evidence ready, own existing registration with valid earlier parent, not already qualified/rewarded, fresh approved review, distinct parent with profile and completed starter; valid and points counters below limit.

**Result and state effects:** Set qualified timestamp; increment parent's valid/weekly counts and one point; flag five-referral achievement; update weekly/all-time referral ranks; mark rewarded. Single atomic transition.

**Failure and integration notes:** referral qualification pending audit; referral evidence incomplete; referral unavailable; fresh referral risk review required; referrer unavailable; referral count limit.

## ReferralRewards

```go
func ReferralRewards(owner address)string
```

**Access:** Read.

**Parameters and requirements:** owner

**Result and state effects:** v1|valid count|weekly count|points|five-referral achievement|banner ID|crest ID|weekly winner boolean|qualification gate|reward gate. Weekly count is current epoch only.

**Failure and integration notes:** uncreated or unclaimed. IDs zero until claimed; gate flags are not a deployment or financial payout promise.

## ClaimReferralCosmetic

```go
func ClaimReferralCosmetic(cur realm,kind string)int
```

**Access:** Authenticated eligible referrer.

**Parameters and requirements:** Both gates, completed starter, recognized referral_banner or referral_crest, valid count >=10 or >=25 respectively, not previously minted, ledger and NFT sequence capacity.

**Result and state effects:** Initialize property ledger if needed, mint one milestone NFT, persist kind/owner index and return ID. No points deducted and no duplicate mint.

**Failure and integration notes:** referral rewards pending audit; cosmetic unavailable; milestone unavailable; ledger errors. Ordinary transfer/listing is rejected by release assembly.

## Integration and verification

Read [activity](referral-activity.md) and [review](referral-review.md) before qualification; re-read [profile](referral.md) and parent rewards after confirmation. The [signed local referral test](../../../../tools/tests/contracts/gno/v013-referral-local.sh) covers unauthorized reviewer, stale sequence, incomplete evidence, repeat qualification and nontransferable cosmetics. Its milestone setup injects counts in a disposable fixture; it does not demonstrate ten or twenty-five genuine humans. The [gate test](../../../../contracts/gno/modules/progression/referral-rewards_test.gno) checks source configuration. Neither was rerun here.
