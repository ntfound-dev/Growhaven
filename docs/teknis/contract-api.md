# Contract API reference

Selected exported functions checked against [source snapshot 24efe76](https://github.com/ntfound-dev/Growhaven/tree/24efe76d9ce26302445a88eb19855fdb5cc68efb). This is a curated reference, not an exhaustive generated ABI or proof of availability in every live realm. The release builder changes guards and namespaces. Verify assembled and deployed source before integration.

For the latest unified-only API (daily reward, staking, productive traits and custody), see [Unified contract V0.1.6](unified-contract.md#candidate-api-additions). The selected signatures below include historical releases; verify the final assembled source.

## How to use this reference

This guide is organized by function family. V013 is the configured public route; V016 is an inert unified candidate at the last documented observation. The original token and nine-pool candidate have distinct identities. Check the exact assembled exported signature, caller and gate before integration. A full automatically generated per-release ABI is not yet available.

For each write, review prerequisites, actor, state changes, failure conditions and receipt; read functions do not authorize writes. For example, BuyGrowPack in the candidate takes a pack ID, catalog version and exact atomic GROW amount; the runtime supplies cur. It requires eligible character/role, one-time claim state, capacity and exact allowance. Payment and delivery are atomic; a stale quote or failed guard must not change the inventory. The inspected base source is testnet-only; public candidate checkout remains gated. See [catalog](../../contracts/gno/modules/onboarding/grow-pack-catalog.gno) and [settlement](../../contracts/gno/modules/onboarding/cosmetics.gno).

## Conventions

The realm parameter `cur realm` is supplied by Gno runtime for signed calls and authenticated cross-realm execution; do not pass it as a player-supplied argument. Reads inspect state. Do not fabricate actor context. Coin is integer game currency; GROW has six decimals (1 GROW = 1,000,000 base units) and GNOT pays network gas. Use current quotes and version-aware parsers for delimited reads. Invalid mutations can panic; wait for confirmed receipts and refresh authoritative state.

## Character and onboarding

[Character](../../contracts/gno/modules/starter/character.gno) · [Starter](../../contracts/gno/modules/starter/starter.gno) · [Onboarding](../../contracts/gno/modules/onboarding/onboarding.gno)

| Function | Access | Purpose |
| --- | --- | --- |
| `CreateCharacter(cur realm, username, gender string, appearance int)` | Write | Establish player profile |
| `CharacterProfile(owner address) string` | Read | Owner profile |
| `UsernameAvailable(username string) bool` | Read | Availability; creation revalidates uniqueness |
| `SelectProfession(cur realm, role string)` | Write | Select eligible primary profession |
| `ClaimProfessionStarter(cur realm)` | Write | One-time starter entitlement |
| `StarterPackTerms(role string) string` | Read | Starter contents |
| `StarterPackState(owner address) string` | Read | Entitlement state |
| `StartProfession(cur realm, role string)` | Write | Candidate atomic onboarding path |
| `ProfessionStartState(owner address) string` | Read | Candidate onboarding state |

V013 requires the first wheat harvest and sale before profession selection and starter eligibility. The [V014 builder](../../tools/release/prepare/prepare-v014-release.py) removes those prerequisites and adds atomic onboarding; [V015](../../tools/release/prepare/prepare-v015-release.py) inherits that path and rejects profession-change and secondary-business mutations. Earlier exports do not imply permission in the candidate. `ClaimProfessionStarter` requires a direct wallet call in the base module.

## World production and needs

[Farm](../../contracts/gno/world/valley.gno) · [Production](../../contracts/gno/world/production.gno) · [Farmer](../../contracts/gno/world/v01-farmer.gno) · [Ranch care](../../contracts/gno/world/v01-ranch-care.gno) · [Continuation](../../contracts/gno/world/continuation.gno) · [Needs](../../contracts/gno/world/needs.gno)

| Function | Access | Purpose |
| --- | --- | --- |
| `Claim(cur realm)` | Write | Establish eligible base farm |
| `Plant(cur realm, i int)`, `Water(cur realm, i int)`, `Harvest(cur realm, i int)` | Write | Wheat plot lifecycle |
| `PlantLandCrop(cur realm, slot int, kind string)` | Write | Plant supported crop on eligible land |
| `CropTerms(item string) string` | Read | Crop parameters |
| `FeedLivestock(cur realm, id int, feed string)` | Write | Feed managed animal; validates care and stock |
| `LivestockStatus(id int) string` | Read | Animal care state |
| `StartRecipe(cur realm, slot int, item string)` | Write | Start eligible meal job |
| `FinishMeal(cur realm, slot int)` | Write | Collect ready meal |
| `StartCraft(cur realm, slot int, item string)` | Write | Consume inputs and start eligible craft |
| `FinishCraft(cur realm, slot int)` | Write | Collect supported ready non-NFT output |
| `RecipeTerms(item string) string` | Read | Recipe parameters |
| `Recover(cur realm, action string)` | Write | Supported character recovery |
| `Needs(owner address) string` | Read | Energy, satiety and hydration |
| `ItemStock(owner address, item string) string` | Read | Stock information |
| `WarehouseState(owner address) string` | Read | Warehouse state |
| `BuySupply(cur realm, item string, quantity int)`, `SellProduce(cur realm, item string, quantity int)` | Write | NPC trades within price, stock and quota rules |
| `NPCQuote(item string) string`, `NPCQuota(owner address) string` | Read | NPC terms and remaining quota |
| `BusinessCashFlow(owner address) string`, `EconomySupplyAudit() string` | Read | Cashflow and supply accounting, not economic profit |

Production requires applicable ownership, inputs, available slot, elapsed time and output capacity. V015 adds strict primary-profession and starter-property guards; earlier basic recipes may have different licensing rules. Batch masks and costs follow the exact release. Failed writes must not create duplicate goods.

## Market and GROW

[Commodity market](../../contracts/gno/settlement/market.gno) · [Orders](../../contracts/gno/settlement/orders.gno) · [Services](../../contracts/gno/settlement/services.gno) · [Conversion](../../contracts/gno/settlement/conversion.gno) · [Token](../../contracts/gno/grow/token.gno)

| Function | Access | Purpose |
| --- | --- | --- |
| `ListCommodity(cur realm, item string, quantity int, amount, ttl int64) int` | Write | List eligible commodity priced in GROW base units; stock is checked at listing and delivery |
| `Listing(id int) string` | Read | Listing terms |
| `BuyCommodity(cur realm, id int, seller address, item string, quantity int, amount, deadline int64)` | Write | Settle exact GROW quote; requires buyer allowance equal to the quoted total |
| `CancelCommodity(cur realm, id int)` | Write | Cancel eligible listing |
| `CreateGrowOrder(cur realm, item string, quantity int, amount, ttl int64, workshop bool) int` | Write | Create GROW-funded order under custody rules |
| `DeliverGrowOrder(cur realm, id int)` | Write | Deliver real stock and settle |
| `GrowCustodyState() string` | Read | Custody accounting |
| `ConversionPoolState() string` | Read | Funded conversion state |
| `ConvertCoinV01(cur realm, coins int, expectedGrow, expectedPeriod, expectedUsed int64)` | Write | Exact funded conversion; subject to limits |
| `BalanceOf(owner address) int64` | Read | Token balance in base units |
| `Allowance(owner, spender address) int64` | Read | Token allowance |
| `Approve(cur realm, spender address, amount int64)` | Write | Authorize bounded token allowance |
| `Transfer(cur realm, to address, amount int64)` | Write | Transfer token |
| `TransferFrom(cur realm, owner, to address, amount int64)` | Write | Transfer using permitted spender context |

## Integration walkthrough

For a supported crop: read terms and inventory, check eligible slot, submit signed planting, wait for confirmed state and readiness, harvest, refresh stock, read sale quote and submit permitted sale. For GROW trading: read listing, verify realm and token spender, set the allowance to the exact quoted total for `BuyCommodity` (not a larger unlimited approval), submit exact quote, confirm receipt and reconcile both accounts. Do not retry ambiguous broadcasts before checking state.

### Read-only and signed-call examples

For a V013 World read, query the configured realm with `vm/qeval` using an expression such as `NPCQuote("wheat")` or `CropTerms("wheat")`. Inspect `NPCQuota(owner)` and `ItemStock(owner, "wheat")` with a valid address argument; check the actual returned schema for the selected version. These are expressions, not fabricated response values.

A signed call to `SellProduce` takes item `wheat` and quantity `1` as user arguments, with runtime actor context. It can fail if stock, quote, daily quota or other preconditions are not met. The caller must confirm the receipt, then re-read stock and balance. See the [RPC adapter](../../app/chain/gno-rpc.mjs) for release-specific parsing and [official RPC guidance](https://docs.gno.land/builders/rpc-clients/). These illustrative calls have not been executed as part of this documentation review.

## Security and release constraints

The wallet's native delegation is realm-wide; client allowlists are not on-chain isolation. Paid checkout remains manually authorized where specified. Cross-realm callbacks require authenticated callers; test rollback and custody conservation. Never assume conversion is funded or a newer source is deployed. See [marketplace](marketplace.md), [wallet](wallet-autosign.md), [release assembly](contracts.md) and [Gno RPC documentation](https://docs.gno.land/builders/rpc-clients/).
