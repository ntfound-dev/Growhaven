# Growhaven smart contracts

Unified release V0.1.6 · 14 December 2026 · Onyx testnet candidate

This is the entry point for reviewing the new contract, its economic rules and the evidence supporting it. The production client remains V0.1.3. V0.1.6 passed local signed execution and Onyx simulation; its package was observed inert on December 14. It is not an active production route or authorized mainnet release. Earlier V0.1.5.5 evidence below is historical. See [current status](current-status.md).

[Player guide](../../player-guide.md) · [Full economic analysis](economy.md) · [Contract API](contract-api.md) · [Tokenomics](../../tokenomics.md)

## Architecture and authority

```mermaid
flowchart TD
  Player[Player / Adena] --> World[Unified game realm]
  World --> Identity[Identity and starter]
  World --> Work[Production and needs]
  World --> Assets[NFT ownership and traits]
  World --> Trade[Market, services and escrow]
  World --> Reward[Daily reward and staking]
  World --> Coin[Internal Coin ledger]
  Trade --> Grow[Existing GROW GRC20]
  Reward --> Grow
```

The World and Marketplace are modules of one deployable Gno realm, not independent contracts per profession. GROW remains an external dependency with its existing identity. GNOT pays network transaction fees.

| Component | Source / address |
| --- | --- |
| Candidate World and Marketplace | `gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/growhaven_v0_1_6` |
| Existing GROW token | `gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/grow` |
| Current production World | `gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/growhaven_v0_1_3` |
| Canonical game source | [world](../../../contracts/gno/world/) |
| Character, starter, progression and cosmetics | [modules](../../../contracts/gno/modules/) |
| NPC economy | [npc.gno](../../../contracts/gno/modules/economy/npc.gno) |
| GROW settlement source | [settlement](../../../contracts/gno/settlement/) |
| Unified-only reward, staking and traits | [unified](../../../contracts/gno/unified/) |
| Release assembly | [prepare-unified-economy-release.py](../../../tools/release/prepare/prepare-unified-economy-release.py) |

Assembly reuses the audited base, applies feature modules and merges settlement into the game package. Former cross-realm mutation callbacks become private settleGrow helpers. The manifest contains source commit, chain, exact SHA-256 source digests and broadcast_authorized=false. Historical builders remain for reproducibility, not production routing.

The ledger is authoritative for ownership, inventory, capacity, timers, eligibility, payment and rewards. The frontend controls scenery, movement and presentation. It cannot mint an asset or treat an unconfirmed receipt as successful gameplay.

## Player lifecycle

Create a character, choose one permanent primary profession and claim its free starter once. StartProfession is the atomic candidate path. Base onboarding gives a reference 20 Coin; the separate one-time profession claim grants property, tools and initial inputs. Farmer starts with one active plot; Rancher has one hen and one cow; Chef and Craftsman have three working slots each. One property NFT is not synonymous with the number of working slots. Consult StarterPackTerms and StarterPackState for exact grants. Profession change and second businesses are disabled. Other estates remain visitable.

The candidate has fifteen GROW packs (three cosmetic and twelve productive), separate from the free starter. Read the catalog for actual terms. Purchase is manually authorized; wardrobe, character identity and non-transferable starter rights must not be confused with transferable paid expansions.

### Exact free starter contents

The following lists the additional profession starter entitlement, not the entire base farm inventory. Base onboarding issues the initial Coin once; claiming a profession starter does not independently issue another 20 Coin. Starter tools begin with ten charges, capped at each tool's maximum.

| Role | Property / animals | Tools | Consumables |
| --- | --- | --- | --- |
| Farmer | starterLand | Hoe, watering can, sickle | 6 wheat seeds, 3 corn seeds, 3 tomato seeds, 3 fertilizer |
| Rancher | starterRanch, hen, cow | Milk bucket, egg basket | 4 poultry feed, 4 cattle feed, 8 water, 2 animal medicine |
| Chef | starterCafe | Chef knife, cooking pot, oven | 6 wheat, 4 eggs, 4 milk, 4 vegetables, 4 water |
| Craftsman | starterWorkshop | Hammer, saw, anvil | 8 wood, 4 stone, 4 iron ore, 2 cloth, 2 parts |

