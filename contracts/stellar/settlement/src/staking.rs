//! Actual SEP-41 custody of a constructor-bound token. No administrator
//! withdrawal, no token mint, no yield promise. Bonus accounting is separate.
use crate::WorldError;
use soroban_sdk::{contracttype,contractevent,Address,Env,token,TryFromVal,IntoVal,Val};
#[contracttype]
#[derive(Clone,Debug,Eq,PartialEq)]
pub enum StakeConfig{Disabled,Token(Address),TestSettlement(Address),TestCommerce(Address,Address)}
#[contracttype]
#[derive(Clone,Debug,Eq,PartialEq)]
pub struct StakePosition{pub amount:i128,pub started:u64,pub unlock:u64}
#[contracttype]
#[derive(Clone,Debug,Eq,PartialEq)]
pub struct StakeCustody{pub token:Address,pub principal:i128,pub conversion:i128,pub balance:i128,pub surplus:i128}
#[contracttype]
#[derive(Clone)]
enum Key{StakeToken,StakePrincipal,StakePosition(Address),StakeConversionEnabled,StakeTreasury,StakeOrders}
#[contractevent]
pub struct StakeChanged{#[topic]pub owner:Address,pub amount:i128,pub deposited:bool}
fn touch(e:&Env,k:&Key){let t=518400u32.min(e.storage().max_ttl());if t>1{e.storage().persistent().extend_ttl(k,t/2,t);}}
fn get<T:TryFromVal<Env,Val>>(e:&Env,k:&Key)->Option<T>{let v=e.storage().persistent().get(k);if v.is_some(){touch(e,k);}v}
fn set<T:IntoVal<Env,Val>>(e:&Env,k:&Key,v:&T){e.storage().persistent().set(k,v);touch(e,k);}
pub fn initialize(e:&Env,c:StakeConfig){
    let enabled=matches!(&c,StakeConfig::TestSettlement(_)|StakeConfig::TestCommerce(_,_));
    match c{StakeConfig::Disabled=>{},StakeConfig::Token(a)|StakeConfig::TestSettlement(a)=>{if a==e.current_contract_address()||a==crate::world(e){soroban_sdk::panic_with_error!(e,WorldError::Unavailable);}set(e,&Key::StakeToken,&a);set(e,&Key::StakeConversionEnabled,&enabled);},StakeConfig::TestCommerce(a,t)=>{if a==t||a==e.current_contract_address()||t==e.current_contract_address()||a==crate::world(e)||t==crate::world(e){soroban_sdk::panic_with_error!(e,WorldError::Unavailable);}t.require_auth();set(e,&Key::StakeToken,&a);set(e,&Key::StakeTreasury,&t);set(e,&Key::StakeConversionEnabled,&enabled);}}
}
pub(crate) fn address(e:&Env)->Option<Address>{get(e,&Key::StakeToken)}
fn principal(e:&Env)->i128{get(e,&Key::StakePrincipal).unwrap_or(0)}
fn orders(e:&Env)->i128{get(e,&Key::StakeOrders).unwrap_or(0)}
pub fn add_orders(e:&Env,n:i128)->Result<(),WorldError>{
    let next=orders(e).checked_add(n).filter(|v|*v>=0&&*v<=100_000_000_000_000).ok_or(WorldError::Arithmetic)?;
    set(e,&Key::StakeOrders,&next);Ok(())
}
pub fn sub_orders(e:&Env,n:i128)->Result<(),WorldError>{
    let next=orders(e).checked_sub(n).filter(|v|*v>=0).ok_or(WorldError::Arithmetic)?;
    set(e,&Key::StakeOrders,&next);Ok(())
}
pub fn position(e:&Env,o:&Address)->Option<StakePosition>{get(e,&Key::StakePosition(o.clone()))}
/// Solvency invariant: token balance covers nonnegative staking principal plus conversion liabilities.
pub fn custody(e:&Env)->Option<StakeCustody>{
    let a=address(e)?;let p=principal(e);let b=token::TokenClient::new(e,&a).balance(&e.current_contract_address());
    let conversion=crate::conversion::state(e).available;let held=orders(e);
    let liability=p.checked_add(conversion)?.checked_add(held)?;
    if p<0||conversion<0||held<0||b<liability{return None;}Some(StakeCustody{token:a,principal:p,conversion,balance:b,surplus:b-liability})
}
/// Bound-World-only deposit, using an exact SEP-41 allowance and a single position per owner.
pub fn stake(e:&Env,o:&Address,n:i128)->Result<StakePosition,WorldError>{
    crate::world(e).require_auth();
    if !(10_000_000..=10_000_000_000).contains(&n)||position(e,o).is_some(){return Err(WorldError::Unavailable);}
    let c=custody(e).ok_or(WorldError::Unavailable)?;let vault=e.current_contract_address();
    let t=token::TokenClient::new(e,&c.token);
    if t.allowance(o,&vault)!=n||t.balance(o)<n{return Err(WorldError::Unavailable);}
    let total=c.principal.checked_add(n).filter(|v|v.checked_add(c.conversion).is_some_and(|x|x<=100_000_000_000_000)).ok_or(WorldError::Arithmetic)?;
    let now=e.ledger().timestamp();let p=StakePosition{amount:n,started:now,unlock:now.checked_add(604800).ok_or(WorldError::Arithmetic)?};
    // Settlement is the immediate invoker and spender; player authorized the
    // exact allowance in a separate SEP-41 approval transaction.
    t.transfer_from(&vault,o,&vault,&n);
    set(e,&Key::StakePrincipal,&total);set(e,&Key::StakePosition(o.clone()),&p);
    custody(e).ok_or(WorldError::Unavailable)?;
    StakeChanged{owner:o.clone(),amount:n,deposited:true}.publish(e);Ok(p)
}
/// Requires the owner's signature, exact principal and unlock timestamp; no administrator withdrawal path.
pub fn unstake(e:&Env,o:&Address,n:i128,unlock:u64)->Result<(),WorldError>{
    // Withdrawal does not depend on starter state or continuing eligibility.
    o.require_auth();let p=position(e,o).ok_or(WorldError::Unavailable)?;
    if n!=p.amount||unlock!=p.unlock||e.ledger().timestamp()<unlock{return Err(WorldError::NotReady);}
    let c=custody(e).ok_or(WorldError::Unavailable)?;
    let total=c.principal.checked_sub(n).filter(|v|*v>=0).ok_or(WorldError::Arithmetic)?;
    set(e,&Key::StakePrincipal,&total);e.storage().persistent().remove(&Key::StakePosition(o.clone()));
    token::TokenClient::new(e,&c.token).transfer(&e.current_contract_address(),o,&n);
    custody(e).ok_or(WorldError::Unavailable)?;
    StakeChanged{owner:o.clone(),amount:n,deposited:false}.publish(e);Ok(())
}

pub(crate) fn conversion_allowed(e:&Env)->bool{get(e,&Key::StakeConversionEnabled).unwrap_or(false)}
pub(crate) fn eligible(e:&Env,o:&Address)->bool{
    let t=e.ledger().timestamp();position(e,o).is_some_and(|p|t>=p.started.saturating_add(86400)&&t<p.unlock)
}

pub(crate) fn treasury(e:&Env)->Option<Address>{get(e,&Key::StakeTreasury)}
