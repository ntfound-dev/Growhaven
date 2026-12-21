# State and storage

Growhaven state belongs to the selected chain and contract address. The 3D scene is a projection of that state. Reloading a page, changing a character's animation or sending a presence update cannot create inventory or modify ownership.

## Identifiers and wire types

| Value | Type | Scope |
|---|---|---|
| Owner | Address | Stellar account or smart contract address, primary player key |
| Player ID | u32 | One-based World character identifier, also used for referral and rank |
| Property ID | u32 | Logical estate ID, distinct from property NFT ID |
| Asset ID | u32 | One-based token ID within the World NFT collection |
| Order / barter ID | u32 | Separate Commerce counters |
| Slot | u32 | Index within a player facility, field or animal collection |
| Item / category | Symbol | Case-sensitive catalog or category name |
| Username | String | Display name; separate lowercase uniqueness index |
| Coin / item count | u32 | Integer in-game amount |
| Token amount | i128 | SEP-41 base units, six decimals for TGROW |
| Timestamp / period | u64 | Ledger Unix seconds or explicitly documented day/week number |

Soroban contract structs are typed ScVal maps and enums are tagged vectors. A JSON display object is not itself an XDR value. A map key of type Symbol differs from String. A slot differs from an NFT ID, even when the numeric values happen to match.

## Player aggregate

World stores a persistent Player keyed by owner address. The following groups cover the fields of the Rust Player structure; field order in this guide is conceptual, not a binary layout.

| Fields | Type | Meaning |
|---|---|---|
| id, property_id, character_nft, property_nft | u32 | Identity and property references; zero property means starter not claimed |
| username | String | Chosen display name |
| gender, role, starter | Gender, RoleState, StarterState | Appearance and permanent starter lifecycle |
| coin, locked_coin | u32 | Available Coin and reserved order rewards |
| warehouse, order_reserved, barter_locked | u32 | Capacity and reserved goods space |
| open_orders, accepted_orders, open_barters | u32 | Outstanding trade counters |
| inventory | Map<Symbol,u32> | Spendable commodity quantities |
| tool_nfts, tool_charges | Map<Symbol,u32> | Tool ID and remaining use count by kind |
| animal_nfts | Map<u32,u32> | Animal slot to NFT ID |
| animals | Map<u32,Animal> | Animal state indexed by slot |
| facility_slots | u32 | Nominal job capacity |
| expansions, land_nfts | Map<u32,u32> | Facility slot or land slot to property NFT ID |
| crop | CropState | Primary field state |
| extra_crops | Map<u32,CropState> | Additional field state |
| soil, extra_soil | u32, Map<u32,u32> | Primary and additional soil values |
| fences | Map<u32,u32> | Fence NFT ID to installed slot + 1, zero means stored |
| jobs | Map<u32,Job> | Recipe or equipment job indexed by slot |
| processing | Map<Symbol,ProcessJob> | Ranch feed or compost job |
| breeding | Map<Symbol,BreedingJob> | Breeding job by animal kind |
| ranch_tiers | Map<Symbol,RanchTier> | Capacity rights for species |
| cafe, workshop, apiary | Cafe, Workshop, Apiary | Facility-specific state |
| energy, satiety, hydration, happiness, water | u32 | Needs and field-water reservoir |
| next_rest, next_drink, next_meal | u64 | Recovery cooldown deadlines |
| activity, rank_activity | Activity, RankActivity | Daily/weekly production and score input |
| npc_day | u64 | Zero-based UTC day for NPC counters |
| npc_bought, npc_sold, npc_earned, fertilizer_bought | u32 | Daily quantity and earning counters |

Read with World.player(owner), which returns Option<Player>. None is not a zero-valued existing player. The active gameplay helper authenticates the owner, verifies role/starter/property state and checks the actual character and property NFT ownership before permitting writes. The save helper updates derived ranking and player storage together.

Source: [player.rs](../../../contracts/stellar/world/src/player.rs).

## Production types

