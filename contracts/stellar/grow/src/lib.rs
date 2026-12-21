#![no_std]
use soroban_sdk::{contract, contractimpl, contracttype, Address, Env, MuxedAddress, String, Symbol, Vec};

use stellar_tokens::fungible::{Base, FungibleToken, MintOverrides, Compose, burnable::FungibleBurnable, total_supply::{TotalSupply, FungibleTotalSupply}};

mod distribution;
mod airdrop;
pub use airdrop::{Campaign,DropGrant,Category};
pub use distribution::{DistributionConfig,PoolState,Grant,InvestorRound,DistributionError};

const UNIT: i128 = 1_000_000;
const MONTH: u64 = 30 * 86_400;

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Allocation {
    pub name: Symbol,
    pub amount: i128,
    pub initial_percent: u32,
    pub cliff: u64,
    pub duration: u64,
    pub enabled: bool,
}

// Candidate pool policy; no public distribution authority in this batch.
fn policy(env: &Env) -> Vec<Allocation> {
    let rows = [
        ("player_rewards", 40_000_000, 0, 0, 60, true),
        ("public_presale", 10_000_000, 10, 3, 12, true),
        ("developer", 10_000_000, 0, 12, 36, true),
        ("liquidity", 10_000_000, 0, 0, 0, false),
        ("marketing", 5_000_000, 5, 0, 36, true),
        ("private_investor", 10_000_000, 0, 12, 36, true),
        ("treasury", 5_000_000, 0, 0, 0, false),
        ("partnership", 5_000_000, 0, 6, 24, true),
        ("airdrop", 5_000_000, 0, 0, 0, false),
    ];
    let mut out = Vec::new(env);
    for (name, amount, initial, cliff, duration, enabled) in rows {
        out.push_back(Allocation {
            name: Symbol::new(env, name), amount: amount * UNIT,
            initial_percent: initial, cliff: cliff * MONTH,
            duration: duration * MONTH, enabled,
        });
    }
    out
}

fn vested(a: &Allocation, launch: u64, now: u64) -> i128 {
    if !a.enabled || launch == 0 || now < launch { return 0; }
    let initial = a.amount * i128::from(a.initial_percent) / 100;
    let elapsed = now - launch;
    if elapsed < a.cliff { return initial; }
    let elapsed = elapsed - a.cliff;
    if elapsed >= a.duration { return a.amount; }
    let duration = i128::from(a.duration);
    let elapsed = i128::from(elapsed);
    let remaining = a.amount - initial;
    initial + remaining / duration * elapsed + (remaining % duration) * elapsed / duration
}

#[contract]
pub struct GrowToken;

#[contractimpl]
impl GrowToken {
    // Test candidate: one-time reserve issuance; only bounded grant claims release it.
    // Issues the fixed reserve once. Controller and registrar authorization is checked by distribution initialization.
    pub fn __constructor(e: &Env, controller: Address, registrar: Address, launch: u64) {
        distribution::initialize(e,controller,registrar,launch);
        Base::set_metadata(e, 6, String::from_str(e, "Growhaven Test GROW"), String::from_str(e, "TGROW"));
        <Self as FungibleToken>::ContractType::mint(e, &e.current_contract_address(), 100_000_000 * UNIT);
    }
    pub fn distribution_config(env:Env)->DistributionConfig{distribution::config(&env)}
    pub fn pool_state(env:Env,pool:Symbol)->Option<PoolState>{distribution::pool(&env,&pool)}
    // Controller-only entitlement registration before launch; reserves the allocation cap without transferring tokens.
    pub fn register_grant(env:Env,pool:Symbol,beneficiary:Address,amount:i128)->Result<(),DistributionError>{distribution::register(&env,pool,beneficiary,amount)}
    pub fn grant(env:Env,pool:Symbol,beneficiary:Address)->Option<Grant>{distribution::grant(&env,&pool,&beneficiary)}
    // Releases only the beneficiary's newly vested amount; requires beneficiary authorization.
    pub fn claim_grant(env:Env,pool:Symbol,beneficiary:Address)->Result<i128,DistributionError>{distribution::claim(&env,pool,beneficiary)}
    pub fn open_investor_round(env:Env,id:u32,opens:u64,closes:u64)->Result<(),DistributionError>{distribution::open_round(&env,id,opens,closes)}
    pub fn investor_round(env:Env,id:u32)->Option<InvestorRound>{distribution::round(&env,id)}
    // Registrar-only registration; enforces the round cap and global reference uniqueness.
    pub fn register_investor(env:Env,id:u32,beneficiary:Address,amount:i128,start:u64,digest:soroban_sdk::BytesN<32>)->Result<(),DistributionError>{distribution::register_investor(&env,id,beneficiary,amount,start,digest)}
    pub fn investor_grant(env:Env,id:u32,beneficiary:Address)->Option<Grant>{distribution::investor_grant(&env,id,&beneficiary)}
    // Beneficiary-authorized withdrawal from the reserved investor allocation, subject to vesting.
    pub fn claim_investor(env:Env,id:u32,beneficiary:Address)->Result<i128,DistributionError>{distribution::claim_investor(&env,id,beneficiary)}
    pub fn close_investor_round(env:Env,id:u32)->Result<(),DistributionError>{distribution::close_round(&env,id)}
    pub fn create_airdrop(env:Env,category:u32,budget:i128,wallet_limit:i128,opens:u64,closes:u64,snapshot:soroban_sdk::BytesN<32>)->Result<u32,DistributionError>{airdrop::create(&env,category,budget,wallet_limit,opens,closes,snapshot)}
    pub fn airdrop_category(env:Env,category:u32)->Option<Category>{airdrop::category(&env,category)}
    pub fn airdrop_campaign(env:Env,id:u32)->Option<Campaign>{airdrop::campaign(&env,id)}
    pub fn airdrop_grant(env:Env,id:u32,owner:Address)->Option<DropGrant>{airdrop::grant(&env,id,&owner)}
    // Controller-authorized, pre-opening entitlement registration; does not establish unique human identity.
    pub fn register_airdrop(env:Env,id:u32,owner:Address,amount:i128)->Result<(),DistributionError>{airdrop::register(&env,id,owner,amount)}
    // Beneficiary-authorized, one-time claim during the campaign window.
    pub fn claim_airdrop(env:Env,id:u32,owner:Address)->Result<i128,DistributionError>{airdrop::claim(&env,id,owner)}
    // Permissionless after the deadline; releases unused reservation, never paid tokens.
    pub fn close_airdrop(env:Env,id:u32)->Result<(),DistributionError>{airdrop::close(&env,id)}
    pub fn supply_target() -> i128 { 100_000_000 * UNIT }
    pub fn allocations(env: Env) -> Vec<Allocation> { policy(&env) }
    // Mathematical projection, NOT an entitlement or released balance.
    pub fn vested_quote(env: Env, pool: Symbol, launch: u64, now: u64) -> Option<i128> {
        policy(&env).iter().find(|a| a.name == pool).map(|a| vested(&a, launch, now))
    }
}

#[contractimpl(contracttrait)]
impl FungibleToken for GrowToken { type ContractType = Compose<(TotalSupply,)>; }

#[contractimpl(contracttrait)]
impl FungibleTotalSupply for GrowToken {}

#[contractimpl(contracttrait)]
impl FungibleBurnable for GrowToken {}

#[cfg(test)]
mod test;
