//! Professional NFT recipes from Gno v01-workshop.gno and v01-farm-tools.gno.
use crate::{assets::{self,AssetClass},player::{active,consume,save},production::{self,Job},Good,Player,Role,WorldError};
use soroban_sdk::{contracttype,contractevent,Address,Env,Symbol,Vec};
#[contracttype]
#[derive(Clone,Debug,Eq,PartialEq)]
pub struct EquipmentRecipe { pub kind:Symbol,pub seconds:u64,pub max_uses:u32,pub inputs:Vec<Good> }
#[contractevent]
pub struct EquipmentCrafted { #[topic] pub owner:Address,pub id:u32,pub kind:Symbol }
#[contractevent]
pub struct EquipmentRepaired { #[topic] pub owner:Address,pub id:u32,pub uses:u32 }
fn sym(e:&Env,s:&str)->Symbol{Symbol::new(e,s)}
pub(crate) fn role(e:&Env,kind:&Symbol)->Option<Role>{
    for (names,role) in [
        (&["hoe","sickle","wateringCan","sprayer","irrigationKit"][..],Role::Farmer),
        (&["milkBucket","eggBasket","manureShovel","beeSmoker","honeyExtractor"][..],Role::Rancher),
        (&["chefKnife","cookingPot","oven","blender","coffeeMachine"][..],Role::Chef)
    ]{if names.iter().any(|n|*kind==sym(e,n)){return Some(role);}}None
}
pub(crate) fn max_uses(e:&Env,kind:&Symbol)->Option<u32>{
    role(e,kind)?;
    Some(if *kind==sym(e,"irrigationKit"){24}else if ["honeyExtractor","oven","coffeeMachine"].iter().any(|n|*kind==sym(e,n)){100}else{50})
}
pub fn recipe(e:&Env,kind:&Symbol)->Option<EquipmentRecipe>{
    let max_uses=max_uses(e,kind)?;
    let rows:&[(&str,u64,&[(&str,u32)])]=&[
        ("hoe",60,&[("plank",1),("ironIngot",1),("parts",1)]),
        ("sickle",60,&[("plank",1),("ironIngot",1),("parts",1)]),
        ("wateringCan",75,&[("ironIngot",1),("leatherStrap",1),("parts",2)]),
        ("sprayer",75,&[("ironIngot",1),("leatherStrap",1),("parts",2)]),
        ("irrigationKit",90,&[("plank",2),("ironIngot",2),("parts",2)]),
        ("manureShovel",60,&[("plank",1),("ironIngot",1),("parts",1)]),
        ("milkBucket",60,&[("ironIngot",1),("leatherStrap",1),("parts",1)]),
        ("eggBasket",60,&[("plank",1),("cloth",1),("parts",1)]),
        ("beeSmoker",75,&[("ironIngot",1),("leatherStrap",1),("parts",2)]),
        ("honeyExtractor",120,&[("plank",2),("ironIngot",3),("parts",4)]),
        ("chefKnife",60,&[("plank",1),("ironIngot",1),("parts",1)]),
        ("cookingPot",60,&[("plank",1),("ironIngot",1),("parts",1)]),
        ("blender",90,&[("plank",1),("ironIngot",2),("parts",2)]),
        ("oven",120,&[("plank",2),("ironIngot",3),("parts",4)]),
        ("coffeeMachine",120,&[("plank",2),("ironIngot",3),("parts",4)]),
    ];
    for (name,seconds,inputs) in rows{
        if *kind!=sym(e,name){continue;}
        let mut goods=Vec::new(e);
        for (item,qty) in *inputs{goods.push_back(Good{item:sym(e,item),quantity:*qty});}
        return Some(EquipmentRecipe{kind:kind.clone(),seconds:*seconds,max_uses,inputs:goods});
    }None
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
    save(e,owner,&p);EquipmentRepaired{owner:owner.clone(),id,uses}.publish(e);Ok(uses)
}
