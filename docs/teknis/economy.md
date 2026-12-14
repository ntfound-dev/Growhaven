# Economy policy and verification

Current reference, December 15, 2026. The configured public game is Gno Onyx V013. V016 is the unified source candidate, last observed inert on December 14; no public activation is established. Stellar is a separate [integration proposal](stellar.md), not a shared ledger. The historical V0155 economic baseline, all 58 numbered development experiments, benchmark assumptions and CI records are preserved in [economy development archive](legacy/economy-v0155-development.md). Do not use old experiments as current contract terms.

## Economic design

Growhaven connects four permanent primary professions through useful production, materials, food, tools, care and player trade. The candidate keeps one free profession starter per eligible player and prohibits profession switching or second-business mutations. Buying GROW is not a requirement for basic play. Production and ownership must follow contract state. V013 onboarding requires the first wheat harvest and sale; V016 uses the atomic profession/starter path. See [exact starter terms](unified-contract.md#exact-free-starter-contents).

| Currency | Purpose | Boundary |
| --- | --- | --- |
| Coin | Internal game payments and progression | Integer ledger, bounded issuance paths, explicit sinks; no fixed global supply cap |
| GROW | Token and eligible optional settlement | Original GRC20 dependency, six decimals, 100M historical supply; separate nine-pool candidate not approved |
| GNOT | Native Gno transaction fees | Not Coin or GROW |

P2P payments and escrow move existing value rather than creating Coin. System purchases and conversion are sinks according to their actual accounting paths. Outstanding Coin = issued minus spent, including locked balances. Conversion spending is excluded from reward recycling. The V016 assembler checks six issueCoin call sites plus the helper declaration, one canonical issuedCoin counter mutation, and recognized spent/converted counter mutations. This is a source guard, not a full conservation proof. See [invariants](invariants.md#coin-accounting).

## Production and market

| Profession | Role | Economic dependencies |
| --- | --- | --- |
| Farmer | Crops and raw materials | Seeds, care, food, tools |
| Rancher | Livestock, eggs, milk, honey | Feed, water, animal care, equipment |
| Chef | Meals, drinks and Cafe | Farm/ranch ingredients and tools |
| Craftsman | Materials, parts, tools and repair | Raw materials, food and customer demand |

Timers, stock, capacity, tool durability and character needs constrain output. A pending job or unsold item is not cash income. NPC trading is a bounded fallback rather than guaranteed demand. Actual quote, inventory and role eligibility must be rechecked for each action. See [contract API](contract-api.md), [marketplace](marketplace.md) and [NPC policy source](../../contracts/gno/modules/economy/npc.gno).

## V016 candidate policy

| Parameter | Candidate value / meaning |
| --- | --- |
| NPC shared gross sale cap | 240 Coin per wallet per UTC day; not net profit |
| Farmer fertilizer purchase allowance | Separate four units per UTC day |
| Emergency meal | Satiety capped at 15, 60-second cooldown; ordinary food remains meaningful |
| Daily NPC request | Rotating eligible item, production and trade evidence; shared normal daily entitlement |
| Normal reward | Deferred after earning day closes; at most 3 Coin per eligible participant |
| Stake bonus | Separate deferred entitlement, at most 1 Coin per eligible day; energy benefit at eligible completion |
| Recycling | Separate 24% normal and 1% stake shares of eligible spending; no reuse of paid reserves |
| Stake | 10–10,000 GROW; 24-hour warmup, 7-day lock; principal held separately from order/ conversion liabilities |
| Conversion | 1 Coin = 100 micro-GROW; minimum 1 Coin; no arbitrary monthly quotas; public gate closed |
| Paid packs | 15 options; catalog v2 adds one lamp to each of 12 productive packs; checkout gate closed |

The NPC table intentionally does not duplicate every quote or recipe: the canonical policy and release-specific getters define exact amounts, capacities and eligibility. See [unified rules](unified-contract.md), [daily reward and staking API](contract-api.md), [conversion boundaries](coin-conversion.md) and [storage and indexing](storage.md). Historical immediate first-come reward models do not describe current deferred allocation. No public stake, conversion or pack availability is inferred from these source rules.

## Fairness and evidence

Compare net Coin, not gross sales, at similar capital, active effort, progression and risk. The historical analysis moved from a 10% median-deviation target to a stricter 5% highest-to-lowest spread under comparable reference conditions. This is an analytical target, not a demonstrated guarantee of equal real player income. The archived [equal-capital NFT sensitivity](legacy/economy-v0155-development.md#1452-equal-available-capital-nft-investment-sensitivity) contains a modeled case with 64.71% marginal contribution spread, illustrating that similar total income does not establish equal return on optional upgrades.

[Signed unified suite](https://github.com/ntfound-dev/Growhaven/actions/runs/49255103053) passed representative production, settlement, repair, custody, daily entitlement and rollback scenarios. The evidence includes analytical sensitivities that must not be counted as signed transactions or actual players. [Performance evidence](performance.md) separates historical V013 indexing and receipt measurements from V016 simulation. [Migration inventory](migration.md) is not a complete owner-level snapshot. No new tests were executed for this documentation reorganization.

## Financial policy and release boundaries

GROW remains distinct from Coin. The approved business surplus policy allocates eligible realized surplus after costs, obligations and reserves: 60% buyback/burn, 20% additional development and operations, 10% liquidity, 10% community. This is a policy, not automated or executed token accounting. User escrow, gross marketplace volume, restricted funds and token sales are not automatically realized operating profit. See [business model](../business-model.md), [tokenomics](../tokenomics.md) and [tokenomics release audit](tokenomics-release-audit.md).

Real demand, affordability, equal-workload performance, custody, abuse resistance and external security review remain release gates. No mainnet, migration, conversion opening or new canonical token issuance is authorized. Historical development details and exact model assumptions remain available in the [archive](legacy/economy-v0155-development.md).
