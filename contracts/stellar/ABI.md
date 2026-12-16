# Stellar ABI routing — first slim experiment

Baseline CI #40: World 149,360 bytes, 29,115-byte spec. This pre-deployment ABI change removes 19 duplicate World exports. It does not remove game operations or relax any authorization. Route using `packages/wallet/stellar/routes.mjs`; transport/signing integration is still pending. Existing Gno adapter untouched.

| Old World method | Contract | Method |
|---|---|---|
| npc_quote | rules | quote |
| starter_terms | rules | starter |
| recipe_terms | rules | recipe |
| equipment_recipe | rules | equipment |
| cafe_price_cap | rules | cafe_cap |
| cosmetic_slot | rules | cosmetic_slot |
| cosmetic_pack | rules | cosmetic_pack |
| order | commerce | order |
| barter | commerce | barter |
| leaderboard | ranking | page |
| finalize_rank | ranking | finalize |
| rank_wins | ranking | wins |
| stake_position | settlement | position |
| stake_custody | settlement | custody |
| conversion_state | settlement | state |
| conversion_enabled | settlement | conversion_enabled |
| pack_treasury | settlement | treasury |
| fund_conversion | settlement | fund |
| unstake_grow | settlement | unstake |

Rules cosmetic_pack returns (mask,price,items); adapter normalizes to old {price,items}. Other listed arguments and return structures stay semantically compatible. fund and unstake require owner auth directly in Settlement. Approve GROW with Settlement as spender. Rank position, conversion quote, productive pack availability and all game-ledger mutations stay in World. This route map is not a transport, deployed addresses, or frontend integration.

Tests now call module clients directly; retain positive, negative and rollback checks. Add native XDR size sample for blank/starter Player per profession (not full ledger entry or max-state proof). No size result until CI. Do not strip metadata, change network gate or touch Gno.

## Rules v3 engine / policy routing
Additional direct Rules methods: initial_coin, npc_remaining, fertilizer_limit, emergency_food, stake_policy, stake_eligible, weather. The new pure production plan methods are internal calculation interfaces, not gameplay transactions. World still exclusively authenticates and applies game effects. No new contract address category; World constructor requires immutable Rules v3.

## Typed World command API
78 former player/participant mutation exports become a single typed entrypoint: execute(actor, WorldCmd) -> WorldResult. Same domain functions, same authorization paths, tagged success payloads and same contract errors. Commands group identical payload shapes; shared groups use explicit u32 enum opcodes, singleton variants carry their own typed payloads. Do not renumber opcodes or strip metadata. Permissionless expiry, reviewer-only action, read methods and SEP-50 remain direct. Adapter routes old logical names to command arguments and normalizes the tagged result. Real spec-aware transport/signing remains pending.

