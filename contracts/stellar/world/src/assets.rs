//! OpenZeppelin SEP-50 base ownership ledger for Growhaven starter assets.
//! Only the authenticated character/starter domain operations may mint.
//! One candidate collection, typed classes. No independent admin mint,
//! burn, approval, or transfers; cosmetics and trading are future gates.
use crate::{WorldError,player::MAX_BALANCE};
use soroban_sdk::{contracttype,Address,Env,String,Symbol};
use stellar_tokens::non_fungible::Base;

#[contracttype]
#[derive(Clone,Debug,Eq,PartialEq)]
pub enum AssetClass { Character, Property, Tool, Animal }
#[contracttype]
#[derive(Clone,Debug,Eq,PartialEq)]
pub struct AssetInfo { pub class:AssetClass, pub kind:Symbol, pub transferable:bool }
#[contracttype]
#[derive(Clone)]
enum AssetKey { AssetSequence, AssetInfo(u32) }

pub fn initialize(e:&Env){
    // Empty URI deliberately: no published Stellar metadata endpoint yet.
    Base::set_metadata(e,String::from_str(e,""),String::from_str(e,"Growhaven Assets"),String::from_str(e,"GH_ASSET"));
}
fn touch(e:&Env,k:&AssetKey){
    let ttl=518400u32.min(e.storage().max_ttl());
    if ttl>1{e.storage().persistent().extend_ttl(k,ttl/2,ttl);}
}
pub fn info(e:&Env,id:u32)->Option<AssetInfo>{
    let key=AssetKey::AssetInfo(id);
    let data=e.storage().persistent().get(&key);
    if data.is_some(){touch(e,&key);}
    data
}
pub(crate) fn mint(e:&Env,owner:&Address,class:AssetClass,kind:Symbol)->Result<u32,WorldError>{
    let key=AssetKey::AssetSequence;
    let id=e.storage().persistent().get::<_,u32>(&key).unwrap_or(0)
        .checked_add(1).filter(|v|*v<=MAX_BALANCE).ok_or(WorldError::Arithmetic)?;
    // Base::mint checks existing token ownership and updates standard balances.
    // Caller authorization is enforced in player::create / player::start,
    // not by this internal helper. All writes roll back on contract error.
    Base::mint(e,owner,id);
    e.storage().persistent().set(&key,&id);touch(e,&key);
    let k=AssetKey::AssetInfo(id);
    e.storage().persistent().set(&k,&AssetInfo{class,kind,transferable:false});touch(e,&k);
    Ok(id)
}
pub(crate) fn require_owner(e:&Env,id:u32,owner:&Address,class:AssetClass)->Result<(),WorldError>{
    let info=info(e,id).ok_or(WorldError::Unavailable)?;
    if info.class!=class||Base::owner_of(e,id)!=*owner{return Err(WorldError::Unavailable);}Ok(())
}