Source: [starter.gno](../../../contracts/gno/modules/starter/starter.gno), with onboarding and capacity guards applied by the release builders.

### Optional GROW packs

All four professions share the same tier prices, but receive different assets and materials. This does not establish equal returns.

| Pack | GROW price | Main NFT contents |
| --- | ---: | --- |
| Village Style | 5 | 3 cosmetics |
| Adventurer | 15 | 6 cosmetics |
| Founder | 30 | 9 cosmetics including Founder Badge |
| Farmer Basic / Plus / Pro | 15 / 35 / 60 | 2 / 3 / 5 land rights; Plus adds 1 fence, Pro adds 2 |
| Rancher Basic / Plus / Pro | 15 / 35 / 60 | Basic cow and hen; Plus adds barn and coop expansions; Pro also adds apiary land, hive and colony |
| Chef Basic / Plus / Pro | 15 / 35 / 60 | 1 / 2 / 3 kitchen expansions; blender, and coffee machine on Plus/Pro |
| Craftsman Basic / Plus / Pro | 15 / 35 / 60 | 1 / 2 / 3 workshop expansions |

V016 assembles catalog version 2, adding one lamp NFT to every productive pack. The base catalog linked below is version 1; the builder applies the version and lamp additions. The lamp policy gate remains false, so candidate paid checkout is closed. Productive packs also include role-specific consumables. The complete item quantities are in [grow-pack-catalog.gno](../../../contracts/gno/modules/onboarding/grow-pack-catalog.gno). BuyGrowPack checks the catalog version, exact price, role, ownership capacity, prior purchase eligibility and allowance. A catalog entry does not guarantee checkout eligibility or production availability. No live purchase is authorized by this guide. See [lamp and checkout reference](contract-api.md#lamp-nft-v016-candidate).

## Production and needs

| Profession | Production cycle | Principal outputs | Dependencies |
| --- | --- | --- | --- |
| Farmer | Plant, water, maintain, harvest | Crops, fiber, feed crops, flowers | Seed, fertilizer, tools, Chef food |
| Rancher | Feed, water, maintain, collect | Eggs, milk, honey, wax, manure | Feed crops, medicine, tools, meals |
| Chef | Acquire ingredients, start recipe, collect, serve or sell | Meals and drinks | Farmer and Rancher goods, equipment |
| Craftsman | Gather or buy materials, process, craft, repair | Parts, equipment, furniture, fencing | Fiber, minerals, wood, food |

A write checks role, ownership, available input and slot, then consumes material and establishes an authoritative ready time. Collection checks the time, output capacity and job state. Batch calls are bounded by their mask and validation. Work reduces energy by 3, satiety by 1, hydration by 2 and happiness by 1; low needs can add 10 seconds to work duration. Recovery includes rest and water. Emergency food restores satiety only to 15 (60-second cooldown), below the normal working threshold of 20. Prepared food supplies ordinary satiety recovery. Needs and durability matter even for Chef and Craftsman. Read current recipe terms for each item rather than assuming all recipes have the same time or yield.

## Coin and GROW flows

Coin is an integer internal currency with no fixed global supply cap. GROW uses six decimals and has an independent 100 million initial issuance target; the separate nine-pool tokenomics candidate is not activated by this World release.

| Operation | Coin effect | GROW effect |
| --- | --- | --- |
| Starter, eligible NPC sale, quest/seasonal reward | Authorized issuance | None unless separate eligible mechanism |
| NPC purchase, paid upgrade, conversion | Recorded spending/sink | Conversion transfers existing funded tokens |
| Player trade, service and barter | Transfer or escrow; no issuance | Exact payment or escrow if GROW priced |
| Stake or withdraw GROW | No direct Coin mint at deposit/withdrawal | Principal moves to/from tracked custody |

Circulating Coin = issued − spent. Player-locked Coin remains outstanding. The assembler checks issuance and spending sites; staking adds a bounded reward issuance site. Direct accounting review is still required. GROW custody separates conversion pool, order liability and staked principal. Actual realm balance must cover their sum; unsolicited surplus is not an administrator withdrawal entitlement.

NPC fallback is bounded by UTC day (08:00 WITA). General buys: 12 units; Farmer has four extra paid fertilizer units. Commodity sells: 28 units for Farmer, 12 for other roles. Shared gross NPC revenue: 240 Coin per wallet, including NPC Café receipts. Café also has 60 Coin, six services and 120-second cooldown per owner; world ceiling max(240, farm count × 60). These are limits, not guaranteed revenue. P2P does not consume NPC quotas.

Selected prices (Coin per unit):

| Item | NPC sells to player | NPC buys from player |
| --- | ---: | ---: |
| Wheat | 7 | 6 |
| Corn | 8 | 7 |
| Vegetables | 7 | 6 |
| Eggs | 15 | 13 |
| Milk | 18 | 16 |
| Fertilizer | 5 | 3 |
| Bread | — | 30 |
| Breakfast | — | 52 |
| Soup | — | 40 |
| Parts / fence | — | 10 |
| Furniture | — | 22 |

The full schedule, crop yields, feed economics and Café constraints are in [economy.md](economy.md). Player prices are voluntary, subject to contract bounds. Some materials have no NPC quote; lack of a quote does not mean free stock.

## Marketplace and payment security

Coin orders reserve goods capacity and lock buyer Coin until delivery or refund; barter exchanges real stock. GROW commodity listings are non-reserving offers: stock may change before purchase. GROW custom orders reserve warehouse space and escrow payment. A workshop order restricts seller eligibility to Craftsman. NFT listings carry a snapshot of ownership/condition; facility transfers require compatible idle primary businesses. Café sales and repair offers have versioned terms; repair consumes a part and restores up to ten charges subject to the tool maximum.

Payable GROW calls require exact allowance and sufficient balance. The player approves the actual unified realm actor and then authorizes the purchase. If a subsequent stock, ownership, capacity or repair check panics, the same transaction rolls back payment and allowance changes. Closed orders/listings and stale quotes are rejected. A café purchase of another available meal is a legitimate separate purchase, not automatically a replay violation.

V0.1.6 funded conversion policy: no monthly wallet/world quotas or artificial transaction/pool caps. Candidate ratio remains 1,000 Coin to 0.1 GROW (one Coin minimum). Actual Coin balance, completed profession starter, available funded GROW and accounting safety govern settlement. The quote epoch is only a freshness guard. Public conversion remains disabled pending token, rate and funding review. No guaranteed redemption, reverse conversion, mint or automatic funding. Conversion is excluded from eligible recycling spend.

## NFTs and productive traits

Character identity, starter property, cosmetics, productive livestock, tools, property expansions and vehicle assets have different eligibility and transfer rules. Read the relevant ownership/portfolio query rather than trusting rendered artwork.

| NFT type | Candidate grade effect |
| --- | --- |
| Paid Farmer land, Chef kitchen, Craftsman workshop | Reduce the owned expansion slot timer by 1–3 seconds; floor 10 seconds where applicable |
| Non-starter hen, cow, bee colony | Restore 1–3 energy on successful collection |
| Crafted specialist tool | Restore 1–3 energy per valid equipped charge |

Grade is deterministic from token ID (1 + (ID − 1) modulo 3), not a randomized rarity draw. Starter titles and animals have no added grade effect. Tools must be equipped, unlisted and have remaining charges; listed expansion properties are excluded. Traits persist with the token where transfer is allowed. A trait does not increase NFT yield, mint Coin or raise NPC quotas. The base tool and livestock mechanics still apply. Grade does not establish a monetary return.

## Rankings, referral and character identity

GH_CHAR represents the non-transferable character identity; wardrobe items and the non-transferable Founder Badge are separate from productive assets. Read the [character NFT](../../../contracts/gno/modules/onboarding/character-nft.gno) and [cosmetic](../../../contracts/gno/modules/onboarding/cosmetics.gno) source for token-specific transfer/equip rules.

The nine ranking categories are Farmer, Rancher, Community, Chef, Craftsman, Wealth, Weekly Earnings, Weekly Referral and All-time Referral. Wealth and All-time Referral are lifetime boards; the others use weekly epochs. RankedLeaderboard, RankedPlayer, RankedWeekHistory and RankedWins expose bounded ranking views. Wealth is a Coin balance metric and earnings scores are not proof of accounting profit. See [ranking.gno](../../../contracts/gno/modules/progression/ranking.gno).

Referral codes use GH- followed by a character ID. Optional referrer selection is made at registration, not retroactively. Registered/Pending/Qualified/Rewarded/Invalid represent registration and qualification stages; invited count is not qualified count. Qualification requires a completed starter, at least one completed primary production activity, two recorded trade peers, an eligible referrer and fresh approved risk review. The reviewed reward is one non-spendable referral point, not Coin or GROW; achievement at five valid referrals, banner at ten and crest at twenty-five. These cosmetics provide no production bonus. Public qualification also depends on configured review authority and release gates; frontend referral activation is not established. See [referral](../../../contracts/gno/modules/progression/referral.gno), [rewards](../../../contracts/gno/modules/progression/referral-rewards.gno) and [review](../../../contracts/gno/modules/progression/identity-review.gno).

## Daily cooperation and staking

DailyNPCRequest selects one role-specific good: Farmer wheat/corn/vegetables; Rancher eggs/milk; Chef bread/breakfast/soup; Craftsman parts/fence/furniture. The NPC request requires production evidence, eligible cross-profession trade evidence, at least two work completions, inventory and NPC capacity. Coin trade and eligible paid cross-profession repair (Coin or GROW) are covered. Not every trade type qualifies. The normal work-only daily quest is an alternative sharing the same daily claim; completing one prevents completing the other for a second reward. The NPC sale pays its normal Coin value immediately. The normal reward is registered for later redemption, not immediately minted.

Normal reward: up to 3 Coin per eligible participant, subject to daily budget. Base normal daily budget 100 Coin, plus eligible recycled spend at 24%, with 2.9 million daily ceiling. At day close the allocator freezes participation, reserves available funding and divides budget by participant count (difference at most one Coin); the rotating remainder starts at day modulo count. Participation uses an order-statistic AVL tree; no first-login payout race for normal rewards. A changing cohort or multiple accounts can still affect allocation. Redemption is available after the UTC day ends, not automatically credited. Claimed rights cannot be redeemed again. After at least 30 days a fully claimed day can be compacted into a global tombstone. Unclaimed rights have no expiry. Actual VM storage reclamation and the long-term growth of unclaimed state remain open questions.

Staking candidate: 10–10,000 GROW, one position, seven-day lock, 24-hour warmup. An eligible completed daily quest gives three energy and potentially one extra Coin, subject to the separate 1% recycling pool, 100,000 daily bonus ceiling and balance headroom. The current staking source registers a deferred daily entitlement and allocates its separate budget after the earning day closes using the shared rank allocator; redemption is not first-come. No APY, compounding or promised return. Unstake checks expected principal and unlock time. Normal and staking recycling total 25%; neither is permitted to spend the other's allocation.

## Economic analysis and decisions

The maintained one-hour reference baskets exclude starter gifts and use defined recurring input/care costs. Craftsman additionally accounts for 24 Coin wood opportunity cost. These are measured local reference baskets, not typical income for all players.

| Role | Gross NPC revenue | Input and care cost | Adjusted net Coin |
| --- | ---: | ---: | ---: |
| Farmer | 168 | 80 | 88 |
| Rancher | 174 | 78 | 96 |
| Chef | 180 | 90 | 90 |
| Craftsman | 120 | 12 + 24 opportunity cost | 84 |

Later model sweeps add meal demand, P2P ingredient trade, service demand, recycled rewards and unequal populations. The latest target is (highest net − lowest net) / highest net ≤ 5%, not the older median-deviation target. Selected best-case scenarios from the 1,364,688-case repair sensitivity model:

| Chef population | Farmer | Rancher | Chef | Craftsman | Max spread |
| --- | ---: | ---: | ---: | ---: | ---: |
| 25% | 64.35 | 64.35 | 64.35 | 64.35 | 0% |
| 10% | 67.97 | 68.30 | 68.30 | 68.30 | 0.49% |
| 5% | 73.09 | 73.69 | 74.09 | 73.77 | 1.35% |

The corresponding populations F/R/C/M are 25/25/25/25, 60/20/10/10 and 40/30/5/25. The respective wheat-pair/bread/repair prices are 13/29/20, 13/24/12 and 14/21/24 Coin, with 2/3/1, 1/6/6 and 1/2/6 repairs per ten Farmer/Rancher/Chef wallets. These are scenario inputs, not NPC quotes or recommended mandatory market prices. This is a best-fit simulated result, not observed live earnings. Repair demand is hypothetical, the meal basket simplified, and market liquidity assumed. The contracts do not enforce these prices or profits.

NFT marginal investment sensitivity tested 3,456 cases. Example: 72 Coin available per player; two additional sold batches, grade 2 and illustrative 3 Coin care per batch:

| Role | Investment | Extra contribution | Sold batches to recover cost |
| --- | ---: | ---: | ---: |
| Farmer | 60 | 12 | 10 |
| Rancher | 72 | 34 | 5 |
| Chef | 50 | 16 | 7 |
| Craftsman | 50 | 14 | 8 |

Here the incremental spread is 64.71%. Rancher assumes a paid capacity expansion plus a hen, with existing slots occupied. No additional buyer means no additional cash payback. NFT capacity and grade are separate benefits; grade alone produces no incremental sales if demand is already met. Comparable real returns are **not established**. Do not promote best-case parity as a guarantee, adjust prices merely to fit the model, or deploy speculative new payouts. See [economy analysis sections 14.47–14.58](economy.md) and [test scripts](../../../tools/tests/contracts/gno/).

## Candidate API additions

See [detailed function reference](contract-api.md#detailed-function-reference) for parameters, permissions, state changes and failure conditions.

Gno provides cur realm at runtime; it is not an argument supplied by the player. All calls must use the actual realm and exact ABI. Return formats are versioned; int64 values should remain decimal strings or BigInt in JS.

| Function (runtime cur omitted) | Access / result |
| --- | --- |
| DailyNPCRequest(owner) | Read: v1, day, item, quantity, sale Coin, max reward, produced, traded, ready, claimed |
| CompleteDailyNPCRequest(expectedDay, item) | Write: validate and sell requested good, register daily reward |
| DailyRewardState(owner, day) | Read: v1, day, missing/pending/closable/ready/paid/settled, amount |
| ClaimDailyReward(day) | Write: redeem closed-day allocation |
| CompactDailyRewardDay(day) | Write: authenticated compaction of fully claimed old day |
| DailyRewardAccounting() | Read: latest day, recycled reservation, outstanding, paid |
| DailyRewardRecycleState() | Read: normal/stake recycled amounts and available shares |
| StakeGROW(amount) | Write: exact GROW allowance, deposit principal |
| UnstakeGROW(expectedAmount, expectedUnlock) | Write: release mature principal |
| ClaimStakeDailyReward(day), CompactStakeDailyRewardDay(day) | Write: redeem or compact the separate staking reward book under its eligibility and accounting rules |
| StakeDailyRewardState(owner, day), StakeDailyRewardAccounting() | Read: deferred staking reward state and accounting |
| GrowStakeTerms(), GrowStakeState(owner), GrowStakeCoinPolicy() | Read: terms, position and bonus budget |
| GrowStakeCustody() | Read: conversion, orders, staked, actual balance, surplus |
| ProductiveEstateTrait(id), ProductiveLivestockTrait(id), ProductiveToolTrait(id) | Read: grade/effect and applicable state |
| NPCDailyCoinBudget(owner), NPCFertilizerQuota(owner), FoodRecoveryTerms() | Read: fallback terms |
| FarmerEconomyQuote(item), RancherEconomyQuote(kind, feed), CraftsmanEconomyQuote(item), CafeEconomyQuote(item) | Read: reference economics; exact signatures in npc.gno |
| GrowTradeCashFlow(owner) | Read: gross settled GROW flows by category, not profit |

For the shared character, production, NFT and market API see [contract-api.md](contract-api.md), then verify the generated candidate. A compacted settled day is not individual proof that an arbitrary address participated or received a reward.

## Build and verification

Current V016 evidence: [signed execution](https://github.com/ntfound-dev/Growhaven/actions/runs/49255103053), [Onyx simulation](https://github.com/ntfound-dev/Growhaven/actions/runs/49258307142), [public preflight and inventory](https://github.com/ntfound-dev/Growhaven/actions/runs/49248046874). The last preflight rejected the inert namespace. These do not replace review of the final source and actual activation.

From the repository root:

```sh
work="$(mktemp -d)"
python3 tools/release/prepare/prepare-unified-economy-release.py "$work/candidate"
cat "$work/candidate/manifest.json"
```

Use the pinned Gno v1.8.1-rc.1 toolchain and [Unified realm workflow](../../../.github/workflows/unified-realm.yml). The disposable signed harness has test-only capital, wear and clock fixtures; none belong in deployed source. The read-only [Unified preflight](../../../.github/workflows/unified-preflight.yml) verifies the bundle and public metadata and independently inventories old production liabilities. It does not sign or deploy.

| Evidence | Result |
| --- | --- |
| [49094582089](https://github.com/ntfound-dev/Growhaven/actions/runs/49094582089) | Local four-role trade and paired NFT timers passed |
| [49095158608](https://github.com/ntfound-dev/Growhaven/actions/runs/49095158608) | Earlier read-only single-realm preflight passed |
| [49096144227](https://github.com/ntfound-dev/Growhaven/actions/runs/49096144227) | Signed GROW goods, Café, order escrow, rollback and conversion passed |
| [49098359867](https://github.com/ntfound-dev/Growhaven/actions/runs/49098359867) | Historical V0155 unified SC test passed: NFT property payment, GROW repair, staking and deferred reward tests |
| [49100768087](https://github.com/ntfound-dev/Growhaven/actions/runs/49100768087) | Frontend CI passed for staged unified reader |
| [49100768039](https://github.com/ntfound-dev/Growhaven/actions/runs/49100768039), [49100768053](https://github.com/ntfound-dev/Growhaven/actions/runs/49100768053) | API and backend passed |
| [49100768067](https://github.com/ntfound-dev/Growhaven/actions/runs/49100768067) | Historical December 13 public preflight and migration inventory failed on RPC timeout; superseded by the dated V016 evidence above |

Earlier 1k–1M ranking benchmarks and analytical economy stress checks are not one million concurrent players, nor proof of gas/storage costs for every unified operation. Browser runs for the staged reader were still in progress at review. No external independent security audit is claimed.

For detailed per-module properties and named rejection evidence, see [Module invariants and verification](invariants.md). This separates source review, unit checks, signed execution and analytical models.

## Remaining release gates

1. Obtain fresh public preflight, exact source and namespace evidence, migration inventory and GROW dependency verification.
2. Approve migration or fresh-start policy (see [migration and compatibility](migration.md)). Old immutable character, Coin, NFT, escrow and reward rights remain in their original realms unless a separately authorized reconciled import is implemented. GROW token balances are separate and unchanged by the game-realm cutover.
3. Obtain candidate-specific gas/deposit simulation and explicit deployment approval. Do not broadcast using this document or historical approvals.
4. Verify the actual published bytes, receipt and realm actor. Connect frontend routes, queries, wallet allowlists, auto-sign scopes and pending reward UI only with a trusted release proof. The staged reader alone does not implement playable candidate screens.
5. Validate testnet demand, repair frequency, equal-capital workload and NFT effects; review Sybil exposure, deferred staking allocation and reward storage. A 5% modeled optimum is not a mainnet release certificate.

The candidate remains development-incomplete. No broadcast, reset, state migration or mainnet activation is authorized.
