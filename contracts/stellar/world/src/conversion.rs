//! Explicit test settlement mode only. Voluntary irrevocable funding,
//! no monthly wallet quota, no reserve mint or principal withdrawal.
use crate::{player::{self,active,save,record_spend},staking,WorldError};
use soroban_sdk::{contracttype,contractevent,Address,Env,token,TryFromVal,IntoVal,Val};
#[contracttype]
#[derive(Clone,Debug,Eq,PartialEq)]
pub struct ConversionState{pub available:i128,pub funded:i128,pub paid:i128,pub coin_spent:u64}
#[contracttype]
#[derive(Clone,Debug,Eq,PartialEq)]
pub struct ConversionQuote{pub coins:u32,pub amount:i128,pub nonce:u64,pub available:i128}
#[contracttype]
#[derive(Clone)]
enum Key{ConversionAccounting,ConversionNonce(Address)}
#[contractevent]
pub struct ConversionPaid{#[topic]pub owner:Address,pub coins:u32,pub amount:i128}
fn touch(e:&Env,k:&Key){let t=518400u32.min(e.storage().max_ttl());if t>1{e.storage().persistent().extend_ttl(k,t/2,t);}}
fn get<T:TryFromVal<Env,Val>>(e:&Env,k:&Key)->Option<T>{let v=e.storage().persistent().get(k);if v.is_some(){touch(e,k);}v}
fn set<T:IntoVal<Env,Val>>(e:&Env,k:&Key,v:&T){e.storage().persistent().set(k,v);touch(e,k);}
pub fn state(e:&Env)->ConversionState{get(e,&Key::ConversionAccounting).unwrap_or(ConversionState{available:0,funded:0,paid:0,coin_spent:0})}
fn nonce(e:&Env,o:&Address)->u64{get(e,&Key::ConversionNonce(o.clone())).unwrap_or(0)}
pub fn quote(e:&Env,o:&Address,coins:u32)->Option<ConversionQuote>{
    if !staking::conversion_allowed(e)||coins==0{return None;}
    let p=player::read(e,o)?;if p.property_id==0||p.coin<coins{return None;}
    let c=staking::custody(e)?;let amount=i128::from(coins)*100;
    if amount>c.conversion{return None;}
    Some(ConversionQuote{coins,amount,nonce:nonce(e,o),available:c.conversion})
}
pub fn fund(e:&Env,o:&Address,n:i128)->Result<(),WorldError>{
    o.require_auth();
    if !staking::conversion_allowed(e)||n<=0{return Err(WorldError::Unavailable);}
    let c=staking::custody(e).ok_or(WorldError::Unavailable)?;let mut s=state(e);
    let available=s.available.checked_add(n).filter(|v|v.checked_add(c.principal).is_some_and(|x|x<=100_000_000_000_000)).ok_or(WorldError::Arithmetic)?;
    let vault=e.current_contract_address();let t=token::TokenClient::new(e,&c.token);
    if t.allowance(o,&vault)!=n||t.balance(o)<n{return Err(WorldError::Unavailable);}
    t.transfer_from(&vault,o,&vault,&n);
    s.available=available;s.funded=s.funded.checked_add(n).ok_or(WorldError::Arithmetic)?;
    set(e,&Key::ConversionAccounting,&s);staking::custody(e).ok_or(WorldError::Unavailable)?;Ok(())
}
pub fn convert(e:&Env,o:&Address,coins:u32,expected:i128,seq:u64)->Result<i128,WorldError>{
    let mut p=active(e,o,None)?;
    let q=quote(e,o,coins).ok_or(WorldError::Unavailable)?;
    if expected!=q.amount||seq!=q.nonce{return Err(WorldError::QuoteChanged);}
    let c=staking::custody(e).ok_or(WorldError::Unavailable)?;let mut s=state(e);
    p.coin=p.coin.checked_sub(coins).ok_or(WorldError::InsufficientCoin)?;
    // Checkpoint on previous eligible spend before recording this excluded debit.
    record_spend(e,coins)?;
    s.coin_spent=s.coin_spent.checked_add(u64::from(coins)).ok_or(WorldError::Arithmetic)?;
    s.available=s.available.checked_sub(expected).filter(|v|*v>=0).ok_or(WorldError::Arithmetic)?;
    s.paid=s.paid.checked_add(expected).ok_or(WorldError::Arithmetic)?;
    set(e,&Key::ConversionAccounting,&s);set(e,&Key::ConversionNonce(o.clone()),&seq.checked_add(1).ok_or(WorldError::Arithmetic)?);
    token::TokenClient::new(e,&c.token).transfer(&e.current_contract_address(),o,&expected);
    staking::custody(e).ok_or(WorldError::Unavailable)?;
    save(e,o,&p);ConversionPaid{owner:o.clone(),coins,amount:expected}.publish(e);Ok(expected)
}
