# Gas, storage and capacity evidence

This guide consolidates existing results; no new benchmark was run. Historical evidence applies to its exact source, toolchain, fixture and network. Do not infer V016 or mainnet capacity from V013 tests.

## Measurement vocabulary

| Metric | Meaning |
| --- | --- |
| Gas used | VM execution gas from a confirmed receipt or a labelled simulation |
| Gas wanted | Transaction execution ceiling, not actual usage |
| Gas fee | Native GNOT fee; distinct from storage deposit |
| Receipt storage delta | Reported state change for a transaction; may span multiple realms |
| Realm storage delta | Change measured for a particular realm, not necessarily total receipt delta |
| Source bytes | Package source size; not the serialized initialized state |
| Wall-clock time / peak RSS | Test-process duration and memory; not chain TPS or disk size |

## Index scaling (V013)

Source: [historical capacity report](../../teknis/legacy/v013-gas-storage-capacity-report.md), [index benchmark suite](../../teknis/legacy/v013-scale-benchmarks.md), [run 48434551135](https://github.com/ntfound-dev/Growhaven/actions/runs/48434551135). The nine-job core/ranking/referral suite passed at b0b61e1. Durations are wall clock including test CLI.

| Synthetic records | Leaderboard | Referral |
| ---: | ---: | ---: |
| 1,000 | 2.47 s | 4.49 s |
| 10,000 | 10.62 s | 18.43 s |
| 100,000 | 76.90 s | 90.10 s |
| 1,000,000 | 627.13 s | 1,723.61 s |

Million-entry peak RSS: leaderboard 2,564,700 KiB, referral 8,417,180 KiB. Player ordinal independently passed one million keys in 708.51 s ([job](https://github.com/ntfound-dev/Growhaven/actions/runs/48440320153/job/148790058363), [fixture](../../../tools/tests/benchmarks/gno/v013/ordinal_test.gno)). Additional heap suite was cancelled; Farm and Character Profile experienced runner shutdown. Do not mark those independent tests passed. 500,000 entries were not separately measured.

These are isolated index capacity tests using synthetic keys, not actual simultaneous players, full persisted player state, public transactions, fee measurements or a sustained throughput test. The source storage structure is described in [persistent state](storage.md).

## Signed transaction measurements (V013)

The historical local Gno v1.8.1-rc.1 suite collected 50 successful receipts: [World and Market](https://github.com/ntfound-dev/Growhaven/actions/runs/48445648407), [profession roles](https://github.com/ntfound-dev/Growhaven/actions/runs/48446684831). Baseline measured the second player; plus100 added 100 synthetic persisted accounts, with final counts of 103. The fixtures prepared state and time; measured actions used production functions.

Selected plus100 World results (full table in [historical report](../../teknis/legacy/v013-gas-storage-capacity-report.md#2-gas--storage-world)):

| Function | Gas baseline | Gas plus100 | Receipt storage plus100 (B) |
| --- | ---: | ---: | ---: |
| CreateCharacterWithReferral | 21,467,155 | 40,574,576 | 12,562 |
| Claim | 26,646,810 | 37,525,638 | 106,886 |
| Plant | 20,621,076 | 21,926,435 | 134 |
| Water | 19,873,647 | 21,180,800 | 7 |
| Harvest | 29,107,157 | 28,341,964 | 1,755 |
| SelectProfession | 18,784,517 | 20,090,503 | 30 |
| ClaimProfessionStarter | 30,049,657 | 33,259,442 | 26,006 |
| CreateOrder | 22,179,361 | 23,841,401 | 3,258 |
| CreateBarter | 21,405,361 | 22,956,119 | 3,683 |

All measured receipts fit the local 60M gas limit, which is not an Onyx/mainnet limit. Registration grew about 89% and Claim about 41% between these two cohorts. Do not extrapolate per-transaction gas to one million players from two points.

Other signed examples, independent role/market fixture rather than plus100:

| Action | Gas used | Receipt storage (B) |
| --- | ---: | ---: |
| Rancher FeedLivestock | 24,836,987 | Not reported; realm delta 0 |
| Chef StartRecipe | 25,648,653 | 101 |
| Craftsman StartCraft | 26,150,585 | 95 |
| Market ListCommodity | 16,688,939 | 3,227 |
| Token Approve | 6,237,846 | 1,095 |
| Market BuyCommodity | 32,258,665 | 6,850 |

BuyCommodity realm delta was 5,853 B, distinct from receipt storage. Missing receipt storage is not zero. These are not a full per-function gas catalogue. Browser acceptance in the historical gas report was cancelled, not passed.

## V016 deployment simulation

[Onyx simulation 49258307142](https://github.com/ntfound-dev/Growhaven/actions/runs/49258307142), December 14, 2026. Source size 445,752 B; simulated gas used 571,692,387; gas wanted 650,000,000; suggested gas 600,277,007; estimated fee 600,277 ugnot. At the prior GPAS calibration of 100 ugnot/B, source bytes alone imply 44.5752 GNOT, not an activation quote or initialized-state measurement. Configured maximum deposit 150 GNOT is a ceiling, not actual cost. Subsequent [preflight](current-status.md) observed the target inert. No mainnet deployment cost is established.

## Capacity projection (not measured)

Using the historical plus100 Claim receipt of 106,886 B, one million identical claims would sum to 106.886 GB of receipt deltas. Three illustrative onboarding actions (CreateCharacterWithReferral, Claim, ClaimProfessionStarter) sum to 145,454 B per fixture player, or 145.454 GB at one million under the identical-cost assumption. This excludes all other actions, DB overhead, history, source, differing roles and serialization effects. It is not node disk usage, actual capacity, a forecast of fees or a V016 projection.

## Distinct scaling domains

| Domain | Available evidence | Missing evidence |
| --- | --- | --- |
| Index algorithms | Historical 1k–1M synthetic tests | Combined persisted V016 state and long-term growth |
| Signed economy | Local representative transactions and separate analytical scenarios | Gas at large persisted populations; all exported functions |
| Presence | Local 1k loopback fixture; documented public admission 40 per room | Sustained production throughput, quotas and costs |
| Device | Browser acceptance for specific builds | Physical Android memory, battery and FPS |
| Mainnet | No verified deployment | Exact-network simulation, activation, fees and operational capacity |

Do not combine these into a claim of one million active players. For changes to an index, use only the relevant existing test gate; do not repeat successful historical million-entry benchmarks for documentation-only work.

## Future measurement method

Pin the exact assembled package, toolchain, dependency hashes, chain parameters and fixture. Record confirmed receipt status, gas used/wanted, fee, storage delta, realm delta and population. Separate first-use initialization from warmed state; include rejected paths and independent actors. For state growth, measure multiple persisted cohorts and report failed or cancelled runs. For public capacity, use an approved budget and explicit authorization; do not perform load tests against shared public infrastructure by default. For V016 compaction, measure actual state before and after fully claimed retention windows rather than promising reclaimed deposit.

Related: [deployment](deployment.md), [security](security.md), [release status](current-status.md).
