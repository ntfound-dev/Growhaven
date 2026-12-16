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
fn time(t:u64,d:u64)->Result<u64,WorldError>{t.checked_add(d).ok_or(WorldError::Arithmetic)}
fn cooling(last:u64,now:u64,d:u64)->bool{last!=0&&now<last.saturating_add(d)}
fn pay(e:&Env,p:&mut Player,n:u32)->Result<(),WorldError>{p.coin=p.coin.checked_sub(n).ok_or(WorldError::InsufficientCoin)?;record_spend(e,n)}
fn take(e:&Env,p:&mut Player,n:&str,qty:u32)->Result<(),WorldError>{consume(p,sym(e,n),qty)}
fn give(e:&Env,p:&mut Player,n:&str,qty:u32)->Result<(),WorldError>{credit(p,sym(e,n),qty)}
fn cap(e:&Env,p:&Player)->u32{ranch::capacity(e,p,&sym(e,"beeColony"))}
impl Colony{
    pub(crate) fn new()->Self{Self{hive:0,ready:0,wax_ready:false,watered_until:0,last_update:0,last_split:0,last_smoke:0,last_treatment:0,last_supplement:0,last_queen:0,health:100,population:1000,hunger:20,thirst:20,cleanliness:100,strength:100,quality:100,sick:false}}
    fn project(&mut self,t:u64){
        if self.hive==0{return;}let elapsed=t.saturating_sub(self.last_update);let steps=(elapsed/300).min(288) as u32;
        if steps==0{return;}self.last_update=t-elapsed%300;
        self.hunger=(self.hunger+steps*5).min(100);self.thirst=(self.thirst+steps*7).min(100);self.cleanliness=self.cleanliness.saturating_sub(steps*2);
        if self.hunger>=75||self.thirst>=75||self.cleanliness<=25{self.health=self.health.saturating_sub(steps*3);self.strength=self.strength.saturating_sub(steps*3);self.population=self.population.saturating_sub(steps*10).max(100);}
        else if self.health>=75&&self.hunger<35&&self.thirst<35{self.population=(self.population+steps*5).min(2000);}
        if self.health<=55||self.cleanliness<=20{self.sick=true;}
        self.quality=(self.health+self.strength+self.cleanliness+100-self.thirst)/4;
    }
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
    c.project(e.ledger().timestamp());p.apiary.hives.set(c.hive,0);c.hive=0;p.apiary.colonies.set(id,c);save(e,o,&p);Ok(())
}
pub fn water(e:&Env,o:&Address,n:u32)->Result<(),WorldError>{
    let mut p=active(e,o,Some(Role::Rancher))?;
    if n==0||n>12u32.saturating_sub(p.apiary.water){return Err(WorldError::InvalidQuantity);}
    take(e,&mut p,"water",n)?;p.apiary.water+=n;save(e,o,&p);Ok(())
}
fn hydrate(p:&mut Player,c:&mut Colony,t:u64)->Result<(),WorldError>{
    p.apiary.water=p.apiary.water.checked_sub(1).ok_or(WorldError::InsufficientStock)?;
    c.thirst=0;c.watered_until=time(t,300)?;Ok(())
}
pub fn act(e:&Env,o:&Address,id:u32,action:BeeAction)->Result<(),WorldError>{
    let mut p=active(e,o,Some(Role::Rancher))?;let mut c=owned(e,&p,o,id)?;
    if c.hive==0||p.apiary.hives.get(c.hive)!=Some(id){return Err(WorldError::Unavailable);}
    let t=e.ledger().timestamp();c.project(t);
    match action{
        BeeAction::Feed=>{
            if c.ready!=0||c.wax_ready||c.health<40||c.sick||c.cleanliness<25{return Err(WorldError::Unavailable);}
            take(e,&mut p,"flower",1)?;if t>=c.watered_until||c.thirst>35{hydrate(&mut p,&mut c,t)?;}
            c.hunger=0;c.cleanliness=c.cleanliness.saturating_sub(8);c.quality=(c.health+c.strength+c.cleanliness+100-c.thirst)/4;c.ready=time(t,if matches!(production::weather(t),production::Weather::HeavyRain|production::Weather::Drought){90}else{75})?;
        }
        BeeAction::Honey=>{
            if c.ready==0||t<c.ready||c.wax_ready{return Err(WorldError::NotReady);}
            let n=if c.sick||c.quality<60||c.health<55{1}else{2};give(e,&mut p,"honey",n)?;
            crate::daily::produced(e,&mut p);c.ready=0;c.wax_ready=true;c.cleanliness=c.cleanliness.saturating_sub(5);
            if production::use_tool(e,&mut p,"honeyExtractor"){p.energy=(p.energy+3).min(100);}
            p.energy=(p.energy+assets::grade(e,id)).min(100);
            BeeCollected{owner:o.clone(),colony:id,item:sym(e,"honey"),quantity:n}.publish(e);
        }
        BeeAction::Wax=>{
            if !c.wax_ready{return Err(WorldError::NotReady);}
            give(e,&mut p,"beeswax",1)?;c.wax_ready=false;
            BeeCollected{owner:o.clone(),colony:id,item:sym(e,"beeswax"),quantity:1}.publish(e);
        }
        BeeAction::Water=>{if t<c.watered_until&&c.thirst<35{return Err(WorldError::Cooldown);}hydrate(&mut p,&mut c,t)?;}
        BeeAction::Supplement=>{if c.hunger==0||cooling(c.last_supplement,t,120){return Err(WorldError::Unavailable);}take(e,&mut p,"sugarSyrup",1)?;c.hunger=c.hunger.saturating_sub(40);c.strength=(c.strength+8).min(100);c.last_supplement=t;}
        BeeAction::Clean=>{if c.cleanliness==100{return Err(WorldError::Unavailable);}c.cleanliness=100;}
        BeeAction::Smoke=>{if c.ready==0||t<c.ready||c.last_smoke>=c.ready{return Err(WorldError::Unavailable);}take(e,&mut p,"wood",1)?;c.last_smoke=t;let n=if production::use_tool(e,&mut p,"beeSmoker"){10}else{5};c.strength=(c.strength+n).min(100);c.quality=(c.quality+n).min(100);}
        BeeAction::Treat=>{if (!c.sick&&c.health==100)||cooling(c.last_treatment,t,60){return Err(WorldError::Unavailable);}take(e,&mut p,"animalMedicine",1)?;c.health=(c.health+35).min(100);c.sick=false;c.last_treatment=t;}
        BeeAction::Queen=>{if c.ready!=0||c.wax_ready||c.sick||c.health<50||cooling(c.last_queen,t,604800){return Err(WorldError::Unavailable);}take(e,&mut p,"sugarSyrup",2)?;take(e,&mut p,"flower",1)?;pay(e,&mut p,8)?;c.last_queen=t;c.strength=(c.strength+25).min(100);}
    }
    production::work(&mut p);p.apiary.colonies.set(id,c);save(e,o,&p);Ok(())
}

