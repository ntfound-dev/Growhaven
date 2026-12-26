//! Narrow World facade to immutable Settlement. No token custody in World.
use crate::{player,WorldError,conversion::{ConversionState,ConversionQuote}};
use soroban_sdk::{contracttype,contractclient,Address,Env};
#[contracttype]
#[derive(Clone,Debug,Eq,PartialEq)]
pub enum StakeConfig{Disabled,Token(Address),TestSettlement(Address),TestCommerce(Address,Address)}
#[contracttype]
#[derive(Clone,Debug,Eq,PartialEq)]
pub struct StakePosition{pub amount:i128,pub started:u64,pub unlock:u64}
#[contracttype]
#[derive(Clone,Debug,Eq,PartialEq)]
pub struct StakeCustody{pub token:Address,pub principal:i128,pub conversion:i128,pub balance:i128,pub surplus:i128}

#[contractclient(name="SettlementClient")]
pub trait SettlementInterface{
    fn world(e:Env)->Address;
    fn version(e:Env)->u32;
    fn treasury(e:Env)->Option<Address>;
    fn eligible(e:Env,owner:Address)->bool;
    fn state(e:Env)->ConversionState;
    fn quote(e:Env,owner:Address,coins:u32)->Option<ConversionQuote>;
    fn stake(e:Env,owner:Address,amount:i128)->Result<StakePosition,WorldError>;
    fn convert(e:Env,owner:Address,coins:u32,expected:i128,seq:u64)->Result<i128,WorldError>;
    fn pay(e:Env,buyer:Address,to:Address,amount:i128)->Result<(),WorldError>;
    fn hold(e:Env,buyer:Address,amount:i128)->Result<(),WorldError>;
    fn payout(e:Env,to:Address,amount:i128)->Result<(),WorldError>;
}
#[contracttype]
#[derive(Clone)]
enum Binding{WorldSettlement}
pub fn initialize(e:&Env,a:Address){
    let c=SettlementClient::new(e,&a);
    if a==e.current_contract_address()||c.version()!=1||c.world()!=e.current_contract_address(){soroban_sdk::panic_with_error!(e,WorldError::Unavailable);}
    e.storage().instance().set(&Binding::WorldSettlement,&a);
}
pub fn address(e:&Env)->Address{
    e.storage().instance().get(&Binding::WorldSettlement).unwrap_or_else(||soroban_sdk::panic_with_error!(e,WorldError::Unavailable))
}
pub(crate) fn client(e:&Env)->SettlementClient<'_>{SettlementClient::new(e,&address(e))}
pub fn stake(e:&Env,o:&Address,n:i128)->Result<StakePosition,WorldError>{
    player::active(e,o,None)?;Ok(client(e).stake(o,&n))
}
pub(crate) fn eligible(e:&Env,o:&Address)->bool{client(e).eligible(o)}
pub(crate) fn treasury(e:&Env)->Option<Address>{client(e).treasury()}
