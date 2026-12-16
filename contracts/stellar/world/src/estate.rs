//! Bounded warehouse and primary Chef/Craftsman capacity investment.
use crate::{Player,assets::{self,AssetClass},player::{active,save,record_spend},Role,RoleState,WorldError};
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
    if p.facility_slots>=6||facility_usable(e,&p)!=p.facility_slots{return Err(WorldError::Unavailable);}
    p.coin=p.coin.checked_sub(50).ok_or(WorldError::InsufficientCoin)?;
    let id=assets::mint(e,owner,AssetClass::Property,Symbol::new(e,kind))?;
    p.expansions.set(p.facility_slots,id);p.facility_slots+=1;
    record_spend(e,50)?;save(e,owner,&p);Ok(id)
}

pub fn land(e:&Env,owner:&Address)->Result<u32,WorldError>{
    let mut p=active(e,owner,Some(Role::Farmer))?;
    let slot=1+p.land_nfts.len();if slot>=24||land_locked(e,&p){return Err(WorldError::Unavailable);}
    p.coin=p.coin.checked_sub(60).ok_or(WorldError::InsufficientCoin)?;
    let id=assets::mint(e,owner,AssetClass::Property,Symbol::new(e,"land"))?;
    p.land_nfts.set(slot,id);record_spend(e,60)?;save(e,owner,&p);Ok(id)
}

pub(crate) fn land_locked(e:&Env,p:&Player)->bool{p.land_nfts.get(p.land_nfts.len()).is_some_and(|id|assets::listed(e,id))}
pub(crate) fn facility_usable(e:&Env,p:&Player)->u32{
    if p.facility_slots==0{return 0;}
    p.facility_slots-u32::from(p.expansions.get(p.facility_slots-1).is_some_and(|id|assets::listed(e,id)))
}
fn species(e:&Env,k:&Symbol)->Option<Symbol>{
    for (kind,s) in [("coopExpansion","hen"),("barnExpansion","cow"),("apiaryLand","beeColony")]{
        if *k==Symbol::new(e,kind){return Some(Symbol::new(e,s));}
    }None
}
fn lamp_blocks(e:&Env,id:u32,area:&str,limit:u32)->bool{
    use stellar_tokens::non_fungible::Base;
    crate::fixtures::lamp(e,&Base::owner_of(e,id)).is_some_and(|l|l.placed&&l.area==Symbol::new(e,area)&&l.slot>=limit)
}
pub(crate) fn idle(e:&Env,p:&Player,id:u32,k:&Symbol)->Result<(),WorldError>{
    if *k==Symbol::new(e,"land"){
        let slot=p.land_nfts.len();
        if p.role!=RoleState::Selected(Role::Farmer)||slot==0||p.land_nfts.get(slot)!=Some(id)||p.extra_crops.contains_key(slot)||lamp_blocks(e,id,"plot",slot){return Err(WorldError::Unavailable);}
    }else if *k==Symbol::new(e,"Chef")||*k==Symbol::new(e,"Craftsman"){
        let chef=*k==Symbol::new(e,"Chef");
        let slot=p.facility_slots.checked_sub(1).ok_or(WorldError::Unavailable)?;
        if p.role!=RoleState::Selected(if chef{Role::Chef}else{Role::Craftsman})||slot<3||p.expansions.get(slot)!=Some(id)||p.jobs.contains_key(slot)||lamp_blocks(e,id,if chef{"kitchen"}else{"workshop"},slot){return Err(WorldError::Unavailable);}
        if chef&&p.cafe.tickets.iter().any(|(s,t)|s>=slot*2&&t.until>e.ledger().timestamp()){return Err(WorldError::Unavailable);}
    }else if let Some(s)=species(e,k){
        let t=p.ranch_tiers.get(s.clone()).ok_or(WorldError::Unavailable)?;
        let n=t.rights.len();
        if p.role!=RoleState::Selected(Role::Rancher)||n==0||t.rights.get(n-1)!=Some(id){return Err(WorldError::Unavailable);}
        let cap=crate::ranch::tier_capacity(n-1);
        if crate::ranch::usage(e,p,&s)>cap||lamp_blocks(e,id,if *k==Symbol::new(e,"coopExpansion"){"coop"}else if *k==Symbol::new(e,"barnExpansion"){"barn"}else{"apiary"},cap){return Err(WorldError::Unavailable);}
    }else{return Err(WorldError::Unavailable);}Ok(())
}
pub(crate) fn relocate(e:&Env,p:&mut Player,q:&mut Player,id:u32,k:&Symbol)->Result<(),WorldError>{
    idle(e,p,id,k)?;
    if *k==Symbol::new(e,"land"){
        let dest=1+q.land_nfts.len();if q.role!=RoleState::Selected(Role::Farmer)||dest>=24||land_locked(e,q){return Err(WorldError::Unavailable);}
        let slot=p.land_nfts.len();let soil=p.extra_soil.get(slot).unwrap_or(70);
        p.land_nfts.remove(slot);p.extra_soil.remove(slot);q.land_nfts.set(dest,id);q.extra_soil.set(dest,soil);
    }else if *k==Symbol::new(e,"Chef")||*k==Symbol::new(e,"Craftsman"){
        if p.role!=q.role||q.facility_slots>=6||facility_usable(e,q)!=q.facility_slots{return Err(WorldError::Unavailable);}
        p.facility_slots-=1;p.expansions.remove(p.facility_slots);
        q.expansions.set(q.facility_slots,id);q.facility_slots+=1;
    }else if let Some(s)=species(e,k){
        if q.role!=RoleState::Selected(Role::Rancher){return Err(WorldError::WrongRole);}
        let mut a=p.ranch_tiers.get(s.clone()).ok_or(WorldError::Unavailable)?;
        let mut b=q.ranch_tiers.get(s.clone()).unwrap_or(crate::ranch::RanchTier{rights:soroban_sdk::Vec::new(e)});
        if b.rights.len()>=3||crate::ranch::tier_locked(e,&b){return Err(WorldError::Unavailable);}
        a.rights.pop_back();b.rights.push_back(id);p.ranch_tiers.set(s.clone(),a);q.ranch_tiers.set(s,b);
    }else{return Err(WorldError::Unavailable);}Ok(())
}
