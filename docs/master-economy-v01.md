# Growhaven — Master Economy Design V0.1

Status: approved product direction (GROW player commerce, Coin operations, profession parity); implementation proposal and reproducible illustrative balance fixture, not a deployed economic policy. No founder/private fundraise documents are published here. The existing GROW token supply remains 100,000,000 with six decimal places.

## 1. Currency responsibilities

| Activity | Currency | Authority |
| --- | --- | --- |
| Starter claim, tutorial, basic NPC inputs and sales, free recovery, ordinary quests | Coin | Existing World accounting and quotas |
| Player commodity market and custom orders | GROW | Proposed manually authorized settlement |
| Player NFT listings, transfers for sale, repair services, cafe meals | GROW | Proposed manually authorized settlement |
| Barter without payment | Goods | Existing item escrow |
| Essential entry-level expansion and NPC supplies | Coin | Existing onboarding/economic rules |
| Optional advanced property upgrades and cosmetics | GROW where explicitly designed | Separate pricing and approval review |

GROW is the primary peer-to-peer settlement currency, not a second reward faucet. Coin is nontransferable directly between wallets except existing legacy market settlement paths, which must be retired or explicitly isolated from GROW commerce in the new release. The live immutable World remains unchanged. Coin and GROW balances must never be merged or treated as a fixed exchange rate. Gas remains network-native GNOT. A high in-game transaction count is not DEX liquidity, price support, or a guarantee of demand.

## 2. Onboarding and token availability

Free players receive existing Coin/starter inventory, can complete tutorial, produce goods, and list eligible goods for GROW without buying GROW first (network gas still required). A GROW buyer must already hold spendable GROW. For testnet use a capped, explicitly funded distribution from an authorized holder or eligible existing reward route, with separate participant eligibility and no automatic withdrawal promise. No mint or access to the immutable vault. Testnet tokens are not promised to have monetary value.

Coin-to-GROW conversion is not a required gameplay loop: keep it disabled in the new realm until verified. The existing GROW SettleConversion accepts only the exact old world_full realm; the new sibling cannot call it successfully. Do not introduce a replacement token or silently bypass that authority. Any later reward mechanism must use approved existing allocation and eligibility rules or a separately funded distributor with conservation tests; it is not a guaranteed exchange window.

## 3. Settlement architecture (proposed, not implemented)

Existing immutable GROW exposes BalanceOf, Allowance, Approve, Transfer, TransferFrom. TransferFrom identifies the immediate calling realm address as spender. Prove this behavior, realm-address custody, gas, allowance and atomic rollback in signed local tests against the pinned Gno toolchain before selecting a final deployment design.

Prefer a narrowly scoped settlement realm that cannot mint GROW. Exact payment authorization to that realm; never request infinite approval. Approval and payment are distinct manual wallet actions unless a verified atomic wallet flow is available. Buyer-approved expected quote includes listing/order ID, nonce, currency, amount, item/NFT ID, seller, expiry and exact realm. Fixed integer micro-GROW, bounded amounts, no floats in SC, no native GNOT send as substitute. All validation precedes mutation. Token transfer and goods/NFT settlement must be atomic; any failed cross-realm step reverts, proven by signed rollback tests.

- Commodity/custom order: hold explicitly authorized GROW in custody; reserve buyer warehouse capacity; deliver exactly once, pay seller, release reservation. Cancel/expiry refund exactly once.
- NFT purchase: exact owner/nonce/price/expiry, atomic NFT transfer and GROW payment, no duplicate mint or second ownership ledger.
- Repairs and cafe: immediate atomic payment against the current quote, consumed parts/food and actual service; no fake deliveries or unattended issuance.
- Barter: existing goods only. No fee assumed until balancing; any later fee must be bounded, disclosed and modeled.
- Custody: per-order amounts plus aggregate outstanding liabilities; GROW balance must be at least liability total; direct unsolicited deposits do not create claims. No arbitrary admin sweep or rescue of reserved balances. Bound open orders and paginated reads. Track GROW gross sales, input costs, fees, and refunds separately from Coin cashflow. No double settlement or cross-currency price reuse.

Existing World owner checks are immediate-caller checks. A new settlement realm cannot simply call public owner methods as the buyer. Design narrowly authenticated callbacks in the candidate World, validate the exact settlement realm and the original authorized operation, and test attacker realm rejection. Do not implement arbitrary on-behalf-of actions. One source of NFT and inventory ownership. Keep all legacy Coin write routes out of GROW-priced records; explicitly isolate or retire those paths in the candidate, not in the immutable live realm.

## 4. Auto-sign security boundary

