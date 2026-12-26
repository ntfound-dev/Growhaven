#![no_std]
//! Settlement owns SEP-41 liabilities and payment execution. World owns game state.
use soroban_sdk::{contract,contractimpl,contracttype,contracterror,Address,Env,token};
mod staking;
mod conversion;
pub use staking::{StakeConfig,StakePosition,StakeCustody};
pub use conversion::{ConversionState,ConversionQuote};
#[contracterror]
#[derive(Clone,Copy,Debug,Eq,PartialEq,PartialOrd,Ord)]
#[repr(u32)]
pub enum WorldError{Arithmetic=6,Unavailable=12,NotReady=13,QuoteChanged=17}
#[contracttype]
#[derive(Clone)]
enum Binding{SettlementWorld}
fn world(e:&Env)->Address{
    e.storage().instance().get(&Binding::SettlementWorld).unwrap_or_else(||soroban_sdk::panic_with_error!(e,WorldError::Unavailable))
}
/// Only the bound World may spend an exact buyer allowance; this path does not spend vault principal or conversion funds.
fn pay(e:&Env,buyer:&Address,to:&Address,n:i128)->Result<(),WorldError>{
    world(e).require_auth();
    if staking::treasury(e).is_none()||buyer==to||*to==e.current_contract_address()||*to==world(e)||n<=0{return Err(WorldError::Unavailable);}
    let c=staking::custody(e).ok_or(WorldError::Unavailable)?;
    let vault=e.current_contract_address();let t=token::TokenClient::new(e,&c.token);
    if t.allowance(buyer,&vault)!=n||t.balance(buyer)<n{return Err(WorldError::Unavailable);}
    t.transfer_from(&vault,buyer,to,&n);staking::custody(e).ok_or(WorldError::Unavailable)?;Ok(())
}

#[contract]
pub struct Settlement;
#[contractimpl]
impl Settlement{
    // Permanently binds the authorized World and custody configuration. Deployment must verify token identity.
    pub fn __constructor(e:Env,bound:Address,config:StakeConfig){
        if bound==e.current_contract_address(){soroban_sdk::panic_with_error!(&e,WorldError::Unavailable);}
        e.storage().instance().set(&Binding::SettlementWorld,&bound);
        staking::initialize(&e,config);
    }
    pub fn world(e:Env)->Address{world(&e)}
    pub fn version(_e:Env)->u32{1}
    pub fn treasury(e:Env)->Option<Address>{staking::treasury(&e)}
    pub fn custody(e:Env)->Option<StakeCustody>{staking::custody(&e)}
    pub fn position(e:Env,owner:Address)->Option<StakePosition>{staking::position(&e,&owner)}
    pub fn eligible(e:Env,owner:Address)->bool{staking::eligible(&e,&owner)}
    pub fn conversion_enabled(e:Env)->bool{staking::conversion_allowed(&e)}
    pub fn state(e:Env)->ConversionState{conversion::state(&e)}
    pub fn quote(e:Env,owner:Address,coins:u32)->Option<ConversionQuote>{conversion::quote(&e,&owner,coins)}
    pub fn stake(e:Env,owner:Address,amount:i128)->Result<StakePosition,WorldError>{staking::stake(&e,&owner,amount)}
    // Owner-authorized withdrawal after the recorded unlock time; independent of World gameplay status.
    pub fn unstake(e:Env,owner:Address,amount:i128,unlock:u64)->Result<(),WorldError>{staking::unstake(&e,&owner,amount,unlock)}
    pub fn fund(e:Env,sponsor:Address,amount:i128)->Result<(),WorldError>{conversion::fund(&e,&sponsor,amount)}
    pub fn convert(e:Env,owner:Address,coins:u32,expected:i128,seq:u64)->Result<i128,WorldError>{conversion::convert(&e,&owner,coins,expected,seq)}
    pub fn pay(e:Env,buyer:Address,to:Address,amount:i128)->Result<(),WorldError>{pay(&e,&buyer,&to,amount)}
    // World-only escrow deposit. Destination is the vault, never a player payout.
    pub fn hold(e:Env,buyer:Address,amount:i128)->Result<(),WorldError>{
        world(&e).require_auth();
        if amount<=0||buyer==e.current_contract_address()||buyer==world(&e){return Err(WorldError::Unavailable);}
        let c=staking::custody(&e).ok_or(WorldError::Unavailable)?;
        let vault=e.current_contract_address();
        let t=token::TokenClient::new(&e,&c.token);
        if t.allowance(&buyer,&vault)!=amount||t.balance(&buyer)<amount{return Err(WorldError::Unavailable);}
        t.transfer_from(&vault,&buyer,&vault,&amount);Ok(())
    }
    // World-only custody release for GROW escrow refunds and seller settlement.
    pub fn payout(e:Env,to:Address,amount:i128)->Result<(),WorldError>{
        world(&e).require_auth();
        if amount<=0||to==e.current_contract_address()||to==world(&e){return Err(WorldError::Unavailable);}
        let c=staking::custody(&e).ok_or(WorldError::Unavailable)?;
        token::TokenClient::new(&e,&c.token).transfer(&e.current_contract_address(),&to,&amount);Ok(())
    }
}
