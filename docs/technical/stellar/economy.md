# Game economy

Growhaven separates play money, ownership and external blockchain fees. Coin is an integer inside World, TGROW is a separate six-decimal SEP-41 token, and XLM pays Stellar transaction fees. They are not interchangeable in the current Testnet release. NFTs identify assets; an NFT listing is not itself a payment or a change in ownership.

## Starting a profession

A new character has 0 Coin and a 48-unit warehouse. Starting a profession grants 20 Coin, 6 water in the player's water field, six seed and two cornSeed in inventory, plus the role-specific starter below. The property and tool NFTs are minted in the same invocation. Rancher also receives a hen and cow. This is a one-time action; do not add a second starter claim.

| Profession | Property / slots | Tools | Additional stock |
|---|---|---|---|
| Farmer | starterLand / 1 | hoe, wateringCan, sickle | seed 6, cornSeed 3, tomatoSeed 3, fertilizer 3 |
| Rancher | starterRanch / 3 | milkBucket, eggBasket | poultryFeed 4, cattleFeed 4, water 8, animalMedicine 2 |
| Chef | starterCafe / 3 | chefKnife, cookingPot, oven | wheat 6, eggs 4, milk 4, vegetables 4, water 4 |
| Craftsman | starterWorkshop / 3 | hammer, saw, anvil | wood 8, stone 4, ironOre 4, cloth 2, parts 2 |

For example the Farmer starts with 12 seed and 5 cornSeed after common and role stock are combined. Tool charges initially equal 10. The terms are data returned by Rules; read them instead of deriving them from this table in a client.

## Production and trade

Farmer supplies crops; Rancher supplies animal products; Chef consumes crops and animal products for meals; Craftsman processes materials and manufactures equipment. Players can trade commodities or obtain fallback stock from NPCs. Production is a ledger-timed state machine rather than a browser countdown that independently creates goods.

| Example | Base recipe or crop |
|---|---|
| Wheat | seed, 45 seconds, 2 wheat |
| Corn | cornSeed, 70 seconds, 3 corn |
| Bread | 2 wheat, oven, 45 seconds |
| Breakfast | 1 wheat + 1 eggs + 1 milk, oven, 60 seconds |
| Soup | 2 vegetables + 1 milk, cookingPot, 75 seconds |

These are catalog terms, not guaranteed actual yields/times. World applies ownership, needs, tools, environmental, capacity and timing rules. Read the exact crop/recipe and current state before preparing a transaction.

## Coin accounting

Coin is not a SEP-41 balance. World tracks issued, spent and outstanding (issued minus spent). Starter and approved NPC sales issue Coin; NPC purchases spend Coin; trade transfers existing Coin. The `stat` read uses 1 issued, 2 spent, 3 outstanding, 4 paid-checkout-enabled (0/1). Locked Coin remains part of outstanding Coin, not an additional supply.

NPC quote returns buy and sell prices. The player submits the expected price, quantity and item; a mismatched quote fails. Each buy is 1–12 units, with a daily total of 12 ordinary purchases; Farmer fertilizer has its separate limit of four. Daily sales are bounded to 28 units for Farmer or 12 for others, and 240 Coin earned. Day boundaries use ledger Unix time divided by 86,400. These limits are per player, not Sybil protection.

Illustrative arithmetic: if a quote is 4 Coin per seed, buying three costs 12 Coin; a player with 20 Coin keeps 8. Insufficient balance or warehouse capacity rejects the entire action. NPC issuance/spending and player state must commit together. Do not assume XLM transaction fees are paid in Coin.

## Escrow and capacity

An order locks the buyer's reward and reserves destination inventory capacity. For a buyer with 20 Coin posting a 6-Coin order for two wheat, available Coin becomes 14, locked Coin increases by 6, and order-reserved capacity increases by 2. Delivery consumes two wheat from the assigned seller, credits the buyer's stock, releases the 6 Coin to the seller, and removes both reservations. No new Coin is issued. Cancellation/expiry refunds the recorded buyer, and releases capacity. The source limits outstanding orders to ten per buyer and accepted orders to three per seller.

Barter locks the maker's offered goods; acceptance exchanges recorded quantities atomically. Capacity and inventory failure roll back both state changes. NFTs have separate ownership and listing logic; busy, equipped or otherwise locked assets are not freely transferable. [Marketplace](marketplace.md) describes the lifecycle.

## Daily request and deferred Coin allocation

