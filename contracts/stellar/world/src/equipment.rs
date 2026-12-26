//! Professional NFT recipes from Gno v01-workshop.gno and v01-farm-tools.gno.
use crate::{assets::{self,AssetClass},player::{self,active,consume,save,credit,credit_coin},production::{self,Job},Good,Player,Role,WorldError};
use soroban_sdk::{contracttype,contractevent,Address,Env,Symbol,Vec};
#[contracttype]
#[derive(Clone,Debug,Eq,PartialEq)]
pub struct EquipmentRecipe { pub kind:Symbol,pub seconds:u64,pub max_uses:u32,pub inputs:Vec<Good> }
#[contractevent]
pub struct EquipmentCrafted { #[topic] pub owner:Address,pub id:u32,pub kind:Symbol }
#[contractevent]
pub struct EquipmentRepaired { #[topic] pub owner:Address,pub id:u32,pub uses:u32 }
fn sym(e:&Env,s:&str)->Symbol{Symbol::new(e,s)}
pub(crate) fn role(e:&Env,kind:&Symbol)->Option<Role>{crate::rules::client(e).tool_role(kind)}
pub(crate) fn max_uses(e:&Env,kind:&Symbol)->Option<u32>{crate::rules::client(e).tool_uses(kind)}
pub fn recipe(e:&Env,kind:&Symbol)->Option<EquipmentRecipe>{crate::rules::client(e).equipment(kind)}
#[contracttype]
#[derive(Clone)]
enum EquipKey{ToolEquipped(u32),WoodReady(Address)}
fn touch_eq(e:&Env,k:&EquipKey){let t=518400u32.min(e.storage().max_ttl());if t>1{e.storage().persistent().extend_ttl(k,t/2,t);}}
pub(crate) fn equipped_id(e:&Env,id:u32)->bool{
    let k=EquipKey::ToolEquipped(id);
    match e.storage().persistent().get::<_,bool>(&k){Some(v)=>{touch_eq(e,&k);v},None=>true}
}
pub(crate) fn equipped(e:&Env,owner:&Address,kind:&Symbol)->bool{
    crate::player::read(e,owner).and_then(|p|p.tool_nfts.get(kind.clone())).is_some_and(|id|equipped_id(e,id))
}
pub(crate) fn set_equipped_id(e:&Env,id:u32,on:bool)->Result<(),WorldError>{
    let k=EquipKey::ToolEquipped(id);e.storage().persistent().set(&k,&on);touch_eq(e,&k);Ok(())
}
pub(crate) fn set_equipped(e:&Env,owner:&Address,kind:&Symbol,on:bool)->Result<(),WorldError>{
    let id=crate::player::read(e,owner).and_then(|p|p.tool_nfts.get(kind.clone())).ok_or(WorldError::Unavailable)?;
    set_equipped_id(e,id,on)
}
pub fn flags(e:&Env,owner:&Address)->soroban_sdk::Map<Symbol,bool>{
    let mut out=soroban_sdk::Map::new(e);
    if let Some(p)=crate::player::read(e,owner){
        for (kind,id) in p.tool_nfts.iter(){out.set(kind,equipped_id(e,id));}
    }
    out
}
pub fn set_equip(e:&Env,owner:&Address,id:u32,on:bool)->Result<(),WorldError>{
    let p=active(e,owner,None)?;
    assets::require_owner(e,id,owner,AssetClass::Tool)?;
    let a=assets::info(e,id).ok_or(WorldError::Unavailable)?;
    if p.tool_nfts.get(a.kind.clone())!=Some(id)||assets::listed(e,id){return Err(WorldError::Unavailable);}
    if equipped_id(e,id)==on{return Err(WorldError::Unavailable);}
    if on{
        let role=role(e,&a.kind).ok_or(WorldError::InvalidItem)?;
        if p.role!=crate::RoleState::Selected(role)||p.tool_charges.get(a.kind).unwrap_or(0)==0{return Err(WorldError::Unavailable);}
    }
    set_equipped_id(e,id,on)?;save(e,owner,&p);Ok(())
}
pub(crate) fn wood_ready(e:&Env,owner:&Address)->u64{
    let k=EquipKey::WoodReady(owner.clone());
    let v=e.storage().persistent().get(&k);if v.is_some(){touch_eq(e,&k);}v.unwrap_or(0)
}
pub(crate) fn set_wood_ready(e:&Env,owner:&Address,at:u64){
    let k=EquipKey::WoodReady(owner.clone());e.storage().persistent().set(&k,&at);touch_eq(e,&k);
}

pub fn start(e:&Env,owner:&Address,slot:u32,kind:Symbol)->Result<Player,WorldError>{
    let mut p=active(e,owner,Some(Role::Craftsman))?;
    let r=recipe(e,&kind).ok_or(WorldError::InvalidItem)?;
    if slot>=crate::estate::facility_usable(e,&p)||p.jobs.contains_key(slot)||p.tool_nfts.contains_key(kind.clone())||p.jobs.iter().any(|(_,job)|job.item==kind){return Err(WorldError::Unavailable);}
    for good in r.inputs.iter(){consume(&mut p,good.item,good.quantity)?;}
    let ready=e.ledger().timestamp().checked_add(assets::reduce(e,p.expansions.get(slot),production::duration(&p,r.seconds))).ok_or(WorldError::Arithmetic)?;
    p.jobs.set(slot,Job{item:kind,ready});production::work(&mut p);save(e,owner,&p);Ok(p)
}
pub fn finish(e:&Env,owner:&Address,slot:u32)->Result<u32,WorldError>{
    let mut p=active(e,owner,Some(Role::Craftsman))?;
    let j=p.jobs.get(slot).ok_or(WorldError::Unavailable)?;
    let r=recipe(e,&j.item).ok_or(WorldError::InvalidItem)?;
    if e.ledger().timestamp()<j.ready{return Err(WorldError::NotReady);}
    if p.tool_nfts.contains_key(j.item.clone()){return Err(WorldError::Unavailable);}
    let id=assets::mint(e,owner,AssetClass::Tool,j.item.clone())?;
    p.tool_nfts.set(j.item.clone(),id);p.tool_charges.set(j.item.clone(),r.max_uses);
    set_equipped_id(e,id,true)?;
    p.jobs.remove(slot);crate::daily::produced(e,&mut p);production::work(&mut p);save(e,owner,&p);
    EquipmentCrafted{owner:owner.clone(),id,kind:j.item}.publish(e);Ok(id)
}
pub fn repair(e:&Env,owner:&Address,id:u32)->Result<u32,WorldError>{
    let mut p=active(e,owner,None)?;
    assets::require_owner(e,id,owner,AssetClass::Tool)?;
    let a=assets::info(e,id).ok_or(WorldError::Unavailable)?;
    if assets::listed(e,id)||p.tool_nfts.get(a.kind.clone())!=Some(id){return Err(WorldError::Unavailable);}
    let max=max_uses(e,&a.kind).ok_or(WorldError::InvalidItem)?;
    let current=p.tool_charges.get(a.kind.clone()).ok_or(WorldError::Unavailable)?;
    if current>=max{return Err(WorldError::Unavailable);}
    consume(&mut p,sym(e,"parts"),1)?;
    let uses=current.saturating_add(10).min(max);p.tool_charges.set(a.kind,uses);
    bump_nonce(e,id)?;
    save(e,owner,&p);EquipmentRepaired{owner:owner.clone(),id,uses}.publish(e);Ok(uses)
}

#[contracttype]
#[derive(Clone,Debug,Eq,PartialEq)]
pub struct Workshop{pub repair_price:u32,pub installed:soroban_sdk::Map<Symbol,bool>,pub hen_water:u32,pub cow_water:u32,pub dining_until:u64,pub kitchen_water_at:u64}
impl Workshop{pub(crate) fn new(e:&Env)->Self{Self{repair_price:0,installed:soroban_sdk::Map::new(e),hen_water:0,cow_water:0,dining_until:0,kitchen_water_at:0}}}
#[contracttype]
#[derive(Clone,Debug,Eq,PartialEq)]
pub struct RepairQuote{pub maker:Address,pub id:u32,pub price:u32,pub nonce:u32,pub uses:u32,pub max:u32}
#[contracttype]
#[derive(Clone)]
enum Key{RepairSequence(u32)}
fn nonce(e:&Env,id:u32)->u32{
    let k=Key::RepairSequence(id);let v=e.storage().persistent().get(&k);
    if v.is_some(){let t=518400u32.min(e.storage().max_ttl());if t>1{e.storage().persistent().extend_ttl(&k,t/2,t);}}
    v.unwrap_or(0)
}
pub(crate) fn bump_nonce(e:&Env,id:u32)->Result<(),WorldError>{
    let n=nonce(e,id).checked_add(1).filter(|v|*v<=player::MAX_BALANCE).ok_or(WorldError::Arithmetic)?;
    let k=Key::RepairSequence(id);e.storage().persistent().set(&k,&n);let t=518400u32.min(e.storage().max_ttl());if t>1{e.storage().persistent().extend_ttl(&k,t/2,t);}Ok(())
}
pub fn set_price(e:&Env,o:&Address,price:u32)->Result<(),WorldError>{
    let mut p=active(e,o,Some(Role::Craftsman))?;if price>100{return Err(WorldError::InvalidQuantity);}
    p.workshop.repair_price=price;save(e,o,&p);Ok(())
}
pub fn quote(e:&Env,maker:&Address,id:u32)->Option<RepairQuote>{
    let a=assets::info(e,id)?;if a.class!=AssetClass::Tool||assets::listed(e,id){return None;}
    let owner=stellar_tokens::non_fungible::Base::owner_of(e,id);if owner==*maker{return None;}
    let p=player::read(e,&owner)?;let s=player::read(e,maker)?;
    if s.role!=crate::RoleState::Selected(Role::Craftsman)||s.property_id==0||s.workshop.repair_price==0||s.inventory.get(sym(e,"parts")).unwrap_or(0)==0||p.tool_nfts.get(a.kind.clone())!=Some(id){return None;}
    let uses=p.tool_charges.get(a.kind.clone())?;let max=max_uses(e,&a.kind)?;let n=nonce(e,id);
    if uses>=max||n>=player::MAX_BALANCE{return None;}
    Some(RepairQuote{maker:maker.clone(),id,price:s.workshop.repair_price,nonce:n,uses,max})
}
pub fn buy_repair(e:&Env,o:&Address,maker:&Address,id:u32,price:u32,n:u32,uses:u32)->Result<u32,WorldError>{
    let mut p=active(e,o,None)?;assets::require_owner(e,id,o,AssetClass::Tool)?;
    let q=quote(e,maker,id).ok_or(WorldError::Unavailable)?;
    if q.price!=price||q.nonce!=n||q.uses!=uses{return Err(WorldError::QuoteChanged);}
    let mut s=player::read(e,maker).ok_or(WorldError::MissingCharacter)?;
    assets::require_owner(e,s.property_nft,maker,AssetClass::Property)?;
    p.coin=p.coin.checked_sub(price).ok_or(WorldError::InsufficientCoin)?;
    credit_coin(&mut s,price)?;consume(&mut s,sym(e,"parts"),1)?;
    let a=assets::info(e,id).ok_or(WorldError::Unavailable)?;let restored=uses.saturating_add(10).min(q.max);
    p.tool_charges.set(a.kind,restored);bump_nonce(e,id)?;
    crate::ranking::cash(e,&mut p,-i64::from(price))?;crate::ranking::cash(e,&mut s,i64::from(price))?;
    crate::ranking::community(e,&mut p,&mut s);
    save(e,o,&p);save(e,maker,&s);EquipmentRepaired{owner:o.clone(),id,uses:restored}.publish(e);Ok(restored)
}
pub(crate) fn installed(e:&Env,p:&Player,k:&str)->bool{p.workshop.installed.get(sym(e,k)).unwrap_or(false)}
pub fn install(e:&Env,o:&Address,item:Symbol,on:bool)->Result<(),WorldError>{
    let k=if item==sym(e,"henTrough"){"henTrough"}else if item==sym(e,"cowTrough"){"cowTrough"}else if item==sym(e,"cafeTable"){"cafeTable"}else{return Err(WorldError::InvalidItem);};
    let table=k=="cafeTable";let mut p=active(e,o,Some(if table{Role::Chef}else{Role::Rancher}))?;
    if installed(e,&p,k)==on{return Err(WorldError::Unavailable);}
    if on{consume(&mut p,item.clone(),1)?;}
    else{
        if table{let cap=crate::estate::facility_usable(e,&p)*2;if p.cafe.tickets.iter().any(|(s,t)|s>=cap&&t.until>e.ledger().timestamp()){return Err(WorldError::Unavailable);}}
        else if (if k=="henTrough"{p.workshop.hen_water}else{p.workshop.cow_water})>12{return Err(WorldError::Unavailable);}
        credit(&mut p,item.clone(),1)?;
    }
    p.workshop.installed.set(item,on);save(e,o,&p);Ok(())
}
pub fn refill(e:&Env,o:&Address,k:Symbol,n:u32)->Result<(),WorldError>{
    let mut p=active(e,o,Some(Role::Rancher))?;
    let hen=k==sym(e,"hen");if !hen&&k!=sym(e,"cow"){return Err(WorldError::InvalidItem);}
    let max=12+6*u32::from(installed(e,&p,if hen{"henTrough"}else{"cowTrough"}));
    let current=if hen{p.workshop.hen_water}else{p.workshop.cow_water};
    if n==0||n>max.saturating_sub(current){return Err(WorldError::InvalidQuantity);}
    consume(&mut p,sym(e,"water"),n)?;
    if hen{p.workshop.hen_water+=n;}else{p.workshop.cow_water+=n;}
    save(e,o,&p);Ok(())
}
