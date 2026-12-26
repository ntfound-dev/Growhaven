#![no_std]
use soroban_sdk::{contract, contractimpl, contracttype, Address, Env, String, Symbol, Val, Vec};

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

fn starter(env:&Env,role:Role)->Starter{rules::client(env).starter(&role)}

mod commands;
pub use commands::WorldResult;
#[cfg(test)]
mod test_commands;
#[cfg(test)]
pub(crate) use test_commands::*;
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
mod rules;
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
    // Numeric command ABI. Domain handlers own authorization, asset checks and atomic settlement.
    pub fn execute(env:Env,actor:Address,opcode:u32,args:Vec<Val>)->Result<WorldResult,WorldError>{commands::dispatch(env,actor,opcode,args)}
    pub fn commerce_stock(env:Env,owner:Address,item:Symbol,n:u32,take:bool)->Result<(),WorldError>{player::commerce_stock(&env,&owner,item,n,take)}
    pub fn commerce_save(env:Env,owner:Address,player:Player)->Result<(),WorldError>{player::commerce_save(&env,&owner,&player)}
    pub fn commerce_pay(env:Env,buyer:Address,to:Address,amount:i128)->Result<(),WorldError>{player::commerce_pay(&env,&buyer,&to,amount)}
    pub fn commerce_hold(env:Env,buyer:Address,amount:i128)->Result<(),WorldError>{player::commerce_hold(&env,&buyer,amount)}
    pub fn commerce_payout(env:Env,to:Address,amount:i128)->Result<(),WorldError>{player::commerce_payout(&env,&to,amount)}
    pub fn wood_ready(env:Env,owner:Address)->u64{crate::equipment::wood_ready(&env,&owner)}
    pub fn farm_count(env:Env)->u32{player::farm_count(&env)}
    // Binds trusted module addresses at deployment. Version/back-reference checks are not a substitute for verifying deployed WASM hashes.
    pub fn __constructor(env: Env, settlement:Address, review:ReviewConfig, rank:Address, rules:Address, commerce:Address) { market::initialize(&env,commerce); crate::rules::initialize(&env,rules); ranking::initialize(&env,rank); assets::initialize(&env); staking::initialize(&env,settlement); social::initialize_review(&env,review); }
    pub fn asset(env: Env, token_id: u32) -> Option<AssetInfo> { assets::info(&env, token_id) }
    pub fn nft_listing(env: Env, token_id:u32)->Option<Listing>{assets::listing(&env,token_id)}
    // Permissionless expiry only after the listing deadline; the nonce prevents closing a newer listing.
    pub fn expire_nft(env: Env, token_id:u32, nonce:u32)->Result<(),WorldError>{assets::close(&env,&env.current_contract_address(),token_id,nonce,true)}
    pub fn player(env: Env, owner: Address) -> Option<Player> { player::read(&env, &owner) }
    pub fn username_available(env: Env, username: String) -> bool { player::available(&env, &username) }
    // Scalar statistics; kind 4 is encoded as 0/1. Unknown selectors are errors.
    pub fn stat(env:Env,kind:u32)->Result<u64,WorldError>{match kind{
        1=>Ok(player::issued(&env)),2=>Ok(player::spent(&env)),
        3=>Ok(player::issued(&env)-player::spent(&env)),
        4=>Ok(u64::from(staking::treasury(&env).is_some())),
        _=>Err(WorldError::InvalidCommand),
    }}
    // Immutable constructor-bound module addresses. No address update entrypoint.
    pub fn contract_addr(env:Env,kind:u32)->Result<Address,WorldError>{match kind{
        1=>Ok(market::address(&env)),2=>Ok(rules::address(&env)),
        3=>Ok(ranking::address(&env)),4=>Ok(staking::address(&env)),
        _=>Err(WorldError::InvalidCommand),
    }}
    // Permissionless timeout settlement. Refunds are derived from the recorded escrow, not caller input.
    pub fn expire_order(env: Env, id: u32) -> Result<(),WorldError> { market::expire_order(&env,id) }
    // Permissionless timeout settlement; returns the recorded goods to the original maker.
    pub fn expire_barter(env: Env, id: u32) -> Result<(),WorldError> { market::expire_barter(&env,id) }
    pub fn ranch_capacity(env:Env,owner:Address,kind:Symbol)->u32{ranch::capacity_for(&env,&owner,&kind)}
    pub fn field_environment(env:Env,owner:Address,slot:u32)->Option<FieldEnvironment>{production::field_environment(&env,&owner,slot)}
    pub fn referral(env:Env,owner:Address)->Option<Referral>{social::referral(&env,&owner)}
    pub fn referral_history(env:Env,owner:Address,cursor:u32,limit:u32)->Result<ReferralPage,WorldError>{social::history(&env,&owner,cursor,limit)}
    pub fn wardrobe(env:Env,owner:Address)->Wardrobe{social::wardrobe(&env,&owner)}
    pub fn daily_request(env:Env,owner:Address)->Option<DailyRequest>{daily::request(&env,&owner)}
    pub fn daily_allocation(env:Env,day:u64)->Option<DailyAllocation>{daily::allocation(&env,day)}
    pub fn daily_entry(env:Env,owner:Address,day:u64)->Option<DailyEntry>{daily::entry(&env,&owner,day)}
    pub fn rank_position(env:Env,owner:Address,category:Symbol,period:u64)->Option<RankPosition>{ranking::position(&env,&owner,&category,period)}
    pub fn referral_evidence(env:Env,owner:Address)->Option<ReferralEvidence>{social::evidence(&env,&owner)}
    pub fn lamp(env:Env,owner:Address)->Option<Lamp>{fixtures::lamp(&env,&owner)}
    pub fn asset_grade(env:Env,id:u32)->u32{assets::grade(&env,id)}
    pub fn referral_review(env:Env,owner:Address)->Option<ReferralReview>{social::review(&env,&owner)}
    pub fn referral_reviewer(env:Env)->Option<Address>{social::reviewer(&env)}
    // Records a review only under the configured reviewer's authorization; does not itself issue rewards.
    pub fn record_referral_review(env:Env,owner:Address,sequence:u32,decision:ReviewDecision,expires:u64)->Result<(),WorldError>{social::record_review(&env,&owner,sequence,decision,expires)}
    pub fn referral_rewards(env:Env,owner:Address)->ReferralRewards{social::rewards(&env,&owner)}
    pub fn repair_quote(env:Env,maker:Address,id:u32)->Option<RepairQuote>{equipment::quote(&env,&maker,id)}
    pub fn cafe_seats(env:Env,owner:Address)->u32{player::read(&env,&owner).map(|p|cafe::seats(&env,&p)).unwrap_or(0)}
    pub fn tool_equipped(env:Env,owner:Address)->soroban_sdk::Map<Symbol,bool>{equipment::flags(&env,&owner)}
    pub fn conversion_quote(env:Env,owner:Address,coins:u32)->Option<ConversionQuote>{conversion::quote(&env,&owner,coins)}
    pub fn stake_daily_allocation(env:Env,day:u64)->Option<DailyAllocation>{daily::stake_allocation(&env,day)}
    pub fn stake_daily_entry(env:Env,owner:Address,day:u64)->Option<DailyEntry>{daily::stake_entry(&env,&owner,day)}
    pub fn productive_pack(env:Env,pack:Symbol)->Option<ProductivePack>{checkout::pack(&env,&pack)}
    pub fn productive_capacity(env:Env,owner:Address,pack:Symbol)->Option<PackCapacity>{checkout::capacity(&env,&owner,&pack)}
    pub fn productive_claim(env:Env,owner:Address)->Option<PackReceipt>{checkout::receipt(&env,&owner)}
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

#[cfg(test)]
#[path = "../../../../tools/tests/benchmarks/stellar/player_scale.rs"]
mod player_scale;