pub fn split(e:&Env,o:&Address,id:u32,hive:u32)->Result<u32,WorldError>{
    let mut p=active(e,o,Some(Role::Rancher))?;let mut c=owned(e,&p,o,id)?;
    assets::require_owner(e,hive,o,AssetClass::Hive)?;
    let t=e.ledger().timestamp();c.project(t);
    if c.hive==0||p.apiary.hives.get(c.hive)!=Some(id)||p.apiary.hives.get(hive)!=Some(0)
        ||c.ready!=0||c.wax_ready||c.sick||c.health<80||c.strength<80||c.population<1600
        ||c.hunger>35||c.thirst>35||cooling(c.last_split,t,604800)||p.apiary.colonies.len()>=cap(e,&p){return Err(WorldError::Unavailable);}
    take(e,&mut p,"sugarSyrup",2)?;pay(e,&mut p,10)?;
    let child=assets::mint(e,o,AssetClass::Colony,sym(e,"beeColony"))?;
    let population=c.population/2;c.population-=population;c.last_split=t;c.strength=c.strength.saturating_sub(15);
    let mut offspring=Colony::new();offspring.hive=hive;offspring.last_update=t;offspring.last_split=t;offspring.health=c.health;offspring.population=population;offspring.strength=70;offspring.quality=80;
    p.apiary.colonies.set(id,c);p.apiary.colonies.set(child,offspring);p.apiary.hives.set(hive,child);
    production::work(&mut p);save(e,o,&p);Ok(child)
}
