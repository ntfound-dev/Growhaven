# Module invariants and verification

Source baseline: [1cccfee](https://github.com/ntfound-dev/Growhaven/commit/1cccfee6942dc92ee1e980f07244b85f1444bd1d). Applies to the assembled V016 candidate where explicitly stated; V013 is the configured public route and the nine-pool token is an independent candidate. This is an engineering specification and evidence index, not a formal proof, independent security audit or authorization to deploy.

An invariant describes a property that must remain true after a successful state transition. Preconditions specify when a call may execute. A rejection must not commit partial economic state. Tests below exercise selected cases, not every possible call sequence. A source inspection is not a test pass.

## Evidence classes

| Code | Meaning |
| --- | --- |
| SRC | Reviewed source or assembly guard; no new execution implied |
| UNIT | Existing local VM test of selected properties |
| SIGNED | Existing signed local transaction fixture, including rejection/rollback where indicated |
| MODEL | Analytical or synthetic scenario, not actual transactions |
| OPEN | Unverified release, integration or broader coverage requirement |

Evidence identifiers refer to the following historical runs.

| Reference | Scope |
| --- | --- |
| U | [V016 unified signed suite](https://github.com/ntfound-dev/Growhaven/actions/runs/49255103053/job/151534626184), December 14; job passed |
| T | [Nine-pool token candidate](https://github.com/ntfound-dev/Growhaven/actions/runs/49107761031); token invariants, not live token migration |
| R | [V013 index and referral suite](https://github.com/ntfound-dev/Growhaven/actions/runs/48434551135); historical isolated tests |
| P | [Public inventory/preflight](https://github.com/ntfound-dev/Growhaven/actions/runs/49248046874); target V016 observed inert, not a passed activation gate |

The U job log was re-read for this document. It reports the eight named unified VM tests, signed positive and rejection paths, and analytical checks. The T and R summaries are historical evidence referenced by existing [token audit](tokenomics-release-audit.md) and [performance report](performance.md); this review did not re-execute them. A test-path switch used by a disposable signed fixture must not be enabled in public source to reproduce a test.

## Identity and onboarding

Source: [character](../../../contracts/gno/modules/starter/character.gno), [starter](../../../contracts/gno/modules/starter/starter.gno), [onboarding](../../../contracts/gno/modules/onboarding/onboarding.gno), [V015 builder](../../../tools/release/prepare/prepare-v015-release.py).

| ID | Required property / rejection | Evidence |
| --- | --- | --- |
| ID01 | One character per owner; normalized names unique; ordinal, profile and name index consistent. Reject duplicate or reserved names. | SRC; storage ST02 |
| ID02 | Character changes require runtime-authorized direct user context; arbitrary address input cannot assign ownership. | SRC |
| ID03 | V016 primary role cannot be switched after selection; second-business mutations reject. Historical V013 rules differ. | SRC; assembled release guards |
| ID04 | Starter entitlement delivered at most once; matching profession and available capacity required. | SRC; U signed role/starter fixtures exercise successful setup |
| ID05 | Starter property ownership and role eligibility govern productive entry, not scene or visitor location. | SRC; U baseline and role checks |

Verify the exact ABI before using atomic StartProfession in a client. V013 first-harvest onboarding must not be replaced by candidate-only UI behavior. See [API reference](contract-api.md#character-and-onboarding).

## Production and inventory

Source: [Farmer](../../../contracts/gno/world/v01-farmer.gno), [Ranch care](../../../contracts/gno/world/v01-ranch-care.gno), [recipes](../../../contracts/gno/world/production.gno), [workshop and lifecycle](../../../contracts/gno/world/continuation.gno).

| ID | Required property / rejection | Evidence |
| --- | --- | --- |
| PR01 | Farmer planting consumes required seed and records a valid unlocked empty plot; collection depends on stored readiness. Reject occupied slots and invalid crops. | SRC; U signed four-role production |
| PR02 | Managed livestock care consumes actual water/feed and observes care, production, manure, health and capacity conditions. Feed alone does not credit output. | SRC; U signed four-role production |
| PR03 | Chef start consumes ingredients once and records a job; completion requires readiness and output capacity, then clears the job. | SRC; U signed bread jobs and cafe purchases |
| PR04 | Craftsman job consumes inputs; generic FinishCraft cannot mint a tool NFT; dedicated NFT finish and portfolio rules apply. | SRC; U signed four-role production and repair |
| PR05 | Invalid, duplicate or premature production must not deliver outputs; output stock cannot exceed applicable balance or warehouse limits. | SRC; selected signed cases, exhaustive mutation coverage OPEN |
| PR06 | Production jobs and P2P sales cannot mint Coin solely by transferring existing assets. | U SIGNED four-role production, escrow, cafe purchases and meal consumption with no new Coin |
| PR07 | Batch actions use bounded masks and validate aggregate resources rather than granting arbitrary repeated actions. | SRC; full V016 batch-boundary matrix OPEN |

A recipe timer is a contract timestamp, not client authority. A production failure may still consume network fees; rollback means contract state and token movements are not partially committed, not that the network refunds all fees.

## Coin accounting

Source: [continuation](../../../contracts/gno/world/continuation.gno), [unified assembler](../../../tools/release/prepare/prepare-unified-economy-release.py), [NPC policy](../../../contracts/gno/modules/economy/npc.gno).

Let I be cumulative issued Coin, S cumulative spent Coin and C cumulative converted Coin. The expected outstanding supply is I − S; locked Coin remains outstanding. The recycling basis excludes converted Coin: max(S − C, 0). The counter-based supply read is not an independent full-ledger reconciliation.

| ID | Required property / rejection | Evidence |
| --- | --- | --- |
| CO01 | I and S are nonnegative cumulative counters; outstanding Coin = I − S. Independently reconcile balances and locks. | SRC; U selected signed accounting; complete public reconciliation OPEN |
| CO02 | No unauthorized issuer: V016 assembler checks six issueCoin call sites across farm, profession, cafe, continuation, social-assets and staking, plus the helper declaration. | SRC assembly inventory; U successful assembly |
| CO03 | issuedCoin mutation is restricted to the canonical helper; spentCoin and convertedCoin writes match the assembler's expected sites. | SRC assembly guard; not a proof of every economic caller |
| CO04 | NPC sale consumes actual stock, respects price/quota/balance and records authorized issuance. | SRC; U UNIT daily request and SIGNED daily sale |
| CO05 | Coin transfer, order escrow and settlement do not create new Coin. | U SIGNED four-role trade and repair |
| CO06 | Conversion is a Coin sink and excluded from reward recycling. | U SIGNED fixture accounting; public route closed |
| CO07 | Spending checkpoints the daily reward books before the spending counter changes; later-day expenditure must not fund an earlier day's allocation. | SRC assembler guard; U UNIT deferred ledger |

Coin is not GROW and its supply accounting does not prove monetary income. NPC caps are issuance policy, not an absolute cap on all player balances or all World issuance.

## Marketplace and custody

Source: [commodity listings](../../../contracts/gno/settlement/market.gno), [orders](../../../contracts/gno/settlement/orders.gno), [staking](../../../contracts/gno/unified/staking.gno), [assembler](../../../tools/release/prepare/prepare-unified-economy-release.py).

| ID | Required property / rejection | Evidence |
| --- | --- | --- |
| MK01 | Quote pins actor, ID, item, amount, quantity and deadline; reject stale, expired, mismatched or self-purchase quote. | U SIGNED stale listing rejection |
| MK02 | Exact GROW allowance and sufficient balance required where specified; transfer and delivery succeed together or rollback. | U SIGNED allowance rejection and goods/capacity rollback including allowance |
| MK03 | OPEN listing is not a reservation of seller stock. Delivery rechecks actual inventory. | SRC; U SIGNED unavailable goods rejection |
| MK04 | GROW order creation escrows exact payment and reserves buyer capacity; acceptance alone does not pay seller. | SRC; U SIGNED workshop escrow |
| MK05 | Accepted seller, correct role and live deadline govern delivery; terminal order cannot settle twice. | U SIGNED wrong actor/delivery and replay rejection |
| MK06 | Cancellation/expiry refunds original buyer and releases capacity according to lifecycle; seller release reopens order without refund. | SRC; U signed cancellation rejection; full expiry/release permutations OPEN |
| MK07 | Realm GROW balance >= conversion pool + order liability + staked principal; each liability nonnegative and total within numeric bounds. | U UNIT TestUnifiedStakePolicy; SIGNED independent custody |
| MK08 | Service payment and part consumption/durability changes atomic; no new Coin from paid player-to-player repair. | U SIGNED Coin/GROW repair and stale snapshot rollback |
| MK09 | Former cross-realm callbacks become private helpers in V016; external actor cannot bypass the reviewed public settlement entry. | SRC exact merge guard; exhaustive exported-call review OPEN |

Define B as actual realm GROW balance, P as funded conversion reserve, O as outstanding order liability, K as staked principal. The candidate checks B >= P + O + K with bounded arithmetic. Surplus B − P − O − K is not automatically withdrawable treasury revenue. Verify the actual realm actor and token identity; do not apply V016 combined custody semantics to every V013 read. See [settlement lifecycle](marketplace.md) and [storage invariants](storage.md#storage-invariants-and-maintenance).

## NFT ownership, packs and traits

Source: [productive ledger](../../../contracts/gno/world/productive-nft.gno), [cosmetics and checkout](../../../contracts/gno/modules/onboarding/cosmetics.gno), [lamps](../../../contracts/gno/unified/lamps.gno), [assembler](../../../tools/release/prepare/prepare-unified-economy-release.py).

| ID | Required property / rejection | Evidence |
| --- | --- | --- |
| NF01 | Issuing GRC721 ledger determines ownership; portfolio, metadata and placement indexes must agree. | SRC; storage ST07 |
| NF02 | Transfers respect collection-specific owner, recipient, eligibility, busy/installed state and non-transferable rights. | SRC; U SIGNED GROW property wrong-role rollback |
| NF03 | Paid productive estate traits apply to eligible owned expansion slots, not free starter/invalid slots; grade timer reductions obey floors. | U UNIT TestUnifiedEstateTrait; SIGNED paired Chef/Craftsman timers |
| NF04 | Productive livestock and tool traits only apply to eligible successful actions; depleted, unequipped or listed tool does not grant bonus; energy remains bounded. | U UNIT TestUnifiedProductiveTrait and TestUnifiedEstateTrait |
| NF05 | Catalog v2 retains fifteen packs, adds one lamp to twelve productive packs without changing tier price, leaves three cosmetic packs unchanged. | U UNIT TestUnifiedLampPolicy |
| NF06 | Pack quote, exact allowance, role, entitlement and capacity checked before settlement; duplicate receipt or claim rejected. | SRC; V016 paid checkout remains gated; complete signed v2 delivery OPEN |
| NF07 | GH_LAMP has one ID per owner; placement within eligible role-specific area; transfer only when unplaced to eligible same-role recipient without lamp. | SRC; U UNIT selected slot boundaries; signed transfer/placement OPEN |

Free lighting and ordinary gameplay are separate from paid lamp ownership. Candidate lamp catalog gate is false, and the tested initial supply is zero. Do not infer actual paid delivery from a compiled NFT image or catalog.

## Daily reward ledger and staking

Source: [daily request](../../../contracts/gno/unified/daily-requests.gno), [allocator](../../../contracts/gno/unified/daily-allocation.gno), [ledger](../../../contracts/gno/unified/daily-ledger.gno), [staking](../../../contracts/gno/unified/staking.gno).

For N > 0 eligible normal participants and authorized budget B, allocated total A = min(B, 3N). Each receives floor(A/N) or that amount plus one; exactly A mod N positions get the remainder, starting at the deterministic day-based rotation. The staking book additionally limits allocation to one Coin per participant and its own available budget. No monetary APY or Sybil resistance follows from this distribution.

| ID | Required property / rejection | Evidence |
| --- | --- | --- |
| RW01 | Daily NPC request validates current UTC day, production/trade evidence, work progress, expected item, stock and NPC quota. | U UNIT TestUnifiedDailyNPCRequest; SIGNED stale/evidence rejection |
| RW02 | Work-only daily quest and NPC request share one normal daily entitlement; immediate sale and deferred reward are distinct. | U UNIT and SIGNED shared replay guard |
| RW03 | Day close freezes participant membership and allocation; sum of entitlements equals reserved budget; normal award <= 3 and disparity <= 1 Coin within fixed cohort. | U UNIT TestUnifiedFairAllocation |
| RW04 | Order of insertion/redemption does not change allocation for a fixed closed cohort; rotation is deterministic, not random. | U UNIT TestUnifiedFairAllocation and TestUnifiedStakePolicy |
| RW05 | Paid keys unique, outstanding and remaining nonnegative, credit exactly entitlement; reject early, nonparticipant, duplicate and balance-overflow claims. | U UNIT TestUnifiedDeferredLedger; SIGNED claim rejection and exact issuance |
| RW06 | Normal and stake recycling use separate 24% and 1% shares; reserved amounts cannot be reused after payout. | U UNIT TestUnifiedStakePolicy and TestUnifiedDeferredLedger |
| RW07 | Closed day compacts only after >=30 days, all participants including zero-award claimants redeemed, and remaining=0; retain tombstone. | U UNIT TestUnifiedDeferredLedger; VM storage recovery OPEN |
| SK01 | One stake per completed starter; 10–10,000 GROW, exact allowance, funded custody. | U SIGNED deposit and allowance rejection; UNIT policy |
| SK02 | Bonus eligibility starts after 24 hours, ends at 7-day maturity; withdrawal permitted at maturity, exact recorded principal/unlock required. | U UNIT and SIGNED withdrawal boundary/rejection |
| SK03 | Staking eligibility alone cannot issue Coin; eligible daily completion gives bounded energy and registers separate deferred entitlement. | U UNIT and SIGNED reward accounting |
| SK04 | Earned stake reward survives principal withdrawal; mature withdrawal returns exact principal, cannot repeat. | U SIGNED withdrawal and post-withdrawal reward redemption |
| SK05 | Stake cannot consume conversion or order reserves; no promised GROW interest or automatic reinvestment. | U UNIT and SIGNED combined custody |

For each closed day, allocated budget = remaining unredeemed amount + redeemed amount. Cumulative reserve is not a new token balance and must not be counted again as free funding after claim. Long-lived unclaimed state and multi-wallet abuse remain open. See [storage](storage.md#deferred-daily-reward-storage-v016).

## Conversion and token boundary

Source: [conversion module](../../../contracts/gno/settlement/conversion.gno), [unified assembler](../../../tools/release/prepare/prepare-unified-economy-release.py), [original token](../../../contracts/gno/grow/token.gno), [candidate investor module](../../../contracts/gno/tokenomics/investor.gno).

| ID | Required property / rejection | Evidence |
| --- | --- | --- |
| CV01 | Public V016 FundConversion and ConvertCoinV01 reject while gate false; legacy ConvertCoin rejects. | U SIGNED closed-path tests preserve allowance, Coin and principal |
| CV02 | Disposable open-path fixture requires completed starter, Coin and funded GROW pool, exact quote; minimum 1 Coin = 100 micro-GROW. | U SIGNED four-role conversion, stale quote and exhaustion rollback |
| CV03 | No arbitrary monthly wallet/global quota in V016; numeric/custody bounds remain. No GROW mint, IOU or reverse conversion. | SRC; U SIGNED above-former-cap fixture |
| TK01 | Original GROW and nine-pool candidate are separate realm identities; one initialization per token, exact allocation sum and max supply 100M each as alternative policies. | SRC; T historical candidate tests; canonical identity/migration OPEN |
| TK02 | Public token transfers and approvals cannot bypass private vault/ledger rules. No public unlimited mint or withdrawal path in original wrapper. | SRC; see token audit; final candidate export review OPEN |
| TK03 | Allocation and investor claims cannot exceed assigned amounts and vesting; investor round assignment and payment-reference digest unique under registrar checks. | SRC investor; T historical unit evidence |
| TK04 | Presale/refund, reserve, airdrop and adaptive reward bounds must preserve liabilities and allocation limits. | T historical tests; signed lifecycle, actual funds and governance OPEN |
| TK05 | Pack sales, P2P turnover, grant financing and realized business surplus are distinct; no claim of executed buyback/burn from pure accounting models. | SRC/policy; actual revenue and execution OPEN |

TK01 does not authorize two circulating 100M canonical supplies. Original and candidate token supply, vault, registry, vested obligations, approvals and custody must be reconciled before any change of dependency. Refer to [tokenomics release gates S01–S12](tokenomics-release-audit.md).

## Referral and leaderboard

Source: [referral](../../../contracts/gno/modules/progression/referral.gno), [referral rewards](../../../contracts/gno/modules/progression/referral-rewards.gno), [ranking](../../../contracts/gno/modules/progression/ranking.gno).

| ID | Required property / rejection | Evidence |
| --- | --- | --- |
| RF01 | Referrer exists with lower ordinal; immutable parent; no cycles or self-referral via registration. | SRC; R historical index evidence |
| RF02 | Qualification needs invitee evidence, fresh risk review, valid referrer and unrewarded registration; transition at most once. | SRC; full current public acceptance OPEN |
| RF03 | Qualification credits one non-spendable point, updates rank and counters; no Coin/GROW issuance. | SRC |
| RF04 | Milestone cosmetic requires threshold, eligible starter and unclaimed slot; no productive capacity. | SRC |
| RK01 | One active key per owner/category/period; correct subtree size/height and deterministic ties. | SRC; R historical ranking benchmark |
| RK02 | Lifetime and weekly boards distinct; top rows are bounded; wealth and operating cash are defined metrics, not monetary profit. | SRC; [storage](storage.md#order-statistic-ranking) |

Registration count is not qualification count. A source compile-time true flag is not evidence of an active public frontend or reviewed risk authority.

## Verification checklist and known gaps

| Review item | Required evidence before production-value release |
| --- | --- |
| Complete exported mutation coverage | Enumerate assembled ABI; link each write to actor, precondition, invariant and rejection test |
| Source identity | Exact digest, chain, realm, dependency and verified activation; P observed inert |
| Supply/custody | Independent reconciliation of actual state, including outstanding old entitlements |
| Token candidate | Signed presale/refund, vesting, reserve, airdrop and governance/custody review |
| NFT checkout | Signed v2 pack delivery/rollback, lamp transfer/placement and client acceptance |
| Long-term growth | Actual persisted-state and compaction measurements, not synthetic index extrapolation |
| Wallet/client | Physical wallet approval, scope, revocation and uncertain receipt handling |
| Economic fairness | Real activity, role demand, costs and Sybil review; analytical parity is not a guarantee |

### How to maintain this matrix

For every change to a public mutation, update its function contract and impacted invariant IDs. Record test name, exact commit, toolchain, assembled manifest, expected success/rejection, before/after state and receipt when relevant. Include failed and cancelled cases. Test both balances and allowance for rejected payment; for rejected escrow inspect reservation and order index; for duplicate claim inspect entitlement, supply and payout counters. Keep UNIT, SIGNED and MODEL claims separate. Do not mark a property universally verified because a selected fixture passed.

The eight named U tests are in [unified-realm_test.gno](../../../tools/tests/contracts/gno/unified-realm_test.gno): TestUnifiedRealmBaseline, TestUnifiedDailyNPCRequest, TestUnifiedProductiveTrait, TestUnifiedEstateTrait, TestUnifiedStakePolicy, TestUnifiedFairAllocation, TestUnifiedDeferredLedger and TestUnifiedLampPolicy. Signed and analytical results are linked at the top. U also reports 15,900 fair allocation checks, 5,850 wallet cross-checks, 2,808 price cases, 4,212 Chef capacity cases and 1,364,688 repair sensitivity cases. These are MODEL results, not counts of signed transactions or unique players. Do not add the counts as independent coverage without checking overlap.

Related: [system architecture](architecture.md), [security model](security.md), [API reference](contract-api.md), [release status](current-status.md), [performance evidence](performance.md).