| Type | Fields and interpretation |
|---|---|
| Good | item: Symbol, quantity: u32 |
| Starter | property: Symbol, slots: u32, tools/animals: Vec<Symbol>, supplies: Vec<Good> |
| Crop | item: Symbol; started/ready: u64; watered, fertilized, sprayed, treated, irrigated: bool |
| Job | item: Symbol, ready: u64 |
| Recipe | role: Role, seconds: u64, tool: Symbol, inputs: Vec<Good> |
| ProcessJob | output: Symbol, amount: u32, ready: u64 |
| BreedingJob | mother/father: u32 (NFT IDs), ready: u64 |
| RanchTier | rights: Vec<u32> (capacity NFT IDs) |
| Animal | kind: Symbol; male/sick: bool; mature_at, last_breed, ready, manure_ready, fed_until, watered_until, last_update: u64; growth_feeds, manure_amount, health, hunger, thirst, cleanliness, happiness, quality: u32 |
| Apiary | water: u32, hives: Map<u32,u32>, colonies: Map<u32,Colony> |
| CafeTicket | id: u32, item: Symbol, price: u32, ready/until: u64, served: bool |

The Job record does not retain its inputs: they were consumed at creation. Collect requires the stored ready timestamp and sufficient capacity; a rejected collection leaves the job available for a later valid attempt. Animal slot state and its NFT reference must correspond. A breeding job holds token IDs, not positions in the scene. [Production guide](production.md).

## Capacity and escrow invariants

Used warehouse space = sum of inventory quantities + order_reserved + barter_locked. Every stock credit checks used space plus the incoming quantity against warehouse capacity. Example: 40 free goods + 6 reserved incoming order units + 2 locked barter goods = 48 occupied units in the starter warehouse. A new ordinary incoming unit must fail. On order delivery the two relevant reservations are released before crediting goods/coins; on cancellation the exact reserved resources are returned.

The Coin credit cap includes both available and locked Coin: coin + locked_coin must remain at most 1,000,000,000. This preserves room to refund escrow. Checked arithmetic rejects overflow and underflow rather than silently truncating. The issued/spent counters are u64; outstanding = issued − spent.

## Ownership and trade records

| Type | Fields |
|---|---|
| AssetInfo | class: AssetClass, kind: Symbol, transferable: bool, grade: u32 |
| Listing | seller: Address, price: u32, grow_price: i128, nonce: u32, deadline: u64 |
| Order | id: u32, buyer: Address, seller: SellerState, item: Symbol, quantity/reward: u32, deadline: u64, status: MarketStatus, workshop: bool |
| Barter | id: u32, maker: Address, taker: SellerState, give/want: Symbol, give_qty/want_qty: u32, deadline: u64, status: MarketStatus |
| RepairQuote | maker: Address, id/price/nonce/uses/max: u32 |
| Lamp | id: u32, role: Role, area: Symbol, slot: u32, placed: bool |

The OpenZeppelin NFT owner ledger is authoritative. AssetInfo is metadata, not ownership. Character, starter property and founder badge are non-transferable; other supported classes/kinds can be transferred only under state and capacity checks. Tool transfers preserve charges; animal transfers relocate the animal state and update both players. Grade for ordinary animals/colonies and selected productive property is 1 + (id − 1) modulo 3, not a random draw; starter animal grade is set to zero. Listing zero prices represent a cleared listing, retaining its nonce.

Source: [assets.rs](../../../contracts/stellar/world/src/assets.rs), [market.rs](../../../contracts/stellar/world/src/market.rs), [Commerce](../../../contracts/stellar/commerce/src/lib.rs).

## Persistent key families

These names are Rust contracttype keys, not strings to concatenate. Use the contract address, durability and exact encoded key in a getLedgerEntries query. Normal clients should use contract reads or the reviewed pagination adapter instead of building internal keys independently.

