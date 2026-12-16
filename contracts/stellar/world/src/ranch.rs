//! Species-specific Rancher capacity; expansion rights currently locked.
use crate::{assets::{self,AssetClass},player::{self,active,save,record_spend,consume},production::{self,Animal},Player,Role,RoleState,WorldError};
use soroban_sdk::{contracttype,Address,Env,Symbol,Vec};
#[contracttype]
#[derive(Clone,Debug,Eq,PartialEq)]
pub struct RanchTier{pub rights:Vec<u32>}
fn valid(e:&Env,k:&Symbol)->bool{["hen","cow","beeColony"].iter().any(|n|*k==Symbol::new(e,n))}
pub fn capacity(e:&Env,p:&Player,k:&Symbol)->u32{
    if p.role!=RoleState::Selected(Role::Rancher)||!valid(e,k){return 0;}
    let tier=p.ranch_tiers.get(k.clone()).map(|r|r.rights.len()-u32::from(tier_locked(e,&r))).unwrap_or(0);
    tier_capacity(tier)
}
pub fn capacity_for(e:&Env,owner:&Address,k:&Symbol)->u32{player::read(e,owner).map(|p|capacity(e,&p,k)).unwrap_or(0)}
pub(crate) fn free_animal_slot(e:&Env,p:&Player,k:&Symbol)->Result<u32,WorldError>{
    if *k!=Symbol::new(e,"hen")&&*k!=Symbol::new(e,"cow"){return Err(WorldError::InvalidItem);}
    let count=p.animals.iter().filter(|(_,a)|a.kind==*k).count() as u32;
    if count+u32::from(p.breeding.contains_key(k.clone()))>=capacity(e,p,k){return Err(WorldError::Unavailable);}
    (0..48u32).find(|s|!p.animals.contains_key(*s)&&!p.animal_nfts.contains_key(*s)).ok_or(WorldError::Unavailable)
}
pub fn expand(e:&Env,owner:&Address,k:Symbol)->Result<u32,WorldError>{
    let mut p=active(e,owner,Some(Role::Rancher))?;
    let kind=if k==Symbol::new(e,"hen"){"coopExpansion"}else if k==Symbol::new(e,"cow"){"barnExpansion"}else if k==Symbol::new(e,"beeColony"){"apiaryLand"}else{return Err(WorldError::InvalidItem);};
    let mut tier=p.ranch_tiers.get(k.clone()).unwrap_or(RanchTier{rights:Vec::new(e)});
    if tier_locked(e,&tier){return Err(WorldError::Unavailable);}
    let price=match tier.rights.len(){0=>60,1=>120,2=>240,_=>return Err(WorldError::Unavailable)};
    p.coin=p.coin.checked_sub(price).ok_or(WorldError::InsufficientCoin)?;
    let id=assets::mint(e,owner,AssetClass::Property,Symbol::new(e,kind))?;
    tier.rights.push_back(id);p.ranch_tiers.set(k,tier);
    record_spend(e,price)?;save(e,owner,&p);Ok(id)
}
pub fn buy_animal(e:&Env,owner:&Address,k:Symbol)->Result<u32,WorldError>{
    purchase(e,owner,k,false)
}
pub fn buy_male(e:&Env,owner:&Address,k:Symbol)->Result<u32,WorldError>{purchase(e,owner,k,true)}
fn purchase(e:&Env,owner:&Address,k:Symbol,male:bool)->Result<u32,WorldError>{
    let mut p=active(e,owner,Some(Role::Rancher))?;
    let slot=free_animal_slot(e,&p,&k)?;
    let (kind,price)=if k==Symbol::new(e,"hen"){("hen",12)}else{("cow",24)};
    p.coin=p.coin.checked_sub(price).ok_or(WorldError::InsufficientCoin)?;
    let id=assets::mint(e,owner,AssetClass::Animal,k)?;
    let mut animal=Animal::new(e,kind);animal.male=male;p.animals.set(slot,animal);p.animal_nfts.set(slot,id);
    record_spend(e,price)?;save(e,owner,&p);Ok(id)
}

