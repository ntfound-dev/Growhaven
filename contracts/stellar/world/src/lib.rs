#![no_std]
use soroban_sdk::{contract, contractimpl, contracttype, Address, Env, String, Symbol, Vec};

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub enum Role { Farmer, Rancher, Chef, Craftsman }

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Good { pub item: Symbol, pub quantity: u32 }

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Starter {
    pub property: Symbol,
    pub slots: u32,
    pub tools: Vec<Symbol>,
    pub animals: Vec<Symbol>,
    pub supplies: Vec<Good>,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct StakeTerms {
    pub min_atomic: i128,
    pub max_atomic: i128,
    pub lock_seconds: u64,
    pub warmup_seconds: u64,
    pub daily_energy: u32,
    pub max_daily_coin: u32,
    pub normal_recycle_percent: u32,
    pub stake_recycle_percent: u32,
    pub daily_ceiling: u32,
}

fn symbols(env: &Env, names: &[&str]) -> Vec<Symbol> {
    let mut out = Vec::new(env);
    for name in names { out.push_back(Symbol::new(env, name)); }
    out
}

fn starter(env: &Env, role: Role) -> Starter {
    let (property, slots, tools, animals, goods): (&str, u32, &[&str], &[&str], &[(&str,u32)]) = match role {
        Role::Farmer => ("starterLand", 1, &["hoe","wateringCan","sickle"], &[], &[("seed",6),("cornSeed",3),("tomatoSeed",3),("fertilizer",3)]),
        Role::Rancher => ("starterRanch", 3, &["milkBucket","eggBasket"], &["hen","cow"], &[("poultryFeed",4),("cattleFeed",4),("water",8),("animalMedicine",2)]),
        Role::Chef => ("starterCafe", 3, &["chefKnife","cookingPot","oven"], &[], &[("wheat",6),("eggs",4),("milk",4),("vegetables",4),("water",4)]),
        Role::Craftsman => ("starterWorkshop", 3, &["hammer","saw","anvil"], &[], &[("wood",8),("stone",4),("ironOre",4),("cloth",2),("parts",2)]),
    };
    let mut supplies = Vec::new(env);
    for (item, quantity) in goods {
        supplies.push_back(Good { item: Symbol::new(env, item), quantity: *quantity });
    }
    Starter { property: Symbol::new(env, property), slots, tools: symbols(env, tools), animals: symbols(env, animals), supplies }
}

fn stake_terms() -> StakeTerms {
    StakeTerms { min_atomic: 10_000_000, max_atomic: 10_000_000_000,
        lock_seconds: 604_800, warmup_seconds: 86_400, daily_energy: 3,
        max_daily_coin: 1, normal_recycle_percent: 24, stake_recycle_percent: 1,
        daily_ceiling: 100_000 }
}

mod player;
mod production;
mod economy;
mod market;
mod assets;
mod equipment;
mod cafe;
mod estate;
mod ranch;
mod apiary;
mod processing;
mod social;
mod daily;
mod ranking;
mod staking;
mod conversion;
mod checkout;
mod fixtures;
pub use fixtures::Lamp;
pub use checkout::{ProductivePack,PackReceipt,PackCapacity};
pub use conversion::{ConversionState,ConversionQuote};
pub use staking::{StakeConfig,StakePosition,StakeCustody};
pub use ranking::{RankRow, RankPosition, RankActivity};
pub use daily::{Activity,DailyRequest,DailyAllocation,DailyEntry};
pub use social::{Wardrobe, CosmeticPack, Referral, ReferralPage, ReferralEvidence, ReviewConfig, ReviewDecision, ReferralReview, ReferralRewards};
pub use processing::ProcessJob;
pub use production::{Weather,FieldEnvironment};
pub use apiary::{Apiary, Colony, BeeAction};
pub use ranch::{RanchTier,BreedingJob};
pub use cafe::{Cafe, CafeTicket};
pub use equipment::{EquipmentRecipe,RepairQuote,Workshop};
pub use assets::{AssetClass, AssetInfo, Listing};
pub use market::{Order, Barter, MarketStatus, SellerState};
pub use production::{Animal, Crop, CropState, Job, Recipe, Recovery, AnimalAction, CropAction};
pub use player::{Gender, Player, RoleState, StarterState, WorldError};

// Unified world candidate: account and one-time starter writes, policy getters.
#[contract]
pub struct World;

#[contractimpl]
impl World {
    pub fn __constructor(env: Env, stake:StakeConfig, review:ReviewConfig, rank:Address) { ranking::initialize(&env,rank); assets::initialize(&env); staking::initialize(&env,stake); social::initialize_review(&env,review); }
    pub fn asset(env: Env, token_id: u32) -> Option<AssetInfo> { assets::info(&env, token_id) }
    pub fn nft_listing(env: Env, token_id:u32)->Option<Listing>{assets::listing(&env,token_id)}
    pub fn list_nft(env: Env, owner:Address, token_id:u32, price:u32, ttl:u64)->Result<u32,WorldError>{assets::list(&env,&owner,token_id,price,ttl)}
    pub fn buy_nft(env: Env, buyer:Address, token_id:u32, nonce:u32, price:u32)->Result<(),WorldError>{assets::buy(&env,&buyer,token_id,nonce,price)}
    pub fn cancel_nft(env: Env, owner:Address, token_id:u32, nonce:u32)->Result<(),WorldError>{assets::close(&env,&owner,token_id,nonce,false)}
    pub fn expire_nft(env: Env, token_id:u32, nonce:u32)->Result<(),WorldError>{assets::close(&env,&env.current_contract_address(),token_id,nonce,true)}
    pub fn create_character(env: Env, owner: Address, username: String, gender: Gender) -> Result<(),WorldError>{player::create(&env, &owner, username, gender).map(|_| ())}
    pub fn player(env: Env, owner: Address) -> Option<Player> { player::read(&env, &owner) }
    pub fn username_available(env: Env, username: String) -> bool { player::available(&env, &username) }
    pub fn start_profession(env: Env, owner: Address, role: Role) -> Result<(),WorldError>{player::start(&env, &owner, role).map(|_| ())}
    pub fn coin_issued(env: Env) -> u64 { player::issued(&env) }
    pub fn coin_spent(env: Env) -> u64 { player::spent(&env) }
    pub fn coin_outstanding(env: Env) -> u64 { player::issued(&env) - player::spent(&env) }
    pub fn buy_seed(env: Env, owner: Address, quantity: u32) -> Result<(),WorldError>{economy::buy_seed(&env, &owner, quantity).map(|_| ())}
    pub fn npc_quote(env: Env, item: Symbol) -> (u32,u32) { economy::quote(&env, &item) }
    pub fn npc_buy(env: Env, owner: Address, item: Symbol, quantity: u32, expected_price: u32) -> Result<(),WorldError>{economy::buy(&env, &owner, item, quantity, expected_price).map(|_| ())}
    pub fn npc_sell(env: Env, owner: Address, item: Symbol, quantity: u32, expected_price: u32) -> Result<(),WorldError>{economy::sell(&env, &owner, item, quantity, expected_price).map(|_| ())}
    pub fn starter_terms(env: Env, role: Role) -> Starter { starter(&env, role) }
    pub fn crop_action(env: Env, owner: Address, action: CropAction, crop: Symbol) -> Result<(),WorldError>{production::crop_action(&env, &owner, action, crop).map(|_| ())}
    pub fn refill_water(env: Env, owner: Address) -> Result<(),WorldError>{production::refill(&env, &owner).map(|_| ())}
    pub fn recipe_terms(env: Env, item: Symbol) -> Option<Recipe> { production::recipe(&env, &item) }
    pub fn start_job(env: Env, owner: Address, slot: u32, item: Symbol) -> Result<(),WorldError>{production::start_job(&env, &owner, slot, item).map(|_| ())}
    pub fn collect_job(env: Env, owner: Address, slot: u32) -> Result<(),WorldError>{production::collect_job(&env, &owner, slot).map(|_| ())}
    pub fn animal_action(env: Env, owner: Address, slot: u32, action: AnimalAction, feed: Symbol) -> Result<(),WorldError>{production::animal_action(&env, &owner, slot, action, feed).map(|_| ())}
    pub fn recover(env: Env, owner: Address, action: Recovery) -> Result<(),WorldError>{production::recover(&env, &owner, action).map(|_| ())}
    pub fn create_order(env: Env, buyer: Address, item: Symbol, quantity: u32, reward: u32, ttl: u64, workshop: bool) -> Result<u32,WorldError> { market::create_order(&env,&buyer,item,quantity,reward,ttl,workshop) }
    pub fn order(env: Env, id: u32) -> Option<Order> { market::order(&env,id) }
    pub fn accept_order(env: Env, seller: Address, id: u32) -> Result<(),WorldError> { market::accept_order(&env,&seller,id) }
    pub fn deliver_order(env: Env, seller: Address, id: u32) -> Result<(),WorldError> { market::deliver_order(&env,&seller,id) }
    pub fn release_order(env: Env, seller: Address, id: u32) -> Result<(),WorldError> { market::release_order(&env,&seller,id) }
    pub fn cancel_order(env: Env, buyer: Address, id: u32) -> Result<(),WorldError> { market::cancel_order(&env,&buyer,id) }
    pub fn expire_order(env: Env, id: u32) -> Result<(),WorldError> { market::expire_order(&env,id) }
    pub fn create_barter(env: Env, maker: Address, give: Symbol, want: Symbol, give_qty: u32, want_qty: u32, ttl: u64) -> Result<u32,WorldError> { market::create_barter(&env,&maker,give,want,give_qty,want_qty,ttl) }
    pub fn barter(env: Env, id: u32) -> Option<Barter> { market::barter(&env,id) }
    pub fn accept_barter(env: Env, taker: Address, id: u32) -> Result<(),WorldError> { market::accept_barter(&env,&taker,id) }
    pub fn cancel_barter(env: Env, maker: Address, id: u32) -> Result<(),WorldError> { market::cancel_barter(&env,&maker,id) }
    pub fn expire_barter(env: Env, id: u32) -> Result<(),WorldError> { market::expire_barter(&env,id) }
    pub fn equipment_recipe(env:Env,kind:Symbol)->Option<EquipmentRecipe>{equipment::recipe(&env,&kind)}
    pub fn craft_equipment(env:Env,owner:Address,slot:u32,kind:Symbol)->Result<(),WorldError>{equipment::start(&env,&owner,slot,kind).map(|_| ())}
    pub fn finish_equipment(env:Env,owner:Address,slot:u32)->Result<u32,WorldError>{equipment::finish(&env,&owner,slot)}
    pub fn repair_equipment(env:Env,owner:Address,id:u32)->Result<u32,WorldError>{equipment::repair(&env,&owner,id)}
    pub fn upgrade_warehouse(env:Env,owner:Address)->Result<u32,WorldError>{estate::warehouse(&env,&owner)}
    pub fn expand_facility(env:Env,owner:Address)->Result<u32,WorldError>{estate::facility(&env,&owner)}
    pub fn cafe_open(env:Env,owner:Address,open:bool)->Result<(),WorldError>{cafe::open(&env,&owner,open)}
    pub fn cafe_menu(env:Env,owner:Address,item:Symbol,price:u32)->Result<(),WorldError>{cafe::menu(&env,&owner,item,price)}
    pub fn cafe_price_cap(env:Env,item:Symbol)->u32{cafe::cap(&env,&item)}
    pub fn cafe_buy(env:Env,buyer:Address,chef:Address,item:Symbol,price:u32)->Result<(),WorldError>{cafe::buy(&env,&buyer,&chef,item,price)}
    pub fn cafe_queue(env:Env,owner:Address,item:Symbol,price:u32)->Result<u32,WorldError>{cafe::queue(&env,&owner,item,price)}
    pub fn cafe_serve(env:Env,owner:Address,id:u32)->Result<(),WorldError>{cafe::serve(&env,&owner,id)}
    pub fn cafe_cancel(env:Env,owner:Address,id:u32)->Result<(),WorldError>{cafe::cancel(&env,&owner,id)}
    pub fn ranch_capacity(env:Env,owner:Address,kind:Symbol)->u32{ranch::capacity_for(&env,&owner,&kind)}
    pub fn ranch_expand(env:Env,owner:Address,kind:Symbol)->Result<u32,WorldError>{ranch::expand(&env,&owner,kind)}
    pub fn buy_animal(env:Env,owner:Address,kind:Symbol)->Result<u32,WorldError>{ranch::buy_animal(&env,&owner,kind)}
    pub fn buy_hive(env:Env,owner:Address)->Result<u32,WorldError>{apiary::buy_hive(&env,&owner)}
    pub fn buy_colony(env:Env,owner:Address)->Result<u32,WorldError>{apiary::buy_colony(&env,&owner)}
    pub fn assign_colony(env:Env,owner:Address,id:u32,hive:u32)->Result<(),WorldError>{apiary::assign(&env,&owner,id,hive)}
    pub fn unassign_colony(env:Env,owner:Address,id:u32)->Result<(),WorldError>{apiary::unassign(&env,&owner,id)}
    pub fn apiary_water(env:Env,owner:Address,quantity:u32)->Result<(),WorldError>{apiary::water(&env,&owner,quantity)}
    pub fn bee_action(env:Env,owner:Address,id:u32,action:BeeAction)->Result<(),WorldError>{apiary::act(&env,&owner,id,action)}
    pub fn buy_breeding_male(env:Env,owner:Address,kind:Symbol)->Result<u32,WorldError>{ranch::buy_male(&env,&owner,kind)}
    pub fn start_breeding(env:Env,owner:Address,mother:u32,father:u32)->Result<(),WorldError>{ranch::start_breeding(&env,&owner,mother,father)}
    pub fn finish_breeding(env:Env,owner:Address,kind:Symbol)->Result<u32,WorldError>{ranch::finish_breeding(&env,&owner,kind)}
    pub fn split_colony(env:Env,owner:Address,id:u32,hive:u32)->Result<u32,WorldError>{apiary::split(&env,&owner,id,hive)}
    pub fn expand_land(env:Env,owner:Address)->Result<u32,WorldError>{estate::land(&env,&owner)}
    pub fn field_action(env:Env,owner:Address,slot:u32,action:CropAction,item:Symbol)->Result<(),WorldError>{production::field_action(&env,&owner,slot,action,item).map(|_| ())}
    pub fn weather(env:Env)->(Weather,u64){let t=env.ledger().timestamp();(production::weather(t),(t/900+1)*900)}
    pub fn field_environment(env:Env,owner:Address,slot:u32)->Option<FieldEnvironment>{production::field_environment(&env,&owner,slot)}
    pub fn start_feed(env:Env,owner:Address,kind:Symbol,batches:u32)->Result<(),WorldError>{processing::feed(&env,&owner,kind,batches)}
    pub fn collect_feed(env:Env,owner:Address)->Result<(),WorldError>{processing::collect(&env,&owner,false)}
    pub fn start_compost(env:Env,owner:Address,hen:u32,cow:u32)->Result<(),WorldError>{processing::compost(&env,&owner,hen,cow)}
    pub fn collect_compost(env:Env,owner:Address)->Result<(),WorldError>{processing::collect(&env,&owner,true)}
    pub fn create_character_ref(env:Env,owner:Address,username:String,gender:Gender,parent:u32)->Result<(),WorldError>{player::create_referred(&env,&owner,username,gender,parent).map(|_| ())}
    pub fn referral(env:Env,owner:Address)->Option<Referral>{social::referral(&env,&owner)}
    pub fn referral_history(env:Env,owner:Address,cursor:u32,limit:u32)->Result<ReferralPage,WorldError>{social::history(&env,&owner,cursor,limit)}
    pub fn wardrobe(env:Env,owner:Address)->Wardrobe{social::wardrobe(&env,&owner)}
    pub fn cosmetic_pack(env:Env,pack:Symbol)->Option<CosmeticPack>{social::pack(&env,&pack)}
    pub fn cosmetic_slot(env:Env,kind:Symbol)->Option<u32>{social::slot(&env,&kind)}
    pub fn equip_cosmetic(env:Env,owner:Address,id:u32)->Result<(),WorldError>{social::equip(&env,&owner,id)}
    pub fn unequip_cosmetic(env:Env,owner:Address,slot:u32)->Result<(),WorldError>{social::unequip(&env,&owner,slot)}
    pub fn reset_wardrobe(env:Env,owner:Address)->Result<(),WorldError>{social::reset(&env,&owner)}
    pub fn daily_request(env:Env,owner:Address)->Option<DailyRequest>{daily::request(&env,&owner)}
    pub fn complete_daily(env:Env,owner:Address,day:u64,item:Symbol)->Result<(),WorldError>{daily::complete(&env,&owner,day,item)}
    pub fn daily_allocation(env:Env,day:u64)->Option<DailyAllocation>{daily::allocation(&env,day)}
    pub fn daily_entry(env:Env,owner:Address,day:u64)->Option<DailyEntry>{daily::entry(&env,&owner,day)}
    pub fn claim_daily(env:Env,owner:Address,day:u64)->Result<u32,WorldError>{daily::claim(&env,&owner,day)}
    pub fn ranking_contract(env:Env)->Address{ranking::address(&env)}
    pub fn leaderboard(env:Env,category:Symbol,period:u64,offset:u32,limit:u32)->Result<Vec<RankRow>,WorldError>{ranking::page(&env,&category,period,offset,limit)}
    pub fn rank_position(env:Env,owner:Address,category:Symbol,period:u64)->Option<RankPosition>{ranking::position(&env,&owner,&category,period)}
    pub fn referral_evidence(env:Env,owner:Address)->Option<ReferralEvidence>{social::evidence(&env,&owner)}
    pub fn stake_grow(env:Env,owner:Address,amount:i128)->Result<StakePosition,WorldError>{staking::stake(&env,&owner,amount)}
    pub fn unstake_grow(env:Env,owner:Address,amount:i128,unlock:u64)->Result<(),WorldError>{staking::unstake(&env,&owner,amount,unlock)}
    pub fn stake_position(env:Env,owner:Address)->Option<StakePosition>{staking::position(&env,&owner)}
    pub fn stake_custody(env:Env)->Option<StakeCustody>{staking::custody(&env)}
    pub fn finish_fence(env:Env,owner:Address,slot:u32)->Result<u32,WorldError>{fixtures::finish_fence(&env,&owner,slot)}
    pub fn install_fence(env:Env,owner:Address,id:u32,slot:u32)->Result<(),WorldError>{fixtures::fence(&env,&owner,id,slot,true)}
    pub fn remove_fence(env:Env,owner:Address,id:u32,slot:u32)->Result<(),WorldError>{fixtures::fence(&env,&owner,id,slot,false)}
    pub fn lamp(env:Env,owner:Address)->Option<Lamp>{fixtures::lamp(&env,&owner)}
    pub fn place_lamp(env:Env,owner:Address,id:u32,area:Symbol,slot:u32)->Result<(),WorldError>{fixtures::place(&env,&owner,id,area,slot)}
    pub fn remove_lamp(env:Env,owner:Address,id:u32)->Result<(),WorldError>{fixtures::remove(&env,&owner,id)}
    pub fn asset_grade(env:Env,id:u32)->u32{assets::grade(&env,id)}
    pub fn referral_review(env:Env,owner:Address)->Option<ReferralReview>{social::review(&env,&owner)}
    pub fn referral_reviewer(env:Env)->Option<Address>{social::reviewer(&env)}
    pub fn record_referral_review(env:Env,owner:Address,sequence:u32,decision:ReviewDecision,expires:u64)->Result<(),WorldError>{social::record_review(&env,&owner,sequence,decision,expires)}
    pub fn qualify_referral(env:Env,owner:Address)->Result<(),WorldError>{social::qualify(&env,&owner)}
    pub fn referral_rewards(env:Env,owner:Address)->ReferralRewards{social::rewards(&env,&owner)}
    pub fn claim_referral_cosmetic(env:Env,owner:Address,kind:Symbol)->Result<u32,WorldError>{social::claim_cosmetic(&env,&owner,kind)}
    pub fn finalize_rank(env:Env,category:Symbol,week:u64)->Result<Option<RankRow>,WorldError>{ranking::finalize(&env,&category,week)}
    pub fn rank_wins(env:Env,owner:Address,category:Symbol)->u32{ranking::wins(&env,&owner,&category)}
    pub fn set_repair_price(env:Env,owner:Address,price:u32)->Result<(),WorldError>{equipment::set_price(&env,&owner,price)}
    pub fn repair_quote(env:Env,maker:Address,id:u32)->Option<RepairQuote>{equipment::quote(&env,&maker,id)}
    pub fn buy_repair(env:Env,owner:Address,maker:Address,id:u32,price:u32,nonce:u32,uses:u32)->Result<u32,WorldError>{equipment::buy_repair(&env,&owner,&maker,id,price,nonce,uses)}
    pub fn install_workshop(env:Env,owner:Address,item:Symbol,install:bool)->Result<(),WorldError>{equipment::install(&env,&owner,item,install)}
    pub fn refill_trough(env:Env,owner:Address,species:Symbol,quantity:u32)->Result<(),WorldError>{equipment::refill(&env,&owner,species,quantity)}
    pub fn cafe_dine(env:Env,buyer:Address,chef:Address,item:Symbol,price:u32)->Result<(),WorldError>{cafe::dine(&env,&buyer,&chef,item,price)}
    pub fn cafe_seats(env:Env,owner:Address)->u32{player::read(&env,&owner).map(|p|cafe::seats(&env,&p)).unwrap_or(0)}
    pub fn eat_meal(env:Env,owner:Address,item:Symbol)->Result<(),WorldError>{cafe::eat(&env,&owner,item).map(|_| ())}
    pub fn gather_kitchen_water(env:Env,owner:Address)->Result<(),WorldError>{cafe::gather_water(&env,&owner)}
    pub fn initial_coin() -> u32 { 20 }
    pub fn npc_remaining(earned: u32) -> u32 { 240u32.saturating_sub(earned) }
    pub fn fertilizer_limit(role: Role) -> u32 { if role == Role::Farmer {4} else {0} }
    pub fn emergency_food() -> (u32,u64,u32) { (15,60,20) }
    pub fn stake_policy() -> StakeTerms { stake_terms() }
    pub fn stake_eligible(amount: i128, started: u64, unlock: u64, now: u64) -> bool {
        let t = stake_terms();
        amount >= t.min_atomic && amount <= t.max_atomic && started > 0
            && started.checked_add(t.lock_seconds) == Some(unlock)
            && started.checked_add(t.warmup_seconds).is_some_and(|warmup| now >= warmup)
            && now < unlock
    }
    pub fn conversion_enabled(env:Env) -> bool { staking::conversion_allowed(&env) }
    pub fn conversion_state(env:Env)->ConversionState{conversion::state(&env)}
    pub fn conversion_quote(env:Env,owner:Address,coins:u32)->Option<ConversionQuote>{conversion::quote(&env,&owner,coins)}
    pub fn fund_conversion(env:Env,sponsor:Address,amount:i128)->Result<(),WorldError>{conversion::fund(&env,&sponsor,amount)}
    pub fn convert_coin(env:Env,owner:Address,coins:u32,expected:i128,nonce:u64)->Result<i128,WorldError>{conversion::convert(&env,&owner,coins,expected,nonce)}
    pub fn stake_daily_allocation(env:Env,day:u64)->Option<DailyAllocation>{daily::stake_allocation(&env,day)}
    pub fn stake_daily_entry(env:Env,owner:Address,day:u64)->Option<DailyEntry>{daily::stake_entry(&env,&owner,day)}
    pub fn claim_stake_daily(env:Env,owner:Address,day:u64)->Result<u32,WorldError>{daily::claim_stake(&env,&owner,day)}
    pub fn paid_checkout_enabled(env:Env) -> bool { staking::treasury(&env).is_some() }
    pub fn pack_treasury(env:Env)->Option<Address>{staking::treasury(&env)}
    pub fn list_grow_nft(env:Env,owner:Address,id:u32,amount:i128,ttl:u64)->Result<u32,WorldError>{assets::list_grow(&env,&owner,id,amount,ttl)}
    pub fn buy_grow_nft(env:Env,buyer:Address,id:u32,nonce:u32,amount:i128)->Result<(),WorldError>{assets::buy_grow(&env,&buyer,id,nonce,amount)}
    pub fn buy_cosmetic_pack(env:Env,buyer:Address,pack:Symbol,version:u32,amount:i128)->Result<(),WorldError>{checkout::cosmetic(&env,&buyer,pack,version,amount)}
    pub fn productive_pack(env:Env,pack:Symbol)->Option<ProductivePack>{checkout::pack(&env,&pack)}
    pub fn productive_capacity(env:Env,owner:Address,pack:Symbol)->Option<PackCapacity>{checkout::capacity(&env,&owner,&pack)}
    pub fn productive_claim(env:Env,owner:Address)->Option<PackReceipt>{checkout::receipt(&env,&owner)}
    pub fn buy_productive_pack(env:Env,buyer:Address,pack:Symbol,version:u32,amount:i128)->Result<(),WorldError>{checkout::productive(&env,&buyer,pack,version,amount)}
}

// SEP-50 direct owner transfer moves productive state with the NFT.
// Operator approvals remain disabled; listing settlement is an explicit path.
use stellar_tokens::non_fungible::{Base, NonFungibleToken};
#[contractimpl(contracttrait)]
impl NonFungibleToken for World {
    type ContractType = Base;
    fn transfer(e: &Env, from: Address, to: Address, token_id: u32) { if let Err(err)=assets::transfer(e,&from,&to,token_id){soroban_sdk::panic_with_error!(e,err);} }
    fn transfer_from(e: &Env, _spender: Address, _from: Address, _to: Address, _token_id: u32) { soroban_sdk::panic_with_error!(e, WorldError::Unavailable); }
    fn approve(e: &Env, _approver: Address, _approved: Address, _token_id: u32, _live_until_ledger: u32) { soroban_sdk::panic_with_error!(e, WorldError::Unavailable); }
    fn approve_for_all(e: &Env, _owner: Address, _operator: Address, _live_until_ledger: u32) { soroban_sdk::panic_with_error!(e, WorldError::Unavailable); }
}

#[cfg(test)]
mod test;
