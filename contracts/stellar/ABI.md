# Stellar ABI — Protocol 30

Current interface: numeric `execute(actor, opcode, args: Vec<Val>)`, explicit ScVal and tagged results. The numeric command ABI v2 section below supersedes earlier typed-enum experiments. 84 logical routes, 75 enabled and 9 disabled. Generated XDR specs from [CI](https://github.com/ntfound-dev/Growhaven/actions/runs/50733451111) and [routing source](../../packages/wallet/stellar/routes.mjs) are authoritative. OZ 0.8 TGROW balance uses `account: Address`, not `id`; total_supply is opt-in. NFT mint retains explicit ID and collision checks. See [release](../../docs/technical/stellar/current-status.md).

---

## Historical engineering record — not current instructions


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

## Numeric command ABI v2 (supersedes the tagged command input above)
Public execute(actor: Address, opcode: u32, args: Vec<Val>) -> WorldResult. Exact arity, allowed opcode and typed argument conversion checked before domain mutation. Error 18 = InvalidCommand. Native test conveniences are compiled only under cfg(test). No change to WorldResult tags or authorization. Spec-aware wallet encoder must use descriptor types; Vec<Val> does not imply all values are u32. Stable opcode table (do not renumber):

| Logical method | Opcode | Arguments after actor | Result |
|---|---:|---|---|
| list_nft | 257 | u32, u32, u64 | Number |
| buy_nft | 513 | u32, u32, u32 | Done |
| cancel_nft | 769 | u32, u32 | Done |
| create_character | 1025 | String, Gender | Done |
| start_profession | 1281 | Role | Done |
| buy_seed | 1537 | u32 | Done |
| npc_buy | 1793 | Symbol, u32, u32 | Done |
| npc_sell | 1794 | Symbol, u32, u32 | Done |
| crop_action | 2049 | CropAction, Symbol | Done |
| refill_water | 2305 | — | Done |
| start_job | 2561 | u32, Symbol | Done |
| collect_job | 1538 | u32 | Done |
| animal_action | 2817 | u32, AnimalAction, Symbol | Done |
| recover | 3073 | Recovery | Done |
| create_order | 3329 | Symbol, u32, u32, u64, bool | Number |
| accept_order | 1539 | u32 | Done |
| deliver_order | 1540 | u32 | Done |
| release_order | 1541 | u32 | Done |
| cancel_order | 1542 | u32 | Done |
| create_barter | 3585 | Symbol, Symbol, u32, u32, u64 | Number |
| accept_barter | 1543 | u32 | Done |
| cancel_barter | 1544 | u32 | Done |
| craft_equipment | 2562 | u32, Symbol | Done |
| finish_equipment | 1545 | u32 | Number |
| repair_equipment | 1546 | u32 | Number |
| upgrade_warehouse | 2306 | — | Number |
| expand_facility | 2307 | — | Number |
| cafe_open | 3841 | bool | Done |
| cafe_menu | 4097 | Symbol, u32 | Done |
| cafe_buy | 4353 | Address, Symbol, u32 | Done |
| cafe_queue | 4098 | Symbol, u32 | Number |
| cafe_serve | 1547 | u32 | Done |
| cafe_cancel | 1548 | u32 | Done |
| ranch_expand | 4609 | Symbol | Number |
| buy_animal | 4610 | Symbol | Number |
| buy_hive | 2308 | — | Number |
| buy_colony | 2309 | — | Number |
| assign_colony | 770 | u32, u32 | Done |
| unassign_colony | 1549 | u32 | Done |
| apiary_water | 1550 | u32 | Done |
| bee_action | 4865 | u32, BeeAction | Done |
| buy_breeding_male | 4611 | Symbol | Number |
| start_breeding | 771 | u32, u32 | Done |
| finish_breeding | 4612 | Symbol | Number |
| split_colony | 772 | u32, u32 | Number |
| expand_land | 2310 | — | Number |
| field_action | 5121 | u32, CropAction, Symbol | Done |
| start_feed | 4099 | Symbol, u32 | Done |
| collect_feed | 2311 | — | Done |
| start_compost | 773 | u32, u32 | Done |
| collect_compost | 2312 | — | Done |
| create_character_ref | 5377 | String, Gender, u32 | Done |
| equip_cosmetic | 1551 | u32 | Done |
| unequip_cosmetic | 1552 | u32 | Done |
| reset_wardrobe | 2313 | — | Done |
| complete_daily | 5633 | u64, Symbol | Done |
| claim_daily | 5889 | u64 | Number |
| stake_grow | 6145 | i128 | Stake |
| finish_fence | 1553 | u32 | Number |
| install_fence | 774 | u32, u32 | Done |
| remove_fence | 775 | u32, u32 | Done |
| place_lamp | 6401 | u32, Symbol, u32 | Done |
| remove_lamp | 1554 | u32 | Done |
| qualify_referral | 2314 | — | Done |
| claim_referral_cosmetic | 4613 | Symbol | Number |
| set_repair_price | 1555 | u32 | Done |
| buy_repair | 6657 | Address, u32, u32, u32, u32 | Number |
| install_workshop | 6913 | Symbol, bool | Done |
| refill_trough | 4100 | Symbol, u32 | Done |
| cafe_dine | 4354 | Address, Symbol, u32 | Done |
| eat_meal | 4614 | Symbol | Done |
| gather_kitchen_water | 2315 | — | Done |
| convert_coin | 7169 | u32, i128, u64 | Amount |
| claim_stake_daily | 5890 | u64 | Number |
| list_grow_nft | 7170 | u32, i128, u64 | Number |
| buy_grow_nft | 7425 | u32, u32, i128 | Done |
| buy_cosmetic_pack | 7681 | Symbol, u32, i128 | Done |
| buy_productive_pack | 7682 | Symbol, u32, i128 | Done |
| craft_vehicle | 2319 | — | Number |
| repair_vehicle | 2320 | — | Number |
| list_grow_commodity | 8961 | Symbol, u32, i128, u64 | Number |
| buy_grow_commodity | 9217 | u32, Address, Symbol, u32, i128, u64 | Done |
| create_grow_order | 9729 | Symbol, u32, i128, u64, bool | Number |
| set_grow_offer | 9985 | Symbol, i128, u64 | Done |
| buy_grow_cafe | 10241 | Address, Symbol, bool, i128, u64, u64 | Done |
| buy_grow_repair | 10497 | Address, u32, i128, u64, u64 | Done |

Read selectors: stat(1 issued, 2 spent, 3 outstanding, 4 paid checkout enabled as 0/1); contract_addr(1 Commerce, 2 Rules, 3 Ranking, 4 Settlement). Invalid selectors return InvalidCommand. Old tagged input and eight direct getters no longer exported; JS routing preserves logical names. Storage schema unchanged.