| Previous method | Variant | Opcode | Typed payload (after actor) | Result tag |
|---|---|---:|---|---|
| list_nft | ListNft | — | token_id:u32, price:u32, ttl:u64 | Number |
| buy_nft | BuyNft | — | token_id:u32, nonce:u32, price:u32 | Done |
| cancel_nft | U32U32 | 1 | token_id:u32, nonce:u32 | Done |
| create_character | CreateCharacter | — | username:String, gender:Gender | Done |
| start_profession | StartProfession | — | role:Role | Done |
| buy_seed | U32 | 1 | quantity:u32 | Done |
| npc_buy | SymU32U32 | 1 | item:Symbol, quantity:u32, expected_price:u32 | Done |
| npc_sell | SymU32U32 | 2 | item:Symbol, quantity:u32, expected_price:u32 | Done |
| crop_action | CropAction | — | action:CropAction, crop:Symbol | Done |
| refill_water | Empty | 1 | — | Done |
| start_job | U32Sym | 1 | slot:u32, item:Symbol | Done |
| collect_job | U32 | 2 | slot:u32 | Done |
| animal_action | AnimalAction | — | slot:u32, action:AnimalAction, feed:Symbol | Done |
| recover | Recover | — | action:Recovery | Done |
| create_order | CreateOrder | — | item:Symbol, quantity:u32, reward:u32, ttl:u64, workshop:bool | Number |
| accept_order | U32 | 3 | id:u32 | Done |
| deliver_order | U32 | 4 | id:u32 | Done |
| release_order | U32 | 5 | id:u32 | Done |
| cancel_order | U32 | 6 | id:u32 | Done |
| create_barter | CreateBarter | — | give:Symbol, want:Symbol, give_qty:u32, want_qty:u32, ttl:u64 | Number |
| accept_barter | U32 | 7 | id:u32 | Done |
| cancel_barter | U32 | 8 | id:u32 | Done |
| craft_equipment | U32Sym | 2 | slot:u32, kind:Symbol | Done |
| finish_equipment | U32 | 9 | slot:u32 | Number |
| repair_equipment | U32 | 10 | id:u32 | Number |
| upgrade_warehouse | Empty | 2 | — | Number |
| expand_facility | Empty | 3 | — | Number |
| cafe_open | CafeOpen | — | open:bool | Done |
| cafe_menu | SymU32 | 1 | item:Symbol, price:u32 | Done |
| cafe_buy | AddrSymU32 | 1 | chef:Address, item:Symbol, price:u32 | Done |
| cafe_queue | SymU32 | 2 | item:Symbol, price:u32 | Number |
| cafe_serve | U32 | 11 | id:u32 | Done |
| cafe_cancel | U32 | 12 | id:u32 | Done |
| ranch_expand | Sym | 1 | kind:Symbol | Number |
| buy_animal | Sym | 2 | kind:Symbol | Number |
| buy_hive | Empty | 4 | — | Number |
| buy_colony | Empty | 5 | — | Number |
| assign_colony | U32U32 | 2 | id:u32, hive:u32 | Done |
| unassign_colony | U32 | 13 | id:u32 | Done |
| apiary_water | U32 | 14 | quantity:u32 | Done |
| bee_action | BeeAction | — | id:u32, action:BeeAction | Done |
| buy_breeding_male | Sym | 3 | kind:Symbol | Number |
| start_breeding | U32U32 | 3 | mother:u32, father:u32 | Done |
| finish_breeding | Sym | 4 | kind:Symbol | Number |
| split_colony | U32U32 | 4 | id:u32, hive:u32 | Number |
| expand_land | Empty | 6 | — | Number |
| field_action | FieldAction | — | slot:u32, action:CropAction, item:Symbol | Done |
| start_feed | SymU32 | 3 | kind:Symbol, batches:u32 | Done |
| collect_feed | Empty | 7 | — | Done |
| start_compost | U32U32 | 5 | hen:u32, cow:u32 | Done |
| collect_compost | Empty | 8 | — | Done |
| create_character_ref | CreateCharacterRef | — | username:String, gender:Gender, parent:u32 | Done |
| equip_cosmetic | U32 | 15 | id:u32 | Done |
| unequip_cosmetic | U32 | 16 | slot:u32 | Done |
| reset_wardrobe | Empty | 9 | — | Done |
| complete_daily | CompleteDaily | — | day:u64, item:Symbol | Done |
| claim_daily | U64 | 1 | day:u64 | Number |
| stake_grow | StakeGrow | — | amount:i128 | Stake |
| finish_fence | U32 | 17 | slot:u32 | Number |
| install_fence | U32U32 | 6 | id:u32, slot:u32 | Done |
| remove_fence | U32U32 | 7 | id:u32, slot:u32 | Done |
| place_lamp | PlaceLamp | — | id:u32, area:Symbol, slot:u32 | Done |
| remove_lamp | U32 | 18 | id:u32 | Done |
| qualify_referral | Empty | 10 | — | Done |
| claim_referral_cosmetic | Sym | 5 | kind:Symbol | Number |
| set_repair_price | U32 | 19 | price:u32 | Done |
| buy_repair | BuyRepair | — | maker:Address, id:u32, price:u32, nonce:u32, uses:u32 | Number |
| install_workshop | InstallWorkshop | — | item:Symbol, install:bool | Done |
| refill_trough | SymU32 | 4 | species:Symbol, quantity:u32 | Done |
| cafe_dine | AddrSymU32 | 2 | chef:Address, item:Symbol, price:u32 | Done |
| eat_meal | Sym | 6 | item:Symbol | Done |
| gather_kitchen_water | Empty | 11 | — | Done |
| convert_coin | U32I128U64 | 1 | coins:u32, expected:i128, nonce:u64 | Amount |
| claim_stake_daily | U64 | 2 | day:u64 | Number |
| list_grow_nft | U32I128U64 | 2 | id:u32, amount:i128, ttl:u64 | Number |
| buy_grow_nft | BuyGrowNft | — | id:u32, nonce:u32, amount:i128 | Done |
| buy_cosmetic_pack | SymU32I128 | 1 | pack:Symbol, version:u32, amount:i128 | Done |
| buy_productive_pack | SymU32I128 | 2 | pack:Symbol, version:u32, amount:i128 | Done |

### Remaining direct World exports (41, excluding SEP-50 trait methods)
- execute
- __constructor
- asset
- nft_listing
- expire_nft
- player
- username_available
- coin_issued
- coin_spent
- coin_outstanding
- commerce_contract
- expire_order
- expire_barter
- ranch_capacity
- field_environment
- referral
- referral_history
- wardrobe
- daily_request
- daily_allocation
- daily_entry
- rules_contract
- ranking_contract
- rank_position
- referral_evidence
- settlement_contract
- lamp
- asset_grade
- referral_review
- referral_reviewer
- record_referral_review
- referral_rewards
- repair_quote
- cafe_seats
- conversion_quote
- stake_daily_allocation
- stake_daily_entry
- paid_checkout_enabled
- productive_pack
- productive_capacity
- productive_claim
