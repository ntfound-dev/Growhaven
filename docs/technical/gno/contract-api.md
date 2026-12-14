# Contract API reference

Selected exported functions checked against [source snapshot 24efe76](https://github.com/ntfound-dev/Growhaven/tree/24efe76d9ce26302445a88eb19855fdb5cc68efb). This is a curated reference, not an exhaustive generated ABI or proof of availability in every live realm. The release builder changes guards and namespaces. Verify assembled and deployed source before integration.

For the latest unified-only API (daily reward, staking, productive traits and custody), see [Unified contract V0.1.6](unified-contract.md#candidate-api-additions). The selected signatures below include historical releases; verify the final assembled source.

## How to use this reference

This guide is organized by function family. V013 is the configured public route; V016 is an inert unified candidate at the last documented observation. The original token and nine-pool candidate have distinct identities. Check the exact assembled exported signature, caller and gate before integration. Use the [release-specific export inventory](api-release-reference.md) to generate a manifest-checked declaration list. Full release snapshots are not yet verified; exported signatures alone do not establish a callable ABI.

For each write, review prerequisites, actor, state changes, failure conditions and receipt; read functions do not authorize writes. For example, BuyGrowPack in the candidate takes a pack ID, catalog version and exact atomic GROW amount; the runtime supplies cur. It requires eligible character/role, one-time claim state, capacity and exact allowance. Payment and delivery are atomic; a stale quote or failed guard must not change the inventory. The inspected base source is testnet-only; public candidate checkout remains gated. See [catalog](../../../contracts/gno/modules/onboarding/grow-pack-catalog.gno) and [settlement](../../../contracts/gno/modules/onboarding/cosmetics.gno).

## Conventions

The realm parameter `cur realm` is supplied by Gno runtime for signed calls and authenticated cross-realm execution; do not pass it as a player-supplied argument. Reads inspect state. Do not fabricate actor context. Coin is integer game currency; GROW has six decimals (1 GROW = 1,000,000 base units) and GNOT pays network gas. Use current quotes and version-aware parsers for delimited reads. Invalid mutations can panic; wait for confirmed receipts and refresh authoritative state.

## Character and onboarding

[Character](../../../contracts/gno/modules/starter/character.gno) · [Starter](../../../contracts/gno/modules/starter/starter.gno) · [Onboarding](../../../contracts/gno/modules/onboarding/onboarding.gno)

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

V013 requires the first wheat harvest and sale before profession selection and starter eligibility. The [V014 builder](../../../tools/release/prepare/prepare-v014-release.py) removes those prerequisites and adds atomic onboarding; [V015](../../../tools/release/prepare/prepare-v015-release.py) inherits that path and rejects profession-change and secondary-business mutations. Earlier exports do not imply permission in the candidate. `ClaimProfessionStarter` requires a direct wallet call in the base module.

## World production and needs

[Farm](../../../contracts/gno/world/valley.gno) · [Production](../../../contracts/gno/world/production.gno) · [Farmer](../../../contracts/gno/world/v01-farmer.gno) · [Ranch care](../../../contracts/gno/world/v01-ranch-care.gno) · [Continuation](../../../contracts/gno/world/continuation.gno) · [Needs](../../../contracts/gno/world/needs.gno)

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

[Commodity market](../../../contracts/gno/settlement/market.gno) · [Orders](../../../contracts/gno/settlement/orders.gno) · [Services](../../../contracts/gno/settlement/services.gno) · [Conversion](../../../contracts/gno/settlement/conversion.gno) · [Token](../../../contracts/gno/grow/token.gno)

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

For executable-style browser adapter examples, typed reads, scope setup, journal and receipt recovery, see [developer integration](integration.md). The examples are source-reviewed, not live transaction demonstrations.

For a supported crop: read terms and inventory, check eligible slot, submit signed planting, wait for confirmed state and readiness, harvest, refresh stock, read sale quote and submit permitted sale. For GROW trading: read listing, verify realm and token spender, set the allowance to the exact quoted total for `BuyCommodity` (not a larger unlimited approval), submit exact quote, confirm receipt and reconcile both accounts. Do not retry ambiguous broadcasts before checking state.

### Read-only and signed-call examples

For a V013 World read, query the configured realm with `vm/qeval` using an expression such as `NPCQuote("wheat")` or `CropTerms("wheat")`. Inspect `NPCQuota(owner)` and `ItemStock(owner, "wheat")` with a valid address argument; check the actual returned schema for the selected version. These are expressions, not fabricated response values.

A signed call to `SellProduce` takes item `wheat` and quantity `1` as user arguments, with runtime actor context. It can fail if stock, quote, daily quota or other preconditions are not met. The caller must confirm the receipt, then re-read stock and balance. See the [RPC adapter](../../../app/chain/gno-rpc.mjs) for release-specific parsing and [official RPC guidance](https://docs.gno.land/builders/rpc-clients/). These illustrative calls have not been executed as part of this documentation review.

## Security and release constraints

The wallet's native delegation is realm-wide; client allowlists are not on-chain isolation. Paid checkout remains manually authorized where specified. Cross-realm callbacks require authenticated callers; test rollback and custody conservation. Never assume conversion is funded or a newer source is deployed. See [marketplace](marketplace.md), [wallet](wallet-autosign.md), [release assembly](contracts.md) and [Gno RPC documentation](https://docs.gno.land/builders/rpc-clients/).


## Detailed function reference

These entries describe the inspected canonical modules, with explicit release qualifications. The assembled package and its published source remain authoritative. Runtime supplies the first realm argument; the following signatures are Gno declarations, not JavaScript calls. Rejection examples are source-level diagnostics, not a stable error-code ABI.

### Character identity

Source: [character.gno](../../../contracts/gno/modules/starter/character.gno).

#### CreateCharacter

```go
func CreateCharacter(cur realm, username, gender string, appearance int)
```

Creates one public character profile for the directly authenticated owner. The username must contain 3–20 ASCII letters, digits or underscores; uniqueness is case-insensitive. Reserved official names are rejected. The inspected base accepts male/female and appearance revision 1. Increments the character ordinal and updates both owner and username indices. The candidate assembler may extend the profile with referral and character-NFT behavior; inspect the assembled version.

**Reverts:** existing character, invalid or unavailable name, unsupported appearance, invalid direct caller or exhausted character count. No second profile should be created on failure.

#### CharacterProfile

```go
func CharacterProfile(owner address) string
```

Base response: `v1|playerID|owner|username|gender|appearance|createdAt|renameAvailableAt`. Missing profile: `uncreated`. Timestamps are Unix seconds. A transport failure must not be decoded as an absent profile. The exact release may extend the response; do not parse an unrecognized version.

#### RenameCharacter

```go
func RenameCharacter(cur realm, username string)
```

Requires the direct owner, existing profile, valid unused normalized name and elapsed rename cooldown (30 days in the inspected base). Atomically updates the name index and profile. Reverts on a duplicate, cooldown violation or inconsistent index. Character ordinal and owner are not reassigned.

### Profession and starter

Source: [starter.gno](../../../contracts/gno/modules/starter/starter.gno), [onboarding.gno](../../../contracts/gno/modules/onboarding/onboarding.gno).

#### ClaimProfessionStarter

```go
func ClaimProfessionStarter(cur realm)
```

Direct wallet action. Requires a valid owner and successful starter preflight. Grants the role-specific entitlement once, including eligible property, tools and consumables. V013 retains earlier onboarding prerequisites; the candidate adds atomic profession selection and starter delivery. See [exact candidate contents](unified-contract.md#exact-free-starter-contents). Do not interpret a starter grant as a paid package or a second base Coin issuance.

#### StartProfession (candidate)

```go
func StartProfession(cur realm, role string)
```

Atomic candidate onboarding entry; role must be Farmer, Rancher, Chef or Craftsman. Selection and starter delivery must follow the candidate's eligibility checks. No profession switching or second business is authorized by this entry. Read ProfessionStartState and StarterPackState after confirmation; do not invoke against V013 simply because the UI offers a role.

### GROW pack settlement

Source: [catalog](../../../contracts/gno/modules/onboarding/grow-pack-catalog.gno), [checkout](../../../contracts/gno/modules/onboarding/cosmetics.gno).

#### BuyGrowPack (candidate)

```go
func BuyGrowPack(cur realm, pack string, version int, amount int64)
```

| Argument | Meaning |
| --- | --- |
| pack | Exact catalog ID |
| version | Current catalog version from the target realm |
| amount | Exact quoted total in micro-GROW |
| cur | Runtime-supplied authenticated realm context |

**Requirements:** checkout enabled for the exact chain/release, correct category and role, eligible character, available capacity, unclaimed entitlement, sufficient balance and exact allowance to the actual World actor. The inspected base checkout is restricted to onyx-1. Public V016 checkout remains gated.

**Effects:** transfers GROW to the contract-defined treasury, delivers the catalog assets and records a receipt and aggregate gross GROW. This is token accounting, not proof of realized fiat revenue. Each cosmetic pack has a one-time claim; only one productive tier is permitted by the inspected base. Failed delivery must roll back payment and receipt together.

**Reverts:** stale quote, duplicate claim or receipt, invalid treasury, insufficient balance/allowance, unavailable role or capacity, disabled checkout. Never substitute a cached price or arbitrary recipient.

| Read | Response / purpose |
| --- | --- |
| GrowPackTerms(id string) string | Versioned catalog row for a specific pack, or invalid |
| GrowPackCatalog() string | Versioned catalog and availability |
| GrowPackEligibility(owner address, pack string) string | Eligibility independent of wallet balance |
| GrowPackReceipt(owner address, pack string) string | Per-owner completed receipt |
| GrowPackSales() string | v1, paid count, gross atomic GROW |
| ProductivePackClaim(owner address) string | Claimed tier or missing |

Read the exact catalog and receipt schema in the assembled release. Do not hardcode a catalog version in a new integration.

### Original GROW GRC20

Source: [token.gno](../../../contracts/gno/grow/token.gno). This section describes the historical eight-pool realm, not the separate nine-pool candidate.

| Function | Authority | Effect / constraints |
| --- | --- | --- |
| Initialize(cur realm) | Controller | One-time private-ledger initialization and mint of 100 million GROW to vault; allocation sum must match |
| RegisterGROW(cur realm) | Controller | One-time registry registration; verifies realm-qualified registry key |
| BalanceOf(owner address) int64 | Read | Atomic balance; zero before initialization in this implementation |
| TotalSupply() int64 | Read | Atomic supply; zero before initialization |
| Approve(cur realm, spender address, amount int64) | Runtime caller | Set allowance; nonnegative amount, no vault owner/spender |
| Transfer(cur realm, to address, amount int64) | Runtime caller | Transfer positive amount; public vault transfers prohibited |
| TransferFrom(cur realm, owner, to address, amount int64) | Runtime spender | Transfer under allowance; vault paths prohibited |
| ConfigureAllocation(cur realm, name string, beneficiary address) | Controller | One-time eligible non-individual allocation recipient |
| SetLaunch(cur realm, at int64) | Controller | One-time future launch timestamp, within 365 days |
| Release(cur realm, name string) int64 | Permissionless trigger | Releases vested amount only to configured recipient |
| RegisterSaleGrant(cur realm, name string, buyer address, amount int64) | Controller | Register eligible prelaunch sale entitlement; not proof of received funds |
| ClaimSale(cur realm, name string) int64 | Grant owner | Transfer vested entitlement from vault, bounded by accounting |

Six decimals: one GROW is 1,000,000 atomic units. No public mint or burn entry is exposed by this wrapper. Ordinary release is distinct from reserve custody and individual vesting. The controller is a fixed address in this source, not a multisig guarantee. See [GROW audit](grow-audit.md) and [tokenomics release audit](tokenomics-release-audit.md).

### Unified staking (candidate)

Source: [staking.gno](../../../contracts/gno/unified/staking.gno).

#### StakeGROW

```go
func StakeGROW(cur realm, amount int64)
```

Requires direct authorized settlement wallet, completed starter, no existing position, 10–10,000 GROW in atomic units, sufficient balance, exact allowance to the unified actor and valid combined custody. Transfers principal into realm custody; records start and unlock time (604,800 seconds after start). Benefits begin after 86,400 seconds and expire at maturity. No GROW interest, compounding or automatic withdrawal.

**Reverts:** unavailable stake, wrong allowance, insufficient custody capacity or invalid clock. Principal is distinct from conversion and order liabilities.

#### UnstakeGROW

```go
func UnstakeGROW(cur realm, expectedAmount, expectedUnlock int64)
```

Requires exact recorded amount and unlock timestamp, mature position, sufficient tracked principal and valid custody. Clears the position and transfers its principal back to owner. Stale or premature withdrawal fails. Maturity ends bonus eligibility but not the right to withdraw. Earned deferred reward entitlement is not forfeited by withdrawal.

#### ClaimStakeDailyReward

```go
func ClaimStakeDailyReward(cur realm, day int64)
```

Claims a previously recorded eligible day's closed allocation from the separate staking reward book. The maximum is one Coin per qualifying day; the candidate reserves from the separate 1% recycling budget, with an allocation ceiling of 100,000 Coin per earning day. The allocation uses the shared rank-based mechanism, not a first-claim race. Requires correct owner, claimable entitlement and balance headroom. No payout at eligibility registration. Distinguish immediate energy benefit from deferred Coin.

| Read | Versioned result after v1 prefix |
| --- | --- |
| GrowStakeTerms() | min atomic, max atomic, lock seconds, warmup seconds, energy/day |
| GrowStakeState(owner) | principal, started, unlock, bonus eligible, withdrawable |
| GrowStakeCustody() | conversion, orders, principal, actual balance, unallocated; invalid on mismatch |
| GrowStakeCoinPolicy() | maximum earned/day, unreserved recycled Coin, redeemed today |
| StakeDailyRewardState(owner, day) | day, claim state, amount |
| StakeDailyRewardAccounting() | last day, cumulative reserved, outstanding, paid |
| GrowStakeBonusByProfession() | Farmer, Rancher, Chef, Craftsman cumulative paid bonus Coin |

### Deferred daily rewards (candidate)

Source: [daily-ledger.gno](../../../contracts/gno/unified/daily-ledger.gno).

```go
func DailyRewardState(owner address, day int64) string
func ClaimDailyReward(cur realm, day int64)
func CompactDailyRewardDay(cur realm, day int64)
func DailyRewardAccounting() string
```

Eligibility and issuance are separate. The allocator records qualifying activity, closes the earning day, reserves the budget, and determines per-player entitlements. Claim verifies owner and closed-day state, issues only the allocated Coin and records redemption. A fully claimed old record may be compacted under the contract's age and accounting rules. Unclaimed rights are not discarded merely to reclaim storage. The state response is `v1|day|state|amount`, with missing, pending, closable, ready, paid or settled states. Accounting reports latest registered day, cumulative recycled reserve, outstanding and paid. Inspect exact source before presenting an amount as claimable.

### Coin conversion (V016 candidate)

See [conversion boundaries](coin-conversion.md). Public funding and conversion are closed pending token, rate and funding approval. The test-path ratio is 100 micro-GROW per Coin, minimum one Coin. V016 has no artificial monthly wallet/global quota or transaction/pool cap; real Coin, funded custody and numeric bounds still apply. Quote epoch and usage are freshness guards, not permission to mint. Do not use the earlier version's limits as current V016 behavior. See the original function family above for historical signatures and verify assembled ABI before integration.

### Production state transitions

These are source-level function contracts for the canonical modules; assembled V016 adds the stricter permanent-profession, starter-property and candidate trait guards. The base source alone does not establish a callable production ABI on mainnet.

#### Farmer: PlantLandCrop

Source: [v01-farmer.gno](../../../contracts/gno/world/v01-farmer.gno).

```go
func PlantLandCrop(cur realm, slot int, kind string)
func PlantLandCropBatch(cur realm, kind string, mask int)
func LandCropState(owner address) string
```

Requires primary Farmer, a valid unlocked land slot with no active job, a supported crop and available seed. Consumes one seed and records crop kind, ready timestamp and care start. Wheat retains the legacy empty-kind representation internally. Work updates character needs. Invalid land, crop or seed reverts without creating a job. The batch entry takes a slot mask, not a quantity; use the exact release's supported slot and batch bounds. Read land state and crop terms before planting; do not treat the animation as a confirmed harvest.

#### Rancher: WaterLivestock and FeedLivestock

Source: [v01-ranch-care.gno](../../../contracts/gno/world/v01-ranch-care.gno).

```go
func FillLivestockWater(cur realm, kind string, amount int)
func WaterLivestock(cur realm, id int)
func FeedLivestock(cur realm, id int, feed string)
func CollectAnimalManure(cur realm, id int)
func CleanLivestock(cur realm, id int)
func TreatLivestock(cur realm, id int)
```

The animal ID refers to a managed asset, not its display index. Watering consumes one unit from the species reservoir and updates thirst and watering expiry. Feeding requires an eligible managed animal, care enabled, no pending production or manure, acceptable health/thirst, valid watering and feed timing, supported feed, inventory and capacity. The inspected base consumes feed and sets care timers; a mature productive animal can start an output job, while male, immature or breeding-locked animals follow a care-only branch. Feeding is not proof of milk or egg delivery. Read LivestockStatus and LivestockWaterState, and select the actual release's collection function. Failure examples: animal water unavailable, livestock feed or care unavailable, ranch capacity unavailable.

#### Chef: StartRecipe and FinishMeal

Source: [production.gno](../../../contracts/gno/world/production.gno), [continuation.gno](../../../contracts/gno/world/continuation.gno).

```go
func StartRecipe(cur realm, slot int, item string)
func FinishMeal(cur realm, slot int)
func StartRecipeBatch(cur realm, item string, mask int)
func FinishMealBatch(cur realm, mask int)
```

Start checks recipe and applicable license, facility slot, absence of an active job and sufficient inputs. Specialized kitchen recipes use their own input checks. A successful start consumes ingredients and stores the recipe and ready timestamp. Finish requires a valid ready job and warehouse capacity; credits the actual output, clears the job, and records work. Reverts on invalid recipe, missing ingredients, occupied slot, premature collection or full warehouse. The candidate adds primary-role and property guards. Read RecipeTerms and the confirmed production state; no frontend recipe timer can authorize collection.

#### Craftsman: StartCraft and FinishCraft

Source: [continuation.gno](../../../contracts/gno/world/continuation.gno).

```go
func StartCraft(cur realm, slot int, item string)
func FinishCraft(cur realm, slot int)
func StartCraftBatch(cur realm, item string, mask int)
func FinishCraftBatch(cur realm, mask int)
```

Start verifies the recipe, license, valid free slot and inputs. Tool recipes additionally require primary Craftsman, an empty corresponding tool portfolio entry and no duplicate in-progress tool job. Start consumes inputs and records the item and ready time. Finish checks slot, readiness and capacity, credits eligible non-NFT output and clears the job. Tool NFT jobs must use the dedicated FinishFarmTool path; generic FinishCraft rejects them. Read recipe terms and actual job state. Do not model NFT minting as a fungible inventory increment.

### Marketplace and order state machines

Source: [market.gno](../../../contracts/gno/settlement/market.gno), [orders.gno](../../../contracts/gno/settlement/orders.gno). These base settlement functions are merged into World by V016; the spender changes to the actual unified actor. No public V016 signing route is established.

#### Commodity listings

| Function | Caller / inputs | State transition |
| --- | --- | --- |
| ListCommodity(cur realm, item string, quantity int, amount, ttl int64) int | Seller; total atomic GROW and TTL in seconds (60–604800 in base) | Creates OPEN listing, no inventory reservation |
| BuyCommodity(cur realm, id int, seller address, item string, quantity int, amount, deadline int64) | Different buyer; exact quote and exact allowance | OPEN to SOLD; transfers GROW and delivers stock atomically |
| CancelCommodity(cur realm, id int) | Listing seller | OPEN to CANCELLED |
| ExpireCommodity(cur realm, id int) | Verify expiry and exact release | OPEN to EXPIRED |

Listing(id) returns missing or v1 followed by ID, status, seller, item, quantity, total atomic amount and deadline. Buying rejects stale or expired terms, self-buy, missing listing, insufficient balance/allowance and failed stock delivery. A rejected callback rolls back payment and listing changes. Do not credit platform revenue with the buyer-to-seller payment.

#### GROW-funded orders

| Function | Preconditions and effects |
| --- | --- |
| CreateGrowOrder(cur realm, item string, quantity int, amount, ttl int64, workshop bool) int | Buyer; valid order terms, capacity, exact allowance and custody; reserves buyer delivery capacity and escrows total GROW; creates OPEN |
| AcceptGrowOrder(cur realm, id int, buyer address, item string, quantity int, amount, deadline int64, workshop bool) | Eligible non-buyer seller, exact unexpired quote and available order slot; OPEN to ACCEPTED |
| ReleaseGrowOrder(cur realm, id int) | Assigned seller before expiry; ACCEPTED to OPEN; escrow remains locked |
| DeliverGrowOrder(cur realm, id int) | Assigned seller before expiry; actual stock delivery, release reservation/liability, pay seller; ACCEPTED to COMPLETED |
| CancelGrowOrder(cur realm, id int) | Buyer, OPEN and unexpired; refund and release reservation; CANCELLED |
| ExpireGrowOrder(cur realm, id int) | Authenticated caller after deadline; OPEN or ACCEPTED to EXPIRED, refund buyer |

GrowOrder(id) returns missing or v1 followed by ID, status, buyer, seller, item, quantity, amount, deadline and workshop flag. The workshop flag participates in seller eligibility and exact quote checks. Orders are not immediate purchases: acceptance does not release escrow. Terminal states cannot settle twice. In the unified candidate, custody includes staking principal in addition to order and conversion balances. Use GrowStakeCustody for the explicit combined accounting fields.

### Lamp NFT (V016 candidate)

Source: [lamps.gno](../../../contracts/gno/unified/lamps.gno), [unified builder](../../../tools/release/prepare/prepare-unified-economy-release.py).

The builder upgrades the catalog from version 1 to version 2 and inserts one lamp into each of the twelve productive packs. It leaves the pack policy gate false. A catalog row is not evidence that checkout is enabled.

```go
func PlaceLamp(cur realm, id int, area string, slot int)
func RemoveLamp(cur realm, id int)
func TransferLamp(cur realm, to address, id int)
func LampState(owner address) string
func GrowPackCatalogVersion() int
```

Placement requires the direct owner, completed starter, recorded lamp ownership and a permitted role-specific location. Removal clears area and sets slot to -1. Transfer requires an unplaced lamp, different eligible recipient of the same profession, completed recipient starter and no existing recipient lamp. The source maintains one lamp ID per owner. LampState returns missing or v1 followed by lamp ID, profession, area, slot and placement-valid flag. Metadata, image and token URI reads do not authorize ownership changes. This is not an active paid delivery or verified lighting integration.

### Daily NPC request (candidate)

Source: [daily-requests.gno](../../../contracts/gno/unified/daily-requests.gno).

```go
func DailyNPCRequest(owner address) string
func CompleteDailyNPCRequest(cur realm, expectedDay int64, item string)
```

The read returns unclaimed or v1, day, item, quantity, NPC sale Coin, maximum normal reward, produced, traded, ready and claimed. The day key is Unix seconds divided by 86400 plus one. The write requires the actual owner, completed starter, existing profile and exact current day; the helper validates the daily request, production/trade evidence and applicable inventory and NPC rules. It records normal deferred reward eligibility and applies any eligible staking benefit. Sale proceeds and later reward redemption are distinct. An expired request or unmet guard fails rather than silently substituting another item.

## Index and pagination reference

See [persistent state and indexing](storage.md#pagination-contract) for cursor conventions, 25-record scan bounds, response formats and leaderboard rank queries. Consult [gas and capacity evidence](performance.md) for measured historical transactions; no fixed V016 gas schedule is claimed.

## Reference coverage and maintenance

This is a curated function reference. The [release-specific inventory tool](api-release-reference.md) supports complete top-level declaration enumeration; full release snapshots remain unverified. For each future public entry, record signature, release, caller, parameters and units, prerequisites, state transitions, return format, failure conditions and signed test evidence. Compare assembled exports against documentation before authorizing new client calls. Do not copy V013 signatures or wire formats into V016 without checking the staged source.