Adena session grants are realm-level, not function-level. The existing per-profession client filters are useful UX guards but NOT on-chain spending controls. Do not activate a candidate gameplay grant that can also call GROW approvals, withdrawals, financial callbacks, NFT transfers or paid actions. Prefer separating the manual settlement realm and gating financial callbacks in World by exact trusted immediate caller. Independently verify that session grants cannot invoke the financial realm, GROW token realm or indirect privileged calls; keep paid Coin actions manual as well until actual on-chain capability isolation is proven. A UI allowlist or a GNOT gas ceiling alone does not constrain GROW or internal Coin. If this isolation cannot be proven, retain manual signatures for affected operations. End/expiry/revocation and failed-transaction recovery require real wallet regression tests. No production activation in this design change.

## 5. Profession profit parity

Target: in a matched tier with comparable capital at risk, active minutes, production time and market access, sustainable median economic profit within +/-10% of the four-role median; aspirational +/-5%. No guaranteed earnings or enforced market prices. Compare starter, established and advanced separately; require sufficient demand and successful sales rather than marking unsold production as revenue. Track realized GROW net separately from Coin net. To compare cross-currency operating costs, run explicitly labeled sensitivity scenarios using a shadow value for Coin, NOT an executable exchange rate or price oracle.

Economic profit = realized GROW sales - GROW inputs - GROW fees - allocated GROW-equivalent maintenance/gas/capital cost - scenario-valued net Coin operating cost. Inventory costs include the opportunity cost of self-produced materials. Do not count NFT sale principal, sunk property value, deposits, refunded escrow or token rewards as production earnings. Include depreciation and time, unsold inventory, care, repair and secondary-business charges. Report median and p10/p90, active minutes, capital, fill rate, inventory turnover, and gas. Secondary role is evaluated separately.

Illustrative fixture (10-minute established-tier sessions, assumed normal yield, successful sales, 3 working slots/animals, not a timing measurement). Shared hypothetical market prices in micro-GROW: corn 6000, wheat 4000, eggs 4000, raw hen manure 1000, bread 11500, wood 2000, parts 7500. Shadow Coin valuation 2000 micro-GROW/Coin is solely a model input. Other costs are provisional per-session scenario assumptions including maintenance, gas, depreciation, care and capacity usage, not observed fees. The model assumes all input inventory is available at start and no stock blocking. Farmer assumes 12 corn jobs (3 outputs each, 7 Coin per seed), Rancher 15 hen cycles (3 hens, 120-second feed cooldown, two eggs + one manure, one corn input), Chef 12 bread jobs (two wheat per bread), Craftsman 12 parts jobs (two wood per part). Active effort, weather, serviceability and market depth have not been measured.

| Profession | Gross GROW | GROW inputs | Coin inputs | Other assumed cost (GROW equivalent) | Model profit (GROW equivalent) |
| --- | ---: | ---: | ---: | ---: | ---: |
| Farmer | 0.216 | 0 | 84 | 0.018 | 0.030 |
| Rancher | 0.135 | 0.090 | 0 | 0.015 | 0.030 |
| Chef | 0.138 | 0.096 | 0 | 0.012 | 0.030 |
| Craftsman | 0.090 | 0.048 | 0 | 0.012 | 0.030 |

The equal baseline is intentionally calibrated; it is not evidence of actual parity. Stress cases (80% sell-through, 20% input price rise, alternate Coin valuations) expose disparities. Run `node script/economy-v01-model.mjs` and `node --test tests/growhaven-economy-v01.test.mjs`. The model floors realized receipts conservatively at aggregate micro-GROW precision; unsold inventory has zero realized receipt and retains its production cost. Do not set actual prices from the fixture. Derive each role's observed per-tier job mix and active labor, then tune yields, cycle time, inputs, upkeep, NPC fallback and capacity rather than force player market prices or mint subsidies.

Farmer supplies crops/fiber/feed; Rancher supplies eggs/milk/honey/manure/fertilizer; Chef sells food/drinks and recovery; Craftsman sells durable equipment, facilities and repairs. Preserve recurring demand through useful care, consumables and durability without punitive forced spending. Make each role's starter loop viable on Coin, and provide meaningful GROW commerce without guaranteeing demand.

## 6. Release gates

1. Review pricing assumptions and compare measured role sessions; instrument dual-currency costs and actual filled orders.
2. Signed local GROW allowance/custody and atomic settlement proof. Validate exact amounts, wrong spender, insufficient allowance, stale quotes, cancellation/expiry, replay, malicious realm, inventory capacity, NFT ownership and rollback. Resolve custody and session isolation before mainnet-quality claims.
3. Bounded storage, 1k/10k player/order benchmark, gas under chain limits, liability reconciliation, no issuance from commerce, no duplicate rewards. Publish actual measurements, not extrapolated claims.
4. Verify candidate source manifest, immutable old/new realm boundary, migration/onboarding decision, frontend 3D dual-currency display, manual approvals, wallet sessions and multiplayer. No deployment until separately approved. Existing supply, production, Coin economy and token contracts are not changed by this document.

