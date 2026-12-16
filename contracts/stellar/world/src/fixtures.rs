//! Gno fence portfolio and test-only paid-pack lamp. No passive rewards.
use crate::{assets::{self,AssetClass},player::{active,save},production,ranch,Player,Role,RoleState,WorldError};
use soroban_sdk::{contracttype,Address,Env,Symbol};
use stellar_tokens::non_fungible::Base;
#[contracttype]
#[derive(Clone,Debug,Eq,PartialEq)]
pub struct Lamp{pub id:u32,pub role:Role,pub area:Symbol,pub slot:u32,pub placed:bool}
#[contracttype]
#[derive(Clone)]
enum Key{FixtureLamp(Address)}
fn touch(e:&Env,k:&Key){let t=518400u32.min(e.storage().max_ttl());if t>1{e.storage().persistent().extend_ttl(k,t/2,t);}}
fn sym(e:&Env,n:&str)->Symbol{Symbol::new(e,n)}
pub(crate) fn mint_fence(e:&Env,o:&Address,p:&mut Player)->Result<u32,WorldError>{
    if p.fences.len()>=24{return Err(WorldError::Unavailable);}
    let id=assets::mint(e,o,AssetClass::Fence,sym(e,"fence"))?;p.fences.set(id,0);Ok(id)
}
pub fn finish_fence(e:&Env,o:&Address,slot:u32)->Result<u32,WorldError>{
    let mut p=active(e,o,Some(Role::Craftsman))?;
    let j=p.jobs.get(slot).ok_or(WorldError::Unavailable)?;
    if j.item!=sym(e,"fence")||e.ledger().timestamp()<j.ready{return Err(WorldError::NotReady);}
    let id=mint_fence(e,o,&mut p)?;p.jobs.remove(slot);crate::daily::produced(e,&mut p);production::work(&mut p);save(e,o,&p);Ok(id)
}
pub fn fence(e:&Env,o:&Address,id:u32,slot:u32,install:bool)->Result<(),WorldError>{
    let mut p=active(e,o,Some(Role::Farmer))?;assets::require_owner(e,id,o,AssetClass::Fence)?;
    if slot>=12||assets::listed(e,id){return Err(WorldError::Unavailable);}
    let current=p.fences.get(id).ok_or(WorldError::Unavailable)?;
    if install{if current!=0||p.fences.iter().any(|(_,s)|s==slot+1){return Err(WorldError::Unavailable);}p.fences.set(id,slot+1);}
    else{if current!=slot+1{return Err(WorldError::Unavailable);}p.fences.set(id,0);}
    save(e,o,&p);Ok(())
}
pub fn lamp(e:&Env,o:&Address)->Option<Lamp>{let k=Key::FixtureLamp(o.clone());let v=e.storage().persistent().get(&k);if v.is_some(){touch(e,&k);}v}
fn put(e:&Env,o:&Address,l:&Lamp){let k=Key::FixtureLamp(o.clone());e.storage().persistent().set(&k,l);touch(e,&k);}
pub(crate) fn mint_lamp(e:&Env,o:&Address,p:&Player)->Result<(),WorldError>{
    if lamp(e,o).is_some(){return Err(WorldError::Unavailable);}
    let RoleState::Selected(role)=p.role.clone()else{return Err(WorldError::WrongRole);};
    let id=assets::mint(e,o,AssetClass::Lamp,sym(e,"lamp"))?;put(e,o,&Lamp{id,role,area:sym(e,"stored"),slot:0,placed:false});Ok(())
}
fn valid(e:&Env,p:&Player,a:&Symbol,s:u32)->bool{
    match p.role{
        RoleState::Selected(Role::Farmer)=>*a==sym(e,"plot")&&(s==0||p.land_nfts.get(s).is_some_and(|id|!assets::listed(e,id))),
        RoleState::Selected(Role::Rancher)=>{let k=if *a==sym(e,"coop"){"hen"}else if *a==sym(e,"barn"){"cow"}else if *a==sym(e,"apiary"){"beeColony"}else{return false;};s<ranch::capacity(e,p,&sym(e,k))}
        RoleState::Selected(Role::Chef)=>*a==sym(e,"kitchen")&&s<crate::estate::facility_usable(e,p),
        RoleState::Selected(Role::Craftsman)=>*a==sym(e,"workshop")&&s<p.facility_slots,
        _=>false
    }
}
pub fn place(e:&Env,o:&Address,id:u32,a:Symbol,s:u32)->Result<(),WorldError>{
    let p=active(e,o,None)?;assets::require_owner(e,id,o,AssetClass::Lamp)?;
    let mut l=lamp(e,o).ok_or(WorldError::Unavailable)?;
    if l.id!=id||assets::listed(e,id)||p.role!=RoleState::Selected(l.role.clone())||!valid(e,&p,&a,s){return Err(WorldError::Unavailable);}
    l.area=a;l.slot=s;l.placed=true;put(e,o,&l);Ok(())
}
pub fn remove(e:&Env,o:&Address,id:u32)->Result<(),WorldError>{
    active(e,o,None)?;assets::require_owner(e,id,o,AssetClass::Lamp)?;let mut l=lamp(e,o).ok_or(WorldError::Unavailable)?;
    if l.id!=id||!l.placed||assets::listed(e,id){return Err(WorldError::Unavailable);}
    l.area=sym(e,"stored");l.slot=0;l.placed=false;put(e,o,&l);Ok(())
}
pub(crate) fn idle_lamp(e:&Env,id:u32)->Result<(),WorldError>{
    let o=Base::owner_of(e,id);let l=lamp(e,&o).ok_or(WorldError::Unavailable)?;
    if l.id!=id||l.placed{return Err(WorldError::Unavailable);}Ok(())
}
pub(crate) fn move_lamp(e:&Env,from:&Address,to:&Address,id:u32,q:&Player)->Result<(),WorldError>{
    idle_lamp(e,id)?;let l=lamp(e,from).ok_or(WorldError::Unavailable)?;
    if lamp(e,to).is_some()||q.role!=RoleState::Selected(l.role.clone()){return Err(WorldError::Unavailable);}
    e.storage().persistent().remove(&Key::FixtureLamp(from.clone()));put(e,to,&l);Ok(())
}
