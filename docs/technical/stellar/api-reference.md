# Stellar contract API reference

Use this reference together with [smart contracts](smart-contracts.md), [wallet integration](wallet.md) and [current deployment IDs](current-status.md). Rust types describe the ABI; encode them as exact Soroban ScVal types. A Symbol is not a String, and a u64 is not a u32. Use BigInt for values exceeding JavaScript's safe integer range. Option values can be absent; do not interpret absence as a zero balance or successful write.

## World command routes

Every row below takes the actor address separately as the first argument of execute. Arguments are in order; no args means an empty ScVal vector. The logical route names are adapter names, not individual exported contract functions. The route map includes disabled settlement/referral operations; the active public client permits 69 of 78. Consult the codec and deployment configuration before requesting a write. Do not enable blocked routes merely because they appear here.

| Logical operation | Opcode | Arguments after actor | Result tag |
|---|---:|---|---|
| `list_nft` | 257 | `u32`, `u32`, `u64` | `Number` |
| `buy_nft` | 513 | `u32`, `u32`, `u32` | `Done` |
| `cancel_nft` | 769 | `u32`, `u32` | `Done` |
| `create_character` | 1025 | `String`, `Gender` | `Done` |
| `start_profession` | 1281 | `Role` | `Done` |
| `buy_seed` | 1537 | `u32` | `Done` |
| `npc_buy` | 1793 | `Symbol`, `u32`, `u32` | `Done` |
| `npc_sell` | 1794 | `Symbol`, `u32`, `u32` | `Done` |
| `crop_action` | 2049 | `CropAction`, `Symbol` | `Done` |
| `refill_water` | 2305 | — | `Done` |
| `start_job` | 2561 | `u32`, `Symbol` | `Done` |
| `collect_job` | 1538 | `u32` | `Done` |
| `animal_action` | 2817 | `u32`, `AnimalAction`, `Symbol` | `Done` |
| `recover` | 3073 | `Recovery` | `Done` |
| `create_order` | 3329 | `Symbol`, `u32`, `u32`, `u64`, `bool` | `Number` |
| `accept_order` | 1539 | `u32` | `Done` |
| `deliver_order` | 1540 | `u32` | `Done` |
| `release_order` | 1541 | `u32` | `Done` |
| `cancel_order` | 1542 | `u32` | `Done` |
| `create_barter` | 3585 | `Symbol`, `Symbol`, `u32`, `u32`, `u64` | `Number` |
| `accept_barter` | 1543 | `u32` | `Done` |
| `cancel_barter` | 1544 | `u32` | `Done` |
| `craft_equipment` | 2562 | `u32`, `Symbol` | `Done` |
| `finish_equipment` | 1545 | `u32` | `Number` |
| `repair_equipment` | 1546 | `u32` | `Number` |
| `upgrade_warehouse` | 2306 | — | `Number` |
| `expand_facility` | 2307 | — | `Number` |
| `cafe_open` | 3841 | `bool` | `Done` |
| `cafe_menu` | 4097 | `Symbol`, `u32` | `Done` |
| `cafe_buy` | 4353 | `Address`, `Symbol`, `u32` | `Done` |
| `cafe_queue` | 4098 | `Symbol`, `u32` | `Number` |
| `cafe_serve` | 1547 | `u32` | `Done` |
| `cafe_cancel` | 1548 | `u32` | `Done` |
| `ranch_expand` | 4609 | `Symbol` | `Number` |
| `buy_animal` | 4610 | `Symbol` | `Number` |
| `buy_hive` | 2308 | — | `Number` |
| `buy_colony` | 2309 | — | `Number` |
| `assign_colony` | 770 | `u32`, `u32` | `Done` |
| `unassign_colony` | 1549 | `u32` | `Done` |
| `apiary_water` | 1550 | `u32` | `Done` |
| `bee_action` | 4865 | `u32`, `BeeAction` | `Done` |
| `buy_breeding_male` | 4611 | `Symbol` | `Number` |
| `start_breeding` | 771 | `u32`, `u32` | `Done` |
| `finish_breeding` | 4612 | `Symbol` | `Number` |
| `split_colony` | 772 | `u32`, `u32` | `Number` |
| `expand_land` | 2310 | — | `Number` |
| `field_action` | 5121 | `u32`, `CropAction`, `Symbol` | `Done` |
| `start_feed` | 4099 | `Symbol`, `u32` | `Done` |
| `collect_feed` | 2311 | — | `Done` |
| `start_compost` | 773 | `u32`, `u32` | `Done` |
| `collect_compost` | 2312 | — | `Done` |
| `create_character_ref` | 5377 | `String`, `Gender`, `u32` | `Done` |
| `equip_cosmetic` | 1551 | `u32` | `Done` |
| `unequip_cosmetic` | 1552 | `u32` | `Done` |
| `reset_wardrobe` | 2313 | — | `Done` |
| `complete_daily` | 5633 | `u64`, `Symbol` | `Done` |
| `claim_daily` | 5889 | `u64` | `Number` |
| `stake_grow` (disabled) | 6145 | `i128` | `Stake` |
| `finish_fence` | 1553 | `u32` | `Number` |
| `install_fence` | 774 | `u32`, `u32` | `Done` |
| `remove_fence` | 775 | `u32`, `u32` | `Done` |
| `place_lamp` | 6401 | `u32`, `Symbol`, `u32` | `Done` |
| `remove_lamp` | 1554 | `u32` | `Done` |
| `qualify_referral` (disabled) | 2314 | — | `Done` |
| `claim_referral_cosmetic` (disabled) | 4613 | `Symbol` | `Number` |
| `set_repair_price` | 1555 | `u32` | `Done` |
| `buy_repair` | 6657 | `Address`, `u32`, `u32`, `u32`, `u32` | `Number` |
| `install_workshop` | 6913 | `Symbol`, `bool` | `Done` |
| `refill_trough` | 4100 | `Symbol`, `u32` | `Done` |
| `cafe_dine` | 4354 | `Address`, `Symbol`, `u32` | `Done` |
| `eat_meal` | 4614 | `Symbol` | `Done` |
| `gather_kitchen_water` | 2315 | — | `Done` |
| `convert_coin` (disabled) | 7169 | `u32`, `i128`, `u64` | `Amount` |
| `claim_stake_daily` (disabled) | 5890 | `u64` | `Number` |
| `list_grow_nft` (disabled) | 7170 | `u32`, `i128`, `u64` | `Number` |
| `buy_grow_nft` (disabled) | 7425 | `u32`, `u32`, `i128` | `Done` |
| `buy_cosmetic_pack` (disabled) | 7681 | `Symbol`, `u32`, `i128` | `Done` |
| `buy_productive_pack` (disabled) | 7682 | `Symbol`, `u32`, `i128` | `Done` |

Reference generated from the pinned [command route map](../../../packages/wallet/stellar/commands.mjs). Check [codec](../../../packages/wallet/stellar/codec.mjs) for enum variants and argument encoding. The contract dispatcher validates exact argument count and type; no public generic setter.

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
| `version(_e:Env)` | `u32` |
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
| `version(_e:Env)` | `u32` |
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
| `version(_e:Env)` | `u32` |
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


The inherited SEP-41 token and SEP-50 NFT interfaces are supplied by OpenZeppelin, including the standard balance/transfer and ownership interfaces. Use the generated contract spec and [OpenZeppelin Stellar documentation](https://docs.openzeppelin.com/stellar-contracts) for inherited signatures. TGROW exposes total_supply through its opt-in extension. The current balance argument is account: Address.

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
