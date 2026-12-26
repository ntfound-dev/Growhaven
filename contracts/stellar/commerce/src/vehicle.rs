//! Farm cart logistics. NFT mint/burn stays in World; Commerce owns charges, listing locks and wood cooldown.
use crate::{model::{Player,Role,RoleState},MarketError,MarketKey,Vehicle};
use soroban_sdk::{Address,Env,Symbol};

const WOOD:u32=8;
const PARTS:u32=4;
const CHARGES:u32=10;
const REPAIR:u32=5;

fn stock(p:&Player,item:&Symbol)->u32{p.inventory.get(item.clone()).unwrap_or(0)}
fn take(p:&mut Player,item:Symbol,n:u32)->Result<(),MarketError>{
    let left=stock(p,&item).checked_sub(n).ok_or(MarketError::Unavailable)?;
    if left==0{p.inventory.remove(item);}else{p.inventory.set(item,left);}Ok(())
}
fn give(p:&mut Player,item:Symbol,n:u32)->Result<(),MarketError>{
    let used=p.inventory.iter().try_fold(0u32,|a,(_,q)|a.checked_add(q)).ok_or(MarketError::Arithmetic)?;
    if used.saturating_add(p.order_reserved).saturating_add(p.barter_locked).saturating_add(n)>p.warehouse{return Err(MarketError::Unavailable);}
    p.inventory.set(item.clone(),stock(p,&item).saturating_add(n));Ok(())
}
fn work(p:&mut Player){
    p.energy=p.energy.saturating_sub(3);p.satiety=p.satiety.saturating_sub(1);
    p.hydration=p.hydration.saturating_sub(2);p.happiness=p.happiness.saturating_sub(1);
}
pub fn wood_ready(e:&Env,owner:&Address)->u64{
    crate::get::<u64>(e,&MarketKey::WoodReady(owner.clone())).unwrap_or(0)
}
fn set_wood(e:&Env,owner:&Address,at:u64){crate::set(e,&MarketKey::WoodReady(owner.clone()),&at);}
fn cart(e:&Env,owner:&Address)->Option<Vehicle>{crate::get(e,&MarketKey::Vehicle(owner.clone()))}
fn locked(e:&Env,owner:&Address)->bool{
    crate::get::<u32>(e,&MarketKey::GrowLock(owner.clone(),Symbol::new(e,"vehicle"))).unwrap_or(0)>0
}
pub fn set_lock(e:&Env,owner:&Address,on:bool){
    crate::set(e,&MarketKey::GrowLock(owner.clone(),Symbol::new(e,"vehicle")),&u32::from(on));
}

pub fn craft(e:&Env,actor:&Address,p:&mut Player)->Result<u32,MarketError>{
    if p.role==RoleState::Unselected||p.property_id==0{return Err(MarketError::Unavailable);}
    if cart(e,actor).is_some()||e.ledger().timestamp()<wood_ready(e,actor){return Err(MarketError::Unavailable);}
    take(p,Symbol::new(e,"wood"),WOOD)?;take(p,Symbol::new(e,"parts"),PARTS)?;
    let id=crate::next(e,&MarketKey::VehicleSeq)?;
    crate::set(e,&MarketKey::VehicleSeq,&id);
    crate::Commerce::set_vehicle(e.clone(),actor.clone(),Some(Vehicle{id,uses:CHARGES}))?;
    Ok(id)
}
pub fn repair(e:&Env,actor:&Address,p:&mut Player)->Result<u32,MarketError>{
    let mut v=cart(e,actor).ok_or(MarketError::Unavailable)?;
    if locked(e,actor)||v.uses<1||v.uses>REPAIR||e.ledger().timestamp()<wood_ready(e,actor){return Err(MarketError::Unavailable);}
    take(p,Symbol::new(e,"parts"),1)?;
    v.uses=v.uses.saturating_add(REPAIR).min(CHARGES);
    crate::Commerce::set_vehicle(e.clone(),actor.clone(),Some(v.clone()))?;
    Ok(v.uses)
}
pub fn gather(e:&Env,actor:&Address,p:&mut Player)->Result<u32,MarketError>{
    if p.role!=RoleState::Selected(Role::Craftsman){return Err(MarketError::Unavailable);}
    let now=e.ledger().timestamp();
    if now<wood_ready(e,actor){return Err(MarketError::Unavailable);}
    give(p,Symbol::new(e,"wood"),2)?;
    let tired=p.energy<20||p.satiety<20||p.hydration<20;
    let mut wait=60u64+if tired{10}else{0};
    if let Some(mut v)=cart(e,actor){
        if !locked(e,actor)&&v.uses>=1&&v.uses<=CHARGES{
            wait=50+if tired{10}else{0};
            v.uses-=1;
            if v.uses==0{crate::Commerce::set_vehicle(e.clone(),actor.clone(),None)?;}
            else{crate::Commerce::set_vehicle(e.clone(),actor.clone(),Some(v))?;}
        }
    }
    set_wood(e,actor,now.checked_add(wait).ok_or(MarketError::Arithmetic)?);
    work(p);Ok(0)
}
pub fn move_cart(e:&Env,from:&Address,to:&Address,settlement:bool)->Result<Vehicle,MarketError>{
    crate::world(e).require_auth();
    let v=cart(e,from).ok_or(MarketError::Unavailable)?;
    if from==to||cart(e,to).is_some()||v.uses<1||(!settlement&&locked(e,from))||e.ledger().timestamp()<wood_ready(e,from)||e.ledger().timestamp()<wood_ready(e,to){
        return Err(MarketError::Unavailable);
    }
    crate::Commerce::set_vehicle(e.clone(),from.clone(),None)?;
    crate::Commerce::set_vehicle(e.clone(),to.clone(),Some(v.clone()))?;
    set_lock(e,from,false);set_lock(e,to,false);Ok(v)
}
pub fn assign_id(e:&Env,owner:&Address,id:u32)->Result<(),MarketError>{
    crate::world(e).require_auth();
    let mut v=cart(e,owner).ok_or(MarketError::Unavailable)?;
    v.id=id;crate::Commerce::set_vehicle(e.clone(),owner.clone(),Some(v))?;Ok(())
}
pub fn listed_lock(e:&Env,owner:&Address,on:bool)->Result<(),MarketError>{
    crate::world(e).require_auth();
    if cart(e,owner).is_none()||e.ledger().timestamp()<wood_ready(e,owner){return Err(MarketError::Unavailable);}
    set_lock(e,owner,on);Ok(())
}
