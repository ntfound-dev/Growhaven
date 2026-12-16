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
    let n = p.tool_charges.get(key.clone()).unwrap_or(0);
    if n == 0 { false } else { p.tool_charges.set(key,n-1); true }
}
fn deadline(now: u64, seconds: u64) -> Result<u64, WorldError> { now.checked_add(seconds).ok_or(WorldError::Arithmetic) }
fn crop_terms(e: &Env, item: &Symbol) -> Result<(&'static str,u64,u32), WorldError> {
    if *item == sym(e,"wheat") { Ok(("seed",45,2)) }
    else if *item == sym(e,"corn") { Ok(("cornSeed",70,3)) }
    else if *item == sym(e,"vegetables") { Ok(("vegetableSeed",55,2)) }
    else if *item == sym(e,"tomato") { Ok(("tomatoSeed",60,3)) }
    else if *item == sym(e,"cabbage") { Ok(("cabbageSeed",55,2)) }
    else if *item == sym(e,"carrot") { Ok(("carrotSeed",40,3)) }
    else if *item == sym(e,"lettuce") { Ok(("lettuceSeed",35,2)) }
    else if *item == sym(e,"bellPepper") { Ok(("bellPepperSeed",60,2)) }
    else if *item == sym(e,"pumpkin") { Ok(("pumpkinSeed",80,2)) }
    else if *item == sym(e,"herbal") { Ok(("herbalSeed",120,3)) }
    else if *item == sym(e,"coffee") { Ok(("coffeeSeed",180,3)) }
    else if *item == sym(e,"grass") { Ok(("grassSeed",90,4)) }
    else if *item == sym(e,"flower") { Ok(("flowerSeed",120,3)) }
    else if *item == sym(e,"fiber") { Ok(("fiberSeed",140,3)) }
    else { Err(WorldError::InvalidItem) }
}
pub fn refill(e: &Env, owner: &Address) -> Result<Player,WorldError> {
    let mut p=active(e,owner,Some(Role::Farmer))?; p.water=6; save(e,owner,&p); Ok(p)
}
pub fn crop_action(e: &Env, owner: &Address, action: CropAction, item: Symbol) -> Result<Player,WorldError> {
    field_action(e,owner,0,action,item)
}
pub fn field_action(e:&Env,owner:&Address,slot:u32,action:CropAction,item:Symbol)->Result<Player,WorldError>{
    let mut p=active(e,owner,Some(Role::Farmer))?;
    if slot>0{let id=p.land_nfts.get(slot).ok_or(WorldError::Unavailable)?;assets::require_owner(e,id,owner,assets::AssetClass::Property)?;if assets::listed(e,id){return Err(WorldError::Unavailable);}}
    let mut crop=if slot==0{p.crop.clone()}else{p.extra_crops.get(slot).unwrap_or(CropState::Empty)};
    let mut soil=if slot==0{p.soil}else{p.extra_soil.get(slot).unwrap_or(70)};
    let now=e.ledger().timestamp();
    let (seed,seconds,yield_base)=crop_terms(e,&item)?;
    if action == CropAction::Plant {
        if crop != CropState::Empty { return Err(WorldError::Unavailable); }
        take(e,&mut p,seed,1)?;
        let mut time=duration(&p,seconds);
        if use_tool(e,&mut p,"hoe") { time-=5; }
        time=assets::reduce(e,p.land_nfts.get(slot),time);
        crop=CropState::Active(Crop{item,started:now,ready:deadline(now,time)?,watered:false,fertilized:false,sprayed:false,treated:false,irrigated:false});
    } else {
        let CropState::Active(mut c)=crop.clone() else { return Err(WorldError::Unavailable); };
        if c.item!=item { return Err(WorldError::InvalidItem); }
        match action {
            CropAction::Water => {
                if c.watered||c.ready<=now||p.water==0 { return Err(WorldError::Unavailable); }
                p.water-=1; c.watered=true;
                let mut reduction=if use_tool(e,&mut p,"wateringCan"){17}else{15};
                if use_tool(e,&mut p,"irrigationKit"){reduction+=5;c.irrigated=true;}
                c.ready=c.ready.saturating_sub(reduction).max(now);
                crop=CropState::Active(c);
            }
            CropAction::Fertilize => {
                if c.fertilized||c.ready<=now { return Err(WorldError::Unavailable); }
                take(e,&mut p,"fertilizer",1)?; c.fertilized=true; crop=CropState::Active(c);
            }
            CropAction::Spray|CropAction::Treat=>{
                if action==CropAction::Spray{if c.sprayed{return Err(WorldError::Unavailable);}take(e,&mut p,"pesticide",1)?;c.sprayed=true;}
                else{if c.treated{return Err(WorldError::Unavailable);}take(e,&mut p,"cropMedicine",1)?;c.treated=true;}
                use_tool(e,&mut p,"sprayer");crop=CropState::Active(c);
            }
            CropAction::Harvest|CropAction::HarvestStraw => {
                if action==CropAction::HarvestStraw&&item!=sym(e,"wheat"){return Err(WorldError::InvalidItem);}
                if now<c.ready { return Err(WorldError::NotReady); }
                let mut n=yield_base+u32::from(c.fertilized);
                let care=environment(&c,soil,now,p.fences.iter().any(|(_,s)|s>0));
                if (now.saturating_sub(c.started)>=120&&care.moisture<25)||care.pests||care.disease||(soil<35&&!c.fertilized){n=n.saturating_sub(1).max(1);}
                credit(&mut p,item.clone(),n)?;
                if action==CropAction::HarvestStraw{give(e,&mut p,"straw",1)?;}
                soil=soil.saturating_sub(3).saturating_add(if c.fertilized{12}else{0}).clamp(20,100);
                crop=CropState::Empty;
                if use_tool(e,&mut p,"sickle"){p.energy=(p.energy+1).min(100);}
                crate::daily::produced(e,&mut p);
                ProductionCollected{owner:owner.clone(),item,quantity:n}.publish(e);
            }
            CropAction::Plant => return Err(WorldError::Unavailable),
        }
    }
    if slot==0{p.crop=crop;p.soil=soil;}else{if crop==CropState::Empty{p.extra_crops.remove(slot);}else{p.extra_crops.set(slot,crop);}p.extra_soil.set(slot,soil);}
    work(&mut p); save(e,owner,&p); Ok(p)
}
pub fn recipe(e: &Env, item: &Symbol) -> Option<Recipe> {
    // Exact base recipes and non-NFT processed-material recipes from Gno.
    // Equipment outputs are excluded until the NFT ledger exists.
    let rows: &[(&str,Role,u64,&str,&[(&str,u32)])]=&[
        ("bread",Role::Chef,45,"oven",&[("wheat",2)]),
        ("breakfast",Role::Chef,60,"oven",&[("wheat",1),("eggs",1),("milk",1)]),
        ("soup",Role::Chef,75,"cookingPot",&[("vegetables",2),("milk",1)]),
        ("pancake",Role::Chef,60,"oven",&[("wheat",1),("eggs",1),("milk",1)]),
        ("omelette",Role::Chef,55,"chefKnife",&[("eggs",1),("bellPepper",1)]),
        ("tomatoSoup",Role::Chef,65,"cookingPot",&[("tomato",1),("milk",1)]),
        ("cabbageRolls",Role::Chef,65,"cookingPot",&[("cabbage",1),("wheat",1)]),
        ("carrotSoup",Role::Chef,65,"cookingPot",&[("carrot",1),("milk",1)]),
        ("gardenSalad",Role::Chef,45,"chefKnife",&[("lettuce",1),("tomato",1),("carrot",1)]),
        ("stuffedPepper",Role::Chef,65,"cookingPot",&[("bellPepper",1),("corn",1)]),
        ("pumpkinPie",Role::Chef,80,"oven",&[("pumpkin",1),("wheat",1),("eggs",1)]),
        ("cornSoup",Role::Chef,65,"cookingPot",&[("corn",1),("milk",1)]),
        ("pizza",Role::Chef,90,"oven",&[("wheat",1),("tomato",1),("bellPepper",1),("milk",1)]),
        ("sandwich",Role::Chef,45,"chefKnife",&[("bread",1),("lettuce",1),("eggs",1)]),
        ("mineralWater",Role::Chef,20,"",&[("water",1)]),
        ("freshMilk",Role::Chef,20,"",&[("milk",1)]),
        ("carrotJuice",Role::Chef,35,"blender",&[("carrot",1),("water",1)]),
        ("tomatoJuice",Role::Chef,35,"blender",&[("tomato",1),("water",1)]),
        ("vegetableSmoothie",Role::Chef,45,"blender",&[("lettuce",1),("carrot",1),("tomato",1)]),
        ("pumpkinMilkshake",Role::Chef,45,"blender",&[("pumpkin",1),("milk",1)]),
        ("cornMilk",Role::Chef,40,"cookingPot",&[("corn",1),("milk",1)]),
        ("herbalTea",Role::Chef,35,"cookingPot",&[("herbal",1),("water",1)]),
        ("coffeeDrink",Role::Chef,45,"coffeeMachine",&[("coffee",1),("water",1)]),
        ("honeyDrink",Role::Chef,35,"blender",&[("honey",1),("water",1)]),
        ("parts",Role::Craftsman,60,"hammer",&[("wood",2)]),
        ("fence",Role::Craftsman,60,"saw",&[("wood",2)]),
        ("furniture",Role::Craftsman,60,"saw",&[("wood",3),("parts",1)]),
        ("plank",Role::Craftsman,45,"saw",&[("wood",2)]),
        ("ironIngot",Role::Craftsman,90,"anvil",&[("ironOre",2),("wood",1)]),
        ("cloth",Role::Craftsman,60,"hammer",&[("fiber",2)]),
        ("leatherStrap",Role::Craftsman,45,"hammer",&[("leather",1)]),
        ("henTrough",Role::Craftsman,90,"hammer",&[("plank",2),("ironIngot",1),("stone",2)]),
        ("cowTrough",Role::Craftsman,90,"hammer",&[("plank",2),("ironIngot",1),("stone",2)]),
        ("cafeTable",Role::Craftsman,75,"saw",&[("plank",2),("cloth",1),("parts",1)]),
    ];
    for (name,role,seconds,tool,inputs) in rows {
        if *item!=sym(e,name){continue;}
        let mut goods=Vec::new(e);
        for (name,n) in *inputs { goods.push_back(Good{item:sym(e,name),quantity:*n}); }
        return Some(Recipe{role:role.clone(),seconds:*seconds,tool:sym(e,tool),inputs:goods});
    }
    None
}
pub fn start_job(e:&Env,owner:&Address,slot:u32,item:Symbol)->Result<Player,WorldError>{
    let r=recipe(e,&item).ok_or(WorldError::InvalidItem)?;
    let mut p=active(e,owner,Some(r.role))?;
    if slot>=crate::estate::facility_usable(e,&p)||p.jobs.contains_key(slot){return Err(WorldError::Unavailable);}
    for good in r.inputs.iter(){consume(&mut p,good.item,good.quantity)?;}
    let mut seconds=duration(&p,r.seconds);
    if use_symbol_tool(e,&mut p,r.tool){seconds=seconds.saturating_sub(5).max(10);}
    seconds=assets::reduce(e,p.expansions.get(slot),seconds);
    p.jobs.set(slot,Job{item,ready:deadline(e.ledger().timestamp(),seconds)?});
    work(&mut p);save(e,owner,&p);Ok(p)
}
pub fn collect_job(e:&Env,owner:&Address,slot:u32)->Result<Player,WorldError>{
    let mut p=active(e,owner,None)?;
    let j=p.jobs.get(slot).ok_or(WorldError::Unavailable)?;
    let r=recipe(e,&j.item).ok_or(WorldError::InvalidItem)?;
    if p.role!=RoleState::Selected(r.role){return Err(WorldError::WrongRole);}
    if e.ledger().timestamp()<j.ready{return Err(WorldError::NotReady);}
    if j.item==sym(e,"fence"){return Err(WorldError::InvalidItem);}
    credit(&mut p,j.item.clone(),1)?;
    p.jobs.remove(slot);crate::daily::produced(e,&mut p);work(&mut p);
    ProductionCollected{owner:owner.clone(),item:j.item,quantity:1}.publish(e);
    save(e,owner,&p);Ok(p)
}
impl Animal {
    pub(crate) fn new(e:&Env,kind:&str)->Self{
        Self{male:false,mature_at:0,growth_feeds:0,last_breed:0,kind:sym(e,kind),ready:0,manure_ready:0,manure_amount:0,fed_until:0,watered_until:0,last_update:e.ledger().timestamp(),health:100,hunger:20,thirst:20,cleanliness:100,happiness:100,quality:100,sick:false}
    }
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
pub fn animal_action(e:&Env,owner:&Address,slot:u32,action:AnimalAction,feed:Symbol)->Result<Player,WorldError>{
    let mut p=active(e,owner,Some(Role::Rancher))?;
    let id=p.animal_nfts.get(slot).ok_or(WorldError::Unavailable)?;
    assets::require_owner(e,id,owner,assets::AssetClass::Animal)?;
    if assets::listed(e,id){return Err(WorldError::Unavailable);}
    let mut a=p.animals.get(slot).ok_or(WorldError::Unavailable)?;
    let now=e.ledger().timestamp();a.project(now);
    let cow=a.kind==sym(e,"cow");
    match action{
        AnimalAction::Water=>{
            if now<a.watered_until{return Err(WorldError::Cooldown);}
            // Direct one-unit warehouse watering in starter port. Trough
            // refill/installation is not yet ported.
            if cow&&p.workshop.cow_water>0{p.workshop.cow_water-=1;}else if !cow&&p.workshop.hen_water>0{p.workshop.hen_water-=1;}else{take(e,&mut p,"water",1)?;}a.thirst=0;a.watered_until=deadline(now,300)?;
        }
        AnimalAction::Feed=>{
            if a.ready!=0||a.manure_ready!=0||a.sick||a.health<40||a.thirst>35||now>=a.watered_until||now<a.fed_until{return Err(WorldError::Unavailable);}
            let (n,nutrition)=if cow{
                if feed==sym(e,"cattleFeed"){(1,100)}else if feed==sym(e,"corn"){(2,100)}else if feed==sym(e,"grass")||feed==sym(e,"hay"){(2,90)}else if feed==sym(e,"straw"){(3,75)}else{return Err(WorldError::InvalidItem);}
            }else if feed==sym(e,"poultryFeed")||feed==sym(e,"corn"){(1,100)}else if feed==sym(e,"wheat"){(2,85)}else{return Err(WorldError::InvalidItem);};
            consume(&mut p,feed,n)?;
            a.hunger=0;a.fed_until=deadline(now,120)?;
            a.quality=(nutrition+a.health+a.cleanliness+100-a.thirst)/4;
            let base=if cow{120}else{60};
            if a.male||!a.mature(now)||crate::ranch::locked(&p,id){
                if a.mature_at!=0&&a.growth_feeds<3{a.growth_feeds+=1;}
            }else{a.ready=deadline(now,duration(&p,base+if nutrition<90{20}else{0}))?;}
            a.manure_ready=deadline(now,30)?;a.manure_amount=if cow{2}else{1};a.cleanliness=a.cleanliness.saturating_sub(8);
        }
        AnimalAction::Collect=>{
            if a.male||!a.mature(now)||a.ready==0||now<a.ready{return Err(WorldError::NotReady);}
            let n=if a.sick||a.quality<60||a.health<55{1}else{2};
            let item=if cow{"milk"}else{"eggs"};
            give(e,&mut p,item,n)?;a.ready=0;
            crate::daily::produced(e,&mut p);
            ProductionCollected{owner:owner.clone(),item:sym(e,item),quantity:n}.publish(e);
        }
        AnimalAction::Manure=>{
            if a.manure_ready==0||now<a.manure_ready{return Err(WorldError::NotReady);}
            give(e,&mut p,if cow{"cowManure"}else{"henManure"},a.manure_amount)?;
            a.manure_ready=0;a.manure_amount=0;a.cleanliness=(a.cleanliness+10).min(100);
        }
        AnimalAction::Clean=>{
            if a.cleanliness>=100||a.manure_ready!=0{return Err(WorldError::Unavailable);}
            a.cleanliness=100;
        }
        AnimalAction::Treat=>{
            if !a.sick&&a.health>=100{return Err(WorldError::Unavailable);}
            take(e,&mut p,"animalMedicine",1)?;a.sick=false;a.health=(a.health+35).min(100);
        }
    }
    work(&mut p);
    if action==AnimalAction::Collect{p.energy=(p.energy+assets::grade(e,id)).min(100);}
    if action==AnimalAction::Collect&&use_tool(e,&mut p,if cow{"milkBucket"}else{"eggBasket"}){p.energy=(p.energy+2).min(100);}
    p.animals.set(slot,a);save(e,owner,&p);Ok(p)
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
pub fn weather(t:u64)->Weather{match (t/900)%4{1=>Weather::Rain,2=>Weather::Drought,3=>Weather::HeavyRain,_=>Weather::Sunny}}
fn moisture(w:&Weather)->i32{match w{Weather::Sunny=>55,Weather::Rain=>80,Weather::Drought=>25,Weather::HeavyRain=>95}}
fn environment(c:&Crop,soil:u32,t:u64,fenced:bool)->FieldEnvironment{
    let effective=t.min(c.ready).max(c.started);let w=weather(effective);
    let elapsed=effective.saturating_sub(c.started).min(86400);let age=t.saturating_sub(c.started);
    let m=(moisture(&weather(c.started))+moisture(&w))/2-(elapsed/60) as i32*2+if c.watered{35}else{0}+if c.irrigated{10}else{0};
    FieldEnvironment{moisture:m.clamp(0,100) as u32,fertility:soil,pests:age>=120&&!c.sprayed&&!fenced&&(w==Weather::Sunny||w==Weather::Drought||t.saturating_sub(c.ready)>=300),disease:age>=120&&!c.treated&&w==Weather::HeavyRain}
}
pub fn field_environment(e:&Env,o:&Address,slot:u32)->Option<FieldEnvironment>{
    let p=crate::player::read(e,o)?;if p.role!=RoleState::Selected(Role::Farmer)||slot>0&&!p.land_nfts.contains_key(slot){return None;}
    let (c,soil)=if slot==0{(p.crop,p.soil)}else{(p.extra_crops.get(slot).unwrap_or(CropState::Empty),p.extra_soil.get(slot).unwrap_or(70))};
    Some(match c{CropState::Empty=>FieldEnvironment{moisture:70,fertility:soil,pests:false,disease:false},CropState::Active(c)=>environment(&c,soil,e.ledger().timestamp(),p.fences.iter().any(|(_,s)|s>0))})
}
