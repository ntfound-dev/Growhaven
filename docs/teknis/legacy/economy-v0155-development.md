# Historical economy development — through December 13, 2026

Archived December 15, 2026. This preserves the dated V0155 analysis and experiments, including superseded policies, old CI status and pending tasks. It is not the current V016 specification. Relative documentation links were adjusted for the archive location. [Current economy](../../technical/gno/economy.md) · [Original snapshot](https://github.com/ntfound-dev/Growhaven/blob/69afa97e5cd91526fd7db3668f926ff2dbd536da/docs/teknis/economy.md)

Historical economic baseline: 13 December 2026 (WITA)  
Baseline candidate: unified World and Marketplace V0.1.5.5 (single game realm)

**Release reading note:** This document preserves economic decisions and dated analysis, including superseded proposals and pending test results recorded at the time. The V016 candidate is the current unified source reference; see [unified contract](../../technical/gno/unified-contract.md), [conversion boundaries](../../technical/gno/coin-conversion.md), [invariants](../../technical/gno/invariants.md) and [dated release status](../../technical/gno/current-status.md). V016 uses separate deferred normal/stake reward books and a closed public conversion path; historical immediate or first-come models below do not describe current V016 redemption. The candidate remains unauthorized for public writes and mainnet.

Current overview: [Unified contract and verification](../../technical/gno/unified-contract.md). The initial baseline and numbered historical analysis below retain the original assumptions; the later sections supersede the earlier two-realm and median-deviation targets.  
Source baseline: [0771391](https://github.com/ntfound-dev/Growhaven/commit/077139162deff5335dcdc688e4e7bb2dca120207)

This is the current technical reference for the Coin economy. It records the design decisions, candidate parameters, verification evidence, known limitations and remaining release requirements together. [Contract assembly notes](../../technical/gno/contracts.md) retain the earlier calibration history. [Public economy guide](../../grow-currency.md) and [GROW tokenomics](../../tokenomics.md) explain the player-facing policy and the separate token distribution.

At the baseline checkpoint, the candidate had no verified public activation or broadcast authorization. V016 was later observed inert; that is not activation. A passing disposable local test does not establish live availability, sustained earnings, security completeness or mainnet readiness. Do not use the historical V013 frontend route as evidence that this policy is active.

## 1. Non-negotiable design requirements

Growhaven is a life and business simulation, not four independent yield farms. Each permanent profession supplies things that other players need. NPC trade is a limited fallback, not the intended primary buyer or supplier. The economy should retain players through useful production, trade, care, facilities and social cooperation rather than guaranteed financial returns.

- Four permanent primary professions: Farmer, Rancher, Chef and Craftsman. Secondary business and profession switching remain disabled in the candidate. Players can visit and trade with other professions without acquiring their production rights.
- One free profession starter claim per eligible player. No requirement to buy GROW to begin, recover needs or make basic progress. A Farmer starts with one active land plot, not six.
- Compare sustainable **net Coin**, not gross sales, at comparable capital, business progression, active effort and risk. The original target was at most 10% deviation from the median; the latest analysis uses a highest-to-lowest spread of at most 5% in comparable reference conditions (see sections 14.48 and 14.52). This is not an obligation to equalize neglected, unmaintained or poorly traded businesses.
- Consumable materials, food, care, tools, durability, inventory, travel, production time and demand must matter. Starter gifts, paid pack assets and unsold stock are not recurring cash earnings.
- Preserve a meaningful advantage for mutually beneficial player trade, without requiring live buyers to be available at all times.
- No fixed global Coin supply cap. New issuance is bounded by activity and wallet rules; spending and explicit sinks remove Coin. P2P settlement and barter do not create Coin.
- GROW has its own 100-million issuance ceiling and distribution policy. Coin is neither a stablecoin nor an unconditional claim on GROW. Any conversion must be funded, eligible, bounded and atomic.
- Maintain contract authority for NFT ownership, stock, production slots, timers, receipts and permissions. A visual asset or UI change does not establish a right to production.
- Preserve auto-sign for authorized gameplay actions. Paid GROW packs require manual Adena approval with exact price, allowance and settlement. Never bypass wallet authorization to improve convenience.
- Prioritize clean modular source, auditable release assembly and relevant CI. Do not change immutable old releases, weaken assertions to obtain a pass, or run unrelated legacy tests by default.

## 2. Currencies and accounting boundary

| Asset | Role | Supply and settlement |
| --- | --- | --- |
| Coin | Everyday game payments, materials, services, care and progression | Internal ledger; issuance and spending are recorded. No fixed global supply ceiling. |
| GROW | Ecosystem token, eligible rewards, supported premium packs and asset settlement | Target fixed initial issuance of 100 million, six decimals, GRC20. |
| GNOT | Native network transaction fee | Separate from both game currencies. |

A Coin purchase from a system supplier is a sink when the actual contract calls the spending ledger. A Coin payment between players transfers existing balances; it is not a sink unless a separately implemented fee explicitly removes it. Order escrow is still circulating Coin and must be included when reconciling balances. A barter transfers inventory without Coin issuance.

The recognized candidate `issueCoin` inventory contains five call sites plus the accounting helper declaration: one-time farm grant, NPC commodity sale, NPC Cafe service, quest reward and seasonal contribution. Assembly checks the inventory and records locations in the manifest. This does not prove that all balance mutations are safe; direct writes, escrow, refunds, conversion and exceptional paths still require review.

`EconomySupplyAudit()` exposes issued, spent, circulating, converted and eligible recycling fields. The intended identity is circulating = issued − spent, with all player spendable and locked balances reconciled to the ledger. Conversion is a Coin sink and funded GROW transfer, not an additional mint. Do not count GROW premium receipts or gross marketplace volume as Coin issuance or real-world operating profit.

## 3. Starter and progression baseline

The selected local signed starter profiles use 20 Coin each and have these basic production capacities:

| Profession | Reference capacity | Starter inputs relevant to economy |
| --- | --- | --- |
| Farmer | One active land plot | Seeds, starter tools, small fertilizer stock |
| Rancher | One hen and one cow | Poultry/cattle feed, water, animal care tools and supplies |
| Chef | Three kitchen slots | Wheat, eggs, milk, vegetables, water and kitchen equipment |
| Craftsman | Three workshop slots | Wood, minerals, cloth, parts and workshop equipment |

The exact grant is defined by the starter contract and fixture snapshots, not this descriptive table. The signed test validates one-time claims and the selected capacities. Paid productive packs and property expansion are distinct from the free baseline and must be compared at equivalent investment levels. Pack receipts cannot substitute for production or referral qualification evidence. The 15-pack catalog contains three cosmetic and twelve profession packs; price and contents come from contract terms. See [starter module](../../../contracts/gno/modules/starter/README.md), [pack catalog](../../../contracts/gno/modules/onboarding/grow-pack-catalog.gno), and [NFT design](../../nft.md).

## 4. Current NPC policy

All limits below are candidate rules, resetting by UTC day where applicable (08:00 WITA). They are ceilings, not automatic grants, entitlement to income, or guaranteed player-market liquidity.

| Limit | Current candidate |
| --- | ---: |
| General NPC purchase units per wallet per day | 12 |
| Separate paid Farmer fertilizer purchase units | 4 |
| Farmer commodity sale units | 28 |
| Other professions' commodity sale units | 12 |
| Shared daily gross NPC sale revenue per wallet | 240 Coin |
| Cafe NPC daily gross revenue per owner | 60 Coin |
| Cafe NPC services per owner per day | 6 |
| Cafe NPC minimum interval | 120 seconds |
| Cafe aggregate daily ceiling | max(240, registered farms × 60) Coin |

Farmer's four fertilizer units do not consume the general twelve-unit allowance. Buying still requires available Coin, inventory capacity and the same purchase accounting. Selling fertilizer does not replenish the purchase allowance. Other professions buy fertilizer within the general quota. Commodity sales cannot reset the separate fertilizer allowance.

The 240 gross limit is shared between commodity and Cafe NPC sales. It is not a net profit cap or a cap on starter, quest or seasonal issuance. A sale that would exceed a limit rejects before settlement. A player trade does not consume an NPC quota. Sale quotas are based on wallet profession, not item provenance: the contract does not establish that a particular commodity was personally produced by the seller. Preserve positive buy/sell spreads and audit non-production resale routes.

### 4.1 NPC quote schedule

Prices are integer Coin per unit. “—” means no NPC quote in that direction; it does not mean zero-cost acquisition.

| Item | Player pays NPC | NPC pays player |
| --- | ---: | ---: |
| Wheat | 7 | 6 |
| Corn | 8 | 7 |
| Vegetables | 7 | 6 |
| Tomato | 7 | 5 |
| Cabbage | 10 | 8 |
| Carrot | 7 | 5 |
| Lettuce | 7 | 5 |
| Bell pepper | 9 | 7 |
| Pumpkin | 12 | 10 |
| Eggs | 15 | 13 |
| Milk | 18 | 16 |
| Fertilizer | 5 | 3 |
| Wood | — | 1 |
| Bread | — | 30 |
| Breakfast | — | 52 |
| Soup | — | 40 |
| Tool | — | 12 |
| Fence | — | 10 |
| Parts | — | 10 |
| Furniture | — | 22 |
| Stone | 3 | — |
| Iron ore | 5 | — |
| Leather | 6 | — |
| Sugar syrup | 3 | — |
| Animal medicine | 4 | — |
| Pesticide | 3 | — |
| Crop medicine | 4 | — |

Crop seed prices are listed in the Farmer table below. Market-only goods include grass, fiber, flowers, herbal crops, coffee, honey, beeswax, raw manure and many processed workshop goods. A missing price is not a free input. Read the assembled candidate quote before any transaction.

### 4.2 Cafe at scale

The old fixed aggregate allowance of 240 Coin could be exhausted by four Chef owners using their 60-Coin allowances. The candidate replaces that fixed worldwide bottleneck with max(240, farm count × 60). This is an upper bound based on all registered farms, not the number of active Chefs or a forecast of daily spending. Per-owner and shared wallet caps, inventory, queue and cooldown rules remain.

| Registered farms | Theoretical aggregate Cafe ceiling per UTC day |
| ---: | ---: |
| 100 | 6,000 |
| 1,000 | 60,000 |
| 10,000 | 600,000 |
| 100,000 | 6,000,000 |
| 1,000,000 | 60,000,000 |

The aggregate calculation uses int64 and does not iterate over players. Local runtime checks use five synthetic Chef accounts, aggregate exhaustion, individual exhaustion, atomic failure and UTC reset; arithmetic at one million and the maximum farm count is checked separately. These are not one-million-player concurrent transaction or storage benchmarks. New accounts increase the theoretical ceiling, so onboarding abuse and activity eligibility still need review.

Queue tickets do not issue or reserve Coin. Both admission and service check the same available budget; settlement revalidates after any intervening sales. A stale ticket cannot exceed the owner's remaining budget. Direct NPC service through the old public shortcut is disabled in favor of queued service.

## 5. Farmer: crops, maintenance and suppliers

The target is meaningful choice of crop without a single dominant fallback route. The following table reflects the assembled candidate price corrections and canonical base timers/yields. Fertilization, watering, tools, weather, soil and player needs affect actual production.

| Crop | Seed cost | NPC sale/unit | Healthy base yield | Base seconds | 60-minute reference net |
| --- | ---: | ---: | ---: | ---: | ---: |
| Wheat | 4 | 6 | 2 | 45 | 96 |
| Corn | 10 | 7 | 3 | 70 | 96 |
| Vegetables | 4 | 6 | 2 | 55 | 96 |
| Tomato | 4 | 5 | 3 | 60 | 100 |
| Cabbage | 8 | 8 | 2 | 55 | 96 |
| Carrot | 5 | 5 | 3 | 40 | 90 |
| Lettuce | 2 | 5 | 2 | 35 | 96 |
| Bell pepper | 6 | 7 | 2 | 60 | 96 |
| Pumpkin | 12 | 10 | 2 | 80 | 96 |
| Herbal | 5 | — | 3 | 120 | Market only |
| Coffee | 8 | — | 3 | 180 | Market only |
| Grass | 4 | — | 4 | 90 | Market only |
| Flower | 5 | — | 3 | 120 | Market only |
| Fiber | 6 | — | 3 | 140 | Market only |

All nine priced crops pass the selected single-plot healthy reference gate within 10% of wheat, starting with 20 Coin, no free starter inventory, 12 ordinary purchases, 28 sale units, 240 gross cap and 15 seconds modeled overhead. This does not cover mixed crops, every paid land configuration, fertilizer timing, actual travel or all market prices. Market-only crops have no measured fallback margin; do not label them balanced.

Soil defaults to fertility 70. Harvest reduces fertility by 3; fertilization adds 12 before bounds, making the net change +9 for a fertilized harvest. Fertilizer increases the base yield by one. Depleted soil below 35 without fertilizer, pests, disease and certain moisture conditions can reduce yield by one. Actual crop care is evaluated by contract state; it is not a constant one-unit penalty for all work. The maintained simulation starts at soil 30 and uses the paid allowance when fertility falls below 35. Watering and crop treatment remain distinct actions.

Rancher produces compost from manure. Farmer buys it from players or the limited NPC fallback. Farmer produces grass and straw for Rancher and fiber for Craftsman; Chef consumes food ingredients including vegetables, herbs and coffee. Flower supply supports the apiary loop. No guarantee of a buyer is implied.

## 6. Rancher: animal products, care and compost

The reference portfolio contains one hen and one cow with shared wallet, input purchases and sale limits. Animal care, ownership, mature state, breeding locks, listing state, production capacity and stock must be validated. The following margins are before care, gas, work time and tool wear.

| Route | Feed input | Healthy output | Base output timer | Direct NPC-input margin |
| --- | --- | --- | ---: | ---: |
| Hen | 1 corn at 8 | 2 eggs at 13 | 60s | 18 |
| Hen | 2 wheat at 7 | 2 eggs at 13 | 60s plus low-nutrition delay | 12 |
| Cow | 2 corn at 8 | 2 milk at 16 | 120s | 16 |

Managed feed cooldown is 120 seconds for both. The model conservatively uses that interval as the route timer. Wheat feed has nutrition 85; cow grass/hay use two units with nutrition 90, straw uses three units with nutrition 75. Processed poultry/cattle feed can substitute in their actual recipes. Grass, straw and other market-only prices cannot be inferred from an NPC quote. Sick/low-quality or low-health output can fall to one, and some care states prevent feeding entirely; recurring neglected production is not a guaranteed available route.

Water is collected without Coin but with cooldown and capacity. Troughs, feed, manure removal, cleanliness, health, treatment and tools create real work and demand. Manure from a paid-feed cycle can be collected once; no duplicate harvest or compost output. Compost consumes one to six manure units per batch, takes 60 seconds and produces the corresponding fertilizer units once. NPC fallback pays 3 Coin per fertilizer, with the usual limits. A player price of 4 Coin can benefit both Farmer and Rancher compared with NPC quotes.

Honey and beeswax, colonies, hives, apiary land, nectar/pollen, nutrition, water, health and queen management are separate productive systems. Their market demand and margins remain to be validated; they are not included in the basic hen/cow parity result. Breeding and expansion similarly require separate economics and anti-abuse checks.

## 7. Chef: meals, drinks and Cafe

Chef supplies all professions with useful meals and drinks. Base free needs recovery stays available to everyone. Three kitchen slots in the free starter provide a production starting point, not a guaranteed customer count.

| Basic recipe | Inputs at NPC replacement prices | NPC sale | Direct margin | Base seconds |
| --- | ---: | ---: | ---: | ---: |
| Bread: 2 wheat | 14 | 30 | 16 | 45 |
| Breakfast: wheat, egg, milk | 40 | 52 | 12 | 60 |
| Soup: 2 vegetables, milk | 32 | 40 | 8 | 75 |

These are replacement-cost margins, not realized profits. Basic commodity sales and Cafe revenue draw from the same 240 gross allowance. The Cafe also has its own 60 Coin/6-service owner budget. A high price does not guarantee demand, and a meal must actually exist in stock before settlement.

The menu has 24 items. The typed price ceiling uses known replacement cost plus rounded-up 20% direct margin (minimum 2 Coin), at least the older menu ceiling, bounded by menu maximum and the 60 Coin owner budget. Bread, breakfast and soup use their basic sale ceilings. Water has zero Coin acquisition cost, not zero time cost; sandwich bread uses its sale opportunity cost. Herbal tea, coffee and honey drinks have unknown market input costs and retain their existing ceilings rather than inventing a free ingredient. All 24 menu quotes and positive known direct margins are checked in the local fixture.

Purchasing ingredients from Farmer/Rancher can improve both businesses' prices. Cafe tables, kitchen tools and repairs create Craftsman demand. Food consumption by other players is the intended long-term source of demand. Actual queue activity, player customer frequency, meal selection, equipment wear and full menu profitability are not yet represented by the bread-only parity model.

## 8. Craftsman: materials, equipment and services

Wood can be gathered without Coin (two units per base 60-second trip, subject to actual cooldown and equipment). Reference accounting values each wood unit at its NPC sale opportunity cost of 1 Coin rather than pretending it has no value.

| Basic product | Input | Sale | Opportunity-adjusted direct margin | Base craft seconds |
| --- | --- | ---: | ---: | ---: |
| Tool | 3 wood | 12 | 9 | 60 |
| Fence | 2 wood | 10 | 8 | 60 |
| Parts | 2 wood | 10 | 8 | 60 |
| Furniture | 3 wood + 1 parts | 22 | 9 | 60 |

The reference furniture margin values parts at the 10-Coin sale opportunity. Gathering, production time, stock and maintenance remain separate from direct material cost. The basic portfolio tests parts with a separate wood gathering lane and three workshop slots.

Plank requires two wood; iron ingot requires two ore and one wood; cloth requires two fiber; leather strap requires leather. More advanced recipes use processed inputs to build troughs, Cafe tables and profession-specific equipment. These goods may be traded with other players; they are not assigned fictitious NPC sale prices. Farmer supplies fiber, Rancher and Chef consume equipment, and Craftsman also needs food.

NFT tool ownership and remaining uses are independent of visual placement. Repair consumes a part under the actual repair path; payment for an eligible player service is a transfer rather than automatic issuance. Advanced recipe economics, repair demand, equipment replacement, installation and all paid expansion tiers require further review.

## 9. Character needs and recovery

The source work action reduces energy by 3, satiety by 1, hydration by 2 and happiness by 1, clamped to 0–100. Low energy, satiety or hydration can extend work time. Tool benefits and durability affect actual execution. Free recovery prevents a player without Coin or GROW from being permanently unable to play.

| Free recovery action | Amount | Cooldown |
| --- | ---: | ---: |
| Rest | 15 energy | 15s |
| Sleep | 60 energy | 60s |
| Water | 35 hydration | 20s |
| Emergency ration (candidate follow-up) | Raises satiety to at most 15; only when below 15 | 60s |

Rest and sleep share the energy cooldown. The prior unrestricted basic meal allowed repeated free increases up to 100 and could displace Chef demand. The latest candidate correction retains only an emergency ration capped at 15, below the existing low-needs threshold of 20, with a 60-second cooldown. Raw eggs are cooking ingredients and the raw-milk action restores 40 hydration without satiety, consuming one milk. Normal satiety recovery requires prepared Chef food; every profession including Chef consumes actual food stock. Existing purchase, dine-in and take-away paths remain; no mandatory GROW spending or automatic Cafe visit is introduced. The cap of 15 is a provisional implementation choice, not a measured optimum. It protects minimal recovery but does not guarantee affordable prepared food when no Chef is online. Happiness and other needs must be represented in actual workload studies, not assumed away. New runtime assertions are pending.

A low-capital recovery path uses existing wood collection and NPC sale within the same sale units and gross allowance. It does not issue a free grant. The local fixture verifies this for all four roles. The model uses it when a primary route is cash-blocked in fixed NPC production stress, with explicit elapsed time and quotas. It may still be inadequate under simultaneous cash shortage and exhausted quota; this is an open economic risk.

## 10. Player market and cross-profession incentives

Player prices are voluntary. Illustrative bundles lie strictly between NPC sale and buy quotes where both exist:

| Item bundle | NPC pays seller | Example player price | NPC charges buyer |
| --- | ---: | ---: | ---: |
| Two wheat | 12 | 13 | 14 |
| Two corn | 14 | 15 | 16 |
| Two eggs | 26 | 28 | 30 |
| Two milk | 32 | 34 | 36 |
| One fertilizer | 3 | 4 | 5 |

Integer pricing makes a two-unit order useful for commodities with a one-Coin unit spread. The signed local tests used wheat, corn, eggs and fertilizer at the illustrated prices, plus one parts at 11 and one bread at 31; the milk example is arithmetic, not one of the six signed tests. Bread and parts do not have NPC acquisition quotes, so their negotiated prices do not prove a buyer-side saving.

Each of the six signed orders checks the buyer debit and escrow, reserved stock, seller credit, exact inventory movement, unchanged NPC quotas and unchanged total Coin supply, and rejects delivery replay. Inputs are seeded in disposable local fixtures; this is settlement evidence, not a proof of organically produced inventory or market clearing.

Orders, barter, listings, NFT ownership and repair services require actual contract authorization. The economic loop must allow buyer and seller to benefit, but not force a particular trading price, guarantee sale or treat a listing as income.

## 11. Verified reference results

Evidence: [run 49048782554](https://github.com/ntfound-dev/Growhaven/actions/runs/49048782554), both jobs passed; [run 49049213365](https://github.com/ntfound-dev/Growhaven/actions/runs/49049213365), signed runtime passed, unsigned public preflight timed out. The latter includes the Cafe scale change. The same four reference cases and nine crop gates passed again.

### 11.1 Four-profession recurring portfolios

No starter inventory credit. 60 minutes, equal starting liquid Coin; Craftsman values wood opportunity cost.

| Capital | Scenario | Farmer | Rancher | Chef | Craftsman | Median | Maximum relative deviation |
| ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 20 | Normal | 96 | 88 | 96 | 96 | 96 | 8.33% |
| 20 | Maintained | 88 | 81 | 90 | 84 | 86 | 5.81% |
| 100 | Normal | 96 | 94 | 96 | 96 | 96 | 2.08% |
| 100 | Maintained | 88 | 96 | 90 | 84 | 89 | 7.87% |

All four cases pass the explicit maximum 10% median-deviation gate. Normal Craftsman cash flow before wood opportunity cost is 120; maintained is 108. Its adjusted values are 96 and 84 respectively. Do not present those adjusted values as exact on-chain wallet deltas.

### 11.2 Adverse cases — not passed as parity

| Capital | Scenario, 60 minutes | Farmer | Rancher | Chef | Craftsman adjusted |
| ---: | --- | ---: | ---: | ---: | ---: |
| 20 | Hypothetical market shock | 42 | 50 | −18 | 75 |
| 100 | Hypothetical market shock | 42 | 46 | 12 | 75 |
| 20 | Sustained degraded NPC production | 12 | 21 | 90 | 84 |
| 100 | Sustained degraded NPC production | 12 | 12 | 90 | 84 |

The market shock assumes 80% sell-through and a 20% input price increase; actual NPC prices are fixed by contract. The degraded-production scenario holds NPC prices fixed and reduces crop/animal yield by one while assuming extra care costs and overhead. It does not model the full possible failure to feed or produce under severe neglect. These scenarios are reported, not forced to meet equality. They show risks that remain: low-capital Chef can lose money, while severe Farmer and Rancher degradation substantially reduces income.

### 11.3 Short-session limitations

| Capital | Scenario, 10 minutes | Farmer | Rancher | Chef | Craftsman adjusted |
| ---: | --- | ---: | ---: | ---: | ---: |
| 20 | Normal | 80 | 88 | 96 | 48 |
| 20 | Maintained | 59 | 81 | 90 | 35 |
| 100 | Normal | 80 | 94 | 96 | 48 |
| 100 | Maintained | 59 | 96 | 90 | 35 |

The 60-minute gate cannot establish equal short-session income or active effort. Craftsman is especially sensitive to acquisition and production time. The daily caps also mean the 60-minute result cannot be multiplied by every hour of the day.

### 11.4 Method and reproducibility

[Sequential reference model](../../../tools/tests/contracts/gno/economy-reference.py) and [parallel portfolio model](../../../tools/tests/contracts/gno/economy-starter.py) consume exact quote strings from the disposable VM. The signed [integration runner](../../../tools/tests/contracts/gno/v015-onboarding-local.sh) collects prices, limits, timers and starter snapshots.

The portfolio models one plot, one hen and one cow, three kitchen slots and three workshop slots plus wood gathering. Normal overhead is 15 seconds per job, adverse or maintained overhead 30 seconds. Adverse/maintained care is modeled at one Coin per job where applicable, not a complete contract care bill. The maintained Farmer scenario starts at fertility 30 with paid fertilizer below 35 and its independent allowance. Other maintained routes assume healthy output. Timers can overlap, but simulated actions share one clock. Unsold stock has no cash credit. Model checks cash conservation, purchase/sale limits, gross cap and nonnegative inventory.

CI artifacts contain the exact quote TSV, reference JSON, portfolio JSON and release manifest. Reproduce from the matching source revision rather than copying old prices into a new scenario. The assertions specifically cover healthy one-plot crop margins and selected 60-minute profession portfolios, not all recipes, market behavior, paid upgrades, gas or durability. A changed gate must be justified as a design decision, never silently loosened.

## 12. Read API and integration

| Read | Purpose |
| --- | --- |
| `NPCQuote(item)` | NPC purchase and sale price |
| `NPCQuota(owner)` | Existing general purchase/sale unit allowance and UTC reset |
| `NPCFertilizerQuota(owner)` | Separate paid Farmer allowance, remainder and UTC reset |
| `NPCDailyCoinBudget(owner)` | Shared gross cap, earned, remaining and UTC reset |
| `NPCEconomyExposure()` | Bounded commodity exposure diagnostic |
| `EconomySupplyAudit()` | Coin issuance, spending and conversion/recycling accounting |
| `FarmerEconomyQuote(item)` | Seed cost, sale quote, base yield and duration |
| `RancherEconomyQuote(kind,feed)` | Feed quantity/cost, sale quote, healthy output and feed interval |
| `CafeEconomyQuote(item)` | Ingredient reference cost and NPC ceiling |
| `CraftsmanEconomyQuote(item)` | Reference material opportunity cost, sale quote, output and timer |
| `CafeDemand()` | Existing response shape with revised aggregate remaining |
| `FoodRecoveryTerms()` | Emergency satiety cap, cooldown and normal-needs threshold (new candidate) |
| `CropTerms(item)` | Seed, transaction prices, base timer and yield |
| `ProfessionEarnings(owner)` | Existing profession earnings/operating cash diagnostic |

The selected quotes use versioned read strings, and unavailable prices are explicit. Not every advanced recipe is covered by the existing diagnostic functions; consult canonical recipe terms. UI must use the final verified realm's price and quota reads instead of stale hardcoded values. It must distinguish spendable Coin, escrow and gross NPC quota. Do not expose numeric error codes as player-facing language. Client changes are separate from this SC work.

## 13. GROW, rewards and application revenue

The economic agreement preserves the nine allocations: Player Rewards 40M, Public Presale 10M, Founder & Developer 10M, Liquidity 10M, Private Investor 10M, Marketing 5M, Treasury 5M, Partnership 5M, Airdrop 5M. Total 100M GROW, six decimals, no additional minting under the target policy.

The separate unsigned token candidate `grow_v0_1_5_5` passes its dedicated local invariant suite ([run 49044202450](https://github.com/ntfound-dev/Growhaven/actions/runs/49044202450)). Its existing 60-season reward accounting, reserve custody and vesting checks are not the final adaptive reward design. Founder/developer and investor have zero TGE, 12-month cliff and 36-month linear vesting in the candidate; investor round-specific start dates remain unimplemented. Airdrop is a locked 5M reserve, not an active claim. Existing immutable token balances are unchanged. External Coin settlement in the new token is deliberately disabled until dependency integration and rollback verification.

Conversion must consume exact approved Coin and transfer already funded GROW in the same transaction, with grant eligibility, wallet and season limits and replay protection. No unlimited exchange, guaranteed token price or assumed reverse conversion. Referral eligibility should reflect genuine player activity and independent evidence; duplicate accounts, paid stock or pack ownership must not substitute for activity. Preserve the verified referral claim and review constraints.

The approved surplus policy is separate from gameplay: eligible net operating surplus after obligations, costs and reserves is allocated 60% buyback/burn, 20% additional development and operations, 10% liquidity and 10% community, zero direct founder profit distribution under that policy. This is a planned financial policy, not deployed automated accounting. Restricted funding, user escrow and gross volume are not eligible revenue. Do not publish private projections, individual allocations or internal compensation arrangements in this repository. See the full [tokenomics policy](../../tokenomics.md) for distribution, campaign reserves and implementation status.

## 14. Remaining gates — do not drop on handoff

| Area | State and completion condition |
| --- | --- |
| Basic healthy and maintained profession references | Passed at capital 20/100 and 60 minutes. Keep regression gate. |
| Nine NPC-priced crops | Passed selected single-plot reference. |
| Signed P2P matrix | Six orders passed; add end-to-end produced-stock and actual demand tests. |
| Cafe population scaling | Signed runtime passed; public preflight for this exact revision timed out. |
| Short sessions and adverse economics | Unresolved; measure recovery at depleted capital, quota exhaustion, mixed routes, per-action time and complete care. |
| Complete profession economy | Validate all feed/bee routes, 24 Chef menu margins including market-only inputs, workshop advanced recipes, tool repair/decay and property/paid-pack progression. |
| Interdependence and demand | Simulate balanced/unbalanced populations, market shortages, buyer consumption, inventory turnover, price changes and NPC fallback incentives. |
| Coin monetary integrity | Reconcile every faucet, sink, escrow, refunds, reward limits, grants and conversion; audit direct ledger mutations and multi-wallet/Sybil incentives. |
| Large-world performance | Separate runtime benchmarks for realistic 1k/10k/100k/1M workloads, gas/storage and state growth. Arithmetic-only Cafe checks are not load evidence. |
| GROW tokenomics | Nine-pool local invariants passed. Implement and audit campaign claims, adaptive rewards, round-specific vesting and approved staking/burn/treasury mechanisms as applicable; integrate new World/Market dependency. |
| Public testnet and mainnet | Verify current namespaces, signer, chain ID, exact source hashes, dependencies, authorization, funding, fees, receipts and settlement. Do not broadcast an incomplete manifest. |
| Frontend | Independently maintained; after approved deployment, bind exact verified quote/realm reads, preserve manual paid approval and authorized auto-sign, test actual player flows. |

No phase is complete merely because a preceding reference test passes. Maintain this document when parameters or release evidence change; preserve past numbers in the contract history and distinguish implemented, tested, proposed and deployed states. Do not shorten the validation methods, limitations or economic invariants into an unsupported completion claim.

### 14.1 Capital recovery and repeated preflight failure

The existing wood action is shared by all professions. It does not bypass exhausted NPC quotas: if both sale units and gross budget are exhausted, a player can gather stock and recover basic needs without Coin, but cannot sell to NPCs again until the UTC rollover. Player orders remain a separate settlement path. The next candidate adds an explicit regression fixture with zero Coin, exhausted purchase and sale quotas, low needs, wood cooldown, atomic rejection, and next-day sale recovery for all four professions. It checks the existing 4-Coin recovery from four gathered wood, not a new grant or guaranteed immediate liquidity.

The legacy RecoverCapital seed action is restricted in candidate assembly to unselected tutorial players and Farmer. Its existing once-per-day, insufficient-Coin, no-seed/no-wheat and inventory checks remain. Permanent Rancher, Chef and Craftsman cannot use it to receive an agricultural input they are not licensed to produce with. This does not change their free needs or wood recovery. These new assertions have not yet been verified by CI.

The failed public preflight for run 49049213365 was retried without rerunning unrelated successful jobs. Public RPC status again timed out after bounded retries; signed runtime remained successful. Keep the verification gate fail-closed. No namespace or deployment claim follows from the failed query.

### 14.2 Chef demand and emergency food

The owner clarified that all four professions must need Chef food. The previous unrestricted free meal and direct raw-ingredient satiety recovery conflicted with that goal. The candidate now caps emergency satiety at 15 (below 20), retains free water, rest and sleep, rejects eating raw eggs and limits raw milk to hydration. No new Coin faucet is introduced. A local fixture checks all roles, emergency cap and cooldown, ingredient preservation/consumption, actual bread consumption, low-satiety work duration and restored normal work. The signed integration continues to exercise real Chef production, takeaway, inventory consumption and dining. Older candidate behavior remains isolated in its own test branch. CI verification and mobile UI integration are pending.

This change makes Chef food economically meaningful without requiring every purchase to happen physically in a Cafe or requiring a paid token. The current portfolio results do **not** include recurring food expenditure or real Chef customer demand. Recalibrate net incomes using affordable player menu prices and consumption rates, short-session capital recovery, raw ingredient demand, food availability in sparse populations and Chef self-consumption. A player with zero Coin and no prepared food can still use the emergency ration and existing work/recovery routes, but normal productivity is not guaranteed. Do not mark full parity complete on the old model.

### 14.3 Integrated food-cost review and local storage budget

The previous food-free reference comparison is insufficient for the owner's requirement that every profession consumes Chef products. A separate seven-day diagnostic now replays the completed 60-minute reference baskets for one player per profession, at initial capital 20 and 100, carrying Coin and satiety across days. Work satiety loss and bread recovery come from actual disposable VM helpers. Job counts, maintained care actions, 50-satiety purchase trigger, batch-day timing and example prices are explicit assumptions. A meal is redirected from a completed NPC bread sale: the corresponding NPC issuance is removed, the buyer pays existing Coin to Chef, and the item is consumed once. Chef's own meal also removes its potential NPC sale; there is no self-payment. The test covers several voluntary price examples and Chef unavailability every third day, reports unmet food demand, deferred work, net earnings after food and supply conservation. It is a diagnostic, not a full market simulation or an acceptance gate. In particular it is a day-end substitution model, not a signed chronological production/food trace; any below-threshold production is flagged, and it omits actual stock carryover, food variety, durability, travel and additional demand-driven production. Do not claim general parity until those risks are resolved.

The preceding run 49053019726 passed public read-only preflight but failed before the signed runtime tests: local package storage required 100225200ugnot for 1002252 bytes, exceeding the default 100000000ugnot ceiling. Pinned gnodev v1.8.1-rc.1 supports a per-package deposit query in `-paths`. The disposable localhost test node now uses an explicit 150000000ugnot ceiling for the World package only; this does not modify public parameters, production source or real funds. No test assertions are removed. Mainnet storage and gas must still be measured and approved separately, excluding local-only test fixtures. Verification of the new run is pending.

### 14.4 Food affordability evidence and actual supply-chain integration

Run [49054583702](https://github.com/ntfound-dev/Growhaven/actions/runs/49054583702) passed both signed runtime and unsigned preflight. The local storage ceiling correction worked, the all-role emergency food assertions passed, and the seven-day diagnostic ran. Current selected maintained results (opportunity-adjusted Coin after food, one hour per day, no Chef outage):

| Initial capital | Voluntary bread price | Farmer | Rancher | Chef | Craftsman |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 20 | 16 | 488 | 487 | 290 | 476 |
| 20 | 22 | 440 | 457 | 410 | 434 |
| 20 | 30 | 376 | 417 | 570 | 378 |
| 100 | 16 | 488 | 608 | 304 | 476 |
| 100 | 22 | 440 | 584 | 418 | 434 |
| 100 | 30 | 376 | 552 | 570 | 378 |

At 20 capital and 22 price, maximum median deviation is about 6.18%; at 100 capital and 22 price it is about 33.64%. Chef outages every third day caused missed meals and deferred production. These results do not support a fixed 22-Coin mandatory price, and no new price rule is introduced. The model continues to omit actual intra-day food timing and all other market materials.

The price incentive is important: the NPC pays 30 for bread, so voluntary sales at 22 displace eight Coin of potential gross revenue if the NPC channel is still available. However, the NPC acquisition quota is finite. Two wheat can be traded for 13 Coin (Farmer receives one more than NPC sale; Chef saves one versus NPC purchase). A bread produced from those two wheat and sold to a player for 22 has a positive direct margin of nine Coin before work, care, self-consumption, gas and equipment. This is an incremental option, not evidence that Chef will prefer P2P sales while an alternative NPC sale remains available. The food diagnostic now reports these incentives and median deviations explicitly.

The signed fixture is extended beyond seeded order stocks: it exhausts Chef's actual NPC purchase quota, checks rejection of an additional NPC buy, harvests real wheat from Farmer's plot, settles an additional wheat order, starts and collects four actual bread jobs, then executes three 22-Coin Cafe takeaway purchases and consumption by Farmer/Rancher/Craftsman and Chef's own consumption. It checks stock deltas, no P2P quota use, exact satiety restoration and unchanged Coin supply after the initial NPC purchase. The test accounts are locally funded and may have paid-pack facilities; it is not proof of starting-wallet affordability or all goods provenance, nor a live demand benchmark. The new test requires CI validation. Continue with a chronological low-capital market model, price and quota opportunity review, real care/tool costs and population imbalance rather than repeatedly changing NPC prices against a single ideal basket.

### 14.5 Genuine starter-wallet affordability and CI correction

Run [49055531318](https://github.com/ntfound-dev/Growhaven/actions/runs/49055531318) passed unsigned preflight, existing parity diagnostics, the six signed order matrix, NPC acquisition-cap rejection, the additional wheat order and actual four-bread production. The runtime stopped at a second SetCafeOpen(true) call: the Cafe was already open and the existing contract correctly rejected the duplicate state transition. The test now verifies CafeState instead of repeating the open action; no contract rule or economic assertion is weakened.

A separate signed regression creates four fresh accounts with exactly 20 Coin from the free starter claim and no paid pack, warehouse upgrade, local stock injection or Coin top-up. Chef produces three breads from its real starter ingredients; the three other professions gather wood and test buying at 22 Coin (rejected atomically with unchanged stock, balance and Coin supply). At an illustrative price of 16, each can buy and eat one bread, leaving 4 Coin, while Chef receives 48 existing Coin and ends at 68. All three buyers can sell their previously gathered two wood for 2 Coin under the normal quota; the ledger must record exactly six new Coin in total, no further spending. These are expected assertions pending CI, not a measured sustainable income result. Starter ingredients have an economic opportunity cost and are not recurring free inputs. The remaining 4–6 Coin does not cover all subsequent Rancher or Chef input bills. This deliberately exposes the need to model chronological production, affordable food timing, and low-capital working reserves before approving new price parameters. The free meal ceiling, raw ingredient restrictions and all old tests remain in place.

### 14.6 Low-capital recurring trade and replacement alternatives

Run [49057572043](https://github.com/ntfound-dev/Growhaven/actions/runs/49057572043) passed signed onboarding, including actual starter stock preservation, the six-Coin recovery balances, and Chef's 14-Coin wheat replacement and own meal. Chef's ending 54 Coin is cash, not profit. Both unsigned preflight attempts encountered public RPC status timeouts; the release remains blocked.

The 8-Coin shortfall against a 14-Coin wheat feed bill is specific to that feed. Hen corn needs one unit at 8 Coin, so the immediate shortfall after the first wood sale is only 2 Coin for this alternative. The new signed fixture tests another two-wood sale and actual corn purchase, leaving zero liquid Coin. This is input acquisition only, not proof of successful animal feeding, care, harvest or sustained profit. Existing starter feed remains available and is not valued as spendable cash.

The same fixture extends Farmer's six-Coin balance through a real starter wheat harvest, a two-wheat P2P order at 13 Coin, and a 15-Coin bread purchase from Chef using those replacement ingredients. Expected ending balances are Farmer 4 and Chef 56 after Chef's earlier own meal. Four Coin buys one replacement wheat seed at the reference quote. Chef earns a two-Coin direct ingredient margin on that bread, excluding labor, care, gas and its NPC sale opportunity. NPC bread still pays 30, so this is not a sustainable voluntary price equilibrium. The scenario deliberately consumes a second meal early to stress liquidity, not to prescribe a hunger schedule. The P2P cycle must conserve total Coin and the trade helper verifies escrow and stock deltas. These new signed assertions are pending CI; no NPC quote or production rule changes.

### 14.7 Managed livestock and workshop production at depleted capital

Run [49058547839](https://github.com/ntfound-dev/Growhaven/actions/runs/49058547839) passed the signed corn acquisition and actual Farmer-to-Chef wheat/bread cycle. The unsigned preflight failed on HTTP 502 from the Onyx RPC after retry; no release authorization follows from the signed success.

The next regression extends those same fresh free-starter wallets without injecting Coin or inventory. Rancher starts with zero liquid Coin after the eight-Coin corn purchase. The signed test identifies the owned managed starter hen, fills its trough from actual water stock, waters and feeds it with the purchased corn, collects two eggs and one manure, and processes that manure into one fertilizer. The fixture checks single collection, stock movements, actual timers and unchanged supply until NPC sales. Expected gross revenue is 26 Coin from eggs plus 3 from fertilizer, with an eight-Coin feed replacement cost; the 21-Coin difference excludes water replacement time, health treatment, equipment wear, food, and gas. It is a healthy hen scenario, not a general animal profitability figure.

Craftsman uses two actual wood to make one additional part. The Rancher orders that part for 11 Coin; escrow, stock and supply checks remain unchanged. Expected final balances are 18 Coin for Rancher and 17 for Craftsman. The direct Craftsman margin relative to the two-Coin wood NPC opportunity cost is 9 Coin, not net profit. Parts are a stocked intermediate, not an actual repair; the fixture does not claim that the Rancher must purchase this part or that real market demand is established. The signed scenario remains pending CI. Cow and bee care, tools and actual paid repairs, active time, food timing, population imbalance and parity after all costs are still open. No production price, starter allocation or contract rules changed.

### 14.8 Cow production and NFT repair

Run [49059648892](https://github.com/ntfound-dev/Growhaven/actions/runs/49059648892) passed unsigned Onyx preflight; signed runtime was still in progress at the next revision. The new signed continuation exercises a real managed starter cow, purchased corn, trough water, milk collection, manure compost and milk-bucket wear, using the balances carried from the previous scenario. Expected feed expenditure is 16 Coin and NPC revenue is 38 (32 milk and 6 fertilizer). The 22-Coin direct margin excludes water acquisition time, health treatment, food, equipment, gas and active time. It is not an hourly comparison with hens.

A real Craftsman produces one more part from two wood while the cow produces milk. An illustrative 12-Coin workshop service consumes that part, transfers existing Coin and restores ten charges on the Rancher's milk bucket (9 to 19 out of 50). The signed checks include the exact quote, nonce replay rejection, stock deltas, Coin supply and balances (Rancher 28, Craftsman 29). At an illustrative 11-Coin player-market alternative for parts, the repair premium is one Coin, not a ten-Coin incremental profit. The repair occurs early to exercise the contract, not to recommend servicing after every use. No repair price, recipe, production rule or starter entitlement is changed. Results remain pending CI; no parity certificate or deployment authorization is implied.

### 14.9 Apiary entry cost and market demand

Source review: [apiary lifecycle](../../../contracts/gno/world/v01-apiary.gno), [ranch capacity](../../../contracts/gno/world/v01-ranch-property.gno), [crop terms](../../../contracts/gno/world/production.gno), [NPC base prices and trade eligibility](../../../contracts/gno/world/profession.gno), [kitchen recipes](../../../contracts/gno/world/v01-kitchen.gno), and [workshop recipes](../../../contracts/gno/world/v01-workshop.gno).

| Item or action | Current candidate terms |
| --- | --- |
| Colony NFT | 18 Coin, GH_ASSET |
| Hive NFT | 20 Coin, GH_PROPERTY |
| Base apiary capacity | 3, no expansion required for first hive |
| First expansion | 60 Coin, optional |
| Healthy production | 1 flower per cycle, water when required; 2 honey and 1 wax |
| Production timer | 75 seconds, 90 during heavy rain/drought |
| Flower seed | 5 Coin, base 3 flowers, 120 seconds |
| Honey and beeswax | Player market only; no NPC buy/sell quote |
| Honey drink | 1 honey + 1 water, 35 seconds, existing NPC Cafe price ceiling 8 Coin |
| Colony upkeep | Water, cleaning, optional smoke (1 wood), medicine when eligible (4 Coin NPC quote), optional queen renewal (8 Coin + 2 syrup + 1 flower) |

A first colony and hive require 38 Coin, 18 more than the free starter cash before food or flowers. The expected 28 Coin after the previous cow/repair scenario is 10 short of the first investment. Apiary land expansion is not an additional mandatory 60-Coin entry fee. Do not change the free starter entitlement merely to hide this gap.

The base flower seed replacement cost is 5/3 Coin per flower at healthy base yield, excluding time, watering, losses and tools. A hypothetical order of three flowers for 9 Coin gives Farmer a direct 4-Coin batch margin. A Rancher buying that bundle spends 3 Coin per healthy colony cycle on flowers. If both honey units sell to Chef at 4 Coin each and wax remains unsold, Rancher has 8 Coin actual revenue and a 5-Coin direct margin per cycle before care/time. Recovering 38 Coin of equipment expenditure would take eight such fully sold cycles; at one honey unit sold per cycle it takes 38, and with no buyers there is no positive cash payback. These are scenarios, not established market prices or a profitability guarantee. Chef's honey drink can be offered to NPCs at up to 8 Coin under the separate Cafe constraints, leaving up to 4 Coin direct ingredient margin at the illustrative honey price; this does not ensure NPC demand or player demand. Do not treat wax as revenue until sold.

Wax can be collected and traded but the inspected canonical kitchen/workshop recipes have no wax input. This is a missing recurring demand route, not a reason to invent an NPC quote. Candidate sinks such as wood finishing or equipment maintenance require a separate design decision and recipe/price/stock conservation tests. Bee smoker and honey extractor already use Craftsman materials, but neither requires wax; honey extractor is optional rather than an entry requirement.

Next signed acceptance trace: finish existing cow/repair CI first; accumulate the 38-Coin investment from actual production, verify asset and Coin deltas, acquire real Farmer flowers via P2P order, reject feeding without flower/water, execute a full healthy honey/wax cycle and reject duplicate collections, sell honey to Chef, produce and consume a honey drink, test no-NPC-sale rejection and conserve P2P supply. Carry all balances/stock, separate capital purchases from operating expenses, and report unsold wax, missing demand, care and gas. Do not claim parity from this single scenario. Signed CI run [49060421175](https://github.com/ntfound-dev/Growhaven/actions/runs/49060421175) was still active during review and unsigned Onyx status timed out; prior signed run [49059648892](https://github.com/ntfound-dev/Growhaven/actions/runs/49059648892) was cancelled by a newer push. Documentation-only update deliberately avoids cancelling the active run again.

### 14.10 Apiary signed continuation and CI time budget

Run [49060421175](https://github.com/ntfound-dev/Growhaven/actions/runs/49060421175) passed the recurring wheat-to-bread trace but its signed job was cancelled at the 12-minute job limit while waiting for production; public preflight timed out. The new bounded 22-minute signed job budget retains real contract timers, all earlier assertions and the pinned toolchain. No repeat stress benchmark or legacy workflow is added.

The next signed trace uses the same wallets: Farmer sells two wood to afford a five-Coin flower seed, harvests real flowers and offers two for six Coin. Rancher funds the 38-Coin hive/colony investment with a second actual hen cycle using owned starter feed (not recurring free input). The fixture checks the Coin sink, actual ownership/assignment, missing water and flower rejection, duplicate harvest rejection, NPC sale rejection for honey and wax, and sale of two honey to Chef for eight Coin. Chef prepares and consumes one honey drink; the other honey and wax remain stock, not invented revenue. Expected final liquid balances are Farmer 7, Rancher 18, Chef 48 and Craftsman 29. The voluntary prices are only fixtures; one cycle does not establish payback, ongoing demand or parity. Signed verification is pending; no production code or prices changed.

### 14.11 Price-only parity sensitivity

The completed signed job [150904419187](https://github.com/ntfound-dev/Growhaven/actions/runs/49058547839/job/150904419187) reports seven-day maintained portfolios with no Chef outage at bread prices 16, 22 and 30. At each observed price, meal counts are identical for each capital: Farmer 8, Rancher 5 (capital 20) or 4 (capital 100), Craftsman 7, Chef self-consumption 2. The after-food opportunity-adjusted income is affine in the voluntary bread price when these counts and completed work are fixed. A price-only change conserves the sum of adjusted incomes for each population; it merely redistributes Coin among professions.

| Bread price | Capital | Farmer | Rancher | Chef | Craftsman | Maximum relative median gap |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 22 | 20 | 440 | 457 | 410 | 434 | 6.18% |
| 22 | 100 | 440 | 584 | 418 | 434 | 33.64% |
| 24 | 20 | 424 | 447 | 450 | 420 | 3.56% |
| 27 | 20 | 400 | 432 | 510 | 399 | 22.60% |
| 27 | 100 | 400 | 564 | 513 | 399 | 23.55% |

An integer sweep from 16 through 30 using the logged fixed volumes finds no joint 10% solution: the minimax point is 27, still 23.55% away in the worse capital group. This is an interpolation diagnostic, not actual market clearing or an approved price. In particular, 27 exceeds the free starter wallet, and NPC bread still pays 30. Do not adopt it as a mandatory player price.

The standalone reproducible tool `tools/tests/contracts/gno/economy-price-sweep.py` consumes the existing economy-food JSON artifact, validates equal observed meal counts and ledger quantities, checks the observed price anchors, and reports the integer sweep. It is intentionally not added to the active CI trigger until the signed apiary run completes; the arithmetic above was independently calculated from the logged rows, not a full execution of the new script against its artifact. The next economic change must address capital-dependent Rancher throughput, recurring equipment/food costs and the NPC opportunity gap rather than adjusting bread alone. Preserve voluntary trade, actual Coin conservation and one permanent primary profession. No contract parameters changed.

### 14.12 Daily capital migration

The previous fixed-tier replay kept the 20-Coin portfolio for all seven days even after all four wallets exceeded 100 Coin on day one. This is a modeling limitation, not a contract bug. The new standalone economy-capital.py diagnostic chooses the largest available observed portfolio tier (20 or 100) from each day's actual starting cash. It preserves the existing food allocation, work/satiety calculation, opportunity costs and issuance/spend/care ledger.

Executed locally against the downloaded CI artifact [16652669513](https://github.com/ntfound-dev/Growhaven/actions/runs/49058547839/artifacts/16652669513), without consuming CI minutes. All six fixed maintained/no-outage anchors, including daily balances, satiety, ledger quantities and meals, matched the original report before testing adaptive tiers.

| Initial Coin | Bread price | Farmer | Rancher | Chef | Craftsman | Max relative median gap |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 20 | 22 | 440 | 547 | 410 | 434 | 25.17% |
| 100 | 22 | 440 | 584 | 418 | 434 | 33.64% |
| 20 | 28 | 392 | 517 | 530 | 392 | 16.61% |
| 100 | 28 | 392 | 560 | 532 | 392 | 21.21% |

All four initially 20-Coin wallets qualify for the 100-Coin tier from day two at price 22. The integer sweep over prices 16–30 now has a minimax gap of 21.21% at price 28, still outside the 10% target. Price 28 is not an acceptable starter affordability recommendation. This corrects the preceding fixed-tier sensitivity interpretation; neither model demonstrates market equilibrium. Daily portfolio approximation, no within-day financing, no new demand, no gas, and no inventory carryover beyond the original model remain limitations. Next compare production scheduling and quota utilization, especially Rancher selling six milk and six eggs rather than four milk and eight eggs, and verify affordable P2P food incentives. No production contract or workflow trigger changed.

### 14.13 Compost readiness and Rancher portfolio diagnosis

Run [49062331962](https://github.com/ntfound-dev/Growhaven/actions/runs/49062331962) passed public unsigned preflight and the signed wheat/bread cycle, actual hen feed, egg/manure collection, duplicate manure rejection and compost start. CollectCompost returned the combined "compost not ready or warehouse full" error after a fixed 60-second wall-clock sleep. The log does not distinguish these causes. The fixture now checks the actual compost amount/deadline and warehouse free space, then waits for the local chain to pass the recorded deadline before a single signed collection attempt. The timer, storage rules, and all settlement assertions remain unchanged. Cow and apiary results are not yet verified.

The original CI artifact 16652669513 explains the maintained Rancher portfolio gap. At capital 20 it produces 8 eggs and 6 milk, sells 8 eggs and only 4 milk because of the 12-unit daily NPC limit, and leaves 2 milk unsold. Gross 168 minus corn 80 and modeled care 7 yields 81 Coin. At capital 100 the scheduler produces and sells 6 eggs and 6 milk, uses nine corn rather than ten, and reports 174 minus 72 minus 6 = 96 Coin. The 15-Coin gap includes six more revenue, eight less corn expense and one less modeled care expense. This is a scheduling and unsold-stock issue in the reference model, not proof of a wallet-dependent contract multiplier. Unsold milk is stock, not realized income. Before changing prices, compare alternative chronological production schedules and stock carryover across days. 

The two standalone price/capital diagnostics now run within the existing signed workflow using the generated artifacts, not separate long CI jobs. The adaptive capital script was rerun locally against the original downloaded artifact and matched all six fixed anchors. No production rules, prices or deployment changed.

### 14.14 Quota-aware Rancher scheduling and stock carryover

The standalone `tools/tests/contracts/gno/economy-ranch-schedule.py` was executed locally against the signed CI quote and portfolio artifact 16652669513. It exhaustively enumerates bounded sequential healthy hen/cow batches with immediate full-batch NPC sale, actual feed quotes and daily buy/sell/gross limits. It retains the maintained portfolio's illustrative 30 seconds overhead and one Coin care per job. No animal count, property, token supply or player-market price changes. Cash must cover the whole next batch before work begins. The result is a conservative scheduling diagnostic, not the globally optimal parallel schedule or signed livestock trace.

| Initial cash | Window | Existing maintained portfolio | Best sequential | Equal hen/cow batches |
| ---: | ---: | ---: | ---: | ---: |
| 20 | 600 s | 81 | 68 | 64 |
| 100 | 600 s | 96 | 68 | 64 |
| 20 | 3600 s | 81 | 102 | 96 |
| 100 | 3600 s | 96 | 102 | 96 |

The 60-minute mixed schedule (three hen and three cow jobs) is affordable at either capital and nets 96 before food and unmodeled costs. Six hen jobs instead yield 102, so optimizing only Rancher cash favors eggs and worsens inter-profession parity; do not force specialization or raise prices based on this. The shorter sequential result is lower than the existing overlapping-job portfolio and cannot be used to claim that sequential production is universally superior.

If the previous low-capital day ends with 2 unsold milk, selling that stock first after the UTC quota reset produces 32 Coin and uses two of the twelve sale units. Five new hen batches then add 130 gross less 40 feed and five modeled care. The second-day net is 117, two-day combined net 198 including the first day's 81; the prior milk production cost was already charged on day one. No stock is credited twice. Compared with two fresh mixed days (192) this particular schedule earns six more; the best six-hen plan on both days yields 204 under the same assumptions. These are selected cash-flow paths, not a forecast of real demand, food, care, gas or parallel timing.

Suggested next action: model NPC quota reservations and P2P demand in the client production planner, without forbidding intentional inventory accumulation or changing contract limits. Evaluate all professions using identical active-time and stock-carryover assumptions before recalibration. This standalone addition does not trigger the current contract CI; public preflight for run [49064112875](https://github.com/ntfound-dev/Growhaven/actions/runs/49064112875) passed and signed runtime was active at the time of this analysis.

### 14.15 Common sequential profession comparison

The standalone `tools/tests/contracts/gno/economy-sequential.py` was executed locally against signed CI artifact 16652669513. It uses the existing mixed Rancher schedule and adaptive food replay, compares full-batch NPC sales with the same 30-second modeled job overhead and one Coin modeled care expense, and preserves each role's existing quotas. Farmer uses the existing maintained wheat fertility assumptions; Chef uses bread; Craftsman gathers two wood before crafting each part, with a separate gathering timer and overhead. Craftsman income is adjusted by the two-Coin wood sale opportunity, not charged as a second cash expense. These are selected sequential baskets, not optimized parallel strategies or measured active labor.

| Window | Farmer | Rancher | Chef | Craftsman |
| ---: | ---: | ---: | ---: | ---: |
| 10 minutes | 59 | 64 | 90 | 21 |
| 60 minutes | 88 | 96 | 90 | 84 |
| Modeled elapsed seconds in 60-minute basket | 900 | 900 | 450 | 2160 |

Results are identical at initial cash 20 and 100. The 60-minute basket hides a large throughput/time difference because quotas end the Chef basket sooner. For a seven-day replay with these selected baskets, both capital levels give the same after-food adjusted net income:

| Bread price | Farmer | Rancher | Chef | Craftsman | Maximum relative median gap |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 16 | 488 | 608 | 304 | 476 | 36.93% |
| 22 | 440 | 584 | 418 | 434 | 33.64% |
| 30 | 376 | 552 | 570 | 378 | 22.58% |

All six cases reported zero missed meals under the existing daily allocation assumptions. Removing the modeled starting-capital disadvantage does not establish profession parity. Short-session Craftsman production is especially constrained by sequential gathering plus processing, while Rancher's food consumption per modeled output differs from the other roles. Next evaluate parallel scheduling using the same event accounting, and compare actual active actions and time to first revenue, without forcing players into a single route. Price changes alone are not justified. No contract parameters or CI triggers changed; this local analysis does not interrupt active signed run 49064112875.

### 14.16 Craftsman cooldown and concurrent workshop actions

Source review: GatherWood in world/continuation.gno credits two wood immediately and sets the next gather deadline. StartCraft consumes actual materials and records a completion timestamp independently. A wood cooldown is not a delayed wood delivery. The previous sequential comparison in section 14.15 counted both the full gather cooldown and additional gather overhead before starting each craft; it understates short-session throughput. The revised comparison does not change the contract.

The standalone economy-craft-pipeline.py diagnostic was executed locally against economy-quotes.tsv from signed artifact 16652669513. It simulates one player performing actions serially, but lets cooldowns and workshop jobs overlap. Assumed active action times: 30 seconds per gather, ten seconds each for start, finish and sale; one modeled Coin of care per craft. Uses the observed 60-second gather cooldown, 60-second parts timer, two-wood input, ten-Coin NPC output, daily unit/gross quotas and starting cash 20 or 100. No starter stock, no food/gas, no claim of live player timing or automatic production. Asserts cash, inputs, outputs and slot bounds for all 16 combinations.

| Schedule | Parts sold in 600s | Cash net | Adjusted net | Time to complete 12 sales |
| --- | ---: | ---: | ---: | ---: |
| Sequential, 1 slot | 5 | 45 | 35 | 1320s |
| Overlap, 1 slot | 7 | 63 | 49 | 990s |
| Overlap, 3 slots | 8 | 72 | 56 | 840s |

Both initial capital levels yield identical results. The adjusted net deducts the wood sale opportunity, while cash net does not. The three-slot plan increases ten-minute adjusted income by 60% against the corrected sequential baseline, not the obsolete 21-Coin baseline. All schedules finish their first sale at modeled second 110. At 60 minutes each schedule reaches the same NPC sale limit (12 parts), with 108 cash net and 84 adjusted net. Parallelism saves time, not additional daily NPC revenue. These are feasible greedy schedules, not proof of a global optimum. No leftover materials or unfinished jobs in these runs.

Next compare equivalent event timing for Farmer, Rancher and Chef before changing prices or introducing a production planner. Existing signed run 49064112875 was still active and public preflight passed when reviewed; this diagnostic and documentation do not trigger another CI run. No production code, quota, signing, wallet or deployment changed.

### 14.17 Signed livestock and workshop results; apiary financing via P2P

Run [49064112875](https://github.com/ntfound-dev/Growhaven/actions/runs/49064112875) passed unsigned preflight, both integrated price/capital diagnostics, the wheat/bread cycle, managed hen and cow production, manure/compost, actual parts settlement and paid NFT repair with replay rejection. The compost readiness checks confirmed warehouse 27/48 and a reached chain deadline. The signed job then failed on the second hen batch's NPC sale after 18 minutes, not on production or NFT repair. Prior Rancher sales total 11 units (4 wood, 2 eggs, 1 fertilizer, 2 milk, 2 fertilizer); the next two eggs exceed the 12-unit shared daily limit.

The revised fixture explicitly rejects that sale and checks unchanged stock, balance, and Coin supply. It then settles a real two-egg Chef order at 28 Coin, between the NPC sale value 26 and purchase cost 30. Both sides improve their reference price by two Coin, without minting Coin. Rancher cash moves 28 to 56, Chef 56 to 28. After the 38-Coin hive/colony purchase, six-Coin flower order and eight-Coin honey order, expected balances are Rancher 20, Chef 20, Farmer 7, Craftsman 29. Farmer flower growth and the second hen production wait now overlap on separate wallets; both contract timers are preserved. The new price is an illustrative voluntary order, not a default price. Existing NPC cap, production, safety assertions and deployment rules are unchanged. The corrected apiary continuation remains pending signed CI; do not mark it passed yet.

### 14.18 Quota-reserved parallel production comparison

Executed economy-parallel.py locally against the original signed quote artifact 16652669513, with the previously executed Craftsman pipeline. This comparison reserves the projected NPC sale units and gross of pending batches before starting another batch. It prevents quota overcommit in the model, without prohibiting voluntary stock production in the real contract. One Farmer plot, one hen and cow with a fixed mixed basket (up to three jobs each), three Chef slots and three Craftsman slots. No free starter stock; maintained wheat fertility, healthy animals, one modeled Coin care per production batch. Farmer/Rancher/Chef use 15 seconds each for modeled start and finish including sale, Craftsman retains the explicit 30-second gather and 10-second start/finish/sale actions. These are illustrative action costs, not measured labor or transaction latency.

| Capital | Window | Schedule | Farmer | Rancher | Chef | Craftsman adjusted | Median gap |
| ---: | ---: | --- | ---: | ---: | ---: | ---: | ---: |
| 20 | 600s | Sequential | 59 | 64 | 90 | 35 | 46.34% |
| 20 | 600s | Parallel | 59 | 79 | 90 | 56 | 30.43% |
| 100 | 600s | Parallel | 59 | 96 | 90 | 56 | 28.86% |
| 20 or 100 | 3600s | Both | 88 | 96 | 90 | 84 | 7.87% |

All eight cases completed with zero unfinished jobs and cash/quota conservation assertions passed. At capital 20 with parallel schedules, last sale times in the 3600s window are Farmer 900s, Rancher 630s, Chef 270s and Craftsman 840s; modeled active action times are respectively 360, 180, 180 and 720 seconds. Equal daily net does not imply equal active effort. At capital 100 Rancher last sale occurs at 495s and Chef 210s; additional working capital buys earlier parallel starts, not more long-window NPC revenue under these selected baskets.

The 10% target is met only for the selected long-window pre-food model, not for short sessions, recurring living costs, real demand or equal active work. This is a greedy feasible schedule, not global optimization. Next focus on effort-to-revenue and affordable P2P meals instead of increasing general NPC emissions. The current signed apiary run 49066050714 was active at review, and its unsigned preflight failed; this standalone change does not retrigger it. No prices or contract parameters changed.

### 14.19 Workshop batch interaction

The canonical contract already exposes StartCraftBatch and FinishCraftBatch (up to three jobs); the active estate Workshop view only offered individual start/collection. The UI now offers an explicit two- or three-parts batch when the selected free station, other free stations and actual wood stock allow it. At Pickup it offers a batch of ready ordinary products within remaining warehouse capacity. NFT tools and fences continue through their individual settlement commands. Primary Craftsman and known modern scene realms only; existing individual actions, physical bench checks, wallet/session submit path and contract preflight remain authoritative. No timer, recipe, yield, quota or Coin issuance change. Batch interaction reduces transaction count, not the per-job work effects or input cost. A 12-part day using four full batches can reduce start/finish calls from 24 to 8, subject to material availability and synchronized job readiness; this is a theoretical maximum reduction, not a measured gas saving. Pure selection tests cover material, free-slot, readiness, capacity, mask and NFT exclusion. Full UI/runtime verification remains pending. The signed apiary run was active during review.

### 14.20 First-meal affordability and production reserve

Computed from the signed CI artifact 16652669513 (economy-quotes.tsv): initial free wallet 20 Coin; wheat seed 4; hen corn replacement 8; cow corn replacement 16; two wheat input costs 14 at NPC purchase or can transfer at 13 in the illustrative P2P order (Farmer's NPC sale value is 12). Bread restores 30 satiety; the existing emergency recovery restores only up to 15 under the current terms, and low-needs threshold is 20.

| Player's next production | Cash reserve | Maximum affordable meal before production |
| --- | ---: | ---: |
| Farmer, one wheat seed | 4 | 16 |
| Rancher, one hen corn input | 8 | 12 |
| Rancher, one cow corn input | 16 | 4 |
| Craftsman, gather wood | 0 | 20 |

These are minimal replacement-input reserves, not complete costs (exclude care, gas, storage and other materials). Starter feed can postpone cash replacement but must not be treated as recurring free production. With two wheat costing 13 and strictly positive direct Chef margin, the minimum illustrative integer bread price is 14. Farmer can pay 14–16 while retaining the seed reserve; hen/cow replacement reserves cannot coexist with that same meal on a 20-Coin wallet. If NPC bread demand remains available at 30, Chef also faces an opportunity gap; a positive direct margin does not guarantee willingness to sell cheaply. This is an arithmetic feasibility result, not a mandatory menu price.

Next evaluate a small serving using one wheat with proportionate satiety and a voluntary low price, or an earned first-sale recovery path before meal purchase. A candidate one-wheat serving priced 8–9 would leave 11–12 Coin for the hen route; it would not fund the cow replacement reserve. A half-size serving restores less satiety and may require repeat purchases, so compare cost per restored satiety and subsequent liquidity, not the sticker price alone. No new item, faucet, price, or contract rule is approved by this diagnostic. Verify any later candidate against actual recipe, storage, food needs, NPC quote and P2P settlement tests.

Frontend run [49066690064](https://github.com/ntfound-dev/Growhaven/actions/runs/49066690064) passed 600/600 including workshop batch selection; API and Backend passed, Browser V0.1.3 passed, general Browser remained active. Signed apiary run [49066050714](https://github.com/ntfound-dev/Growhaven/actions/runs/49066050714) was still active; unsigned preflight failed with read-only Onyx status timeout after retry. Do not infer a contract failure from that network timeout.

### 14.21 First-sale financing versus smaller portions

Executed the standalone economy-first-meal.py diagnostic locally against signed artifact 16652669513. It covers 32 affordability cases (four production routes, four bread prices and two modeled care costs), two Chef self-consumption cases and two hypothetical half portions. It does not add a recipe or change the economy. Each route starts with 20 Coin, excludes starter gifts, purchases replacement materials, completes one healthy batch and sells the output at the reference NPC price. Craftsman gathers two wood before parts production; zero cash material cost does not mean zero labor or wood opportunity cost.

| Route | Cash after first sale, with 1 Coin modeled care | Maximum meal before first sale | Maximum meal after first sale |
| --- | ---: | ---: | ---: |
| Farmer | 27 | 15 | 22 |
| Rancher hen | 37 | 11 | 28 |
| Rancher cow | 35 | 3 | 18 |
| Craftsman | 29 | 19 | 28 |

The maximum preserves the next batch's replacement inputs plus one modeled Coin care. A Chef first selling bread at 30 has 35 Coin; producing and consuming the next loaf costs 15 including illustrative care, leaving 20, enough to repeat. This assumes successful immediate NPC sale and available quota, no gas, healthy output and sufficient needs to complete work; it is not a signed trace or guarantee for a hungry or low-demand player.

A hypothetical one-wheat portion restoring 15 satiety at price 8 or 9 leaves 12 or 11 Coin, sufficient for one hen input and modeled care. Two such portions restore the same satiety as bread but cost 16 or 18, leaving 4 or 2 Coin. With a seven-Coin NPC wheat input the direct Chef margin is only one or two Coin before other costs. With two wheat traded for 13 the two-portion direct margin is three or five before other costs. Do not add this item solely because a single serving is affordable; compare total nutrition, transaction fees and demand.

Prefer a voluntary first-sale guidance path and a clearly stated input reserve before introducing new recipes or subsidies. A new player's free starter supplies remain available; this diagnostic intentionally does not depend on them. Preserve existing recovery, market and profession rules. No CI retrigger or production deployment is required for this standalone analysis.

### 14.22 Player meal purchase guidance

The active player Cafe service panel now displays the remaining Coin after each quoted meal purchase (bag or dine-in), alongside a reminder to retain working capital and sell goods first if necessary. It uses the player's current displayed Coin and the actual loaded Cafe menu price, not candidate NPC prices or a fabricated input reserve. Invalid or insufficient balances fail closed; existing physical/service, stock, queue, capacity and signing controls remain authoritative. This is an informational aid, not a mandatory cash floor or restriction on player trade. The browser fixture now checks the exact remaining balance of 45 after a 5-Coin meal on a 50-Coin wallet and retains the original purchase command assertion. CI validation pending; no recipe, food effect or economy contract changed.

### 14.23 Second hen care cooldown

Run [49066050714](https://github.com/ntfound-dev/Growhaven/actions/runs/49066050714) reconfirmed the signed wheat/bread, hen/cow, compost, parts and paid repair paths, but failed before the second hen feeding at WaterLivestock ("animal water unavailable"). Section 14.17 overlapped the flower growth and livestock cycle, inadvertently moving the second watering ahead of the existing 300-second cooldown. The fixture now parses LivestockStatus, verifies an idle healthy hen and collected manure, and waits until the recorded water and feed deadlines have passed on the local chain. Compost uses the same bounded read-only deadline helper. No retry of a failed state-changing call, synthetic time, extra Coin or change to the contract. P2P egg settlement, apiary purchase and honey/drink assertions remain pending. The public preflight independently timed out. Only the current candidate workflow is affected.

### 14.24 Additional P2P meals instead of displaced NPC bread

Executed economy-food-sourcing.py locally with signed artifact 16652669513 and the existing adaptive-capital replay. Compare seven daily maintained baskets at 20 and 100 initial Coin, with four illustrative bread prices. The alternative retains the base six Chef NPC bread sales, reallocates two Farmer wheat from the modeled NPC sales to a 13-Coin P2P input order, and makes an additional loaf for each requested meal. Each extra recipe consumes the actual inputs, adds two work actions and one modeled care Coin, and reserves 75 seconds of a 3600-second Chef window (including base jobs conservatively timed sequentially). No duplicate wheat, bread, NPC sale, or P2P payment. The original replay remains unmodified.

| Capital | Bread price | Original median gap | Additional P2P meal gap |
| ---: | ---: | ---: | ---: |
| 20 | 16 | 39.83% | 15.44% |
| 100 | 16 | 36.93% | 14.85% |
| 20 | 22 | 25.17% | 48.12% |
| 100 | 22 | 33.64% | 41.49% |
| 20 | 28 | 16.61% | 86.27% |
| 100 | 28 | 21.21% | 75.36% |
| 20 | 30 | 28.81% | 100.44% |
| 100 | 30 | 22.58% | 87.79% |

At price 16 and capital 20, seven-day adjusted net moves from Farmer/Rancher/Chef/Craftsman 488/577/290/476 to 511/577/628/476. Gross NPC issuance increases from 3828 to 4212 (+384); at capital 100 it moves from 3864 to 4230 (+366). This is relative to the displaced-bread baseline, not new per-trade issuance: the alternate retains NPC bread sales and removes the NPC wheat sales that supply the extra meals. All eight cases satisfy aggregate cash, wheat diversion and time invariants; no missed meals in the additional-production cases. These results still do not meet the 10% parity target. Higher meal prices amplify Chef advantage. The model is a daily accounting reallocation, not a chronological signed trade: actual Farmer delivery before Chef preparation, intermediate liquidity, inventory, needs, gas, demand and quota constraints must be validated before claiming operational feasibility. No prices or new production rules implemented.

Next compare partial redirection versus additional production (and NPC issuance) instead of raising all prices. Signed run 49067318083 remains the sole active economy validation at review; no additional CI trigger.

### 14.25 Mixed meal sourcing under comparative issuance bounds

Executed economy-food-mix.py locally against signed artifact 16652669513. Sweep 15 voluntary bread prices (16 through 30) and 31 cumulative additional-loaf limits (0 through 30) over seven days, each at initial capital 20 and 100: 465 joint policies, 930 simulations. The greedy policy uses additional player-sourced wheat first until its limit, then reallocates existing bread sales. Each extra loaf consumes two wheat, one modeled care Coin, two work actions and 75 modeled seconds. Other meals displace NPC bread sales. Checks aggregate cash, nonnegative balances and issuance, available wheat, and production time. Select only zero-missed-meal policies; minimize the worse relative median gap across the two capital groups under each illustrative cumulative gross NPC issuance constraint.

| Maximum issuance increase vs base | Price | Extra loaf limit | Worst actual increase | Worst median gap |
| ---: | ---: | ---: | ---: | ---: |
| 0% | 28 | 0 | 0% | 21.21% |
| 2% | 26 | 4 | 1.88% | 18.00% |
| 5% | 23 | 8 | 3.76% | 15.42% |
| 10% | 16 | 19 | 8.15% | 12.26% |

The best 10%-bound policy gives adjusted seven-day net Farmer/Rancher/Chef/Craftsman of 507/577/564/476 at capital 20, and 507/608/578/476 at capital 100. Gross NPC issuance 4140/4176 versus base 3828/3864. No policy in this grid reaches the 10% parity goal. This is a comparative cohort accounting bound, not a global on-chain emission limit, inflation estimate, automatic pricing or a claim of optimality for other production schedules. The baseline is the adaptive 16-Coin displaced-bread case. The model retains the prior daily reallocation limitations; does not prove intermediate liquidity, player demand or signed execution. Do not change NPC prices or quotas from this result alone. Next examine earned service revenue and real production input substitutions, especially for Craftsman, rather than assuming a larger issuance allowance.

Signed economy run 49067318083 remained active at review; unsigned preflight failed. Frontend, API, Backend and Browser V0.1.3 for 94760d5 passed; general browser still active. This standalone diagnostic does not request another CI run or deployment.

### 14.26 Optional repair service sensitivity

Executed economy-repair.py locally against signed artifact 16652669513, using the original fixed-tier seven-day maintained food cases, not the adaptive mixed-meal model. For optional egg basket and milk bucket upkeep, assume ten starter charges and one charge per completed collection. Schedule a repair only before a subsequent day's basket would exhaust remaining charges, adding ten charges. The actual contract repair consumes one seller Part and transfers the quoted Coin payment; worn-out tools do not prevent managed animal collection (the tool grants an energy bonus). No extra output or value for the energy bonus is credited. The model redirects one otherwise NPC-sold Part per service, with daily stock and cash checks, and verifies aggregate cash reduction of 10 Coin per repair from displaced NPC sales. This is a post-production accounting sensitivity, not new signed execution or measured demand.

At bread 22 and repair 12, four services over seven days give the following adjusted net:

| Initial capital | Farmer | Rancher | Chef | Craftsman | Max median gap | NPC issuance reduction |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 20 | 440 | 409 | 410 | 442 | 4.00% | 40 |
| 100 | 440 | 536 | 418 | 442 | 21.54% | 40 |

The Craftsman receives 48 Coin but gives up 40 Coin in NPC sale proceeds, so the incremental adjusted benefit is only 8 Coin; Rancher pays 48 Coin. At repair 20 and bread 22 the best joint fixed-tier two-tool case has a worst gap of 11.53% (20: 440/377/410/474; 100: 440/504/418/474). This does not establish an optimal price or willingness to pay; do not impose repair charges or make service compulsory to force parity. The daily sensitivity assumes the original baskets remain feasible and does not model wear-related energy, changes in demand, travel, gas, or adaptive capital.

Signed onboarding run [49067318083](https://github.com/ntfound-dev/Growhaven/actions/runs/49067318083) succeeded including the complete apiary path: paid egg order after NPC quota rejection, flower delivery, honey and wax collection and duplicate rejection, paid honey order, honey drink preparation and consumption, and supply conservation. Public unsigned preflight failed separately. Frontend, Backend, API and Browser V0.1.3 for 94760d5 passed; general Browser had one desktop estate visual failure (Quest road blocked, waypoint timeout), and one desktop Onyx job cancelled. No contract or frontend changes in this diagnostic, no extra CI requested or deployment.

### 14.27 NPC resale boundary and market-only goods

Extend the existing disposable candidate VM regression (LocalTestNPCEconomy), rather than modify the legacy contracts or add a second workflow. For each of the four professions, test all twelve dual-quoted commodities through actual buySupply/sellProduce helpers, both the same UTC day and across the next reset: 96 round trips. Require strict positive buy/sell spread, exact stock and balance changes, issuance/spending ledger deltas, correct general purchase quota (including independent Farmer fertilizer allowance), sale quota, daily gross budget and atomic rejection of a repeat sale without stock. Additionally test nine player-market-only goods for each profession (36 cases), confirming that even stocked goods cannot be bought or sold through NPC and no Coin or stock changes. Fixtures are synthetic isolated farms; global counters are restored, no public state or price changes.

This does not prohibit voluntary P2P resale: purchased player stock may still be sold to the NPC within the buyer's quota, including Farmer's larger unit allowance. That is a distinct economic exposure, not a profitable direct NPC round trip. Preserve legitimate market trade; audit provenance-independent demand, starter-account abuse and aggregate issuance before choosing a restriction. This regression is committed but not yet executed on the candidate VM. The existing signed apiary success remains evidence for its earlier revision; no new release is authorized.

### 14.28 Bounded NPC regression execution

Run [49081491295](https://github.com/ntfound-dev/Growhaven/actions/runs/49081491295) passed unsigned preflight but the combined synthetic regression exhausted the 100,000,000 gas transaction budget (reported 195,384,126 used). The 132 cases are now split into sixteen local-only signed calls: three groups of four dual-quoted items with both sale times, and one group of nine market-only goods, per profession. The original economic regression stays a separate call. All assertions, isolated fixtures and ledger restoration are retained. No production gas limit, public interface, NPC rule, or old release changes. Candidate VM execution still needs verification.

### 14.29 Productive expansion audit baseline

Canonical expansion terms: Farmer land 60 Coin per property, maximum 24 slots; facility 50 Coin per upgrade, maximum level 6; warehouse 40 Coin per upgrade, 48 base capacity and 240 maximum. Ranch species rights independently raise capacity 3 → 6 → 12 → 24 at 60/120/240 Coin (420 total per species, not counting animals). Hive 20 and colony 18 Coin. Property capacity is not a filled productive slot. NPC purchase and sale ceilings do not scale with these upgrades. More production capacity can shorten a capped NPC session but does not by itself grant additional NPC revenue. P2P demand, input availability, inventory, timers and actual utilization govern incremental returns. Do not calculate payback from gross sales or count unsold output as cash. Next quantify marginal net returns at equivalent invested capital; no new prices proposed.

### 14.30 Closing review: marginal investment and release gate

The basic maintained one-hour baskets are within 7.87% of their median (88/96/90/84 adjusted Coin). This is a limited pre-food reference, not proof of profession parity at all progression levels. The seven-day food and mixed-sourcing diagnostics do not establish robust <=10% parity across both capital tiers. Avoid using a favorable single case as a release certificate.

Incremental investment sensitivity uses existing candidate costs and illustrative voluntary P2P prices from earlier scenarios. Each row assumes one additional completed, fully sold batch that would not have been possible without the investment; no existing sale is displaced. Deduct replacement input, wood opportunity where applicable, and one illustrative care Coin per batch. No unsold manure/wax revenue. No NPC issuance from these player payments. These are arithmetic break-even batch counts, not forecast days or comprehensive net profits.

| Investment | Capital Coin | P2P gross/batch | Modeled cost/batch | Contribution/batch | Break-even extra batches |
| --- | ---: | ---: | ---: | ---: | ---: |
| Farmer extra land | 60 | 13 | 5 | 8 | 8 |
| Rancher extra hen in existing capacity | 12 | 28 | 9 | 19 | 1 |
| Rancher first expanded hen after three occupied slots | 72 | 28 | 9 | 19 | 4 |
| Chef extra slot (16-Coin bread) | 50 | 16 | 14 | 2 | 25 |
| Chef extra slot (22-Coin bread) | 50 | 22 | 14 | 8 | 7 |
| Craftsman extra slot | 50 | 11 | 3 | 8 | 7 |
| Apiary hive and colony | 38 | 8 | 4 | 4 | 10 |

Farmer uses one seed at 4 and two wheat sold as a 13-Coin bundle; Rancher uses one corn at 8 and sells two eggs at 28. The 72-Coin expanded-hen example combines first 60-Coin species right and one 12-Coin hen after existing three slots are occupied. Buy animals in existing free capacity first; rights alone do not produce anything. Chef uses two wheat bought for 13; Craftsman uses two gathered wood worth two Coin in alternative NPC sales; apiary uses one flower valued at three Coin and sells two honey for eight. All exclude full water, fertility, durability, food, network gas, active effort and demand; the one-Coin care allowance is not a contract fee. If no incremental buyer exists and the NPC cap is already reached with the same product mix, incremental cash revenue is zero and there is no finite cash payback from that capacity alone. At one sold extra batch per day the arithmetic batch count equals days; at zero there is no payback. Do not introduce a guaranteed return or automatic NPC quota increase.

Closing decision: preserve the current candidate price schedule, profession exclusivity, starter grants, player-chosen market prices and independent existing quotas. No additional prices or production rules approved. Stop speculative recalibration; retain the tested baseline. Release gate remains open: latest signed shard regression must complete successfully; public deployment metadata and exact immutable release must be verified; full post-food parity, real demand and aggregate abuse risks remain unproven. Public unsigned preflight for run 49082483064 passed, signed execution was in progress during review. No deployment or broadcast authorization. Further calibration should use concrete player observations or a separately approved economic target, not endless price sweeps.

### 14.31 Final CI evidence and remaining release gates

Run [49082483064](https://github.com/ntfound-dev/Growhaven/actions/runs/49082483064) at source commit 413a03eb941b85093c89daaad99e9f6c93c8b501 completed successfully in both signed-onboarding and unsigned-preflight jobs. All sixteen NPC resale shards passed, covering 96 round trips and 36 market-only rejection cases, followed by the existing shared-budget, onboarding, food, livestock, repair and apiary checks. This resolves the gas-limit failure in section 14.28 without changing gameplay rules. The prior frontend regression passed 602/602; Browser V0.1.3 passed, and 11 of 12 general Browser jobs passed (Onyx desktop was cancelled).

Preflight observed both candidate World and Market namespaces absent at Onyx height 1825468. The unsigned bundle remains development-incomplete and broadcastAuthorized=false. World source size 387720 bytes; Market 22007 bytes; indicative combined source deposit 40972700 ugnot at 100 ugnot/byte, not a verified deployment fee or gas quote. The preflight's blocked list still includes direct-call/cross-role review, migration policy, frontend economy route, public simulation, release audit, social verification, economy parity/stress and fresh-namespace verification. Some have local evidence, but the manifest is not an authorization to clear them. Keep the audited parameters frozen; no further economic price sweep or redundant signed CI is required for this documentation update. Do not deploy an immutable package solely because the local tests pass.

### 14.32 Single game realm architecture decision

User elected to consolidate World and GROW settlement before deployment, avoiding an intermediate Market deployment. Existing GROW GRC20 stays separate and retains its identity and balances. Source remains modular. A new unsigned assembler, prepare-unified-economy-release.py, reuses the exact audited split economy source, combines the six settlement files under the World package, namespaces private settlement symbols, replaces the eight cross-realm mutation callbacks with private helpers, and retains the public paid settlement entry points and token calls. Duplicate declarations, unexpected guards, missing callers or remaining old Market authority references reject assembly. Prior release builders and the previously passing split candidate remain unchanged for reproducibility. This is an implementation candidate, not validated compilation or a deployed release. Before adopting it, run assembly and VM compilation, prove direct callers cannot access private helpers, test exact GROW allowances, escrow, NFT, conversion, service payment and rollback, adapt frontend and preflight to one realm, and verify fresh namespace. Do not change economy parameters or authorize broadcast. GROW escrow and conversion liabilities must remain separately accounted even if they share the World realm address.

### 14.33 Mainnet design requirements: productive NFT traits, GROW staking and daily NPC orders

Unified realm compile run [49087208722](https://github.com/ntfound-dev/Growhaven/actions/runs/49087208722) passed. Signed settlement, migration, frontend routing and public release checks remain separate gates.

The user adds three economic requirements for mainnet: productive NFT uniqueness, bonuses for players staking GROW, and daily NPC tasks that promote cooperation between professions. The earlier starter-only parity model is therefore a baseline, not the final economy. These are requirements for the next candidate; no new effect percentages, stake amounts, lock periods, payouts, reward rates or funding commitments have been approved.

**Productive NFTs.** Preserve ownership, role, equipment, capacity and durability checks. Define meaningful, bounded traits per productive NFT or class: yield, efficiency, input savings, work time or upkeep, depending on its actual function. Increased Coin earnings should arise primarily from successful production and sales, not an unconditional Coin grant for holding an NFT. Keep cosmetics nonproductive. Avoid arbitrary random rewards, duplicate bonuses from listed/transferred/unequipped assets, and unlimited stacking. Record trait terms and provenance on-chain, with deterministic integer arithmetic and a bounded combined effect. A transfer must not duplicate active equipment benefits. Compare marginal earnings and replacement/repair cost across all four professions at comparable investment, including the free starter baseline. Preserve NPC gross and unit quotas unless a separately tested policy changes them.

**GROW staking.** A proposed game benefit requires actual custody/lock proof of GROW, not a wallet balance snapshot. Prefer a bounded gameplay bonus earned by completing eligible work or daily orders; mere token ownership must not generate unlimited Coin. If a GROW payout is later chosen, it must draw from an explicitly funded, bounded budget, never new minting or conversion/order reserves. Keep staked principal, pending withdrawals, conversion reserve, order escrow and reward liabilities separately reconciled even in one realm. Verify exact allowance, entry/exit, minimum lock, cooldown, double use of stake, withdrawal rights, failed settlement, reserve exhaustion, late entry and multi-account abuse. Terms and reward rates must be approved separately; no promised yield. The existing seasonal GROW rewards are not proof of implemented staking. No staking entrypoint was identified in the current contract review.

**Daily NPC requests.** Existing CompleteQuest supports a 3-Coin daily work reward after two recorded work actions and a separate 4-Coin community wood contribution, both subject to reward budgets. It is not yet a cross-profession daily order board. Extend the existing quest system rather than build a duplicate faucet. Candidate daily task templates:
- Farmer: supply harvested crops for village kitchen or ranch orders; source fertilizer from Rancher and equipment from Craftsman when useful.
- Rancher: supply eggs, milk or honey; acquire feed or flowers from Farmer and repair services from Craftsman.
- Chef: supply prepared meals using real Farmer/Rancher ingredients, with player-demand recipes.
- Craftsman: supply parts, fences, equipment or eligible repair work using real wood/fiber or other materials and food.

Use explicit task quantity, expiry, profession, input provenance or verified completed trade/production evidence where relevant, settlement, single-claim ID, and atomic delivery/consumption. Do not count a circular transfer, self-trade, cancelled order, uncompleted job or a repeated receipt as qualifying activity. An NPC task payment must be included in the existing bounded issuance/recycling model; avoid paying both the task and ordinary NPC sale for the same delivered stock. Preserve a reasonable fallback where player counterparties are unavailable; do not make progress depend on a particular wallet or force purchases from a sparse profession. Reward allocation must scale without a first-come rush or unchecked population-based issuance. Any change to reward budgets needs a supply audit.

**Mainnet validation scope.** Test 100/1000/10000/100000 players over 30/90/180/365 days in a separate deterministic simulation before a final parameter decision. Include uneven role populations, 20% and full participation, inactive/empty markets, free vs upgraded equipment, actual NFT trait effects, unstaked vs staked players, task demand and settlement, consumption and working capital, treasury depletion and attempted multi-account farming. Measure per-role net Coin after costs, missed meals/tasks, time and capital invested, total Coin issued/spent, stock and unsold output, GROW custody/reward liabilities and conversion coverage. Compare equal investment groups rather than requiring an upgraded player to earn exactly the same as a new player; preserve viable progression for unstaked free players. No claim of completed long-horizon simulation or mainnet readiness. Establish explicit release gates and choose bonus caps from results, not speculative percentages.

### 14.34 Mainnet aggregate sensitivity: NFT, stake and NPC task budgets

Added economy-mainnet-sensitivity.mjs; 96 deterministic scenarios (four population/horizon pairs, three role distributions, two activity levels, four hypothetical bonus combinations). Executed the same model in the development session using the four maintained recurring capital-100 portfolio rows from signed artifact 16652669513. The script accepts the original portfolio JSON. Each active player repeats a fixed healthy one-hour daily basket, has one modeled meal demand, and half of active players are hypothetically enhanced. NFT sensitivity discounts only actual material expense by 5% or 10% (integer per player), NOT an implemented trait; this intentionally exposes the disadvantage for wood-gathering Craftsman whose baseline has zero material cash expense. Stake sensitivity adds one Coin to the existing three-Coin daily task for enhanced players, within the existing 100-Coin base and 25% eligible spending recycling budget and 3M daily ceiling. Task eligibility is assumed for every active worker, not a verified cross-profession task. The aggregate budget allocator is not a per-wallet claim implementation. P2P substitutes existing wheat, bread and optional parts transactions; it does not create output or Coin. One fixed meal daily is a demand proxy, not satiety, chronological liquidity or complete cost modeling. No GROW stake principal or reward funding is assumed.

Selected 100,000-player, 365-day, full participation scenarios; role order Farmer/Rancher/Chef/Craftsman:

| Role mix % | NFT discount / stake bonus | Adjusted Coin/player/day | Max median gap | Net Coin added | Missed modeled meals |
| --- | --- | --- | ---: | ---: | ---: |
| 25/25/25/25 | 0% / +0 | 75.00/75.90/45.00/65.10 | 35.76% | 2600625000 | 0 |
| 25/25/25/25 | 5% / +1 | 77.00/77.90/47.50/65.60 | 33.38% | 2664500000 | 0 |
| 60/20/10/10 | 0% / +0 | 79.78/85.68/29.00/74.98 | 62.52% | 2839700000 | 14600000 |
| 60/20/10/10 | 5% / +1 | 81.78/87.68/31.50/75.48 | 59.94% | 2909050000 | 14600000 |
| 40/30/5/25 | 0% / +0 | 85.96/92.11/29.00/81.33 | 65.33% | 3277700000 | 25550000 |
| 40/30/5/25 | 5% / +1 | 87.96/94.11/31.50/81.83 | 62.90% | 3337925000 | 25550000 |

All 96 cases conserve aggregate Coin and bound daily recycling. These are sensitivity calculations, not forecasts, and omit per-wallet starting liquidity, stock carry, gas, full consumption, NFT capacity, task provenance, staking custody and actual market demand. Conversion ceiling is the existing 100 GROW per fixed 30-day epoch, 1 GROW per wallet; at most 100 fully capped wallets per epoch, and no payout without funding. The horizon estimate assumes an epoch-aligned start and replenishment, not guaranteed redemption. Do not choose bonus percentages or deploy from this diagnostic. Next implement actual task evidence and bounded profession-specific productive traits, then staking custody with separate liability accounting; signed tests and chronological market simulation remain required.

### 14.35 Daily village requests: first unified candidate implementation

Add daily-requests.gno to the unsigned unified realm only. Rotate one NPC-priced commodity by permanent profession, UTC day and player profile ID; the request requires a same-day primary production completion, existing two-work threshold and a settled qualifying cross-profession Coin trade through existing order/Cafe hooks. Deliver exactly one unit at the canonical NPC quote and consume the existing 3-Coin daily quest claim in the same transaction. Existing sale unit and gross caps and quest recycling budget apply. Normal daily work quest remains a fallback and cannot be claimed in addition. No new Coin issuer, extra payout, new global budget or staking bonus. Public claim binds the expected UTC day, item and actual caller; state remains constant-sized per player. Existing trade evidence proves a matching completed trade, not fungible stock provenance or unique humans. This first implementation does not track GROW trades or barter, guarantee availability of a counterparty, change task rewards, or resolve first-come budget allocation. Unit tests cover rotation, old evidence, missing evidence, stock/payment/supply delta, shared daily replay and exhausted reward budget. CI and actual signed integration remain pending. No deployment.

### 14.36 First productive NFT trait in unified candidate

Unified CI [49089075240](https://github.com/ntfound-dev/Growhaven/actions/runs/49089075240) passed the daily request unit cases. Add a provisional endurance attribute for crafted professional tools (deterministic 1, 2 or 3 energy per successful charge based on token ID; starter remains zero extra). Existing per-kind effects, ownership/role checks, equipped/listed checks, repair rules and durability remain. One charge is consumed per successful use; last charge unequips, and energy is capped at 100. The attribute persists with the record across ownership and repair. ProductiveToolTrait reads kind, attribute, durability and equipped state. No Coin mint, direct output multiplier, NPC quota increase, random sale or staking benefit. The numeric range is a conservative test candidate, not calibrated final rarity or approved mainnet bonus. Sequential crafting can target predictable IDs; do not market it as random rarity. Unit coverage includes four representative profession tools, all grades, exhausted, listed and unequipped states, and energy cap. Signed mint/equip/transfer/repair paths and equal-investment economics remain unverified. Other productive NFT classes still need traits. No deployment.

### 14.37 Expansion and livestock NFT traits

Unified compile and unit run [49089192789](https://github.com/ntfound-dev/Growhaven/actions/runs/49089192789) passed crafted-tool trait checks. Add deterministic provisional 1–3 second duration reduction for an owned, unlisted paid land, Chef or Craftsman expansion NFT, applied only to its indexed slot when starting a unified land crop, kitchen recipe or standard craft job. Starter slots stay at existing duration; no reduction below 10 seconds is introduced. The managed hen/cow collection path adds 1–3 capped energy for nonstarter animals, after successful output collection; explicitly mark free starter animals at mint so they receive no extra trait effect, even after transfer. Neither change increases NPC limits, output count, Coin issuance, feed cadence or animal capacity. Existing tool effects remain; property and livestock read methods expose trait terms. Token ID-derived grades are predictable, not random rarity. This stage does not cover apiary, all legacy production paths, Rancher expansion rights or every NFT mint/settlement path. Unit tests cover grade bounds, starter/invalid slots, energy cap and unsupported species; actual ownership, transfer, listed-slot timing, all mint paths and balance across investments require signed integration. CI pending for this revision. No deployment or final mainnet trait approval.

### 14.38 Apiary trait and first stake custody implementation

Unified unit run [49089383956](https://github.com/ntfound-dev/Growhaven/actions/runs/49089383956) passed estate and livestock checks. Extend the existing livestock trait to honey collection from owned, unlisted colonies; output and feed terms stay unchanged. Add an unsigned single-position GROW stake candidate: provisional 10–10,000 GROW, seven-day minimum lock, 24-hour warmup, full principal return after unlock and exact manual allowance. No APY, payout in GROW, new Coin or administrator withdrawal. An eligible player receives at most three energy after successful ordinary daily quest OR daily NPC request, with the existing shared once-per-day claim and energy cap. Unlocked but unwithdrawn positions remain eligible; withdrawal removes eligibility. No separate reward liability. Combined custody includes conversion pool, order escrow and staked principal; all existing settlement custody checks now include stake and total capacity, and legacy GrowCustodyState unallocated amount excludes stake. GrowStakeCustody exposes all three obligations explicitly. Terms are provisional, not approved or deployed. Unit coverage is boundary/accounting only; actual signed deposits, exact allowances, withdrawals, failed transfers, interleaved conversion/order escrow, session behavior, duplicate daily bonus, full reserve audit, frontend and economic calibration remain mandatory. No broadcast.

### 14.39 Signed custody evidence and daily bonus regression

Run [49089902166](https://github.com/ntfound-dev/Growhaven/actions/runs/49089902166), commit ac44298, passed all five unified unit tests and the signed two-wallet custody scenario. The node was disposable localhost; the time fixture advanced only the tested stake timestamps to the withdrawal boundary. A real 10 GROW stake, 5 GROW conversion funding and 2 GROW order escrow coexisted. Exact allowance, minimum stake, duplicate stake, premature/wrong-wallet withdrawal, full return and replay rejection passed; remaining pool/escrow and Coin supply reconciled. Extend that same signed test with a fixture for daily work/trade evidence, starting energy and one commodity. Exercise actual public quest calls, compare a mature staker's energy with an unstaked player's normal reward, verify both directions of shared claim rejection, stale request rejection, exact Coin issuance and unchanged three-way custody. This is not proof of actual production/trade provenance or full seven-day elapsed time. New bonus regression pending CI. No Coin staking reward is introduced yet; evaluate a shared-budget bonus only after this test. No deployment.

### 14.40 Provisional recycled staking Coin reward

Run [49090033121](https://github.com/ntfound-dev/Growhaven/actions/runs/49090033121) passed signed daily energy reward, unstaked fallback and replay checks. Introduce a provisional maximum one extra Coin per successful ordinary daily quest or NPC request for an eligible staker. The same daily claim and an additional per-player day marker prevent double bonus. The bonus uses only unused 25% eligible spending recycling (conversion burns excluded), never stake principal, conversion reserve, order escrow or additional baseline allowance. Count bonus payouts separately by UTC day and subtract them from the common three-million daily ceiling; normal quest base remains 100 Coin and three-Coin reward. If no recycled allowance or balance room exists, normal quest and energy bonus still succeed. The new bounded issueCoin call is a deliberate unified-only issuer, tracked as grants and daily recycled issuance; audit this sixth source file/call path separately before any release. Expose GrowStakeCoinPolicy without changing existing GrowStakeTerms ABI. Unit tests cover no funding, conversion exclusion, exhaustion, shared ceiling, rollover and balance limit. Signed test uses a real NPC corn purchase to fund recycling, checks exact four-Coin reward plus NPC sale, unstaked three-Coin quest, replay rejection and unaffected GROW liabilities. New CI pending. The +1 is a sensitivity parameter, not final or guaranteed payout, and first-come competition for shared recycling still requires review. No deployment.

### 14.41 Unified Coin issuer inventory and reward-budget stress

Run [49090554763](https://github.com/ntfound-dev/Growhaven/actions/runs/49090554763) passed the signed recycled bonus scenario. The merged assembler now inventories all six issueCoin call sites (plus the helper declaration), checks the recognized direct issuedCoin counter write, and replaces the inherited split manifest inventory with unified source line numbers. This is a fail-closed source inventory, not formal proof of all ledger mutations. Add deterministic quest-budget-stress.mjs, independently executed in the development session: 5850 small grouped versus wallet-by-wallet cross-checks and 96 long-horizon scenarios. Model the exact three-Coin normal claim, 100-Coin daily baseline, one-Coin stake bonus, shared 3M daily ceiling and cumulative unused 25% eligible spending allowance. Assume all active wallets attempt their daily claim once, all modeled eligible expenses arrive before claims and stakers are mature; no production, NFT yield, conversion burns, other quest categories or individual wallet liquidity modeled. Eligible spend per player/day is a sensitivity input, not measured game data.

100,000 active players, 365 days, half staked:

| Eligible spend/player/day | Claim order | Staker claims | Free claims | Bonus Coin | Missed claims |
| ---: | --- | ---: | ---: | ---: | ---: |
| 4 | Staker first | 9134125 | 0 | 9134125 | 27365875 |
| 4 | Free first | 0 | 12178833 | 0 | 24321167 |
| 20 | Staker first | 18250000 | 18250000 | 18250000 | 0 |
| 20 | Free first | 18250000 | 18250000 | 18250000 | 0 |

Budget invariants hold, but first-come ordering can produce substantial access inequality at low spending. At high spending both cohorts can be funded. Do not finalize mainnet rewards based on these cases. Keep current payout terms unchanged pending a fair allocation design that preserves a free path and avoids population-driven minting. New CI inventory and stress workflow pending. No deployment.

### 14.42 Separate normal and staking recycling shares

Run [49091350966](https://github.com/ntfound-dev/Growhaven/actions/runs/49091350966) passed issuer inventory and shared-budget stress. In the undeployed candidate, reserve 24% of eligible cumulative spending for normal daily quests and 1% for stake bonus, replacing the previously shared 25%. Keep the 100-Coin daily baseline and 3-Coin quest. Fixed daily ceilings 2.9M normal and 100k bonus sum to the unchanged 3M limit. Separate cumulative counters; no borrowing across shares. Community and seasonal shares unchanged. Bonus is still optional and +1 only on successful daily completion. Normal recycling capacity is deliberately reduced by one percentage point versus a no-bonus 25% policy; this is a proposed tradeoff, not a final mainnet decision. RewardTreasury reports the normal daily share; DailyRewardRecycleState exposes both. Signed test funds real NPC corn purchases with separately accounted local capital. Unit tests assert exhaustion and independence. The split model ran 96 scenarios and checks that paying a bonus never changes the number of ordinary claims for fixed normal budget and claim order. Example 100k active, half staked, eligible spend 4/player/day, 365 days: 11692166 staker and 0 free claims when stakers arrive first; 0 staker and 11692166 free claims when free arrive first. Thus first-come inequality remains in ordinary claims; this does NOT establish fair access. Need a separate allocation design before mainnet. CI pending. No deployment.

### 14.43 Deferred daily reward allocation primitives

Run [49091552053](https://github.com/ntfound-dev/Growhaven/actions/runs/49091552053) passed split-budget unit and signed checks. Add private daily-allocation.gno to the unified candidate, reusing the order-statistic AVL with wallet identity and equal points, so registration order does not affect rank. Given a closed UTC day, participant count N and normal budget B, allocate min(B,3N), floor(allocation/N) per participant and one extra to the remainder ranks in a rotating cyclic window. Maximum gap one Coin per day, exact integer conservation; neither staking nor profession affects rank. A fixed deterministic offset using day and 7919 is not randomness, does not guarantee individual long-horizon equality for every population (including shared factors with the step), and is not Sybil-resistant. If B<N, some participants still receive zero; a payout of 3 is not guaranteed. Separate stake pool stays outside this normal allocation. No Coin issuer or public entrypoint added.

Development-session model passed 15900 small allocation checks and 48 long-horizon cases. For 100k active participants, half staked and grouped into contiguous rank cohorts as an adversarial sensitivity, at 4 eligible Coin spent/player/day, the two cohort means are 0.9609 and 0.9611 ordinary Coin/player/day; at 20, both are 3. The result is not full gameplay economics. CI adds AVL insertion-order and duplicate tests, exact conservation, bounds and rotating remainder checks. This is a staging implementation only; active quest payout remains immediate. Activation requires a closed-day funding reserve, immutable participant board, pending/paid entitlement state, public claim ABI, UTC rollover and abandoned claim policy, signed proof, and frontend handling of deferred reward. No deployment or change to current public quest behavior.

### 14.44 Staged deferred entitlement book

Run [49091752270](https://github.com/ntfound-dev/Growhaven/actions/runs/49091752270) failed only the remainder rotation assertion: 7919 modulo 3 equals 2, not 1. Correct the expected formula and assert unique positions over the full three-day cycle without changing the allocation policy. Add private deferredDailyBook with AVL day records, immutable closed participant tree, separate paid membership tree, cumulative recycled reservations and outstanding entitlements. Registration rejects duplicates and past days; rollover closes the previous registered day with at most its normal ceiling and the unused cumulative allowance. Closure is idempotent; redemption checks closed day, membership, replay and balance room, and subtracts exactly the entitlement from outstanding. No public entrypoints or issueCoin calls added. Unit tests exercise lifecycle, reverse redemption order, late registration, insufficient balance and repeated close, plus synthetic-count reserve isolation. The current book uses a caller-supplied cumulative allowance at lazy closure; it is not yet a correct end-of-day spending snapshot and cannot coexist with immediate quest payouts using the same allowance. Integration must replace immediate normal issuance, checkpoint eligible spend, track actual paid Coin and determine expiry/storage policy. CI pending. No deployment.

### 14.45 Activate deferred normal daily reward in unified candidate

Run [49091935196](https://github.com/ntfound-dev/Growhaven/actions/runs/49091935196) passed allocation and private ledger checks. Replace immediate normal daily grant with registration in normalDailyBook, using the player's existing ranking owner identity; both public task paths share daily completion. NPC sale proceeds and separately funded staking bonus remain immediate. Community and seasonal policies remain unchanged. Close the last registered day before the first subsequent eligible spending counter mutation (canonical spendCoin), registration or redemption. Conversion updates its excluded counter after spendCoin; the checkpoint sees pre-transaction eligible spending. Reserve the closed-day 24% recycled component in dailyRecycled at closure, not at payment; no future re-use, including abandoned claims. Credit redeemed Coin through the existing canonical quest issuance site and sync wealth rank. Add DailyRewardState, DailyRewardAccounting and ClaimDailyReward(day). Zero-entitlement redemption is terminal. Legacy v1 quest budget is prospective, not guaranteed reward. No automatic redemption, expiry or pruning; persistent storage costs and unclaimed liability policy need review. Signed test uses a disposable clock offset after registration, exercises early denial, reverse redemption, exact issuance and replay. Unit fixtures remain synthetic. Audit all spending/counter mutation paths and frontend pending/redeem UX before deployment; CI pending. No broadcast.

### 14.46 Deferred reward proof and profession price sensitivity

Run [49092099288](https://github.com/ntfound-dev/Growhaven/actions/runs/49092099288) passed deferred reward signed regression. Add fail-closed merged-source inventory of direct spentCoin and convertedCoin writes and verify the pre-spend day-close hook. This is a recognized counter source inventory, not a formal proof or exhaustive indirect-write detector. Run 2808 fixed-basket price cases in development session and add to CI. Verified source basket: prior artifact 16652669513, recurring capital 100, maintained production, 3600s, net 88/96/90/84 (Craftsman adjusted for 24 opportunity cost). Test wheat bundle 12–14, bread 15–40, parts 10–12; replace NPC trades where quantity permits, one meal per active player (Chef self-consumes), parts per ten Ranchers. Chef commodity sale fallback, not additional Cafe customer faucet; gross NPC revenue remains at or below existing per-wallet 240 cap and original basket unit quotas. Model separate 24%/1% recycling, full eligibility, first-day accrual rather than redemption cash, equal cohort staking bonus expectation, no NFT uplift (actual traits are energy/time, not material discount). Care costs excluded from recyclable spending conservatively. Ignore real buyer affordability, timing, nutrition, inventory carry, heterogeneous individual allocation, and adaptive production. No price changes made.

100k registered, 100% participation, half staked, order Farmer/Rancher/Chef/Craftsman:

| Role weights | Current illustrative prices 13/22/11 mean adjusted net | Best tested wheat/bread/parts | Best means | Max median gap | Cases <=10% | Unserved meal proxy/day |
| --- | --- | --- | --- | ---: | ---: | ---: |
| 25/25/25/25 | 75.35/76.25/45.35/65.45 | 13/27/12 | 70.35/71.15/60.35/60.55 | 8.71% | 6 | 0 |
| 60/20/10/10 | 80.28/86.18/29.50/75.48 | 14/32/12 | 75.72/80.52/73.50/70.12 | 7.92% | 19 | 40000 |
| 40/30/5/25 | 86.45/92.60/29.49/81.82 | 12/32/12 | 83.07/89.87/85.49/79.31 | 6.63% | 26 | 70000 |

No guarantee of parity or demand. Prices are scenario values, not imposed P2P prices. The imbalanced-population shortage cannot be corrected just by changing prices. Investigate Chef production capacity/input costs, real P2P demand and meal affordability, and validate signed trajectories before mainnet. CI for new checks pending. No deployment.

### 14.47 Chef capacity versus real player demand

Run [49092287769](https://github.com/ntfound-dev/Growhaven/actions/runs/49092287769) passed spending checkpoint inventory and profession-price sensitivity. Source inspection: bread consumes two wheat and has 45-second base duration, low needs add 10 seconds; three starter facility slots, up to six with paid property expansions; NPC general purchase quota 12 units. Existing batch start/finish and recipe guards suffice in principle; do not expand NPC sale caps or introduce automatic production. Add 4212 fixed-basket scenarios over target 6/10/20 loaves per Chef, 3/6 slots, extra care cost 0/2/4 Coin per extra loaf, wheat pair 12–14 and bread 15–40. Additional output is limited to real modeled player demand and Farmer wheat already in the reference sale basket, never new NPC purchases or sales. Parts price 12, one repair per ten Ranchers. Same separated reward budget, accrual, half-staked expected bonus. Below: three slots, extra care cost 2, full meal coverage only.

| Role mix F/R/C/M | Loaves per Chef | Wheat pair/bread | Adjusted mean F/R/C/M | Median gap | Passing <=10% | Recipe-only low-needs seconds |
| --- | ---: | --- | --- | ---: | ---: | ---: |
| 25/25/25/25 | 6 | 13/27 | 70.35/71.15/60.35/60.55 | 8.71% | 6 | 110 |
| 60/20/10/10 | 10 | 14/24 | 70.83/74.30/65.50/63.90 | 9.00% | 4 | 220 |
| 40/30/5/25 | 20 | 14/20 | 76.49/78.29/69.49/67.73 | 7.26% | 2 | 385 |

Recipe-only times assume synchronized jobs, immediate input availability/collection and no interaction, travel or recovery overhead; not playable time estimates. Exclude NFT effects conservatively. Extra starting energy cost from work() is three per additional loaf before tool effects; additional health recovery and storage, capital, real buyer affordability, price response, actual trade and workload must be validated. No price or SC capacity change. Next signed validation should exercise repeated Chef batches bought with real player wheat, sale to all roles, and material/Coin conservation under scarce Chef supply. CI new sensitivity pending. No deployment.

### 14.48 Paid repair demand and stricter profession parity

Run [49092668297](https://github.com/ntfound-dev/Growhaven/actions/runs/49092668297) passed Chef capacity sensitivity. Target maximum spread (highest minus lowest divided by highest) <=5%, replacing the previous median-deviation metric for this comparison. Add successful paid NFT repair service (Coin or GROW) to daily cross-profession trade evidence for fully onboarded distinct roles. Same-role and self repair do not qualify; production evidence and shared once-per-day reward remain mandatory. Coin service transfers existing Coin, GROW service remains atomic with settlement, no new issuer or price override. Add signed Coin repair using actual paid transaction with a local prior-wear fixture, verify durability, replay, evidence and unchanged supply; GROW repair signed evidence remains untested. No mandatory repair or removal of self repair.

Run 1364688 aggregate scenarios in development session. Replace earlier parts-purchase proxy with voluntary paid repair, using one Craftsman part from existing output per job (NPC opportunity cost 10), assumed 1–6 services per 10 eligible Farmer/Rancher/Chef wallets per day, service prices 12–24, wheat pair 12–14 and bread 15–32. Extra Chef care cost 0/2/4, full meal coverage, fixed recurring basket. Costs are incremental, no additional NPC receipts. Counts are hypothetical, not measured actual wear, seller capacity, demand or equal investment/workload proof. At extra care 2:

| F/R/C/M mix | Wheat pair/bread/repair price | Repairs per 10 F/R/C | Net means F/R/C/M | Max spread | Passing cases |
| --- | --- | --- | --- | ---: | ---: |
| 25/25/25/25 | 13/29/20 | 2/3/1 | 64.35/64.35/64.35/64.35 | 0.00% | 674 |
| 60/20/10/10 | 13/24/12 | 1/6/6 | 67.97/68.30/68.30/68.30 | 0.49% | 108 |
| 40/30/5/25 | 14/21/24 | 1/2/6 | 73.09/73.69/74.09/73.77 | 1.35% | 17 |

Actual player repair demand, affordability, tool depletion, NFT traits, signed Chef production and equal workload must be verified. No imposed prices. New CI pending. No deployment.

### 14.49 Four-role signed production and market loop

Run [49093244874](https://github.com/ntfound-dev/Growhaven/actions/runs/49093244874) passed paid Craftsman repair evidence and replay regression. Extend the existing unified signed local node scenario to four primary professions. Use a real Farmer wheat crop, a 13-Coin order for two harvested wheat, four actual Chef bread recipes across three starter slots, and voluntary 24-Coin Cafe sales to Farmer/Rancher/Craftsman followed by consumption. Check exact stock and Coin deltas, escrow delivery replay denial, Chef daily production/trade evidence, and unchanged CoinSupply across the loop. Account fixture starting capital before the conservation baseline; no food or wheat is injected. This is a funded transaction feasibility case, not an equal-capital/effort or profitability proof. The original starter has 20 Coin, so 24-Coin food is not affordable without prior income. No NPC price, recipe, capacity or payout policy changed. New signed CI pending. Actual productive NFT trait value, repeated investment-matched trajectories, affordability without fixture funding, and demand validation remain necessary. No deployment.

### 14.50 Complete productive property timer routing

Inspection of the unified assembler found three uncovered paths: original wheat plot, named vegetable planting and advanced kitchen recipes. Apply the same estateSlotDuration gate to all three, preserving paid-title ownership, listed exclusion, starter zero grade, deterministic 1–3 second reduction and minimum timer. Assert the six known timer hooks at assembly, including primary land, base Chef and Craftsman paths. No price, output, NPC quota or staking change. Extend the local signed test with public equal-price 50-Coin Chef and Craftsman facility purchases, read-only active slot/title grade checks and one actual advanced kitchen recipe on the new Chef slot; exact 100-Coin spending and no issuance expected. This is not a measurement of exact timer deltas, equal-grade investment returns or Craftsman job completion on the new slot. Previous four-role run 49094037889 was in progress when checked; new CI pending. Next measure actual title and tool effects using signed transaction timestamps and controlled matching grade/needs/materials across all roles. No deployment.

### 14.51 Signed needs regression and paired property timers

Run [49094037889](https://github.com/ntfound-dev/Growhaven/actions/runs/49094037889) failed at EatFood with "needs already full" after successful wheat trade and bread production. This is a valid needs guard, not an economy bug. Require actual GatherWood for the Rancher and Craftsman before the cafe meal loop; do not bypass or weaken needs checks. Extend equal 50-Coin property purchase test: start advanced mineralWater in Chef slots 0 and 3 in one transaction and parts in Craftsman slots 0 and 3 in one transaction. Compare absolute ready timestamps at identical chain time, requiring exactly the owned NFT grade difference. Assert real batch input/output conservation and 100-Coin investment sink, without new issuance. Slots 0 and 3 have the same work needs assumptions, with no specialist mineralWater tool and sufficient Craftsman tool charges. This verifies the candidate's actual paired job behavior only when CI passes; no proof of equal economic returns, because grades and recipes differ. Previous NFT CI 49094386741 in progress at last check. New CI pending, no deployment.

### 14.52 Equal available-capital NFT investment sensitivity

The previous paired NFT CI run 49094582089 was still in progress at the time of this review; run 49094386741 was cancelled by concurrency. Do not cancel the active signed check for this model-only update. Add a standalone executable nft-investment-sensitivity.mjs, not a new automatic workflow trigger. Development-session arithmetic checked 3456 cases. Use the earlier section 14.30 incremental costs: 60 land, 72 expanded hen (60 expansion + 12 hen, existing slots assumed occupied), 50 Chef or Craftsman slot. Equal available capital 72, unspent Coin retained; compare one marginal unit per profession. Price is voluntary per output batch (two wheat/eggs, one bread/parts), input cost 4/8/13/2 (wood opportunity), care 1/3/5 illustrative Coin, not a protocol fee. Model grade 0–3, 180–3600 second recipe-only windows, 0–20 incremental paid orders, and prices 12–14 / 26–30 / 21–29 / 10–12. Recipe interval 45 wheat, 120 hen feed lower bound, 45 bread, illustrative 30 parts; effective durations depend on actual tool/needs. No incremental NPC sales or new Coin issuance, no guaranteed buyers. Rancher energy recovery recorded separately, not converted to Coin. Stop production if modeled contribution nonpositive. No repair, resale, gas, storage, liquidity, recovery/time overhead, baseline displacement or additional starter animals modeled.

Example: grade 2, 300-second recipe-only window, two additional paid orders, care 3 per batch, voluntary batch prices 13/28/24/12.

| Role | Paid cost | Unspent | Contribution/batch | Incremental contribution | Grade-only Coin | Grade energy | Break-even sold batches |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Farmer | 60 | 12 | 6 | 12 | 0 | 0 | 10 |
| Rancher | 72 | 0 | 17 | 34 | 0 | 4 | 5 |
| Chef | 50 | 22 | 8 | 16 | 0 | 0 | 7 |
| Craftsman | 50 | 22 | 7 | 14 | 0 | 0 | 8 |

Incremental contribution spread 64.71% (highest minus lowest / highest), fails 5% target under these assumptions. No new price policy selected. At zero additional demand all returns are zero, with no finite break-even. Time grade produces no incremental Coin where demand already caps completions; Rancher energy savings may reduce actual recovery burden but lack a verified Coin valuation. Prior balanced total-income scenarios cannot establish equal marginal NFT investment return. Need signed matched-grade production/care measurements including actual repair frequency, plus player demand and workload before changing traits. No deployment. 

### 14.53 Release closeout gates

Run [49094582089](https://github.com/ntfound-dev/Growhaven/actions/runs/49094582089) passed signed four-role production and paired NFT timers on commit 9192b6a. The following model-only commit b981322 changed no contract source. Stop additional speculative price sweeps. Retain tested prices, provisional trait and staking parameters for the testnet candidate; this does not establish 5% marginal investment parity or authorize mainnet. Four remaining work groups: (1) final economy/NFT decision and measured testnet demand, (2) security review of public calls, NFT/settlement rollback, custody, issuance and pending-reward liabilities, (3) single-realm preflight, fresh namespace, migration and explicit broadcast approval, (4) frontend route, deferred reward UX and browser acceptance. Add a standalone read-only unified preflight script and lightweight workflow, with no signer or rerun of the historical two-realm workflow. It checks exact manifest files and digests, single realm, private settlement callbacks, issuance inventory, synced Onyx network, live existing GROW and candidate namespace absence at reported height. Token supply query is a liveness check, not token source equivalence. Preflight pending; no broadcast. The manifest remains development-incomplete and broadcast_authorized=false until all applicable gates are resolved.

### 14.54 Unified preflight and final settlement regression

Run [49095158608](https://github.com/ntfound-dev/Growhaven/actions/runs/49095158608) passed the read-only single-realm preflight. This verifies the candidate namespace and existing GROW liveness at the recorded height, not future namespace availability or authorization. Extend the existing disposable signed scenario after its prior assertions: sell actual Chef mineralWater via GROW commodity and cafe paths, test oversold listing rollback (buyer and seller token balances, exact allowance, OPEN listing), complete a real Craftsman parts order with escrow, reject wrong role/signer and replay, and exercise the funded 1000-Coin conversion using explicitly accounted local capital. Assert exact conversion reserve debit, excluded conversion spending, no additional recycling budget, and Coin supply delta. No public network signing, new gameplay rule or economic price change. New signed CI pending. Unified NFT purchase/rollback and GROW repair still need signed coverage; frontend routing, migration and daily ledger retention policy remain open. No deployment.

### 14.55 Paid property and repair security acceptance

Run [49096144227](https://github.com/ntfound-dev/Growhaven/actions/runs/49096144227) passed signed commodity and cafe payments, insufficient-stock rollback, workshop order escrow settlement and funded conversion including recycling exclusion. Extend the disposable signed suite with an actual previously purchased Chef expansion title. Reject a Rancher buyer after payment attempt and check both balances, allowance, listing and ownership unchanged. A separate onboarded Chef purchases the same title at the quoted price; check exact payment, ownership, grade, new active slot, previous owner's reduced capacity, unchanged NFT total supply and replay denial. Add actual GROW repair of the prior bucket, consuming one Craftsman part and restoring ten charges; reapprove then reject a stale snapshot and verify token, allowance, material and durability rollback. Verify no Coin issuance or change to independent conversion custody across these trades. New CI pending. This covers one property class and a professional tool repair, not exhaustive NFT collection or transfer-cycle testing. No contract parameter or deployment changes. Remaining closeout: long-term reward liability and retention review, migration decision and frontend integration.

### 14.56 Long-lived reward entitlement and retention

NFT/repair signed run 49097954517 was in progress at the last check. Correct the normal allowance helper to return actual lifetime eligible funding before reservations, rather than adding a clamped remaining amount to the reserved counter (which masked a reserve inconsistency). Replace the fixed 7919 rank stride with unit-stride day modulo cohort size: the previous stride was constant for a cohort of 7919. This removes the common-factor lock for a fixed membership, not a Sybil defense or assurance under changing membership. Add permissionless authenticated compaction of a closed daily record only at least 30 days after that day and after every participant has claimed, including zero awards. Never expire unpaid awards; test redemption after ten years. Keep a small immutable day tombstone and reject replay. DailyRewardState returns settled|0 for any address on a compacted day, not individual evidence of payment or membership; the UI must explain this distinction. Both AVL roots are dereferenced, but actual VM storage reclamation is not established, and unclaimed records still grow over time. Test exact outstanding and cumulative reserve conservation, early/duplicate compaction, zero awards and factor-locked rotation. No reward amount, token rate, or automatic expiry introduced. New candidate CI pending; previous running CI may be superseded by concurrency. No deployment.

### 14.57 Release inventory and migration boundary

Unified realm run [49098359867](https://github.com/ntfound-dev/Growhaven/actions/runs/49098359867) passed the full signed local suite, including the paid property/repair regressions and deferred reward unit tests. The earlier run 49097954517 was superseded. Candidate remains unsigned. Re-run single-realm preflight with the final candidate and collect aggregate state from the actual production V013 World and Market, not the older V012 migration source. Record block identity, requested/returned height, character/farm counts, Coin issuance/spending, asset counts, order/barter counts, existing GROW custody and conversion accounting. This is read-only inventory, not an owner-level reconciliation, state import or snapshot authorization. Unconfirmed RPC response heights cannot be called anchored evidence. Report missing reads explicitly. Existing GROW token identity remains unchanged. Old game realms are immutable and their balances, NFTs, escrow and entitlements are not silently copied, cancelled or deleted. Until the owner explicitly approves a migration/reset policy and a reconciled import plan if required, do not activate the new production route or authorize broadcast. V013 remains production default; candidate frontend must not silently redirect writes into the old realm. New read-only CI pending. No gameplay parameters changed.

### 14.58 Independent preflight and staged unified frontend reads

Run [49100272568](https://github.com/ntfound-dev/Growhaven/actions/runs/49100272568) assembled the candidate successfully but failed at the public Onyx status RPC after bounded retries. Migration inventory did not run. Separate preflight and inventory jobs so both report independently; failures remain failures. Add a staged frontend ABI module for the single World/Market realm, exact atomic GROW accounting, deferred daily reward and NPC request parsing, and stake state. The read adapter takes a transport; it is not yet connected to production RPC allowlists or gameplay UI. Tests reject malformed responses, distinguish a compacted day from individual payment proof, prevent realm fallback, and require source/migration/signing approval for readiness. Production constant remains null; V013 signing, Auto-sign and player routes unchanged. New frontend and preflight CI pending. No migration or deployment.

## 15. Source and release record

- [Candidate NPC policy](../../../contracts/gno/modules/economy/npc.gno) and [economy assembler](../../../tools/release/prepare/prepare-economy-release.py).
- [World profession rules](../../../contracts/gno/world/profession.gno), [production](../../../contracts/gno/world/production.gno), [Farmer](../../../contracts/gno/world/v01-farmer.gno), [managed livestock](../../../contracts/gno/world/v01-ranch-care.gno), [compost](../../../contracts/gno/world/v01-compost.gno), [kitchen](../../../contracts/gno/world/v01-kitchen.gno), [Cafe](../../../contracts/gno/world/v01-cafe.gno), [workshop](../../../contracts/gno/world/v01-workshop.gno), [needs](../../../contracts/gno/world/needs.gno), [Coin accounting](../../../contracts/gno/world/continuation.gno) and [Coin orders](../../../contracts/gno/world/market.gno).
- [Nine-pool allocation source](../../../contracts/gno/tokenomics/allocations.gno), [token assembler](../../../tools/release/prepare/prepare-tokenomics-release.py).
- [Economy and onboarding workflow](../../../.github/workflows/v015-onboarding.yml), [Tokenomics workflow](../../../.github/workflows/tokenomics.yml).
- [49048037516](https://github.com/ntfound-dev/Growhaven/actions/runs/49048037516): maintenance quota, crop inventory and six P2P orders passed; previous milk/crop prices.
- [49048782554](https://github.com/ntfound-dev/Growhaven/actions/runs/49048782554): current crop/milk calibration and both parity jobs passed.
- [49049213365](https://github.com/ntfound-dev/Growhaven/actions/runs/49049213365): signed runtime with Cafe scaling passed; unsigned preflight failed after bounded Onyx RPC status timeout. No public source absence or deployment proof inferred.
- [49044202450](https://github.com/ntfound-dev/Growhaven/actions/runs/49044202450): dedicated nine-pool token candidate local tests passed; no public activation.

The contract builders emit unsigned development manifests with broadcast_authorized=false. The release label does not prove deployment. Frontend and historical release references remain separate.