## Settlement proof stage
A dedicated disposable `settlement_proof` realm and `grow-settlement` signed CI shard now exercise the exact GROW source's direct Approve/TransferFrom/Transfer APIs, exact allowance, failed cross-realm rollback, segregated custody, release/refund, replay and unsolicited balance isolation. The buyer-controlled proof is intentionally not a production order contract: it has no item delivery, World callbacks, expiry, or production deployment path. Local-only funding is staged in a temporary GROW file; no live tokens or keys are used. CI must pass before treating this as verified. Next gate is the actual authenticated World inventory callback and atomic goods settlement.

## Audit clarification: material balance and release boundaries
The signed local GROW settlement proof passed on commit e3eb643 and subsequent checks; it is not a production marketplace. The one-session-per-role fixture is not a closed economy: it has shortages of 24 wheat and 24 wood and surpluses of 21 corn, 30 eggs, 15 hen manure, 12 bread and 12 parts. The new materialBalance diagnostic reports these physical flows. Equal calibrated profit assumes external buyers/suppliers or opening stock. Establish role population, per-tier actual demand and fill rates before using this model for balancing; Farmer's 12 seed purchases also exhaust the daily NPC buy quota if sourced that way. The actual immutable token allocation is 40M player rewards, 15M public presale, 5M private investor, 10M developer, 10M liquidity, 10M marketing, 5M treasury and 5M partnership, total 100M. No allocation changes. Conversion currently accepts the old exact realm only. The full current-source canonical-world signed regression is mandatory; historical World realms alone are manual. No production GROW marketplace, candidate session isolation or new realm conversion is verified yet.

## Candidate commodity market implementation
`contracts/settlement` contains a separate manual GROW fixed-price whole-lot commodity market targeting the renamed `growhaven_v0_1` World. Sellers may list held stock without custody; a stale listing cannot settle if stock or buyer capacity is unavailable. Exact buyer quote (ID, seller, item, quantity, amount, deadline) and exact GROW allowance are required. GROW transfers directly to seller and the trusted World callback moves goods in the same transaction; failure must revert both and allowance. No payment custody, mint or admin withdrawal. Bounded listings, cancel/expire and bounded pages are implemented. `grow-market` CI stages a renamed candidate locally, verifies unauthorized callback rejection and actual signed success/rollback/replay/conservation; pending verification. Legacy Coin records remain separate, not yet retired. NFT trades, custom order escrow, cafe, repair payment, GROW telemetry, conversion compatibility, metadata/release audit and client wiring are not completed. No public deployment or approval.

## Funded V0.1 conversion candidate — provisional testnet policy
The separate manual settlement realm now offers explicit, irrevocable `FundConversion` from a holder's existing spendable GROW and `ConvertCoinV01` via the authenticated candidate World debit callback. This is a new funded route, NOT a call to or modification of the immutable legacy reward conversion. Proposed testnet terms: 1000 Coin -> 0.1 GROW (integer micro-GROW), 1 GROW/wallet per fixed UTC 30-day epoch, 100 GROW/global epoch and 100 GROW maximum tracked reserve. No automatic funding or guaranteed redemption, no reverse exchange, no admin withdrawal or mint. Quotes bind exact amount, epoch and previously used quota. Coin debit consumes balance and excludes converted Coin from recycling; payout and debit atomic. Direct deposits are not counted as funding. Sponsor funds are irrevocable and must not be sent without explicit consent. The empty pool defaults to unavailable. Terms are intentionally conservative and require explicit review before immutable release; they are not market prices. Existing GROW vault and legacy claims unchanged. Signed grow-market suite now includes the funded route; new CI evidence pending. No funding, deployment, or real token transfer performed. Candidate front end and session isolation remain unverified.

## GROW NFT marketplace candidate
Added manual noncustodial NFT listings and exact-quote atomic sales for GH_ASSET, GH_TOOL, GH_PROPERTY and GH_VEHICLE through the canonical ownership/transfer helpers. Current owner, existing Coin listing lock, asset readiness and tool/vehicle durability are checked; recipient capacity and other gameplay conditions remain enforced by World. NFT and commodity listings share the seller cap. A listing does not reserve or immobilize the NFT; changed snapshots can make it stale. Livestock care values evolve with time and are not fixed by the listing; inspect live state before purchase. An owner who later reacquires the same asset may still have a valid uncancelled listing if its snapshot is unchanged. Cancel before transfer if consent is withdrawn. Signed CI adds a real property purchase, stale owner rollback and replay tests; other three collections require dedicated signed coverage before release. No new NFT ledger or token mint, no deployment. Cafe, repair and custom orders remain pending.
