//! Stateless production engine. World alone applies inventory, ownership and Coin effects.
use soroban_sdk::{contracttype,contracterror,Env,Symbol};
use crate::sym;
#[contracterror]
#[derive(Clone,Copy,Debug,Eq,PartialEq,PartialOrd,Ord)]
#[repr(u32)]
pub enum WorldError{Arithmetic=6,InvalidItem=11,Unavailable=12,NotReady=13,Cooldown=16}
#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Animal {
    pub male:bool,pub mature_at:u64,pub growth_feeds:u32,pub last_breed:u64,
    pub kind: Symbol, pub ready: u64, pub manure_ready: u64, pub manure_amount: u32,
    pub fed_until: u64, pub watered_until: u64, pub last_update: u64,
    pub health: u32, pub hunger: u32, pub thirst: u32, pub cleanliness: u32,
    pub happiness: u32, pub quality: u32, pub sick: bool,
}
#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub enum AnimalAction { Water, Feed, Collect, Manure, Clean, Treat }
#[contracttype]
#[derive(Clone,Debug,Eq,PartialEq)]
pub struct Colony{
    pub hive:u32,pub ready:u64,pub wax_ready:bool,pub watered_until:u64,pub last_update:u64,
    pub last_split:u64,pub last_smoke:u64,pub last_treatment:u64,pub last_supplement:u64,pub last_queen:u64,
    pub health:u32,pub population:u32,pub hunger:u32,pub thirst:u32,pub cleanliness:u32,pub strength:u32,pub quality:u32,pub sick:bool,
}
#[contracttype]
#[derive(Clone,Debug,Eq,PartialEq)]
pub enum BeeAction{Feed,Honey,Wax,Water,Supplement,Clean,Smoke,Treat,Queen}
#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Crop { pub item: Symbol, pub started: u64, pub ready: u64, pub watered: bool, pub fertilized: bool, pub sprayed:bool,pub treated:bool,pub irrigated:bool }
#[contracttype]
#[derive(Clone,Debug,Eq,PartialEq)]
pub struct AnimalPlan{pub animal:Animal,pub input:u32,pub output:u32}
#[contracttype]
#[derive(Clone,Debug,Eq,PartialEq)]
pub struct BeePlan{pub colony:Colony,pub water:bool,pub output:u32}
#[contracttype]
#[derive(Clone,Debug,Eq,PartialEq)]
pub struct BreedPlan{pub mother:Animal,pub father:Animal,pub ready:u64,pub cost:u32,pub input:Symbol}

#[contracttype]
#[derive(Clone,Debug,Eq,PartialEq)]
pub enum Weather{Sunny,Rain,Drought,HeavyRain}
#[contracttype]
#[derive(Clone,Debug,Eq,PartialEq)]
pub struct FieldEnvironment{pub moisture:u32,pub fertility:u32,pub pests:bool,pub disease:bool}
pub fn weather(t:u64)->Weather{match (t/900)%4{1=>Weather::Rain,2=>Weather::Drought,3=>Weather::HeavyRain,_=>Weather::Sunny}}
fn moisture(w:&Weather)->i32{match w{Weather::Sunny=>55,Weather::Rain=>80,Weather::Drought=>25,Weather::HeavyRain=>95}}
pub(crate) fn environment(c:&Crop,soil:u32,t:u64,fenced:bool)->FieldEnvironment{
    let effective=t.min(c.ready).max(c.started);let w=weather(effective);
    let elapsed=effective.saturating_sub(c.started).min(86400);let age=t.saturating_sub(c.started);
    let m=(moisture(&weather(c.started))+moisture(&w))/2-(elapsed/60) as i32*2+if c.watered{35}else{0}+if c.irrigated{10}else{0};
    FieldEnvironment{moisture:m.clamp(0,100) as u32,fertility:soil,pests:age>=120&&!c.sprayed&&!fenced&&(w==Weather::Sunny||w==Weather::Drought||t.saturating_sub(c.ready)>=300),disease:age>=120&&!c.treated&&w==Weather::HeavyRain}
}

