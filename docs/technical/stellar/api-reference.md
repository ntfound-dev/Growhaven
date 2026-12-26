# Stellar contract API reference

Use this reference together with [smart contracts](smart-contracts.md), [wallet integration](wallet.md) and [current deployment IDs](current-status.md). Rust types describe the ABI; encode them as exact Soroban ScVal types. A Symbol is not a String, and a u64 is not a u32. Use BigInt for values exceeding JavaScript's safe integer range. Option values can be absent; do not interpret absence as a zero balance or successful write.

## World command routes

Every row below takes the actor address separately as the first argument of execute. Arguments are in order; no args means an empty ScVal vector. The logical route names are adapter names, not individual exported contract functions. The route map includes disabled settlement/referral operations; the active public client permits 69 of 78. Consult the codec and deployment configuration before requesting a write. Do not enable blocked routes merely because they appear here.

| Logical operation | Opcode | Named arguments after actor | Result tag | Purpose / state effect |
|---|---:|---|---|---|
| `list_nft` | 257 | `token_id: u32`, `price: u32`, `ttl: u64` | `Number` | Owner lists an idle transferable NFT for Coin; returns listing nonce. |
| `buy_nft` | 513 | `token_id: u32`, `nonce: u32`, `price: u32` | `Done` | Buyer matches live nonce and Coin price; transfers ownership and balances atomically. |
| `cancel_nft` | 769 | `token_id: u32`, `nonce: u32` | `Done` | Seller closes matching live listing. |
| `create_character` | 1025 | `username: String`, `gender: Gender` | `Done` | Create character and NFT; no starter or Coin yet. |
| `start_profession` | 1281 | `role: Role` | `Done` | One-time role selection, property, starter tools and supplies, 20 Coin. |
| `buy_seed` | 1537 | `quantity: u32` | `Done` | Farmer buys seed at the fixed expected quote of 4 Coin. |
| `npc_buy` | 1793 | `item: Symbol`, `quantity: u32`, `expected_unit_price: u32` | `Done` | Debit Coin and credit inventory; enforce quote, daily limits and capacity. |
| `npc_sell` | 1794 | `item: Symbol`, `quantity: u32`, `expected_unit_price: u32` | `Done` | Debit stock and issue Coin subject to daily limits. |
| `crop_action` | 2049 | `action: CropAction`, `crop: Symbol` | `Done` | Operate the primary field; checks role, crop state, tools and timing. |
| `refill_water` | 2305 | — | `Done` | Farmer refills field water to 6. |
| `start_job` | 2561 | `slot: u32`, `output_item: Symbol` | `Done` | Consume recipe inputs, create timed job in usable slot. |
| `collect_job` | 1538 | `slot: u32` | `Done` | Collect one finished non-fence recipe output, remove job. |
| `animal_action` | 2817 | `slot: u32`, `action: AnimalAction`, `feed: Symbol` | `Done` | Care for or collect from owned animal in the specified slot. |
| `recover` | 3073 | `action: Recovery` | `Done` | Restore needs or consume food under cooldown rules. |
| `create_order` | 3329 | `item: Symbol`, `quantity: u32`, `total_reward: u32`, `ttl: u64`, `workshop: bool` | `Number` | Reserve buyer Coin and destination capacity; return order ID. |
| `accept_order` | 1539 | `order_id: u32` | `Done` | Eligible seller accepts open order; no payout yet. |
| `deliver_order` | 1540 | `order_id: u32` | `Done` | Assigned seller delivers goods and receives escrow. |
| `release_order` | 1541 | `order_id: u32` | `Done` | Assigned seller releases live order to Open. |
| `cancel_order` | 1542 | `order_id: u32` | `Done` | Buyer cancels live Open order and gets refund. |
| `create_barter` | 3585 | `give: Symbol`, `want: Symbol`, `give_quantity: u32`, `want_quantity: u32`, `ttl: u64` | `Number` | Lock offered stock; return barter ID. |
| `accept_barter` | 1543 | `barter_id: u32` | `Done` | Exchange recorded quantities atomically. |
| `cancel_barter` | 1544 | `barter_id: u32` | `Done` | Maker cancels live Open barter; return locked stock. |
| `craft_equipment` | 2562 | `slot: u32`, `kind: Symbol` | `Done` | Start timed equipment crafting job. |
| `finish_equipment` | 1545 | `slot: u32` | `Number` | Complete equipment job; return minted NFT ID. |
| `repair_equipment` | 1546 | `token_id: u32` | `Number` | Repair owned equipment; return updated uses. |
| `upgrade_warehouse` | 2306 | — | `Number` | Spend 40 Coin, add 24 units, maximum 240; return capacity. |
| `expand_facility` | 2307 | — | `Number` | Chef/Craftsman spends 50 Coin for additional slot, maximum six; return expansion NFT ID. |
| `cafe_open` | 3841 | `open: bool` | `Done` | Set Chef café open/closed; same state rejected. |
| `cafe_menu` | 4097 | `item: Symbol`, `price: u32` | `Done` | Set Chef recipe menu price; zero removes entry, maximum 100 Coin. |
| `cafe_buy` | 4353 | `chef: Address`, `item: Symbol`, `expected_price: u32` | `Done` | Buy a meal from another Chef at current menu quote. |
| `cafe_queue` | 4098 | `item: Symbol`, `expected_price: u32` | `Number` | Create bounded NPC ticket; return ticket ID. |
| `cafe_serve` | 1547 | `ticket_id: u32` | `Done` | Serve a ready live NPC ticket; consume stock and issue bounded Coin. |
| `cafe_cancel` | 1548 | `ticket_id: u32` | `Done` | Cancel an unserved live NPC ticket. |
| `ranch_expand` | 4609 | `kind: Symbol` | `Number` | Purchase ranch capacity rights; inspect returned value and capacity. |
| `buy_animal` | 4610 | `kind: Symbol` | `Number` | Purchase animal in available ranch capacity. |
| `buy_hive` | 2308 | — | `Number` | Purchase hive. |
| `buy_colony` | 2309 | — | `Number` | Purchase bee colony. |
| `assign_colony` | 770 | `colony_id: u32`, `hive_id: u32` | `Done` | Assign owned colony to hive. |
| `unassign_colony` | 1549 | `colony_id: u32` | `Done` | Remove hive assignment. |
| `apiary_water` | 1550 | `quantity: u32` | `Done` | Supply apiary water. |
| `bee_action` | 4865 | `colony_id: u32`, `action: BeeAction` | `Done` | Care for colony or collect honey/wax. |
| `buy_breeding_male` | 4611 | `kind: Symbol` | `Number` | Purchase male animal for breeding. |
| `start_breeding` | 771 | `mother_token_id: u32`, `father_token_id: u32` | `Done` | Start breeding for owned compatible animals. |
| `finish_breeding` | 4612 | `kind: Symbol` | `Number` | Complete ready breeding job. |
| `split_colony` | 772 | `colony_id: u32`, `hive_id: u32` | `Number` | Split eligible colony into available hive. |
| `expand_land` | 2310 | — | `Number` | Farmer spends 60 Coin for new land NFT; return ID. |
| `field_action` | 5121 | `slot: u32`, `action: CropAction`, `crop: Symbol` | `Done` | Perform crop action on specified field. |
| `start_feed` | 4099 | `kind: Symbol`, `batches: u32` | `Done` | Consume feed ingredients, start one timed feed job. |
| `collect_feed` | 2311 | — | `Done` | Collect finished feed job. |
| `start_compost` | 773 | `hen_manure: u32`, `cow_manure: u32` | `Done` | Consume 1–6 total manure, start compost job. |
| `collect_compost` | 2312 | — | `Done` | Collect finished fertilizer output. |
| `create_character_ref` | 5377 | `username: String`, `gender: Gender`, `parent_id: u32` | `Done` | Create character with optional referral parent at registration. |
| `equip_cosmetic` | 1551 | `token_id: u32` | `Done` | Equip owned cosmetic. |
| `unequip_cosmetic` | 1552 | `slot: u32` | `Done` | Clear cosmetic slot. |
| `reset_wardrobe` | 2313 | — | `Done` | Clear equipped appearance. |
| `complete_daily` | 5633 | `day: u64`, `requested_item: Symbol` | `Done` | Complete qualifying daily request, sell one requested item, register reward entitlement. |
| `claim_daily` | 5889 | `day: u64` | `Number` | Claim closed day allocation once; return Coin amount. |
| `stake_grow` (disabled) | 6145 | `amount: i128` | `Stake` | Disabled: stake token base units via configured custody. |
| `finish_fence` | 1553 | `slot: u32` | `Number` | Finish fence production; return fence NFT ID. |
| `install_fence` | 774 | `token_id: u32`, `slot: u32` | `Done` | Install owned fence at field slot. |
| `remove_fence` | 775 | `token_id: u32`, `slot: u32` | `Done` | Remove fence from field slot. |
| `place_lamp` | 6401 | `token_id: u32`, `area: Symbol`, `slot: u32` | `Done` | Place owned lamp in allowed location. |
| `remove_lamp` | 1554 | `token_id: u32` | `Done` | Remove placed lamp. |
| `qualify_referral` (disabled) | 2314 | — | `Done` | Disabled: submit eligibility for referral reward. |
| `claim_referral_cosmetic` (disabled) | 4613 | `kind: Symbol` | `Number` | Disabled: claim eligible referral cosmetic. |
| `set_repair_price` | 1555 | `price: u32` | `Done` | Set repair service price. |
| `buy_repair` | 6657 | `maker: Address`, `token_id: u32`, `price: u32`, `nonce: u32`, `uses: u32` | `Number` | Purchase repair matching current quote and equipment state. |
| `install_workshop` | 6913 | `item: Symbol`, `enabled: bool` | `Done` | Toggle supported workshop installation. |
| `refill_trough` | 4100 | `kind: Symbol`, `quantity: u32` | `Done` | Refill specified animal trough. |
| `cafe_dine` | 4354 | `chef: Address`, `item: Symbol`, `expected_price: u32` | `Done` | Purchase and consume meal from another Chef. |
| `eat_meal` | 4614 | `item: Symbol` | `Done` | Consume owned meal for nutrition. |
| `gather_kitchen_water` | 2315 | — | `Done` | Gather water subject to kitchen rules. |
| `convert_coin` (disabled) | 7169 | `coins: u32`, `expected_amount: i128`, `nonce: u64` | `Amount` | Disabled: exchange Coin against funded reserve. |
| `claim_stake_daily` (disabled) | 5890 | `day: u64` | `Number` | Disabled: claim eligible stake-linked daily reward. |
| `list_grow_nft` (disabled) | 7170 | `token_id: u32`, `amount: i128`, `ttl: u64` | `Number` | Disabled: list NFT priced in TGROW base units. |
| `buy_grow_nft` (disabled) | 7425 | `token_id: u32`, `nonce: u32`, `amount: i128` | `Done` | Disabled: purchase NFT against matching token quote. |
| `buy_cosmetic_pack` (disabled) | 7681 | `kind: Symbol`, `version: u32`, `amount: i128` | `Done` | Disabled: purchase cosmetic pack with matching version and amount. |
| `buy_productive_pack` (disabled) | 7682 | `kind: Symbol`, `version: u32`, `amount: i128` | `Done` | Disabled: purchase productive pack subject to capacity and role. |
| `gather_wood` | 2316 | — | `Done` | Craftsman gathers 2 wood if capacity and cooldown allow. |
| `equip_tool` | 1556 | `token_id: u32` | `Done` | Equip an owned professional tool NFT. |
| `unequip_tool` | 1557 | `token_id: u32` | `Done` | Unequip an owned professional tool before listing or transfer. |
| `field_batch` | 7937 | `mask: u32`, `action: CropAction`, `crop: Symbol` | `Done` | Apply one crop action to at most three selected plots atomically. |
| `start_job_batch` | 7938 | `mask: u32`, `item: Symbol` | `Done` | Start the same non-NFT recipe on at most three idle slots. |
| `finish_job_batch` | 7939 | `mask: u32` | `Done` | Collect at most three ready non-NFT, non-fence jobs atomically. |
| `craft_vehicle` | 2319 | — | `Number` | Craft one farm cart NFT from 8 wood and 4 parts. |
| `repair_vehicle` | 2320 | — | `Number` | Repair owned cart; returns remaining charges. |
| `list_grow_commodity` (disabled) | 8961 | `item: Symbol`, `quantity: u32`, `amount: i128`, `ttl: u64` | `Number` | Disabled on public Testnet: list commodity for GROW. |
| `buy_grow_commodity` (disabled) | 9217 | `id: u32`, `seller: Address`, `item: Symbol`, `quantity: u32`, `amount: i128`, `deadline: u64` | `Done` | Disabled: buy listed commodity against exact GROW quote. |
| `create_grow_order` (disabled) | 9729 | `item: Symbol`, `quantity: u32`, `amount: i128`, `ttl: u64`, `workshop: bool` | `Number` | Disabled: escrow GROW and reserve buyer capacity. |
| `set_grow_offer` (disabled) | 9985 | `item: Symbol`, `amount: i128`, `ttl: u64` | `Done` | Disabled: set Cafe or repair GROW quote; `repair` is the repair item. |
| `buy_grow_cafe` (disabled) | 10241 | `chef: Address`, `item: Symbol`, `dine: bool`, `amount: i128`, `deadline: u64`, `revision: u64` | `Done` | Disabled: pay GROW for a Cafe meal. |
| `buy_grow_repair` (disabled) | 10497 | `maker: Address`, `id: u32`, `amount: i128`, `deadline: u64`, `revision: u64` | `Done` | Disabled: pay GROW for a tool repair. |

