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


## Detailed function reference

These entries describe the inspected canonical modules, with explicit release qualifications. The assembled package and its published source remain authoritative. Runtime supplies the first realm argument; the following signatures are Gno declarations, not JavaScript calls. Rejection examples are source-level diagnostics, not a stable error-code ABI.

### Character identity

Source: [character.gno](../../contracts/gno/modules/starter/character.gno).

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

Source: [starter.gno](../../contracts/gno/modules/starter/starter.gno), [onboarding.gno](../../contracts/gno/modules/onboarding/onboarding.gno).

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

Source: [catalog](../../contracts/gno/modules/onboarding/grow-pack-catalog.gno), [checkout](../../contracts/gno/modules/onboarding/cosmetics.gno).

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

Source: [token.gno](../../contracts/gno/grow/token.gno). This section describes the historical eight-pool realm, not the separate nine-pool candidate.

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

Source: [staking.gno](../../contracts/gno/unified/staking.gno).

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

Source: [daily-ledger.gno](../../contracts/gno/unified/daily-ledger.gno).

```go
func DailyRewardState(owner address, day int64) string
func ClaimDailyReward(cur realm, day int64)
func CompactDailyRewardDay(cur realm, day int64)
func DailyRewardAccounting() string
```

Eligibility and issuance are separate. The allocator records qualifying activity, closes the earning day, reserves the budget, and determines per-player entitlements. Claim verifies owner and closed-day state, issues only the allocated Coin and records redemption. A fully claimed old record may be compacted under the contract's age and accounting rules. Unclaimed rights are not discarded merely to reclaim storage. The state response is `v1|day|state|amount`, with missing, pending, closable, ready, paid or settled states. Accounting reports latest registered day, cumulative recycled reserve, outstanding and paid. Inspect exact source before presenting an amount as claimable.

### Coin conversion (V016 candidate)

See [conversion boundaries](coin-conversion.md). Public funding and conversion are closed pending token, rate and funding approval. The test-path ratio is 100 micro-GROW per Coin, minimum one Coin. V016 has no artificial monthly wallet/global quota or transaction/pool cap; real Coin, funded custody and numeric bounds still apply. Quote epoch and usage are freshness guards, not permission to mint. Do not use the earlier version's limits as current V016 behavior. See the original function family above for historical signatures and verify assembled ABI before integration.

## Reference coverage and maintenance

This is a curated function reference, not a complete generated ABI. For each future public entry, record signature, release, caller, parameters and units, prerequisites, state transitions, return format, failure conditions and signed test evidence. Compare assembled exports against documentation before authorizing new client calls. Do not copy V013 signatures or wire formats into V016 without checking the staged source.
