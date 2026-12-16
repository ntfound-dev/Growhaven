//! Species-specific Rancher capacity; expansion rights currently locked.
use crate::{assets::{self,AssetClass},player::{self,active,save,record_spend},production::Animal,Player,Role,RoleState,WorldError};
use soroban_sdk::{contracttype,Address,Env,Symbol,Vec};
#[contracttype]
#[derive(Clone,Debug,Eq,PartialEq)]
pub struct RanchTier{pub rights:Vec<u32>}
fn valid(e:&Env,k:&Symbol)->bool{["hen","cow","beeColony"].iter().any(|n|*k==Symbol::new(e,n))}
pub fn capacity(e:&Env,p:&Player,k:&Symbol)->u32{
    if p.role!=RoleState::Selected(Role::Rancher)||!valid(e,k){return 0;}
    let tier=p.ranch_tiers.get(k.clone()).map(|r|r.rights.len()).unwrap_or(0);
    match tier{0=>3,1=>6,2=>12,3=>24,_=>0}
}
pub fn capacity_for(e:&Env,owner:&Address,k:&Symbol)->u32{player::read(e,owner).map(|p|capacity(e,&p,k)).unwrap_or(0)}
pub(crate) fn free_animal_slot(e:&Env,p:&Player,k:&Symbol)->Result<u32,WorldError>{
    if *k!=Symbol::new(e,"hen")&&*k!=Symbol::new(e,"cow"){return Err(WorldError::InvalidItem);}
    let count=p.animals.iter().filter(|(_,a)|a.kind==*k).count() as u32;
    if count>=capacity(e,p,k){return Err(WorldError::Unavailable);}
    (0..48u32).find(|s|!p.animals.contains_key(*s)&&!p.animal_nfts.contains_key(*s)).ok_or(WorldError::Unavailable)
}
pub fn expand(e:&Env,owner:&Address,k:Symbol)->Result<u32,WorldError>{
    let mut p=active(e,owner,Some(Role::Rancher))?;
    let kind=if k==Symbol::new(e,"hen"){"coopExpansion"}else if k==Symbol::new(e,"cow"){"barnExpansion"}else if k==Symbol::new(e,"beeColony"){"apiaryLand"}else{return Err(WorldError::InvalidItem);};
    let mut tier=p.ranch_tiers.get(k.clone()).unwrap_or(RanchTier{rights:Vec::new(e)});
    let price=match tier.rights.len(){0=>60,1=>120,2=>240,_=>return Err(WorldError::Unavailable)};
    p.coin=p.coin.checked_sub(price).ok_or(WorldError::InsufficientCoin)?;
    let id=assets::mint(e,owner,AssetClass::Property,Symbol::new(e,kind))?;
    tier.rights.push_back(id);p.ranch_tiers.set(k,tier);
    record_spend(e,price)?;save(e,owner,&p);Ok(id)
}
pub fn buy_animal(e:&Env,owner:&Address,k:Symbol)->Result<u32,WorldError>{
    let mut p=active(e,owner,Some(Role::Rancher))?;
    let slot=free_animal_slot(e,&p,&k)?;
    let (kind,price)=if k==Symbol::new(e,"hen"){("hen",12)}else{("cow",24)};
    p.coin=p.coin.checked_sub(price).ok_or(WorldError::InsufficientCoin)?;
    let id=assets::mint(e,owner,AssetClass::Animal,k)?;
    p.animals.set(slot,Animal::new(e,kind));p.animal_nfts.set(slot,id);
    record_spend(e,price)?;save(e,owner,&p);Ok(id)
}
