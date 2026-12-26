//! Starter production port. Time comes exclusively from ledger timestamps.
//! Source: Gno farm.gno, v01-farmer.gno, production.gno, v01-kitchen.gno,
//! v01-workshop.gno, v01-ranch-care.gno, needs.gno and modules/economy/npc.gno.
use crate::{assets,player::{active, consume, credit, save}, Good, Player, Role, RoleState, WorldError};
use soroban_sdk::{contracttype, contractevent, Address, Env, Symbol, Vec};

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub enum CropAction { Plant, Water, Fertilize, Harvest, Spray, Treat, HarvestStraw }
#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub enum AnimalAction { Water, Feed, Collect, Manure, Clean, Treat }
#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub enum Recovery { Rest, Sleep, Drink, EmergencyMeal, Bread, Egg, Milk }
#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub enum CropState { Empty, Active(Crop) }
#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Crop { pub item: Symbol, pub started: u64, pub ready: u64, pub watered: bool, pub fertilized: bool, pub sprayed:bool,pub treated:bool,pub irrigated:bool }
#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Job { pub item: Symbol, pub ready: u64 }
#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Recipe { pub role: Role, pub seconds: u64, pub tool: Symbol, pub inputs: Vec<Good> }
#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Animal {
    pub male:bool,pub mature_at:u64,pub growth_feeds:u32,pub last_breed:u64,
    pub kind: Symbol, pub ready: u64, pub manure_ready: u64, pub manure_amount: u32,
    pub fed_until: u64, pub watered_until: u64, pub last_update: u64,
    pub health: u32, pub hunger: u32, pub thirst: u32, pub cleanliness: u32,
    pub happiness: u32, pub quality: u32, pub sick: bool,
}
#[contractevent]
pub struct ProductionCollected { #[topic] pub owner: Address, pub item: Symbol, pub quantity: u32 }
fn sym(e: &Env, name: &str) -> Symbol { Symbol::new(e, name) }
fn take(e: &Env, p: &mut Player, item: &str, n: u32) -> Result<(), WorldError> { consume(p, sym(e,item), n) }
fn give(e: &Env, p: &mut Player, item: &str, n: u32) -> Result<(), WorldError> { credit(p, sym(e,item), n) }
pub(crate) fn work(p: &mut Player) {
    p.energy = p.energy.saturating_sub(3); p.satiety = p.satiety.saturating_sub(1);
    p.hydration = p.hydration.saturating_sub(2); p.happiness = p.happiness.saturating_sub(1);
}
pub(crate) fn duration(p: &Player, base: u64) -> u64 {
    base + if p.energy < 20 || p.satiety < 20 || p.hydration < 20 { 10 } else { 0 }
}
pub(crate) fn use_tool(e: &Env, p: &mut Player, name: &str) -> bool { use_symbol_tool(e,p, sym(e,name)) }
fn use_symbol_tool(e:&Env,p: &mut Player, key: Symbol) -> bool {
    let Some(id)=p.tool_nfts.get(key.clone())else{return false;};
    if assets::listed(e,id){return false;}
    if let Some(role)=crate::equipment::role(e,&key){if p.role!=RoleState::Selected(role){return false;}}
    let Some(owner)=assets::owner_address(e,id) else {return false;};
    if !crate::equipment::equipped(e,&owner,&key){return false;}
    let n = p.tool_charges.get(key.clone()).unwrap_or(0);
    if n == 0 { false } else {
        p.tool_charges.set(key.clone(),n-1);
        if n==1 { let _=crate::equipment::set_equipped(e,&owner,&key,false); }
        true
    }
}
fn deadline(now: u64, seconds: u64) -> Result<u64, WorldError> { now.checked_add(seconds).ok_or(WorldError::Arithmetic) }
fn crop_terms(e:&Env,item:&Symbol)->Result<(Symbol,u64,u32),WorldError>{crate::rules::client(e).crop(item).ok_or(WorldError::InvalidItem)}

pub fn refill(e: &Env, owner: &Address) -> Result<Player,WorldError> {
    let mut p=active(e,owner,Some(Role::Farmer))?; p.water=6; save(e,owner,&p); Ok(p)
}
pub fn crop_action(e: &Env, owner: &Address, action: CropAction, item: Symbol) -> Result<Player,WorldError> {
    field_action(e,owner,0,action,item)
}
fn apply_field(e:&Env,owner:&Address,p:&mut Player,slot:u32,action:CropAction,item:Symbol)->Result<(),WorldError>{
    if slot>0{let id=p.land_nfts.get(slot).ok_or(WorldError::Unavailable)?;assets::require_owner(e,id,owner,assets::AssetClass::Property)?;if assets::listed(e,id){return Err(WorldError::Unavailable);}}
    let mut crop=if slot==0{p.crop.clone()}else{p.extra_crops.get(slot).unwrap_or(CropState::Empty)};
    let mut soil=if slot==0{p.soil}else{p.extra_soil.get(slot).unwrap_or(70)};
    let now=e.ledger().timestamp();
    let (seed,seconds,yield_base)=crop_terms(e,&item)?;
    if action == CropAction::Plant {
        if crop != CropState::Empty { return Err(WorldError::Unavailable); }
        consume(p,seed,1)?;
        let mut time=duration(p,seconds);
        if use_tool(e,p,"hoe") { time-=5; }
        time=assets::reduce(e,p.land_nfts.get(slot),time);
        crop=CropState::Active(Crop{item,started:now,ready:deadline(now,time)?,watered:false,fertilized:false,sprayed:false,treated:false,irrigated:false});
    } else {
        let CropState::Active(mut c)=crop.clone() else { return Err(WorldError::Unavailable); };
        if c.item!=item { return Err(WorldError::InvalidItem); }
        match action {
            CropAction::Water => {
                if c.watered||c.ready<=now||p.water==0 { return Err(WorldError::Unavailable); }
                p.water-=1; c.watered=true;
                let mut reduction=if use_tool(e,p,"wateringCan"){17}else{15};
                if use_tool(e,p,"irrigationKit"){reduction+=5;c.irrigated=true;}
                c.ready=c.ready.saturating_sub(reduction).max(now);
                crop=CropState::Active(c);
            }
            CropAction::Fertilize => {
                if c.fertilized||c.ready<=now { return Err(WorldError::Unavailable); }
                take(e,p,"fertilizer",1)?; c.fertilized=true; crop=CropState::Active(c);
            }
            CropAction::Spray|CropAction::Treat=>{
                if action==CropAction::Spray{if c.sprayed{return Err(WorldError::Unavailable);}take(e,p,"pesticide",1)?;c.sprayed=true;}
                else{if c.treated{return Err(WorldError::Unavailable);}take(e,p,"cropMedicine",1)?;c.treated=true;}
                use_tool(e,p,"sprayer");crop=CropState::Active(c);
            }
            CropAction::Harvest|CropAction::HarvestStraw => {
                if action==CropAction::HarvestStraw&&item!=sym(e,"wheat"){return Err(WorldError::InvalidItem);}
                if now<c.ready { return Err(WorldError::NotReady); }
                let mut n=yield_base+u32::from(c.fertilized);
                let care=crate::rules::client(e).field_env(&c,&soil,&p.fences.iter().any(|(_,s)|s>0));
                if (now.saturating_sub(c.started)>=120&&care.moisture<25)||care.pests||care.disease||(soil<35&&!c.fertilized){n=n.saturating_sub(1).max(1);}
                credit(p,item.clone(),n)?;
                if action==CropAction::HarvestStraw{give(e,p,"straw",1)?;}
                soil=soil.saturating_sub(3).saturating_add(if c.fertilized{12}else{0}).clamp(20,100);
                crop=CropState::Empty;
                if use_tool(e,p,"sickle"){p.energy=(p.energy+1).min(100);}
                crate::daily::produced(e,p);
                ProductionCollected{owner:owner.clone(),item,quantity:n}.publish(e);
            }
            CropAction::Plant => return Err(WorldError::Unavailable),
        }
    }
    if slot==0{p.crop=crop;p.soil=soil;}else{if crop==CropState::Empty{p.extra_crops.remove(slot);}else{p.extra_crops.set(slot,crop);}p.extra_soil.set(slot,soil);}
    work(p);Ok(())
}
pub fn field_action(e:&Env,owner:&Address,slot:u32,action:CropAction,item:Symbol)->Result<Player,WorldError>{
    let mut p=active(e,owner,Some(Role::Farmer))?;
    apply_field(e,owner,&mut p,slot,action,item)?;save(e,owner,&p);Ok(p)
}
pub fn recipe(e:&Env,item:&Symbol)->Option<Recipe>{crate::rules::client(e).recipe(item)}

fn apply_start_job(e:&Env,p:&mut Player,slot:u32,item:Symbol)->Result<(),WorldError>{
    let r=recipe(e,&item).ok_or(WorldError::InvalidItem)?;
    if p.role!=RoleState::Selected(r.role){return Err(WorldError::WrongRole);}
    if slot>=crate::estate::facility_usable(e,p)||p.jobs.contains_key(slot){return Err(WorldError::Unavailable);}
    for good in r.inputs.iter(){consume(p,good.item,good.quantity)?;}
    let mut seconds=duration(p,r.seconds);
    if use_symbol_tool(e,p,r.tool){seconds=seconds.saturating_sub(5).max(10);}
    seconds=assets::reduce(e,p.expansions.get(slot),seconds);
    p.jobs.set(slot,Job{item,ready:deadline(e.ledger().timestamp(),seconds)?});
    work(p);Ok(())
}
fn apply_collect_job(e:&Env,owner:&Address,p:&mut Player,slot:u32)->Result<(),WorldError>{
    let j=p.jobs.get(slot).ok_or(WorldError::Unavailable)?;
    let r=recipe(e,&j.item).ok_or(WorldError::InvalidItem)?;
    if p.role!=RoleState::Selected(r.role){return Err(WorldError::WrongRole);}
    if e.ledger().timestamp()<j.ready{return Err(WorldError::NotReady);}
    if j.item==sym(e,"fence"){return Err(WorldError::InvalidItem);}
    credit(p,j.item.clone(),1)?;
    p.jobs.remove(slot);crate::daily::produced(e,p);work(p);
    ProductionCollected{owner:owner.clone(),item:j.item,quantity:1}.publish(e);Ok(())
}
pub fn start_job(e:&Env,owner:&Address,slot:u32,item:Symbol)->Result<Player,WorldError>{
    let r=recipe(e,&item).ok_or(WorldError::InvalidItem)?;
    let mut p=active(e,owner,Some(r.role))?;
    apply_start_job(e,&mut p,slot,item)?;save(e,owner,&p);Ok(p)
}
pub fn collect_job(e:&Env,owner:&Address,slot:u32)->Result<Player,WorldError>{
    let mut p=active(e,owner,None)?;
    apply_collect_job(e,owner,&mut p,slot)?;save(e,owner,&p);Ok(p)
}
impl Animal {
    pub(crate) fn new(e:&Env,kind:&str)->Self{
        Self{male:false,mature_at:0,growth_feeds:0,last_breed:0,kind:sym(e,kind),ready:0,manure_ready:0,manure_amount:0,fed_until:0,watered_until:0,last_update:e.ledger().timestamp(),health:100,hunger:20,thirst:20,cleanliness:100,happiness:100,quality:100,sick:false}
    }

}
pub fn animal_action(e:&Env,owner:&Address,slot:u32,action:AnimalAction,feed:Symbol)->Result<Player,WorldError>{
    let mut p=active(e,owner,Some(Role::Rancher))?;
    let id=p.animal_nfts.get(slot).ok_or(WorldError::Unavailable)?;
    assets::require_owner(e,id,owner,assets::AssetClass::Animal)?;
    if assets::listed(e,id){return Err(WorldError::Unavailable);}
    let a=p.animals.get(slot).ok_or(WorldError::Unavailable)?;
    let cow=a.kind==sym(e,"cow");
    let tired=p.energy<20||p.satiety<20||p.hydration<20;
    let plan=crate::rules::client(e).animal_step(&a,&action,&feed,&crate::ranch::locked(&p,id),&tired);
    // Only this authenticated World operation can apply these bounded effects.
    match action{
        AnimalAction::Water=>{if cow&&p.workshop.cow_water>0{p.workshop.cow_water-=1;}else if !cow&&p.workshop.hen_water>0{p.workshop.hen_water-=1;}else{take(e,&mut p,"water",1)?;}}
        AnimalAction::Feed=>{if !(1..=3).contains(&plan.input){return Err(WorldError::Unavailable);}consume(&mut p,feed,plan.input)?;}
        AnimalAction::Collect|AnimalAction::Manure=>{
            let n=plan.output;if !(1..=2).contains(&n){return Err(WorldError::Unavailable);}
            let item=if action==AnimalAction::Collect{if cow{"milk"}else{"eggs"}}else if cow{"cowManure"}else{"henManure"};
            give(e,&mut p,item,n)?;
            if action==AnimalAction::Collect{crate::daily::produced(e,&mut p);ProductionCollected{owner:owner.clone(),item:sym(e,item),quantity:n}.publish(e);}
        }
        AnimalAction::Treat=>take(e,&mut p,"animalMedicine",1)?,
        AnimalAction::Clean=>{}
    }
    work(&mut p);
    if action==AnimalAction::Collect{p.energy=(p.energy+assets::grade(e,id)).min(100);}
    if action==AnimalAction::Collect&&use_tool(e,&mut p,if cow{"milkBucket"}else{"eggBasket"}){p.energy=(p.energy+2).min(100);}
    p.animals.set(slot,plan.animal);save(e,owner,&p);Ok(p)
}
fn restore(value:&mut u32,next:&mut u64,amount:u32,interval:u64,now:u64)->Result<(),WorldError>{
    if *value>=100{return Ok(());}
    if now<*next{return Err(WorldError::Cooldown);}
    *value=(*value+amount).min(100);*next=deadline(now,interval)?;Ok(())
}
pub fn recover(e:&Env,owner:&Address,action:Recovery)->Result<Player,WorldError>{
    let mut p=active(e,owner,None)?;let now=e.ledger().timestamp();
    match action{
        Recovery::Rest=>restore(&mut p.energy,&mut p.next_rest,15,15,now)?,
        Recovery::Sleep=>restore(&mut p.energy,&mut p.next_rest,60,60,now)?,
        Recovery::Drink=>restore(&mut p.hydration,&mut p.next_drink,35,20,now)?,
        Recovery::EmergencyMeal=>{
            if p.satiety>=15{return Err(WorldError::Unavailable);}
            if now<p.next_meal{return Err(WorldError::Cooldown);}
            p.satiety=15;p.next_meal=deadline(now,60)?;
        }
        Recovery::Bread|Recovery::Egg=>{
            if p.satiety==100{return Err(WorldError::Unavailable);}
            take(e,&mut p,if action==Recovery::Bread{"bread"}else{"eggs"},1)?;
            p.satiety=(p.satiety+30).min(100);
        }
        Recovery::Milk=>{
            if p.satiety==100&&p.hydration==100{return Err(WorldError::Unavailable);}
            take(e,&mut p,"milk",1)?;p.hydration=(p.hydration+40).min(100);p.satiety=(p.satiety+10).min(100);
        }
    }
    save(e,owner,&p);Ok(p)
}

#[contracttype]
#[derive(Clone,Debug,Eq,PartialEq)]
pub enum Weather{Sunny,Rain,Drought,HeavyRain}
#[contracttype]
#[derive(Clone,Debug,Eq,PartialEq)]
pub struct FieldEnvironment{pub moisture:u32,pub fertility:u32,pub pests:bool,pub disease:bool}
pub fn field_environment(e:&Env,o:&Address,slot:u32)->Option<FieldEnvironment>{
    let p=crate::player::read(e,o)?;if p.role!=RoleState::Selected(Role::Farmer)||slot>0&&!p.land_nfts.contains_key(slot){return None;}
    let (c,soil)=if slot==0{(p.crop,p.soil)}else{(p.extra_crops.get(slot).unwrap_or(CropState::Empty),p.extra_soil.get(slot).unwrap_or(70))};
    Some(match c{CropState::Empty=>FieldEnvironment{moisture:70,fertility:soil,pests:false,disease:false},CropState::Active(c)=>crate::rules::client(e).field_env(&c,&soil,&p.fences.iter().any(|(_,s)|s>0))})
}

fn bit_count(mask:u32)->u32{mask.count_ones()}
fn land_slots(p:&Player)->u32{1+p.land_nfts.len()}
fn plot_item(p:&Player,slot:u32)->Option<Symbol>{
    let crop=if slot==0{p.crop.clone()}else{p.extra_crops.get(slot).unwrap_or(CropState::Empty)};
    match crop{CropState::Active(c)=>Some(c.item),CropState::Empty=>None}
}

// V016 batches: validate the mask, then apply the same single-slot handlers.
// Any later error rolls the whole transaction back. Maximum three selections.
pub fn field_batch(e:&Env,owner:&Address,mask:u32,action:CropAction,item:Symbol)->Result<Player,WorldError>{
    let mut p=active(e,owner,Some(Role::Farmer))?;
    let slots=land_slots(&p);let n=bit_count(mask);
    if mask==0||n==0||n>3||mask>=(1u32<<slots.min(24)){return Err(WorldError::InvalidQuantity);}
    for slot in 0..slots{
        if mask&(1<<slot)==0{continue;}
        let chosen=if action==CropAction::Plant{item.clone()}else{plot_item(&p,slot).ok_or(WorldError::Unavailable)?};
        apply_field(e,owner,&mut p,slot,action.clone(),chosen)?;
    }
    save(e,owner,&p);Ok(p)
}
pub fn start_job_batch(e:&Env,owner:&Address,mask:u32,item:Symbol)->Result<Player,WorldError>{
    if recipe(e,&item).is_none()||crate::equipment::recipe(e,&item).is_some(){return Err(WorldError::InvalidItem);}
    let r=recipe(e,&item).ok_or(WorldError::InvalidItem)?;
    let mut p=active(e,owner,Some(r.role))?;
    let slots=crate::estate::facility_usable(e,&p);let n=bit_count(mask);
    if mask==0||n==0||n>3||mask>=(1u32<<slots.min(6)){return Err(WorldError::InvalidQuantity);}
    for slot in 0..slots{
        if mask&(1<<slot)==0{continue;}
        apply_start_job(e,&mut p,slot,item.clone())?;
    }
    save(e,owner,&p);Ok(p)
}
pub fn finish_job_batch(e:&Env,owner:&Address,mask:u32)->Result<Player,WorldError>{
    let mut p=active(e,owner,None)?;
    let slots=crate::estate::facility_usable(e,&p);let n=bit_count(mask);
    if mask==0||n==0||n>3||mask>=(1u32<<slots.min(6)){return Err(WorldError::InvalidQuantity);}
    for slot in 0..slots{
        if mask&(1<<slot)==0{continue;}
        let job=p.jobs.get(slot).ok_or(WorldError::Unavailable)?;
        if job.item==sym(e,"fence")||crate::equipment::recipe(e,&job.item).is_some(){return Err(WorldError::InvalidItem);}
        apply_collect_job(e,owner,&mut p,slot)?;
    }
    save(e,owner,&p);Ok(p)
}
pub fn gather_wood(e:&Env,owner:&Address)->Result<Player,WorldError>{
    let mut p=active(e,owner,Some(Role::Craftsman))?;
    let now=e.ledger().timestamp();
    if now<crate::equipment::wood_ready(e,owner){return Err(WorldError::Cooldown);}
    credit(&mut p,sym(e,"wood"),2)?;
    let mut wait=duration(&p,60);
    if let Some(mut cart)=crate::market::client(e).vehicle(owner){
        if cart.uses>0&&!assets::listed(e,cart.id){
            wait=duration(&p,50);
            if cart.uses==1{assets::burn_vehicle(e,owner,cart.id)?;}
            else{cart.uses-=1;crate::market::client(e).set_vehicle(owner,&Some(cart));}
        }
    }
    crate::equipment::set_wood_ready(e,owner,deadline(now,wait)?);
    work(&mut p);save(e,owner,&p);Ok(p)
}
