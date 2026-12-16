//! Bounded warehouse and primary Chef/Craftsman capacity investment.
use crate::{assets::{self,AssetClass},player::{active,save,record_spend},Role,RoleState,WorldError};
use soroban_sdk::{Address,Env,Symbol};
pub fn warehouse(e:&Env,owner:&Address)->Result<u32,WorldError>{
    let mut p=active(e,owner,None)?;
    if p.warehouse>=240{return Err(WorldError::Unavailable);}
    p.coin=p.coin.checked_sub(40).ok_or(WorldError::InsufficientCoin)?;
    p.warehouse=p.warehouse.checked_add(24).filter(|v|*v<=240).ok_or(WorldError::Arithmetic)?;
    record_spend(e,40)?;save(e,owner,&p);Ok(p.warehouse)
}
pub fn facility(e:&Env,owner:&Address)->Result<u32,WorldError>{
    let mut p=active(e,owner,None)?;
    let kind=match p.role{
        RoleState::Selected(Role::Chef)=>"Chef",
        RoleState::Selected(Role::Craftsman)=>"Craftsman",
        _=>return Err(WorldError::WrongRole),
    };
    if p.facility_slots>=6{return Err(WorldError::Unavailable);}
    p.coin=p.coin.checked_sub(50).ok_or(WorldError::InsufficientCoin)?;
    let id=assets::mint(e,owner,AssetClass::Property,Symbol::new(e,kind))?;
    p.expansions.set(p.facility_slots,id);p.facility_slots+=1;
    record_spend(e,50)?;save(e,owner,&p);Ok(id)
}

pub fn land(e:&Env,owner:&Address)->Result<u32,WorldError>{
    let mut p=active(e,owner,Some(Role::Farmer))?;
    let slot=1+p.land_nfts.len();if slot>=24{return Err(WorldError::Unavailable);}
    p.coin=p.coin.checked_sub(60).ok_or(WorldError::InsufficientCoin)?;
    let id=assets::mint(e,owner,AssetClass::Property,Symbol::new(e,"land"))?;
    p.land_nfts.set(slot,id);record_spend(e,60)?;save(e,owner,&p);Ok(id)
}