A normal daily request is selected deterministically by role and player ID. Its day number is floor(ledger timestamp / 86400) + 1; do not substitute the NPC counters' zero-based UTC day. To register, a player must complete at least two production activities, complete a qualifying cross-profession order trade, possess the requested item and sell one unit at its NPC quote. A player can register once per day.

After the day closes, the allocation budget is the minimum of 100 plus available recycled Coin, 2,900,000, and three times the participant count. The available recycling allowance is 24% (integer floor) of cumulative Coin spending excluding conversion spending, minus recycling already used. The checkpoint runs before subsequent spending is recorded. Claims distribute the budget by integer division; the remainder is assigned using a rotation based on day and admission ordinal. This avoids scanning all participants during a claim.

For example, with 40 eligible participants and no available recycling, the budget is 100 Coin. Each receives two Coin, and 20 participants receive one additional Coin according to the rotation. Claims are only for closed prior days, once per registered player. Admission-order fairness and Sybil resistance still require economic review. Stake-linked rewards are a separate disabled path. [Source](../../../contracts/stellar/world/src/daily.rs).

## TGROW distribution policy (implemented, not activated)

For exact grant authority, registration windows, investor rounds and airdrop accounting, see [token distribution](token-distribution.md). For current NPC unit prices and recipe inputs see [production catalog](catalog.md).

Initial supply is 100,000,000 TGROW = 100,000,000,000,000 base units. All tokens are minted to the contract reserve at construction. Claims release reserve rather than minting. Burns may reduce total supply. The following is the allocation policy in the Stellar source, not a public sale or live economic promise.

| Pool | TGROW | Initial release | Cliff (30-day months) | Linear duration (months) |
|---|---:|---:|---:|---:|
| Player rewards | 40,000,000 | 0% | 0 | 60 |
| Public presale | 10,000,000 | 10% | 3 | 12 |
| Developer | 10,000,000 | 0% | 12 | 36 |
| Liquidity | 10,000,000 | — | — | Disabled generic vesting |
| Marketing | 5,000,000 | 5% | 0 | 36 |
| Private investor | 10,000,000 | 0% | 12 | 36 |
| Treasury | 5,000,000 | — | — | Disabled generic vesting |
| Partnership | 5,000,000 | 0% | 6 | 24 |
| Airdrop | 5,000,000 | — | — | Separate campaign logic |

For enabled vesting, let A be the grant amount in base units, I = floor(A × initial_percent / 100), C the cliff in seconds, D duration, and t seconds since launch/grant start. Before start, vested = 0. During the cliff vested = I. After the cliff vested = I + floor((A − I) × min(t − C, D) / D). The claimable amount is vested minus previously released. For a 1,000-token public presale grant: 100 at launch, no additional vesting during the three-month cliff, then the remaining 900 linearly over twelve months. The contract uses integer base-unit arithmetic and 30-day months, not calendar months.

Generic grants are registered by controller before launch for allowed pools. Each entitlement reserves its pool cap; beneficiary claims require authorization. Private investor rounds have separate cap/window/reference checks; a reference digest is not payment proof. Airdrop campaigns have separate registration and one-time claim limits, not proof of unique people. Liquidity/treasury generic release is disabled.

## Settlement (not active)

The implemented conversion quote is 100 base units per Coin (0.0001 TGROW); 10,000 Coin would correspond to 1 TGROW before other checks. It uses a funded reserve and owner nonce, not staking principal or a mint; no monthly per-player quota. The current Settlement configuration is Disabled, so this is a description of code, not an available exchange or promise of value.

Configured staking requires 10–10,000 TGROW, exact allowance to the Settlement address, one position per owner and a seven-day lock. The vault balance must cover principal plus conversion liabilities. Exact principal and unlock timestamp are checked on withdrawal; the owner authorizes it. No administrator principal withdrawal or guaranteed yield.

## Sources and evidence

[Player](../../../contracts/stellar/world/src/player.rs), [Rules](../../../contracts/stellar/rules/src/lib.rs), [NPC economy](../../../contracts/stellar/world/src/economy.rs), [escrow](../../../contracts/stellar/world/src/market.rs), [TGROW](../../../contracts/stellar/grow/src/lib.rs), [distribution](../../../contracts/stellar/grow/src/distribution.rs), [Settlement](../../../contracts/stellar/settlement/src/staking.rs).

[Signed four-profession and trade proof](https://github.com/ntfound-dev/Growhaven/actions/runs/50721128463) and [TGROW supply proof](https://github.com/ntfound-dev/Growhaven/actions/runs/50740710766) verify the stated release boundaries. They do not establish long-term economic balance, Sybil resistance, public token distribution or mainnet safety.