Reference generated from the pinned [command route map](../../../packages/wallet/stellar/commands.mjs). Check [codec](../../../packages/wallet/stellar/codec.mjs) for enum variants and argument encoding. The contract dispatcher validates exact argument count and type; no public generic setter.

## Argument conventions

Amounts marked Coin or quantity use u32 integers. TGROW amounts use i128 base units (six decimals), not floating-point token values. A ttl is a relative number of seconds, not an absolute timestamp. Market and Coin NFT TTLs must be 60–604800 seconds. A deadline is calculated by the contract using ledger time. A nonce identifies a specific listing or quote; re-read it before approval. The actor is separate from other addresses such as chef, maker or buyer.

The Number result is operation-specific: an order ID, listing nonce, asset ID, capacity or amount. Do not treat every Number as an NFT ID. Read the relevant confirmed state after each successful receipt. See [marketplace](marketplace.md) and [production](production.md) for concrete flows.

## World direct exports

Signatures omit the injected Env argument. See [source](../../../contracts/stellar/world/src/lib.rs) for implementation and generated XDR spec for wire types.

| Function signature | Return type |
|---|---|
| `execute(actor:Address,opcode:u32,args:Vec<Val>)` | `Result<WorldResult,WorldError>` |
| `__constructor(settlement:Address, review:ReviewConfig, rank:Address, rules:Address, commerce:Address)` | `()` |
| `asset(token_id: u32)` | `Option<AssetInfo>` |
| `nft_listing(token_id:u32)` | `Option<Listing>` |
| `expire_nft(token_id:u32, nonce:u32)` | `Result<(),WorldError>` |
| `player(owner: Address)` | `Option<Player>` |
| `username_available(username: String)` | `bool` |
| `stat(kind:u32)` | `Result<u64,WorldError>` |
| `contract_addr(kind:u32)` | `Result<Address,WorldError>` |
| `expire_order(id: u32)` | `Result<(),WorldError>` |
| `expire_barter(id: u32)` | `Result<(),WorldError>` |
| `ranch_capacity(owner:Address,kind:Symbol)` | `u32` |
| `field_environment(owner:Address,slot:u32)` | `Option<FieldEnvironment>` |
| `referral(owner:Address)` | `Option<Referral>` |
| `referral_history(owner:Address,cursor:u32,limit:u32)` | `Result<ReferralPage,WorldError>` |
| `wardrobe(owner:Address)` | `Wardrobe` |
| `daily_request(owner:Address)` | `Option<DailyRequest>` |
| `daily_allocation(day:u64)` | `Option<DailyAllocation>` |
| `daily_entry(owner:Address,day:u64)` | `Option<DailyEntry>` |
| `rank_position(owner:Address,category:Symbol,period:u64)` | `Option<RankPosition>` |
| `referral_evidence(owner:Address)` | `Option<ReferralEvidence>` |
| `lamp(owner:Address)` | `Option<Lamp>` |
| `asset_grade(id:u32)` | `u32` |
| `referral_review(owner:Address)` | `Option<ReferralReview>` |
| `referral_reviewer()` | `Option<Address>` |
| `record_referral_review(owner:Address,sequence:u32,decision:ReviewDecision,expires:u64)` | `Result<(),WorldError>` |
| `referral_rewards(owner:Address)` | `ReferralRewards` |
| `repair_quote(maker:Address,id:u32)` | `Option<RepairQuote>` |
| `cafe_seats(owner:Address)` | `u32` |
| `conversion_quote(owner:Address,coins:u32)` | `Option<ConversionQuote>` |
| `stake_daily_allocation(day:u64)` | `Option<DailyAllocation>` |
| `stake_daily_entry(owner:Address,day:u64)` | `Option<DailyEntry>` |
| `productive_pack(pack:Symbol)` | `Option<ProductivePack>` |
| `productive_capacity(owner:Address,pack:Symbol)` | `Option<PackCapacity>` |
| `productive_claim(owner:Address)` | `Option<PackReceipt>` |