#[contracttype]
#[derive(Clone,Debug,Eq,PartialEq)]
pub struct BreedingJob{pub mother:u32,pub father:u32,pub ready:u64}
pub(crate) fn locked(p:&Player,id:u32)->bool{p.breeding.iter().any(|(_,j)|j.mother==id||j.father==id)}
fn animal(e:&Env,p:&Player,o:&Address,id:u32)->Result<(u32,Animal),WorldError>{
    assets::require_owner(e,id,o,AssetClass::Animal)?;
    if assets::listed(e,id){return Err(WorldError::Unavailable);}
    let slot=p.animal_nfts.iter().find(|(_,n)|*n==id).map(|(s,_)|s).ok_or(WorldError::Unavailable)?;
    let a=p.animals.get(slot).ok_or(WorldError::Unavailable)?;Ok((slot,a))
}
fn terms(e:&Env,k:&Symbol)->Result<(&'static str,u64,u64,u64,u32,&'static str),WorldError>{
    if *k==Symbol::new(e,"hen"){Ok(("hen",3600,86400,86400,6,"eggs"))}
    else if *k==Symbol::new(e,"cow"){Ok(("cow",86400,604800,172800,12,"cattleFeed"))}
    else{Err(WorldError::InvalidItem)}
}
fn eligible(a:&Animal,t:u64,cool:u64)->bool{
    a.mature(t)&&!a.sick&&a.health>=80&&a.hunger<=35&&a.thirst<=35&&a.cleanliness>=50
    &&a.ready==0&&a.manure_ready==0&&(a.last_breed==0||t>=a.last_breed.saturating_add(cool))
}
pub fn start_breeding(e:&Env,o:&Address,mother:u32,father:u32)->Result<(),WorldError>{
    let mut p=active(e,o,Some(Role::Rancher))?;
    if mother==father||locked(&p,mother)||locked(&p,father){return Err(WorldError::Unavailable);}
    let (ms,mut m)=animal(e,&p,o,mother)?;let(fs,mut a)=animal(e,&p,o,father)?;
    let (_,duration,cool,_,cost,input)=terms(e,&m.kind)?;
    if m.kind!=a.kind||m.male||!a.male||p.breeding.contains_key(m.kind.clone()){return Err(WorldError::Unavailable);}
    free_animal_slot(e,&p,&m.kind)?;
    let t=e.ledger().timestamp();m.project(t);a.project(t);
    if !eligible(&m,t,cool)||!eligible(&a,t,cool){return Err(WorldError::Unavailable);}
    consume(&mut p,Symbol::new(e,input),1)?;
    p.coin=p.coin.checked_sub(cost).ok_or(WorldError::InsufficientCoin)?;record_spend(e,cost)?;
    m.last_breed=t;a.last_breed=t;
    p.breeding.set(m.kind.clone(),BreedingJob{mother,father,ready:t.checked_add(duration).ok_or(WorldError::Arithmetic)?});
    p.animals.set(ms,m);p.animals.set(fs,a);production::work(&mut p);save(e,o,&p);Ok(())
}
pub fn finish_breeding(e:&Env,o:&Address,k:Symbol)->Result<u32,WorldError>{
    let mut p=active(e,o,Some(Role::Rancher))?;
    let (kind,_,_,growth,_,_)=terms(e,&k)?;
    let j=p.breeding.get(k.clone()).ok_or(WorldError::Unavailable)?;
    let t=e.ledger().timestamp();if t<j.ready{return Err(WorldError::NotReady);}
    animal(e,&p,o,j.mother)?;animal(e,&p,o,j.father)?;
    p.breeding.remove(k.clone());
    let slot=free_animal_slot(e,&p,&k)?;
    let id=assets::mint(e,o,AssetClass::Animal,k)?;
    let mut child=Animal::new(e,kind);child.male=id%2==0;child.mature_at=t.checked_add(growth).ok_or(WorldError::Arithmetic)?;
    p.animals.set(slot,child);p.animal_nfts.set(slot,id);production::work(&mut p);save(e,o,&p);Ok(id)
}

pub(crate) fn tier_capacity(n:u32)->u32{match n{0=>3,1=>6,2=>12,3=>24,_=>0}}
pub(crate) fn tier_locked(e:&Env,t:&RanchTier)->bool{t.rights.last().is_some_and(|id|assets::listed(e,id))}
pub(crate) fn usage(e:&Env,p:&Player,k:&Symbol)->u32{
    if *k==Symbol::new(e,"beeColony"){p.apiary.hives.len().max(p.apiary.colonies.len())}
    else{p.animals.iter().filter(|(_,a)|a.kind==*k).count() as u32+u32::from(p.breeding.contains_key(k.clone()))}
}
