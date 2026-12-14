# GROW tokenomics

DXJ Labs · Growhaven · Economic design · 12 December 2026

Growhaven is a farming, ranching, business and life simulation on Gno.land. Its economy is built around four professions that produce goods and services for one another: Farmer, Rancher, Chef and Craftsman.

The goal is to create lasting demand for GROW through useful gameplay, keep the purchasing power of Coin sustainable, and fund continued development through genuine economic activity. Core gameplay remains accessible without buying GROW.

> **Release status:** This document describes the approved economic design for the next release. Existing contract source and Onyx testnet features are not evidence of mainnet activation. A separate unsigned nine-pool candidate has been assembled and its dedicated local invariant tests passed ([run 49044202450](https://github.com/ntfound-dev/Growhaven/actions/runs/49044202450)). Public runtime verification and World/Market integration remain pending. Direct airdrop grants and claims, round-specific investor grants and vesting, and adaptive season caps are implemented in the unsigned token candidate with local unit-test evidence; policy approval, signed acceptance, canonical token reconciliation and public activation remain pending. Buyback and burn execution is not implemented. Gameplay staking is implemented and locally tested in the unsigned unified World candidate, but is not live; see [staking rules and limits](technical/gno/unified-contract.md#daily-cooperation-and-staking). This is not a token sale announcement.

[Play Growhaven](https://growhaven-pi.vercel.app/) · [Game economy](grow-currency.md) · [Detailed Coin policy and benchmarks](technical/gno/economy.md) · [NFTs](nft.md) · [Release status](technical/gno/current-status.md)

<img src="assets/grow-logo.webp" alt="GROW token logo" width="112">

**Token audit:** [GROW source review](technical/gno/grow-audit.md) distinguishes the existing eight-pool token from the unsigned nine-pool candidate. Do not deploy or initialize the new token as an in-place upgrade.

## 1. Two currencies, different purposes

| | GROW | Coin |
| --- | --- | --- |
| Type | GRC20 ecosystem token | Internal game currency |
| Supply | Initial issuance capped at 100 million; permanent burns may reduce it | Changes through game issuance and spending rules |
| Main use | Premium packs, supported NFT purchases, rewards and planned staking | Materials, production, tools, food, maintenance and trade |
| Value | Market-determined if traded | Purchasing power within Growhaven |
| Earnings | Limited eligibility-based distributions | Primary income from productive gameplay |

GNOT is the native network asset used for transaction fees. It is separate from both game currencies.

Coin is not a stablecoin or a guaranteed claim on GROW or real-world money. Conversion is limited by available funding and contract rules. Testnet assets have no established real-world monetary value.

<img src="assets/coin.svg" alt="Coin, the in-game currency" width="96">

## 2. GROW supply and allocation

| Property | Policy |
| --- | --- |
| Name / symbol | Growhaven / GROW |
| Standard | GRC20 |
| Network | Gno.land |
| Decimals | 6 |
| Initial issuance ceiling | 100,000,000 GROW |
| Additional issuance | No additional minting under the target policy |

The following is the approved allocation for the next token release. It replaces the earlier allocation design; it does not change the balances of an existing immutable realm.

| Allocation | Share | GROW |
| --- | ---: | ---: |
| Player Rewards | 40% | 40,000,000 |
| Public Presale | 10% | 10,000,000 |
| Founder & Developer | 10% | 10,000,000 |
| Liquidity | 10% | 10,000,000 |
| Private Investor | 10% | 10,000,000 |
| Marketing | 5% | 5,000,000 |
| Treasury | 5% | 5,000,000 |
| Partnership | 5% | 5,000,000 |
| Airdrop | 5% | 5,000,000 |
| **Total** | **100%** | **100,000,000** |

![GROW Tokenomics Distribution — 100 million GROW across nine allocations](assets/tokenomics.webp)

Relative to the previous design, five million GROW move from public presale to airdrop and five million from marketing to private investors. All other allocation sizes are unchanged. Staking does not require another GROW allocation because its planned reward is a gameplay benefit in Coin.

### Distribution and vesting

TGE refers to the scheduled distribution launch. Cliff means a waiting period before linear vesting begins; any TGE release is separate. The historical implementation uses 30-day months.

| Allocation | TGE release | Cliff | Remaining distribution |
| --- | ---: | --- | --- |
| Player Rewards | 0% | None | Adaptive seasonal budgets |
| Public Presale | 10% | 3 months | 12 months linear |
| Founder & Developer | 0% | 12 months | 36 months linear |
| Liquidity | 0% | First full month | 24 monthly tranches |
| Private Investor | 0% | 12 months | 36 months linear, from the agreed round-specific schedule |
| Marketing | 5% | None | 36 months linear |
| Treasury | 0% | First full month | 36 monthly tranches |
| Partnership | 0% | 6 months | 24 months linear |
| Airdrop | No automatic mass unlock | Campaign-specific | Staged claims |

Liquidity and treasury schedules also depend on accepted custody. Existing valid entitlements must be respected in any transition. Unassigned or unsold tokens remain locked; a distribution ceiling is not an obligation to release it.

## 3. What each allocation does

### Player Rewards — 40%

Rewards verified participation, seasonal achievements, competitions and meaningful contributions to the game economy. The earlier contract divides 40 million GROW across 60 seasons of 30 days, with a maximum budget of approximately 666,667 GROW per season. The next design introduces adaptive emission: actual distribution should reflect eligible activity, economic health and sustainable budgets rather than automatically exhaust the reserve.

For example, a season allocating 100,000 GROW to 10,000 equally eligible players would average 10 GROW per player. This is an illustration, not an entitlement. Eligibility, individual limits and anti-abuse controls apply. Undistributed tokens stay locked. The policy for extending the reward schedule beyond the original 60 seasons requires implementation and review.

### Public Presale — 10%

A separate reserve for public token purchases intended to fund project development. Purchasers receive token entitlements subject to vesting, not company shares or guaranteed returns.

The existing Onyx-only contract design accepts native GNOT into a vault, supports cancellation refunds, and requires a two-of-three decision council. Successful proceeds can move to a predetermined, independently accepted treasury recipient no earlier than seven days after TGE. These are source-level controls, not confirmation that a sale has been configured or opened.

The planning baseline for eligible net presale proceeds is:

| Purpose | Share |
| --- | ---: |
| Game development | 40% |
| Initial liquidity and paired assets | 30% |
| Security and audit | 10% |
| Marketing | 10% |
| Operating reserve | 10% |

Actual budgets depend on available funds, obligations and applicable law. No sale price, date or participation terms are announced here. Presale proceeds are not a recurring buyback budget.

### Founder & Developer — 10%

Long-term compensation for building and maintaining Growhaven, subject to the disclosed vesting schedule. The founder's economic interest is aligned with the long-term utility of GROW rather than direct distributions of platform surplus. Project assets, custody funds and the founder's own assets remain separate.

Reasonable compensation for actual development work may be paid from approved operating budgets where funding terms permit. This is distinct from token appreciation or profit distribution. Token holdings may lose value and are not equivalent to cash.

### Liquidity — 10%

A reserve intended to support orderly trading when a suitable market is available. Creating a two-asset liquidity pool requires both GROW and a paired asset; the token reserve alone is not enough.

Liquidity deployment requires a reviewed venue, transparent custody, withdrawal controls and monitoring of slippage, concentration and impermanent loss. It does not guarantee a price floor or market depth.

### Private Investor — 10%

A separate token reserve for strategic funding, with individual entitlements and long-term vesting. Token investment does not automatically grant equity, voting rights in DXJ Labs or dividends.

| Planning round | Purpose | GROW |
| --- | --- | ---: |
| Pre-Seed | Prototype, testnet and initial review | 1,000,000 |
| Seed | Launch, team and product validation | 2,000,000 |
| Strategic Round A | Product and market growth | 3,000,000 |
| Strategic Round B | Scale and integrations | 2,500,000 |
| Future rounds | Strategic reserve | 1,500,000 |
| **Total** | | **10,000,000** |

These are planning envelopes, not announced offerings. Rounds are based on milestones and capital needs, not a guaranteed calendar or rising token price. The existing grant mechanism is limited to pre-TGE registrations; supporting later rounds requires new round-specific vesting and security checks.

Investor proceeds are project financing. The planning baseline allocates 40% to product development, 25% to team compensation, 10% each to infrastructure, security and business expansion, and 5% to legal and administration. Actual spending follows agreements, approved budgets and reporting.

Equity funding, if pursued, is a separate legal process. Startup rounds such as Series A and Series B do not imply a particular GROW allocation or company valuation.

### Marketing — 5%

Supports creator partnerships, community campaigns, ambassadors and measurable player acquisition. Campaigns should be evaluated by genuine participation and retention rather than impressions or token distribution alone. Marketing and referral airdrop budgets are accounted for separately.

### Treasury — 5%

A long-term project reserve for operational needs, security, infrastructure and future development. Token reserves are distinct from cash raised through presale or investors. Releases follow custody and vesting controls; reserves are not an unrestricted founder withdrawal.

### Partnership — 5%

Supports strategic integrations and collaboration with wallets, infrastructure providers, other studios and ecosystem partners. Grants should correspond to documented deliverables and verified milestones. A partnership allocation is not evidence that a particular partner has committed to Growhaven.

### Airdrop — 5%

A staged distribution intended to recognise early participation and genuine contributions.

| Category | GROW |
| --- | ---: |
| Early players | 2,000,000 |
| Testnet participants | 1,000,000 |
| Community contributors | 750,000 |
| Qualified referral campaigns | 750,000 |
| Future campaigns | 500,000 |
| **Total** | **5,000,000** |

Campaigns require defined eligibility, budgets, claim periods, replay protection and anti-Sybil review. Creating multiple wallets does not establish eligibility. No claim date or individual entitlement is announced. Unused reserves remain subject to the published campaign policy.

## 4. Funding and financial accountability

Growhaven distinguishes funding from earned revenue:

| Source | Purpose |
| --- | --- |
| Public presale | Project capital and initial liquidity |
| Private investors | Strategic development capital |
| Equity investment | Separate company financing, if pursued |
| Grants and hackathon awards | Approved development activities under program terms |
| Platform revenue | Earned revenue from supported services and game transactions |
| Founder allocation | Personal or team token entitlements subject to vesting |

Grants may be non-dilutive depending on their terms. They do not require a new token allocation. Grant spending must follow approved milestones and permitted costs; it is not automatically available for buybacks, liquidity or personal profit. No grant, investment or award is claimed as secured by this document.

Project funds should use separate accounting, transparent budgets, reviewed custody, and periodic reconciliation. Player escrow, refunds, staking principal and third-party LP assets remain liabilities or custody assets rather than platform revenue.

## 5. Ecosystem Fund and sustainable demand

The planned Ecosystem Fund connects genuine platform revenue with reinvestment and long-term token utility. Potential revenue sources include premium packs, supported marketplace fees, NFT customization, upgrades and optional events.

Only revenue that belongs to the platform is eligible. Gross marketplace volume, internal Coin, presale proceeds, restricted grants and user deposits are not distributable operating surplus.

| Use of eligible net surplus | Share |
| --- | ---: |
| Buyback and burn | 60% |
| Additional development and operations | 20% |
| Liquidity reserve | 10% |
| Community events and rewards | 10% |
| Direct founder profit distribution | 0% |

Net surplus is calculated after obligations, refunds, applicable taxes, essential operating costs and minimum reserves. If no eligible surplus exists, there is no buyback obligation.

Two distinct mechanisms are planned:

- **Direct burn:** permanently remove eligible GROW received as payment for a platform service.
- **Market buyback and burn:** use eligible surplus held in a suitable paired asset to buy GROW through a reviewed market and permanently burn it.

The latter is inspired by the revenue-linked value accrual model used by Hyperliquid ([fee documentation](https://hyperliquid.gitbook.io/hyperliquid-docs/trading/fees)), not a claim that Growhaven has equivalent revenue or trading infrastructure.

Both mechanisms require reviewed custody, transparent accounting and audited execution. Buybacks need liquidity, price and slippage limits, transaction budgets and safeguards against manipulation. No artificial trading volume, guaranteed price support or reminting of burned tokens is part of this design.

## 6. GROW utility, staking and NFTs

The existing source includes a catalog of three cosmetic packs and twelve profession packs. The current profession catalog has Basic, Plus and Pro tiers at 15, 35 and 60 GROW respectively; checkout depends on release readiness. Free starters are separate. Paid pack purchases require manual Adena approval.

The unsigned V016 World candidate implements gameplay staking with provisional limits: one position of 10–10,000 GROW, a 24-hour warmup and a seven-day lock; eligible daily work can grant three energy and up to one deferred bonus Coin. See [staking custody and productive benefits](technical/gno/staking.md). This is not an active public staking offer. It is not network-consensus staking, a GROW yield product, or guaranteed passive income. The locked principal must remain available for withdrawal according to the agreed lock schedule and must not fund treasury operations.

NFTs have different functions: land and facilities expand capacity, tools improve efficiency, livestock produce goods, and cosmetics express identity. The V016 source includes lamp NFT placement, removal and transfer for all four professions, with one lamp added to each productive pack in candidate catalog version 2. The lamp checkout policy gate is closed; signed delivery and public placement are unverified. See [lamp NFTs](technical/gno/lamps.md). Lamps are optional; basic gameplay must remain accessible at night without a purchase.

The initial simulation candidates are a maximum 15% NFT income bonus, 10% staking bonus and 25% combined bonus. These are test parameters, not activated contract terms. Exact amounts, lock durations, equipment effects and Coin budgets will be published after economic testing. Benefits must stop when assets are no longer eligible or owned.

## 7. Coin economy and price risk

Farmer supplies crops; Rancher supplies animal products; Chef prepares food and drinks; Craftsman supplies tools and processed materials. Each profession creates useful demand for the others.

Coin issuance and permanent spending must be measured separately. Peer-to-peer transfers do not reduce the currency supply. Excess issuance may reduce purchasing power, while excessive sinks can make progression difficult. Profession balance is evaluated using net earnings, effort, cost and risk rather than identical payouts on every action.

The historical Coin-to-GROW conversion source limits approved conversions to 10 GROW per wallet per season, a policy rate of 1,000–100,000 Coin per GROW, and at most 10% of the seasonal reward budget. These are historical source parameters, not a current quote or confirmation of an active conversion pool. Conversion must debit Coin and settle atomically; no unlimited redemption or reverse conversion is promised.

GROW price may rise, fall or reach zero. Rising prices can increase the cost of fixed-GROW packs and staking; falling prices can reduce reward value and funding capacity. Vesting, staged claims, productive utility and revenue-linked burns can help manage economic pressure but cannot guarantee appreciation. Staking and NFT bonuses must not create an unchecked Coin-to-GROW accumulation loop.

## 8. Release and transparency

| Area | Status |
| --- | --- |
| GRC20 fixed-supply source, individual sale vesting and seasonal rewards | Existing source |
| Presale custody and refund controls | Existing Onyx-only source |
| Premium and profession pack catalog | Existing source; checkout subject to verification |
| Nine-pool allocation and revised investor vesting | Approved design, pending release |
| Direct airdrop, investor rounds and adaptive emission | Unsigned token candidate source and local unit tests; no public activation; proof-mode airdrops and final adaptive formula not implemented |
| Staking and lamp NFTs | Unsigned V016 source; historical staking tests passed; lamp delivery and public activation unverified |
| NFT and staking percentage bonuses | Provisional simulation parameters; not approved for activation |
| Ecosystem Fund and funding accounting | Internal journal replay implemented; no verified revenue, durable private accounting or treasury execution |
| Mainnet sales, market integration and buybacks | Not announced or enabled by this document |

Before activation, contract changes require supply and vault reconciliation, access-control and replay tests, signed wallet integration, economic stress tests, and verification of the exact deployed realm and dependencies. Immutable contract transitions must avoid creating two competing canonical GROW supplies. Internal security review is not independent audit certification.

The intended public reporting includes token allocations, vested and circulating balances, burns, reward distributions, project-controlled liquidity and eligible fund inflows and outflows. Actual figures will be based on verified data, not illustrative estimates.

### Source references

- [GROW token source](../contracts/gno/grow/token.gno)
- [Seasonal rewards](../contracts/gno/grow/rewards.gno) and [reward proofs](../contracts/gno/grow/reward-proof.gno)
- [Historical conversion](../contracts/gno/grow/conversion.gno)
- [GROW pack catalog](../contracts/gno/modules/onboarding/grow-pack-catalog.gno)
- [Contract overview](../contracts/gno/README.md)
- [Release status](technical/gno/current-status.md)
- [Tokenomics release audit](technical/gno/tokenomics-release-audit.md)
- [Adaptive emissions](technical/gno/adaptive-emission.md)
- [Funding accounting](technical/gno/funding.md) and [Ecosystem Fund](technical/gno/ecosystem-fund.md)

This document describes an economic and gameplay design. It is not investment advice, a promise of profit, or an invitation to purchase tokens. Actual offerings, if any, require separate terms and applicable legal review.