## Rules direct exports

Signatures omit the injected Env argument. See [source](../../../contracts/stellar/rules/src/lib.rs) for implementation and generated XDR spec for wire types.

| Function signature | Return type |
|---|---|
| `version()` | `u32` |
| `animal_step(animal:Animal,action:AnimalAction,feed:Symbol,locked:bool,tired:bool)` | `Result<AnimalPlan,WorldError>` |
| `bee_step(colony:Colony,action:BeeAction,smoker:bool)` | `Result<BeePlan,WorldError>` |
| `bee_project(colony:Colony)` | `Colony` |
| `breed_plan(mother:Animal,father:Animal)` | `Result<BreedPlan,WorldError>` |
| `split_ready(colony:Colony)` | `bool` |
| `field_env(crop:Crop,soil:u32,fenced:bool)` | `FieldEnvironment` |
| `weather()` | `(Weather,u64)` |
| `initial_coin()` | `u32` |
| `npc_remaining(earned: u32)` | `u32` |
| `fertilizer_limit(role: Role)` | `u32` |
| `emergency_food()` | `(u32,u64,u32)` |
| `stake_policy()` | `StakeTerms` |
| `stake_eligible(amount: i128, started: u64, unlock: u64, now: u64)` | `bool` |
| `cosmetic_slot(item:Symbol)` | `Option<u32>` |
| `cosmetic_pack(item:Symbol)` | `Option<(u32,i128,Vec<Symbol>)>` |
| `starter(role:Role)` | `Starter` |
| `crop(item:Symbol)` | `Option<(Symbol,u64,u32)>` |
| `recipe(item:Symbol)` | `Option<Recipe>` |
| `quote(item:Symbol)` | `(u32,u32)` |
| `tool_role(item:Symbol)` | `Option<Role>` |
| `tool_uses(item:Symbol)` | `Option<u32>` |
| `equipment(item:Symbol)` | `Option<EquipmentRecipe>` |
| `cafe_cap(item:Symbol)` | `u32` |
| `meal(item:Symbol)` | `Option<(u32,u32,u32,u32)>` |
| `pack(item:Symbol)` | `Option<ProductivePack>` |

