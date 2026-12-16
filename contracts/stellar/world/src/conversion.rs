//! Coin accounting remains in World; token liabilities live in Settlement.
use crate::{player::{self,active,save,record_spend},staking,WorldError};
use soroban_sdk::{contracttype,Address,Env};
#[contracttype]
#[derive(Clone,Debug,Eq,PartialEq)]
pub struct ConversionState{pub available:i128,pub funded:i128,pub paid:i128,pub coin_spent:u64}
#[contracttype]
#[derive(Clone,Debug,Eq,PartialEq)]
pub struct ConversionQuote{pub coins:u32,pub amount:i128,pub nonce:u64,pub available:i128}

pub fn state(e:&Env)->ConversionState{staking::client(e).state()}
pub fn quote(e:&Env,o:&Address,coins:u32)->Option<ConversionQuote>{
    let p=player::read(e,o)?;if p.property_id==0||p.coin<coins{return None;}
    staking::client(e).quote(o,&coins)
}
pub fn fund(e:&Env,o:&Address,n:i128)->Result<(),WorldError>{o.require_auth();staking::client(e).fund(o,&n);Ok(())}
pub fn convert(e:&Env,o:&Address,coins:u32,expected:i128,seq:u64)->Result<i128,WorldError>{
    let mut p=active(e,o,None)?;
    let q=quote(e,o,coins).ok_or(WorldError::Unavailable)?;
    if expected!=q.amount||seq!=q.nonce{return Err(WorldError::QuoteChanged);}
    p.coin=p.coin.checked_sub(coins).ok_or(WorldError::InsufficientCoin)?;
    // Previous-day reward checkpoint precedes both ledgers' matching debit.
    record_spend(e,coins)?;
    let amount=staking::client(e).convert(o,&coins,&expected,&seq);
    save(e,o,&p);Ok(amount)
}