| Module | Key families | Values |
|---|---|---|
| World player | Player(Address), Name(String), Count, PropertyCount, Issued, Spent | Player, name owner, counters |
| World assets | AssetSequence, AssetInfo(u32), AssetListing(u32) | ID counter, metadata, listing |
| World social | SocialWardrobe(Address), SocialReferral(Address), SocialOwner(u32), SocialChild(u32,u32) | Wardrobe, referral, reverse ID and child index |
| World daily | DailyAllocation(u64), DailyEntry(u64,Address), DailyLatest, DailyRecycled | Allocation, ordinal/claim state and accounting |
| Commerce | MarketOrder(u32), MarketBarter(u32), MarketOrderCount, MarketBarterCount | Market records and counters |
| Ranking | RankRoot(Symbol,u64), RankNode(Symbol,u64,u32), RankFinal(Symbol,u64), RankWins(Symbol,Address) | Tree, finalization marker, win count |
| Settlement | StakeToken, StakePrincipal, StakePosition(Address), StakeConversionEnabled, StakeTreasury, ConversionAccounting, ConversionNonce(Address) | Token binding, liabilities, positions, quote nonce |
| Grow distribution | DistConfig, DistPool(Symbol), DistGrant(Symbol,Address), DistRound(u32), DistInvestor(u32,Address), DistDigest(BytesN<32>) | Authorities, caps, grants, round and deduplication |
| Grow airdrop | DropCount, DropCategory(u32), DropCampaign(u32), DropEntitlement(u32,Address) | Campaign budget and claims |

This table describes the key families used by these domains, not every key in the application or OpenZeppelin library. Constructor module bindings are stored separately in instance storage. Never mutate raw ledger data in an app or use an undocumented key as an authorization mechanism.

## Ranking and referral

Ranking nodes contain owner, player ID, signed points, child IDs, subtree height and size. They form an AVL tree per category and period; higher score sorts first, ties by lower ID. Wealth = available + locked Coin. Wealth and AllTimeReferral use period 0; profession, WeeklyReferral, Community and WeeklyEarnings use week = floor(timestamp/604800). Community counts up to ten distinct bilateral peers per week; repeated trade does not add another peer. page accepts limits 1–25 and a zero-based offset; returned position is one-based. Permissionless finalization applies to eligible past weeks, records a win only for a positive top score, and cannot repeat. Score sync requires the bound World.

Referral stores id, parent, registered_at, invited, qualified_at. Parent 0 means none; nonzero parent must already exist and have a smaller ID. This relationship cannot be changed. history uses cursor and limit 1–25; next=0 signals completion. The Wardrobe maps cosmetic token IDs to kinds and equipment slots to IDs, with a pack mask. Cosmetic equipment does not change production authority. Referral review/reward activation remains disabled in current deployment.

Sources: [Ranking](../../../contracts/stellar/ranking/src/lib.rs), [scoring](../../../contracts/stellar/world/src/ranking.rs), [social](../../../contracts/stellar/world/src/social.rs).

## Token state

| Type | Fields |
|---|---|
| DistributionConfig | controller, registrar: Address; launch: u64 |
| PoolState | cap, assigned, released: i128 |
| Grant | amount: i128, start: u64, released: i128 |
| InvestorRound | cap: i128, opens/closes: u64, assigned/paid: i128, closed: bool |
| Category | cap, reserved, paid: i128 |
| Campaign | category: u32, budget/wallet_limit: i128, opens/closes: u64, snapshot: BytesN<32>, assigned/paid: i128, closed: bool |
| DropGrant | amount: i128, claimed: bool |
| StakePosition | amount: i128, started/unlock: u64 |
| StakeCustody | token: Address, principal/conversion/balance/surplus: i128 |
| ConversionState | available/funded/paid: i128, coin_spent: u64 |
| ConversionQuote | coins: u32, amount: i128, nonce: u64, available: i128 |

An entitlement is not a token balance. The verified TGROW proof has disposable authorities; its allocation functionality must not be wired into the active player economy. See [economy](economy.md).

## Lifetime and evidence

Custom persistent helpers commonly extend existing entries toward min(518400, network maximum TTL), when below half that threshold. TTL is measured in ledgers, not seconds. An unsigned simulation does not itself persist TTL changes. Archived data, stale counters and restored entries require explicit recovery checks; absence must not be treated as authorization to reissue an ID or replay a grant. The Player aggregate is deliberately bounded but a synthetic serialization screen is not proof that every reachable state fits the network entry or transaction resource limit.

The [native World tests](../../../contracts/stellar/world/src/test.rs) cover starter XDR size, populated Player synthetic XDR screen, escrow capacity and NFT relocation. [Protocol 30 CI](https://github.com/ntfound-dev/Growhaven/actions/runs/50719451008) passed native regression and build screens; [signed gameplay](https://github.com/ntfound-dev/Growhaven/actions/runs/50721128463) verifies a subset of these state transitions on Testnet. See [security](security.md) for unresolved operational risks.