## Ranking direct exports

Signatures omit the injected Env argument. See [source](../../../contracts/stellar/ranking/src/lib.rs) for implementation and generated XDR spec for wire types.

| Function signature | Return type |
|---|---|
| `__constructor(world:Address)` | `()` |
| `world()` | `Address` |
| `sync(owner:Address,id:u32,scores:Vec<RankScore>)` | `Result<(),RankError>` |
| `page(category:Symbol,period:u64,offset:u32,limit:u32)` | `Result<Vec<RankRow>,RankError>` |
| `position(owner:Address,id:u32,category:Symbol,period:u64)` | `Option<RankPosition>` |
| `finalize(category:Symbol,week:u64)` | `Result<Option<RankRow>,RankError>` |
| `wins(owner:Address,category:Symbol)` | `u32` |

## Commerce direct exports

Signatures omit the injected Env argument. See [source](../../../contracts/stellar/commerce/src/lib.rs) for implementation and generated XDR spec for wire types.

| Function signature | Return type |
|---|---|
| `__constructor(bound:Address)` | `()` |
| `world()` | `Address` |
| `version()` | `u32` |
| `order(id:u32)` | `Option<Order>` |
| `barter(id:u32)` | `Option<Barter>` |
| `create_order(buyer:Address,item:Symbol,n:u32,reward:u32,ttl:u64,workshop:bool)` | `Result<u32,MarketError>` |
| `change_order(id:u32,action:OrderAction)` | `Result<Order,MarketError>` |
| `create_barter(maker:Address,give:Symbol,want:Symbol,give_qty:u32,want_qty:u32,ttl:u64)` | `Result<u32,MarketError>` |
| `change_barter(id:u32,action:BarterAction)` | `Result<Barter,MarketError>` |

