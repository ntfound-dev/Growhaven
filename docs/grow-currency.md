# Economy and trading

Growhaven is a life and business simulation built around four complementary professions. Permanent profession selection is a candidate rule. Players produce goods, run businesses, trade with one another and develop their own estates.

The economic goal is simple: each profession should have a viable path to progression, and the goods produced by one player should be useful to others.

> **Release status:** This page describes existing game systems and the intended economic direction. Profession balance, revised NPC policies and further economic changes require testing and release verification. See [release status](technical/gno/current-status.md) for the deployed and candidate versions.

## A player-driven economy

Players are intended to be the primary buyers and sellers. NPC traders provide limited fallback supply and demand when player markets cannot meet basic needs.

| Profession | Supplies | Needs |
| --- | --- | --- |
| Farmer | Crops, food ingredients, feed crops and fiber | Seeds, fertilizer, tools, food and care supplies |
| Rancher | Eggs, milk, honey, wax and manure | Feed, water, animal care, tools and food |
| Chef | Meals, drinks and café service | Farm produce, animal products, kitchen equipment and other supplies |
| Craftsman | Processed materials, tools, furniture, facilities and supported repair services | Wood, minerals, leather, fiber, food and other supplies |

For example, a Farmer sells crops to a Chef, a Rancher supplies milk and eggs, and the Chef prepares meals for players across all professions. A Craftsman provides equipment that helps those businesses operate. Players may also trade with others in their own profession.

See [professions and facilities](professions.md) for individual production areas.

## Currencies

| Currency | Purpose |
| --- | --- |
| Coin | Internal game currency for everyday supplies, production, care, services and supported trading |
| GROW | Ecosystem token for supported premium products, asset trading and eligible rewards |
| GNOT | Native network asset used to pay blockchain transaction fees |

Coin has no planned fixed global supply ceiling. New Coin may enter circulation through authorized, bounded game activities, such as eligible sales to NPCs and gameplay rewards. Spending Coin on system-provided supplies and upgrades removes Coin where the contract specifies a sink. Player-to-player Coin payments, where supported, transfer existing balances rather than create new Coin. Escrowed Coin remains an outstanding balance until settlement or refund.

Coin is not a stablecoin, a cash balance or a guaranteed claim on GROW. Conversion requires an eligible funded pool and applicable limits; reverse conversion is not assumed. Testnet balances have no established real-world monetary value.

GROW has a separate initial issuance ceiling of 100 million tokens under the approved target policy. See [GROW tokenomics](tokenomics.md) for supply, distribution, vesting and planned ecosystem mechanisms.

## Character needs and everyday demand

Characters have energy, satiety, hydration and happiness. Work consumes these needs under the game rules. Rest, sleep and drinking water provide free recovery options. The latest candidate restricts the free food action to an emergency ration below normal working satiety. Prepared Chef meals and drinks provide recipe-specific recovery. Raw eggs are cooking ingredients, and raw milk can restore hydration but not satiety in this candidate. The rule applies to all four professions, including Chef; public activation is pending.

The economic design preserves emergency recovery while making prepared Chef food the normal source of satiety recovery. All professions need food and can buy from other players, dine at a Cafe or consume prepared food from inventory. Equipment durability, repair, animal care and crop maintenance also create ongoing demand where supported by the release.

The aim is to make these systems meaningful without forcing players to purchase GROW or remain online continuously.

## Starter packs and progression

Free starter packs are separate from paid packs. Permanent profession selection and one-time profession starter claims are candidate release rules. Starter assets, tools and facilities are governed by the contract; ownership and active production capacity must not be confused with visual scenery.

The intended progression is from a basic business to larger facilities, improved equipment and more diverse products. Optional paid assets should provide bounded benefits without making free gameplay unviable.

V015 includes a catalog of 15 GROW packs: 3 cosmetic and 12 profession packs. Prices and contents are read from the contract. Purchases require manual Adena approval. Checkout depends on release verification.

See [NFTs and characters](nft.md) for ownership and asset categories.

## Trading locations

