//! Explicit test commerce only. Payment goes directly from buyer to the
//! fixed treasury or listed seller, never through staking/conversion custody.
use crate::{assets::{self,AssetClass},player::{self,active,credit,save},social,staking,ranch,apiary::Colony,production::Animal,Good,Player,Role,RoleState,WorldError};
use soroban_sdk::{contracttype,contractevent,Address,Env,Symbol,Vec,token};
#[contracttype]
#[derive(Clone,Debug,Eq,PartialEq)]
pub struct ProductivePack{pub role:Role,pub price:i128,pub nfts:Vec<Good>,pub stock:Vec<Good>,pub available:bool}
#[contracttype]
#[derive(Clone,Debug,Eq,PartialEq)]
pub struct PackCapacity{pub occupied:u32,pub additional:u32,pub warehouse:u32,pub required:u32,pub shortfall:u32}
#[contracttype]
#[derive(Clone,Debug,Eq,PartialEq)]
pub struct PackReceipt{pub pack:Symbol,pub amount:i128}
#[contracttype]
#[derive(Clone)]
enum Key{CheckoutProductive(Address)}
#[contractevent]
pub struct PackPaid{#[topic]pub buyer:Address,pub pack:Symbol,pub amount:i128}
fn sym(e:&Env,n:&str)->Symbol{Symbol::new(e,n)}
pub(crate) fn pay(e:&Env,buyer:&Address,to:&Address,n:i128)->Result<(),WorldError>{
    if staking::treasury(e).is_none()||buyer==to||*to==e.current_contract_address()||n<=0{return Err(WorldError::Unavailable);}
    let c=staking::custody(e).ok_or(WorldError::Unavailable)?;
    let vault=e.current_contract_address();let t=token::TokenClient::new(e,&c.token);
    if t.allowance(buyer,&vault)!=n||t.balance(buyer)<n{return Err(WorldError::Unavailable);}
    t.transfer_from(&vault,buyer,to,&n);staking::custody(e).ok_or(WorldError::Unavailable)?;Ok(())
}
pub fn cosmetic(e:&Env,b:&Address,k:Symbol,version:u32,amount:i128)->Result<(),WorldError>{
    b.require_auth();let t=staking::treasury(e).ok_or(WorldError::Unavailable)?;
    let p=social::pack(e,&k).ok_or(WorldError::InvalidItem)?;
    if version!=1||amount!=p.price{return Err(WorldError::QuoteChanged);}
    social::mint_pack(e,b,&k)?;pay(e,b,&t,amount)?;
    PackPaid{buyer:b.clone(),pack:k,amount}.publish(e);Ok(())
}
pub fn pack(e:&Env,k:&Symbol)->Option<ProductivePack>{
    let rows:&[(&str,Role,i128,&[(&str,u32)],&[(&str,u32)])]=&[
        ("farmerBasic",Role::Farmer,15000000,&[("land",2)],&[("seed",6),("cornSeed",3),("fertilizer",2)]),
        ("farmerPlus",Role::Farmer,35000000,&[("land",3),("fence",1)],&[("seed",12),("cornSeed",6),("fertilizer",4)]),
        ("farmerPro",Role::Farmer,60000000,&[("land",5),("fence",2)],&[("seed",18),("cornSeed",9),("fertilizer",6)]),
        ("rancherBasic",Role::Rancher,15000000,&[("cow",1),("hen",1)],&[("poultryFeed",4),("cattleFeed",4),("water",8)]),
        ("rancherPlus",Role::Rancher,35000000,&[("barnExpansion",1),("coopExpansion",1),("cow",1),("hen",1)],&[("poultryFeed",8),("cattleFeed",8),("water",16)]),
        ("rancherPro",Role::Rancher,60000000,&[("barnExpansion",1),("coopExpansion",1),("apiaryLand",1),("beehive",1),("beeColony",1),("cow",1),("hen",1)],&[("poultryFeed",12),("cattleFeed",12),("water",24),("sugarSyrup",4),("animalMedicine",2)]),
        ("chefBasic",Role::Chef,15000000,&[("Chef",1),("blender",1)],&[("wheat",6),("eggs",4),("milk",4),("vegetables",4)]),
        ("chefPlus",Role::Chef,35000000,&[("Chef",2),("blender",1),("coffeeMachine",1)],&[("wheat",12),("eggs",8),("milk",8),("vegetables",8)]),
        ("chefPro",Role::Chef,60000000,&[("Chef",3),("blender",1),("coffeeMachine",1)],&[("wheat",18),("eggs",12),("milk",12),("vegetables",12)]),
        ("craftsmanBasic",Role::Craftsman,15000000,&[("Craftsman",1)],&[("wood",12),("stone",6),("ironOre",6),("cloth",4),("parts",4)]),
        ("craftsmanPlus",Role::Craftsman,35000000,&[("Craftsman",2)],&[("wood",24),("stone",12),("ironOre",12),("cloth",8),("parts",8)]),
        ("craftsmanPro",Role::Craftsman,60000000,&[("Craftsman",3)],&[("wood",36),("stone",18),("ironOre",18),("cloth",12),("parts",12)]),
    ];
    for (name,role,price,nfts,stock) in rows{
        if *k!=sym(e,name){continue;}
        let mut a=Vec::new(e);let mut b=Vec::new(e);
        for (kind,quantity) in *nfts{a.push_back(Good{item:sym(e,kind),quantity:*quantity});}
        for (kind,quantity) in *stock{b.push_back(Good{item:sym(e,kind),quantity:*quantity});}
        return Some(ProductivePack{role:role.clone(),price:*price,nfts:a,stock:b,available:staking::treasury(e).is_some()});
    }None
}
pub fn receipt(e:&Env,o:&Address)->Option<PackReceipt>{
    let k=Key::CheckoutProductive(o.clone());let v=e.storage().persistent().get(&k);
    if v.is_some(){touch(e,&k);}v
}
fn touch(e:&Env,k:&Key){let t=518400u32.min(e.storage().max_ttl());if t>1{e.storage().persistent().extend_ttl(k,t/2,t);}}
fn deliver(e:&Env,o:&Address,p:&mut Player,k:Symbol)->Result<(),WorldError>{
    if k==sym(e,"fence"){
        crate::fixtures::mint_fence(e,o,p)?;
    }else if k==sym(e,"land"){
        let slot=1+p.land_nfts.len();if slot>=24||crate::estate::land_locked(e,p){return Err(WorldError::Unavailable);}
        let id=assets::mint(e,o,AssetClass::Property,k)?;p.land_nfts.set(slot,id);
    }else if k==sym(e,"Chef")||k==sym(e,"Craftsman"){
        if p.facility_slots>=6||crate::estate::facility_usable(e,p)!=p.facility_slots{return Err(WorldError::Unavailable);}
        let id=assets::mint(e,o,AssetClass::Property,k)?;p.expansions.set(p.facility_slots,id);p.facility_slots+=1;
    }else if k==sym(e,"barnExpansion")||k==sym(e,"coopExpansion")||k==sym(e,"apiaryLand"){
        let species=if k==sym(e,"barnExpansion"){sym(e,"cow")}else if k==sym(e,"coopExpansion"){sym(e,"hen")}else{sym(e,"beeColony")};
        let mut tier=p.ranch_tiers.get(species.clone()).unwrap_or(ranch::RanchTier{rights:Vec::new(e)});
        if tier.rights.len()>=3||ranch::tier_locked(e,&tier){return Err(WorldError::Unavailable);}
        let id=assets::mint(e,o,AssetClass::Property,k)?;tier.rights.push_back(id);p.ranch_tiers.set(species,tier);
    }else if k==sym(e,"hen")||k==sym(e,"cow"){
        let slot=ranch::free_animal_slot(e,p,&k)?;
        let name=if k==sym(e,"hen"){"hen"}else{"cow"};let id=assets::mint(e,o,AssetClass::Animal,k)?;
        p.animals.set(slot,Animal::new(e,name));p.animal_nfts.set(slot,id);
    }else if k==sym(e,"beehive"){
        if p.apiary.hives.len()>=ranch::capacity(e,p,&sym(e,"beeColony")){return Err(WorldError::Unavailable);}
        let id=assets::mint(e,o,AssetClass::Hive,k)?;p.apiary.hives.set(id,0);
    }else if k==sym(e,"beeColony"){
        if p.apiary.colonies.len()>=ranch::capacity(e,p,&k){return Err(WorldError::Unavailable);}
        let id=assets::mint(e,o,AssetClass::Colony,k)?;p.apiary.colonies.set(id,Colony::new());
    }else{
        let max=crate::equipment::max_uses(e,&k).ok_or(WorldError::InvalidItem)?;
        if p.tool_nfts.contains_key(k.clone()){return Err(WorldError::Unavailable);}
        let id=assets::mint(e,o,AssetClass::Tool,k.clone())?;p.tool_nfts.set(k.clone(),id);p.tool_charges.set(k,max);
    }Ok(())
}
fn capacity_for(p:&Player,spec:&ProductivePack)->Result<PackCapacity,WorldError>{
    let occupied=p.inventory.iter().try_fold(0u32,|a,(_,n)|a.checked_add(n)).and_then(|n|n.checked_add(p.order_reserved)).and_then(|n|n.checked_add(p.barter_locked)).ok_or(WorldError::Arithmetic)?;
    let additional=spec.stock.iter().try_fold(0u32,|a,g|a.checked_add(g.quantity)).ok_or(WorldError::Arithmetic)?;
    let required=occupied.checked_add(additional).ok_or(WorldError::Arithmetic)?;
    Ok(PackCapacity{occupied,additional,warehouse:p.warehouse,required,shortfall:required.saturating_sub(p.warehouse)})
}
pub fn capacity(e:&Env,o:&Address,k:&Symbol)->Option<PackCapacity>{
    let p=player::read(e,o)?;let spec=pack(e,k)?;
    if p.property_id==0||p.role!=RoleState::Selected(spec.role.clone()){return None;}
    capacity_for(&p,&spec).ok()
}
pub fn productive(e:&Env,o:&Address,k:Symbol,version:u32,amount:i128)->Result<(),WorldError>{
    let t=staking::treasury(e).ok_or(WorldError::Unavailable)?;
    let spec=pack(e,&k).ok_or(WorldError::InvalidItem)?;
    if version!=1||amount!=spec.price{return Err(WorldError::QuoteChanged);}
    if !spec.available||receipt(e,o).is_some(){return Err(WorldError::Unavailable);}
    let mut p=active(e,o,Some(spec.role.clone()))?;
    let cap=capacity_for(&p,&spec)?;if cap.shortfall>0{return Err(WorldError::WarehouseFull);}
    // All mutations roll back on payment, eligibility or capacity error.
    for good in spec.stock{credit(&mut p,good.item,good.quantity)?;}
    for good in spec.nfts{for _ in 0..good.quantity{deliver(e,o,&mut p,good.item.clone())?;}}
    crate::fixtures::mint_lamp(e,o,&p)?;
    pay(e,o,&t,amount)?;
    let key=Key::CheckoutProductive(o.clone());e.storage().persistent().set(&key,&PackReceipt{pack:k.clone(),amount});touch(e,&key);
    save(e,o,&p);PackPaid{buyer:o.clone(),pack:k,amount}.publish(e);Ok(())
}