## Settlement direct exports

Signatures omit the injected Env argument. See [source](../../../contracts/stellar/settlement/src/lib.rs) for implementation and generated XDR spec for wire types.

| Function signature | Return type |
|---|---|
| `__constructor(bound:Address,config:StakeConfig)` | `()` |
| `world()` | `Address` |
| `version()` | `u32` |
| `treasury()` | `Option<Address>` |
| `custody()` | `Option<StakeCustody>` |
| `position(owner:Address)` | `Option<StakePosition>` |
| `eligible(owner:Address)` | `bool` |
| `conversion_enabled()` | `bool` |
| `state()` | `ConversionState` |
| `quote(owner:Address,coins:u32)` | `Option<ConversionQuote>` |
| `stake(owner:Address,amount:i128)` | `Result<StakePosition,WorldError>` |
| `unstake(owner:Address,amount:i128,unlock:u64)` | `Result<(),WorldError>` |
| `fund(sponsor:Address,amount:i128)` | `Result<(),WorldError>` |
| `convert(owner:Address,coins:u32,expected:i128,seq:u64)` | `Result<i128,WorldError>` |
| `pay(buyer:Address,to:Address,amount:i128)` | `Result<(),WorldError>` |

## Grow direct exports

See [token distribution](token-distribution.md) for authorization, cap accounting and worked vesting examples.