fn deadline(t:u64,d:u64)->Result<u64,WorldError>{t.checked_add(d).ok_or(WorldError::Arithmetic)}
fn time(t:u64,d:u64)->Result<u64,WorldError>{deadline(t,d)}
fn cooling(last:u64,now:u64,d:u64)->bool{last!=0&&now<last.saturating_add(d)}
impl Animal{
    pub(crate) fn mature(&self,t:u64)->bool{self.mature_at==0||(t>=self.mature_at&&self.growth_feeds>=3)}
    pub(crate) fn project(&mut self,now:u64){
        let elapsed=now.saturating_sub(self.last_update);
        let steps=(elapsed/300).min(288) as u32;
        if steps==0{return;}
        self.last_update=now-elapsed%300;
        self.hunger=(self.hunger+steps*5).min(100);
        self.thirst=(self.thirst+steps*7).min(100);
        self.cleanliness=self.cleanliness.saturating_sub(steps*2);
        if self.hunger>=75||self.thirst>=75||self.cleanliness<=30{
            self.health=self.health.saturating_sub(steps*3);
            self.happiness=self.happiness.saturating_sub(steps*2);
        }
        if self.health<=55||self.cleanliness<=20{self.sick=true;}
        self.quality=(self.health+self.cleanliness+100-self.hunger+100-self.thirst)/4;
    }
}
impl Colony{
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
pub(crate) fn bee_project(mut c:Colony,t:u64)->Colony{c.project(t);c}
pub(crate) fn animal_step(e:&Env,mut a:Animal,action:AnimalAction,feed:Symbol,locked:bool,tired:bool)->Result<AnimalPlan,WorldError>{
    let now=e.ledger().timestamp();a.project(now);
    let cow=a.kind==sym(e,"cow");
    if !cow&&a.kind!=sym(e,"hen"){return Err(WorldError::InvalidItem);}
    let mut input=0;let mut output=0;
    match action{
        AnimalAction::Water=>{
            if now<a.watered_until{return Err(WorldError::Cooldown);}
            a.thirst=0;a.watered_until=deadline(now,300)?;
        }
        AnimalAction::Feed=>{
            if a.ready!=0||a.manure_ready!=0||a.sick||a.health<40||a.thirst>35||now>=a.watered_until||now<a.fed_until{return Err(WorldError::Unavailable);}
            let (n,nutrition)=if cow{
                if feed==sym(e,"cattleFeed"){(1,100)}else if feed==sym(e,"corn"){(2,100)}else if feed==sym(e,"grass")||feed==sym(e,"hay"){(2,90)}else if feed==sym(e,"straw"){(3,75)}else{return Err(WorldError::InvalidItem);}
            }else if feed==sym(e,"poultryFeed")||feed==sym(e,"corn"){(1,100)}else if feed==sym(e,"wheat"){(2,85)}else{return Err(WorldError::InvalidItem);};
            input=n;
            a.hunger=0;a.fed_until=deadline(now,120)?;
            a.quality=(nutrition+a.health+a.cleanliness+100-a.thirst)/4;
            let base=if cow{120}else{60};
            if a.male||!a.mature(now)||locked{
                if a.mature_at!=0&&a.growth_feeds<3{a.growth_feeds+=1;}
            }else{a.ready=deadline(now,base+(if nutrition<90{20}else{0})+(if tired{10}else{0}))?;}
            a.manure_ready=deadline(now,30)?;a.manure_amount=if cow{2}else{1};a.cleanliness=a.cleanliness.saturating_sub(8);
        }
        AnimalAction::Collect=>{
            if a.male||!a.mature(now)||a.ready==0||now<a.ready{return Err(WorldError::NotReady);}
            output=if a.sick||a.quality<60||a.health<55{1}else{2};a.ready=0;
        }
        AnimalAction::Manure=>{
            if a.manure_ready==0||now<a.manure_ready{return Err(WorldError::NotReady);}
            output=a.manure_amount;
            a.manure_ready=0;a.manure_amount=0;a.cleanliness=(a.cleanliness+10).min(100);
        }
        AnimalAction::Clean=>{
            if a.cleanliness>=100||a.manure_ready!=0{return Err(WorldError::Unavailable);}
            a.cleanliness=100;
        }
        AnimalAction::Treat=>{
            if !a.sick&&a.health>=100{return Err(WorldError::Unavailable);}
            a.sick=false;a.health=(a.health+35).min(100);
        }
    }

    Ok(AnimalPlan{animal:a,input,output})
}
fn hydrate(c:&mut Colony,t:u64)->Result<(),WorldError>{c.thirst=0;c.watered_until=time(t,300)?;Ok(())}
pub(crate) fn bee_step(e:&Env,mut c:Colony,action:BeeAction,smoker:bool)->Result<BeePlan,WorldError>{
    let t=e.ledger().timestamp();c.project(t);let mut water=false;let mut output=0;
    if c.hive==0{return Err(WorldError::Unavailable);}
    match action{
        BeeAction::Feed=>{
            if c.ready!=0||c.wax_ready||c.health<40||c.sick||c.cleanliness<25{return Err(WorldError::Unavailable);}
            if t>=c.watered_until||c.thirst>35{hydrate(&mut c,t)?;water=true;}
            c.hunger=0;c.cleanliness=c.cleanliness.saturating_sub(8);c.quality=(c.health+c.strength+c.cleanliness+100-c.thirst)/4;c.ready=time(t,if matches!(weather(t),Weather::HeavyRain|Weather::Drought){90}else{75})?;
        }
        BeeAction::Honey=>{
            if c.ready==0||t<c.ready||c.wax_ready{return Err(WorldError::NotReady);}
            output=if c.sick||c.quality<60||c.health<55{1}else{2};c.ready=0;c.wax_ready=true;c.cleanliness=c.cleanliness.saturating_sub(5);
        }
        BeeAction::Wax=>{if !c.wax_ready{return Err(WorldError::NotReady);}output=1;c.wax_ready=false;}
        BeeAction::Water=>{if t<c.watered_until&&c.thirst<35{return Err(WorldError::Cooldown);}hydrate(&mut c,t)?;water=true;}
        BeeAction::Supplement=>{if c.hunger==0||cooling(c.last_supplement,t,120){return Err(WorldError::Unavailable);}c.hunger=c.hunger.saturating_sub(40);c.strength=(c.strength+8).min(100);c.last_supplement=t;}
        BeeAction::Clean=>{if c.cleanliness==100{return Err(WorldError::Unavailable);}c.cleanliness=100;}
        BeeAction::Smoke=>{if c.ready==0||t<c.ready||c.last_smoke>=c.ready{return Err(WorldError::Unavailable);}c.last_smoke=t;let n=if smoker{10}else{5};c.strength=(c.strength+n).min(100);c.quality=(c.quality+n).min(100);}
        BeeAction::Treat=>{if (!c.sick&&c.health==100)||cooling(c.last_treatment,t,60){return Err(WorldError::Unavailable);}c.health=(c.health+35).min(100);c.sick=false;c.last_treatment=t;}
        BeeAction::Queen=>{if c.ready!=0||c.wax_ready||c.sick||c.health<50||cooling(c.last_queen,t,604800){return Err(WorldError::Unavailable);}c.last_queen=t;c.strength=(c.strength+25).min(100);}
    }

    Ok(BeePlan{colony:c,water,output})
}
fn terms(e:&Env,k:&Symbol)->Result<(&'static str,u64,u64,u64,u32,&'static str),WorldError>{
    if *k==Symbol::new(e,"hen"){Ok(("hen",3600,86400,86400,6,"eggs"))}
    else if *k==Symbol::new(e,"cow"){Ok(("cow",86400,604800,172800,12,"cattleFeed"))}
    else{Err(WorldError::InvalidItem)}
}
fn eligible(a:&Animal,t:u64,cool:u64)->bool{
    a.mature(t)&&!a.sick&&a.health>=80&&a.hunger<=35&&a.thirst<=35&&a.cleanliness>=50
    &&a.ready==0&&a.manure_ready==0&&(a.last_breed==0||t>=a.last_breed.saturating_add(cool))
}

pub(crate) fn breed(e:&Env,mut m:Animal,mut a:Animal)->Result<BreedPlan,WorldError>{
    let (_,duration,cool,_,cost,input)=terms(e,&m.kind)?;
    let t=e.ledger().timestamp();m.project(t);a.project(t);
    if m.kind!=a.kind||m.male||!a.male||!eligible(&m,t,cool)||!eligible(&a,t,cool){return Err(WorldError::Unavailable);}
    m.last_breed=t;a.last_breed=t;
    Ok(BreedPlan{mother:m,father:a,ready:time(t,duration)?,cost,input:sym(e,input)})
}
pub(crate) fn split_ready(c:&Colony,t:u64)->bool{
    c.hive!=0&&c.ready==0&&!c.wax_ready&&!c.sick&&c.health>=80&&c.strength>=80&&c.population>=1600
        &&c.hunger<=35&&c.thirst<=35&&!cooling(c.last_split,t,604800)
}
