//! NPC commodity fallback from Gno profession.gno + V016 economy module.
//! Cafe revenue, trade scoring and deferred rewards remain separate gates.
use crate::{player::{active,consume,credit,save,record_issue,record_spend,credit_coin}, Player, Role, RoleState, WorldError};
use soroban_sdk::{contractevent, Address, Env, Symbol};

#[contractevent]
pub struct NpcTrade { #[topic] pub owner: Address, pub item: Symbol, pub quantity: u32, pub total: u32, pub buy: bool }

pub fn quote(e: &Env, item: &Symbol) -> (u32,u32) {
    let rows: &[(&str,u32,u32)] = &[
        ("seed",4,0), ("cornSeed",10,0), ("vegetableSeed",4,0),
        ("wheat",7,6), ("corn",8,7), ("vegetables",7,6),
        ("eggs",15,13), ("milk",18,16), ("fertilizer",5,3),
        ("bread",0,30), ("breakfast",0,52), ("soup",0,40),
        ("wood",0,1), ("parts",0,10), ("furniture",0,22),
        ("stone",3,0), ("ironOre",5,0), ("leather",6,0),
        ("sugarSyrup",3,0), ("animalMedicine",4,0), ("pesticide",3,0), ("cropMedicine",4,0),
        ("tomatoSeed",6,0), ("tomato",7,5),
        ("cabbageSeed",5,0), ("cabbage",10,8),
        ("carrotSeed",5,0), ("carrot",7,5),
        ("lettuceSeed",4,0), ("lettuce",7,5),
        ("bellPepperSeed",6,0), ("bellPepper",9,7),
        ("pumpkinSeed",8,0), ("pumpkin",13,11),
        ("herbalSeed",5,0), ("herbal",0,0),
        ("coffeeSeed",8,0), ("coffee",0,0),
        ("grassSeed",4,0), ("grass",0,0),
        ("flowerSeed",5,0), ("flower",0,0),
        ("fiberSeed",6,0), ("fiber",0,0),
    ];
    for (name,buy,sell) in rows { if *item==Symbol::new(e,name) { return (*buy,*sell); } }
    (0,0)
}
pub(crate) fn reset(p:&mut Player,now:u64){
    let day=now/86_400;
    if p.npc_day!=day { p.npc_day=day;p.npc_bought=0;p.npc_sold=0;p.npc_earned=0;p.fertilizer_bought=0; }
}
pub fn buy_seed(e:&Env,owner:&Address,n:u32)->Result<Player,WorldError>{
    buy_for(e,owner,Symbol::new(e,"seed"),n,4,Some(Role::Farmer))
}
pub fn buy(e:&Env,owner:&Address,item:Symbol,n:u32,expected:u32)->Result<Player,WorldError>{
    buy_for(e,owner,item,n,expected,None)
}
fn buy_for(e:&Env,owner:&Address,item:Symbol,n:u32,expected:u32,role:Option<Role>)->Result<Player,WorldError>{
    let mut p=active(e,owner,role)?;
    let (price,_)=quote(e,&item);
    if price==0{return Err(WorldError::InvalidItem);}
    if price!=expected{return Err(WorldError::QuoteChanged);}
    if n==0||n>12{return Err(WorldError::InvalidQuantity);}
    reset(&mut p,e.ledger().timestamp());
    let separate=p.role==RoleState::Selected(Role::Farmer)&&item==Symbol::new(e,"fertilizer");
    if separate {p.fertilizer_bought=p.fertilizer_bought.checked_add(n).filter(|v|*v<=4).ok_or(WorldError::DailyLimit)?;}
    else {p.npc_bought=p.npc_bought.checked_add(n).filter(|v|*v<=12).ok_or(WorldError::DailyLimit)?;}
    let total=price.checked_mul(n).ok_or(WorldError::Arithmetic)?;
    p.coin=p.coin.checked_sub(total).ok_or(WorldError::InsufficientCoin)?;
    credit(&mut p,item.clone(),n)?;
    record_spend(e,total)?;crate::ranking::cash(e,&mut p,-i64::from(total))?;save(e,owner,&p);
    NpcTrade{owner:owner.clone(),item,quantity:n,total,buy:true}.publish(e);Ok(p)
}
pub fn sell(e:&Env,owner:&Address,item:Symbol,n:u32,expected:u32)->Result<Player,WorldError>{
    let mut p=active(e,owner,None)?;
    sell_stock(e,owner,&mut p,item,n,expected)?;save(e,owner,&p);Ok(p)
}
pub(crate) fn sell_stock(e:&Env,owner:&Address,p:&mut Player,item:Symbol,n:u32,expected:u32)->Result<(),WorldError>{
    let (_,price)=quote(e,&item);
    if price==0{return Err(WorldError::InvalidItem);}
    if price!=expected{return Err(WorldError::QuoteChanged);}
    if n==0||n>28{return Err(WorldError::InvalidQuantity);}
    reset(p,e.ledger().timestamp());
    let cap=if p.role==RoleState::Selected(Role::Farmer){28}else{12};
    p.npc_sold=p.npc_sold.checked_add(n).filter(|v|*v<=cap).ok_or(WorldError::DailyLimit)?;
    let total=price.checked_mul(n).ok_or(WorldError::Arithmetic)?;
    p.npc_earned=p.npc_earned.checked_add(total).filter(|v|*v<=240).ok_or(WorldError::DailyLimit)?;
    consume(p,item.clone(),n)?;
    credit_coin(p,total)?;
    record_issue(e,total)?;crate::ranking::cash(e,p,i64::from(total))?;
    NpcTrade{owner:owner.clone(),item,quantity:n,total,buy:false}.publish(e);Ok(())
}