Signatures omit the injected Env argument. See [source](../../../contracts/stellar/grow/src/lib.rs) for implementation and generated XDR spec for wire types.

| Function signature | Return type |
|---|---|
| `__constructor(controller: Address, registrar: Address, launch: u64)` | `()` |
| `distribution_config()` | `DistributionConfig` |
| `pool_state(pool:Symbol)` | `Option<PoolState>` |
| `register_grant(pool:Symbol,beneficiary:Address,amount:i128)` | `Result<(),DistributionError>` |
| `grant(pool:Symbol,beneficiary:Address)` | `Option<Grant>` |
| `claim_grant(pool:Symbol,beneficiary:Address)` | `Result<i128,DistributionError>` |
| `open_investor_round(id:u32,opens:u64,closes:u64)` | `Result<(),DistributionError>` |
| `investor_round(id:u32)` | `Option<InvestorRound>` |
| `register_investor(id:u32,beneficiary:Address,amount:i128,start:u64,digest:soroban_sdk::BytesN<32>)` | `Result<(),DistributionError>` |
| `investor_grant(id:u32,beneficiary:Address)` | `Option<Grant>` |
| `claim_investor(id:u32,beneficiary:Address)` | `Result<i128,DistributionError>` |
| `close_investor_round(id:u32)` | `Result<(),DistributionError>` |
| `create_airdrop(category:u32,budget:i128,wallet_limit:i128,opens:u64,closes:u64,snapshot:soroban_sdk::BytesN<32>)` | `Result<u32,DistributionError>` |
| `airdrop_category(category:u32)` | `Option<Category>` |
| `airdrop_campaign(id:u32)` | `Option<Campaign>` |
| `airdrop_grant(id:u32,owner:Address)` | `Option<DropGrant>` |
| `register_airdrop(id:u32,owner:Address,amount:i128)` | `Result<(),DistributionError>` |
| `claim_airdrop(id:u32,owner:Address)` | `Result<i128,DistributionError>` |
| `close_airdrop(id:u32)` | `Result<(),DistributionError>` |
| `supply_target()` | `i128` |
| `allocations()` | `Vec<Allocation>` |
| `vested_quote(pool: Symbol, launch: u64, now: u64)` | `Option<i128>` |