| Location | Activity |
| --- | --- |
| Market Hall | NPC supply and purchases in Coin, subject to available items and quotas |
| Civic Hall | Supported GROW commodity trading and available conversion |
| Livestock Exchange | Animals, property and NFT listings |
| Quest Board | Orders, barter, rankings and referrals |
| Chef and Craftsman estates | Meals, drinks and services supported by the release |

Prices, quantities, fees and availability follow the applicable contract quote. Completed player trades transfer assets and payment under the settlement rules; listing an item does not guarantee a sale. Barter exchanges goods without creating Coin.

## Choose the correct trading currency

The World handles NPC Coin purchases and sales, barter and supported Coin services. The separate settlement Market includes GROW commodity listings, orders, NFT settlement and supported GROW services. A GROW listing is not a Coin listing. Do not assume that every commodity supports unrestricted direct Coin trades or that every item has an NPC price.

For NPC trades, inspect the item quote and remaining quota. For player trade, inspect the actual listing, currency, quantity, total price, expiry and available stock. A barter exchanges items without Coin or GROW payment. Player-service payments are transfers, not Coin sinks unless a contract explicitly deducts and removes a fee.

See [market security](technical/gno/marketplace.md) and [contract reference](technical/gno/contract-api.md).

## Profession balance

The design target is comparable sustainable net Coin earnings across all four professions at comparable progression, capital, active playtime and risk. This is not a promise of identical earnings.

Balance is evaluated using completed sales, consumed inputs, character needs, maintenance, equipment wear, production capacity, waiting time and demand. Unsold inventory and one-time starter grants are not recurring earnings.

The V0.1.5.5 candidate has passed the defined healthy and maintained 60-minute reference comparisons at 20 and 100 Coin, with maximum deviation from the median below 10%. Nine NPC-priced crops pass the selected single-plot comparison. Severe degradation, short sessions, hypothetical market shocks, actual demand and full production chains remain unresolved. This is model evidence, not a completed equal-income live gameplay benchmark. See the [detailed economy policy and test evidence](technical/gno/economy.md).

Before revised economic terms are activated, the project will evaluate profession-specific production loops, player-market demand, limited NPC fallback, adverse input prices and low sell-through scenarios.

## Sustainable Coin circulation

Coin issuance is intended to grow with legitimate economic activity, while spending and other contract-defined sinks help maintain purchasing power. The economy must account for both circulation and the availability of goods and services.

The design calls for monitoring issuance, spending, player-market activity, price trends, inventory turnover and profession profitability. The revised NPC budgets and economic limits are implemented in the unsigned candidate and covered by local tests. Public activation and full monetary integrity review remain outstanding.

The game economy is separate from application revenue. Internal Coin issuance and gross marketplace trading volume are not real-world platform revenue.

## Source references

- [NPC prices and trading rules](../contracts/gno/world/profession.gno)
- [Production recipes](../contracts/gno/world/production.gno)
- [Character needs](../contracts/gno/world/needs.gno)
- [Livestock care](../contracts/gno/world/v01-ranch-care.gno)
- [Café commerce](../contracts/gno/world/v01-cafe.gno)
- [Workshop](../contracts/gno/world/v01-workshop.gno)
- [Coin accounting](../contracts/gno/world/continuation.gno)
- [Market adapter](../app/chain/market-v01-adapter.mjs)
- [Pack catalog](../contracts/gno/modules/onboarding/grow-pack-catalog.gno)
- [Historical economy notes](teknis/legacy/grow-currency.md)

This page describes gameplay and economic design, not a promise of earnings, token value or mainnet availability.

### Candidate fallback policy

The current development candidate applies a 240 Coin gross limit per wallet per UTC day across NPC commodity and Cafe sales, 12 general purchase units, four separate paid Farmer fertilizer purchases, 28 Farmer sale units or 12 for other professions. Cafe NPC revenue is limited to 60 Coin and six services per owner; the aggregate daily ceiling scales as max(240, registered farms × 60). Player-to-player transfers do not consume NPC quotas. These limits are not automatic grants or a global supply cap. The policy is not live. See [current prices, care rules, validation results and remaining gates](technical/gno/economy.md) and [candidate implementation](../contracts/gno/modules/economy/npc.gno).
