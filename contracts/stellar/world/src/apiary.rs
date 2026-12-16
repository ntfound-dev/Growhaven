//! Bee colonies and hives are distinct NFTs. Assigned colonies cannot move.
//! Transfer and resale are intentionally closed until apiary relocation is ported.
use crate::{assets::{self,AssetClass},player::{active,save,consume,credit,record_spend},production,ranch,Player,Role,WorldError};
use soroban_sdk::{contracttype,contractevent,Address,Env,Map,Symbol};
#[contracttype]
#[derive(Clone,Debug,Eq,PartialEq)]
pub struct Colony{
    pub hive:u32,pub ready:u64,pub wax_ready:bool,pub watered_until:u64,pub last_update:u64,
    pub last_split:u64,pub last_smoke:u64,pub last_treatment:u64,pub last_supplement:u64,pub last_queen:u64,
    pub health:u32,pub population:u32,pub hunger:u32,pub thirst:u32,pub cleanliness:u32,pub strength:u32,pub quality:u32,pub sick:bool,
}
#[contracttype]
#[derive(Clone,Debug,Eq,PartialEq)]
pub struct Apiary{pub water:u32,pub hives:Map<u32,u32>,pub colonies:Map<u32,Colony>}
impl Apiary{pub(crate) fn new(e:&Env)->Self{Self{water:0,hives:Map::new(e),colonies:Map::new(e)}}}
#[contracttype]
#[derive(Clone,Debug,Eq,PartialEq)]
pub enum BeeAction{Feed,Honey,Wax,Water,Supplement,Clean,Smoke,Treat,Queen}
#[contractevent]
pub struct BeeCollected{#[topic]pub owner:Address,pub colony:u32,pub item:Symbol,pub quantity:u32}
fn sym(e:&Env,n:&str)->Symbol{Symbol::new(e,n)}
fn pay(e:&Env,p:&mut Player,n:u32)->Result<(),WorldError>{p.coin=p.coin.checked_sub(n).ok_or(WorldError::InsufficientCoin)?;record_spend(e,n)}
fn take(e:&Env,p:&mut Player,n:&str,qty:u32)->Result<(),WorldError>{consume(p,sym(e,n),qty)}
fn give(e:&Env,p:&mut Player,n:&str,qty:u32)->Result<(),WorldError>{credit(p,sym(e,n),qty)}
fn cap(e:&Env,p:&Player)->u32{ranch::capacity(e,p,&sym(e,"beeColony"))}
impl Colony{
    pub(crate) fn new()->Self{Self{hive:0,ready:0,wax_ready:false,watered_until:0,last_update:0,last_split:0,last_smoke:0,last_treatment:0,last_supplement:0,last_queen:0,health:100,population:1000,hunger:20,thirst:20,cleanliness:100,strength:100,quality:100,sick:false}}

}
pub fn buy_hive(e:&Env,o:&Address)->Result<u32,WorldError>{
    let mut p=active(e,o,Some(Role::Rancher))?;
    if p.apiary.hives.len()>=cap(e,&p){return Err(WorldError::Unavailable);}
    pay(e,&mut p,20)?;let id=assets::mint(e,o,AssetClass::Hive,sym(e,"beehive"))?;
    p.apiary.hives.set(id,0);save(e,o,&p);Ok(id)
}
pub fn buy_colony(e:&Env,o:&Address)->Result<u32,WorldError>{
    let mut p=active(e,o,Some(Role::Rancher))?;
    if p.apiary.colonies.len()>=cap(e,&p){return Err(WorldError::Unavailable);}
    pay(e,&mut p,18)?;let id=assets::mint(e,o,AssetClass::Colony,sym(e,"beeColony"))?;
    p.apiary.colonies.set(id,Colony::new());save(e,o,&p);Ok(id)
}
fn owned(e:&Env,p:&Player,o:&Address,id:u32)->Result<Colony,WorldError>{
    assets::require_owner(e,id,o,AssetClass::Colony)?;
    if assets::listed(e,id){return Err(WorldError::Unavailable);}
    p.apiary.colonies.get(id).ok_or(WorldError::Unavailable)
}
pub fn assign(e:&Env,o:&Address,id:u32,hive:u32)->Result<(),WorldError>{
    let mut p=active(e,o,Some(Role::Rancher))?;let mut c=owned(e,&p,o,id)?;
    assets::require_owner(e,hive,o,AssetClass::Hive)?;if assets::listed(e,hive){return Err(WorldError::Unavailable);}
    if p.apiary.hives.get(hive)!=Some(0)||c.hive!=0||c.ready!=0||c.wax_ready{return Err(WorldError::Unavailable);}
    c.hive=hive;c.last_update=e.ledger().timestamp();p.apiary.hives.set(hive,id);p.apiary.colonies.set(id,c);save(e,o,&p);Ok(())
}
pub fn unassign(e:&Env,o:&Address,id:u32)->Result<(),WorldError>{
    let mut p=active(e,o,Some(Role::Rancher))?;let mut c=owned(e,&p,o,id)?;
    if c.hive==0||p.apiary.hives.get(c.hive)!=Some(id)||c.ready!=0||c.wax_ready{return Err(WorldError::Unavailable);}
    c=crate::rules::client(e).bee_project(&c);p.apiary.hives.set(c.hive,0);c.hive=0;p.apiary.colonies.set(id,c);save(e,o,&p);Ok(())
}
pub fn water(e:&Env,o:&Address,n:u32)->Result<(),WorldError>{
    let mut p=active(e,o,Some(Role::Rancher))?;
    if n==0||n>12u32.saturating_sub(p.apiary.water){return Err(WorldError::InvalidQuantity);}
    take(e,&mut p,"water",n)?;p.apiary.water+=n;save(e,o,&p);Ok(())
}
pub fn act(e:&Env,o:&Address,id:u32,action:BeeAction)->Result<(),WorldError>{
    let mut p=active(e,o,Some(Role::Rancher))?;let c=owned(e,&p,o,id)?;
    if c.hive==0||p.apiary.hives.get(c.hive)!=Some(id){return Err(WorldError::Unavailable);}
    let smoker=action==BeeAction::Smoke&&production::use_tool(e,&mut p,"beeSmoker");
    let plan=crate::rules::client(e).bee_step(&c,&action,&smoker);
    match action{
        BeeAction::Feed=>take(e,&mut p,"flower",1)?,
        BeeAction::Honey|BeeAction::Wax=>{
            let n=plan.output;if !(1..=2).contains(&n)||action==BeeAction::Wax&&n!=1{return Err(WorldError::Unavailable);}
            let item=if action==BeeAction::Honey{"honey"}else{"beeswax"};give(e,&mut p,item,n)?;
            if action==BeeAction::Honey{
                crate::daily::produced(e,&mut p);
                if production::use_tool(e,&mut p,"honeyExtractor"){p.energy=(p.energy+3).min(100);}
                p.energy=(p.energy+assets::grade(e,id)).min(100);
            }
            BeeCollected{owner:o.clone(),colony:id,item:sym(e,item),quantity:n}.publish(e);
        }
        BeeAction::Supplement=>take(e,&mut p,"sugarSyrup",1)?,
        BeeAction::Smoke=>take(e,&mut p,"wood",1)?,
        BeeAction::Treat=>take(e,&mut p,"animalMedicine",1)?,
        BeeAction::Queen=>{take(e,&mut p,"sugarSyrup",2)?;take(e,&mut p,"flower",1)?;pay(e,&mut p,8)?;}
        BeeAction::Clean|BeeAction::Water=>{}
    }
    if plan.water{if !matches!(action,BeeAction::Feed|BeeAction::Water){return Err(WorldError::Unavailable);}p.apiary.water=p.apiary.water.checked_sub(1).ok_or(WorldError::InsufficientStock)?;}
    production::work(&mut p);p.apiary.colonies.set(id,plan.colony);save(e,o,&p);Ok(())
}

pub fn split(e:&Env,o:&Address,id:u32,hive:u32)->Result<u32,WorldError>{
    let mut p=active(e,o,Some(Role::Rancher))?;let mut c=owned(e,&p,o,id)?;
    assets::require_owner(e,hive,o,AssetClass::Hive)?;
    let t=e.ledger().timestamp();c=crate::rules::client(e).bee_project(&c);
    if p.apiary.hives.get(c.hive)!=Some(id)||p.apiary.hives.get(hive)!=Some(0)||!crate::rules::client(e).split_ready(&c)||p.apiary.colonies.len()>=cap(e,&p){return Err(WorldError::Unavailable);}
    take(e,&mut p,"sugarSyrup",2)?;pay(e,&mut p,10)?;
    let child=assets::mint(e,o,AssetClass::Colony,sym(e,"beeColony"))?;
    let population=c.population/2;c.population-=population;c.last_split=t;c.strength=c.strength.saturating_sub(15);
    let mut offspring=Colony::new();offspring.hive=hive;offspring.last_update=t;offspring.last_split=t;offspring.health=c.health;offspring.population=population;offspring.strength=70;offspring.quality=80;
    p.apiary.colonies.set(id,c);p.apiary.colonies.set(child,offspring);p.apiary.hives.set(hive,child);
    production::work(&mut p);save(e,o,&p);Ok(child)
}