The inherited SEP-41 token and SEP-50 NFT interfaces use OpenZeppelin. World overrides direct NFT transfer to relocate productive state; transfer_from, approve and approve_for_all are explicitly rejected with Unavailable (12). A direct owner transfer exists at contract level but is not exposed by the public wallet write allowlist. Use the generated contract spec and [OpenZeppelin Stellar documentation](https://docs.openzeppelin.com/stellar-contracts) for inherited signatures. TGROW exposes total_supply through its opt-in extension. The current balance argument is account: Address.

## Public wallet read reference

The adapter has 33 allowed logical reads. Call `wallet.read(operation, args)` after connecting; the transport validates the wallet and performs unsigned simulation. These are native JS representations decoded from ScVal, not JSON wire schemas. u64 and i128 may decode to BigInt; do not coerce to Number without checking range. Absent Option results are not zero balances. Read failures throw.

| Logical read | Arguments in order | Result | Use |
|---|---|---|---|
| `player` | `Address` | Player or absent | Read owner state; distinguish no character from RPC failure. |
| `username_available` | `String` | bool | Check name syntax, reserved names and uniqueness; creation checks again. |
| `owner_of` | `u32` | Address | Canonical NFT ownership; nonexistent token may fail. |
| `asset` | `u32` | AssetInfo or absent | NFT class, kind, transferability and grade. |
| `nft_listing` | `u32` | Listing or absent | Seller, Coin/token quote, nonce and deadline; zero price is cleared. |
| `rank_position` | `Address`, `Symbol`, `u64` | RankPosition or absent | One-based rank, points and participant count. |
| `npc_quote` | `Symbol` | [buy, sell] | Coin per unit; zero denotes unavailable direction. |
| `starter_terms` | `Role` | Starter | Role-specific property, tools and supplies. |
| `recipe_terms` | `Symbol` | Recipe or absent | Base recipe inputs, tool, role and seconds. |
| `order` | `u32` | Order or absent | Current Commerce order; check status and deadline. |
| `barter` | `u32` | Barter or absent | Current barter and recorded quantities. |
| `coin_issued` | — | u64 | Cumulative issued Coin. |
| `coin_spent` | — | u64 | Cumulative spent Coin. |
| `coin_outstanding` | — | u64 | Issued minus spent. |
| `paid_checkout_enabled` | — | bool | Treasury configured; not proof of eligibility. |
| `commerce_contract` | — | Address | Bound Commerce. |
| `rules_contract` | — | Address | Bound Rules. |
| `ranking_contract` | — | Address | Bound Ranking. |
| `settlement_contract` | — | Address | Bound Settlement. |
| `conversion_enabled` | — | bool | Disabled in deployed core. |
| `weather` | — | [Weather, u64] | Ledger-derived weather and associated time value. |
| `field_environment` | `Address`, `u32` | FieldEnvironment or absent | Moisture, fertility, pests and disease. |
| `ranch_capacity` | `Address`, `Symbol` | u32 | Usable capacity by species symbol. |
| `equipment_recipe` | `Symbol` | EquipmentRecipe or absent | Equipment inputs, time and maximum uses. |
| `repair_quote` | `Address`, `u32` | RepairQuote or absent | Maker, ID, price, nonce, uses and maximum. |
| `cafe_seats` | `Address` | u32 | Usable café seat capacity. |
| `lamp` | `Address` | Lamp or absent | Owner's lamp and placement state. |
| `wardrobe` | `Address` | Wardrobe | Owned cosmetics, equipped slots and pack mask. |
| `daily_request` | `Address` | DailyRequest or absent | Current requested item, price and eligibility progress. |
| `daily_entry` | `Address`, `u64` | DailyEntry or absent | Admission ordinal and claimed flag for a day. |
| `leaderboard` | `Symbol`, `u64`, `u32`, `u32` | Vec<RankRow> | Page sorted by points then player ID; offset zero-based, limit 1–25. |
| `referral` | `Address` | Referral or absent | Immutable referral parent and counters. |
| `referral_history` | `Address`, `u32`, `u32` | ReferralPage | Bounded children page; next=0 marks end. |

The source of this allowlist is [codec.mjs](../../../packages/wallet/stellar/codec.mjs). Direct exports listed above can be used with an independent Soroban SDK client, but are not automatically supported by wallet.read. For example, Rules.crop and World.daily_allocation are direct exports, not public adapter reads.

## Direct read selectors and enums

| Logical read | Contract method | Meaning |
|---|---|---|
| coin_issued | World.stat(1) | Cumulative Coin issuance |
| coin_spent | World.stat(2) | Cumulative Coin spent |
| coin_outstanding | World.stat(3) | Issued minus spent |
| paid_checkout_enabled | World.stat(4) | Treasury configuration present (0/1), normalized to bool by adapter; not proof of eligibility |
| commerce_contract | World.contract_addr(1) | Bound Commerce |
| rules_contract | World.contract_addr(2) | Bound Rules |
| ranking_contract | World.contract_addr(3) | Bound Ranking |
| settlement_contract | World.contract_addr(4) | Bound Settlement |

A direct contract export is not automatically exposed through wallet.read or wallet.submit. The three direct permissionless writes use args [id] for expire_order and expire_barter, or [token_id, nonce] for expire_nft; the public transport still requires a connected classic account, consent and transaction fee. The public codec has separate read and write allowlists. For example, expire_order, expire_barter and expire_nft are explicit direct writes rather than numeric commands; direct SEP-50 transfer is not accepted by the public submit codec. See [codec](../../../packages/wallet/stellar/codec.mjs).

| Enum | Variants |
|---|---|
| Gender | Male, Female |
| Role | Farmer, Rancher, Chef, Craftsman |
| CropAction | Plant, Water, Fertilize, Harvest, Spray, Treat, HarvestStraw |
| AnimalAction | Water, Feed, Collect, Manure, Clean, Treat |
| Recovery | Rest, Sleep, Drink, EmergencyMeal, Bread, Egg, Milk |
| BeeAction | Feed, Honey, Wax, Water, Supplement, Clean, Smoke, Treat, Queen |
| MarketStatus | Open, Accepted, Completed, Cancelled, Expired |
| SellerState | None, Assigned(Address) |
| RoleState | Unselected, Selected(Role) |
| StarterState | Unclaimed, Claimed(Starter) |
| CropState | Empty, Active(Crop) |

The wallet encodes its supported simple enum arguments as ScVal vectors containing the variant symbol. Payload-bearing result enums contain additional values; do not encode them as plain strings. See [state reference](storage.md) for structured values.

## World error reference

| Code | Error | What the caller should check |
|---:|---|---|
| 1 | `InvalidUsername` | Username format or reserved name |
| 2 | `CharacterExists` | Owner already has a character |
| 3 | `UsernameTaken` | Canonical name is registered |
| 4 | `MissingCharacter` | Create the character first |
| 5 | `ProfessionAlreadySelected` | Role and starter cannot be reset |
| 6 | `Arithmetic` | Overflow or violated accounting constraint |
| 7 | `WrongRole` | Required profession or active starter missing |
| 8 | `InvalidQuantity` | Amount outside allowed range |
| 9 | `InsufficientCoin` | Available Coin does not cover the operation |
| 10 | `DailyLimit` | Relevant daily or concurrent limit reached |
| 11 | `InvalidItem` | Item is not supported for this action |
| 12 | `Unavailable` | Feature disabled or state transition not permitted |
| 13 | `NotReady` | Job, lock or other condition is not ready |
| 14 | `InsufficientStock` | Inventory lacks required goods |
| 15 | `WarehouseFull` | Capacity including reservations is insufficient |
| 16 | `Cooldown` | Recovery or activity cannot repeat yet |
| 17 | `QuoteChanged` | Price, nonce or expected amount no longer matches |
| 18 | `InvalidCommand` | Unknown opcode, selector, arity or ScVal type |

These codes are World contract errors, not RPC errors, wallet rejection codes or universal errors from all modules. See [WorldError source](../../../contracts/stellar/world/src/player.rs). Commerce and Settlement use their own subsets; TGROW has a separate DistributionError enumeration (1 InvalidConfig, 2 InvalidPool, 3 Unavailable, 4 InvalidAmount, 5 CapExceeded, 6 NothingVested, 7 InvalidRound, 8 DuplicateReference, 9 Arithmetic).

## Verification

Generated signatures above are source-level reference, not a new ABI compatibility test. [Protocol 30 build and spec artifacts](https://github.com/ntfound-dev/Growhaven/actions/runs/50719451008) and [transport regression](https://github.com/ntfound-dev/Growhaven/actions/runs/50728054429) provide the reviewed build and routing evidence. The signed [gameplay test](https://github.com/ntfound-dev/Growhaven/actions/runs/50721128463) covers a subset of actions. For untested paths, add native regression cases and simulate the exact invocation before any wallet approval.
