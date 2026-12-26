#![no_std]
//! Immutable catalog and stateless production engine: no balances, ownership or admin.
mod production;
use production::{Animal,AnimalAction,AnimalPlan,BeeAction,BeePlan,Colony,BreedPlan,Crop,Weather,FieldEnvironment,WorldError};
use soroban_sdk::{contract,contractimpl,contracttype,Address,Env,Symbol,Vec};
#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub enum Role { Farmer, Rancher, Chef, Craftsman }

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Good { pub item: Symbol, pub quantity: u32 }

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Starter {
    pub property: Symbol,
    pub slots: u32,
    pub tools: Vec<Symbol>,
    pub animals: Vec<Symbol>,
    pub supplies: Vec<Good>,
}

#[contracttype]
#[derive(Clone,Debug,Eq,PartialEq)]
pub struct Recipe { pub role: Role, pub seconds: u64, pub tool: Symbol, pub inputs: Vec<Good> }
#[contracttype]
#[derive(Clone,Debug,Eq,PartialEq)]
pub struct EquipmentRecipe { pub kind:Symbol,pub seconds:u64,pub max_uses:u32,pub inputs:Vec<Good> }
#[contracttype]
#[derive(Clone,Debug,Eq,PartialEq)]
pub struct ProductivePack{pub role:Role,pub price:i128,pub nfts:Vec<Good>,pub stock:Vec<Good>,pub available:bool}

fn sym(e:&Env,n:&str)->Symbol{Symbol::new(e,n)}
fn symbols(env: &Env, names: &[&str]) -> Vec<Symbol> {
    let mut out = Vec::new(env);
    for name in names { out.push_back(Symbol::new(env, name)); }
    out
}

fn starter(env: &Env, role: Role) -> Starter {
    let (property, slots, tools, animals, goods): (&str, u32, &[&str], &[&str], &[(&str,u32)]) = match role {
        Role::Farmer => ("starterLand", 1, &["hoe","wateringCan","sickle"], &[], &[("seed",6),("cornSeed",3),("tomatoSeed",3),("fertilizer",3)]),
        Role::Rancher => ("starterRanch", 3, &["milkBucket","eggBasket"], &["hen","cow"], &[("poultryFeed",4),("cattleFeed",4),("water",8),("animalMedicine",2)]),
        Role::Chef => ("starterCafe", 3, &["chefKnife","cookingPot","oven"], &[], &[("wheat",6),("eggs",4),("milk",4),("vegetables",4),("water",4)]),
        Role::Craftsman => ("starterWorkshop", 3, &["hammer","saw","anvil"], &[], &[("wood",8),("stone",4),("ironOre",4),("cloth",2),("parts",2)]),
    };
    let mut supplies = Vec::new(env);
    for (item, quantity) in goods {
        supplies.push_back(Good { item: Symbol::new(env, item), quantity: *quantity });
    }
    Starter { property: Symbol::new(env, property), slots, tools: symbols(env, tools), animals: symbols(env, animals), supplies }
}


fn crop_terms(e: &Env, item: &Symbol) -> Option<(Symbol,u64,u32)> {
    if *item == sym(e,"wheat") { Some((sym(e,"seed"),45,2)) }
    else if *item == sym(e,"corn") { Some((sym(e,"cornSeed"),70,3)) }
    else if *item == sym(e,"vegetables") { Some((sym(e,"vegetableSeed"),55,2)) }
    else if *item == sym(e,"tomato") { Some((sym(e,"tomatoSeed"),60,3)) }
    else if *item == sym(e,"cabbage") { Some((sym(e,"cabbageSeed"),55,2)) }
    else if *item == sym(e,"carrot") { Some((sym(e,"carrotSeed"),40,3)) }
    else if *item == sym(e,"lettuce") { Some((sym(e,"lettuceSeed"),35,2)) }
    else if *item == sym(e,"bellPepper") { Some((sym(e,"bellPepperSeed"),60,2)) }
    else if *item == sym(e,"pumpkin") { Some((sym(e,"pumpkinSeed"),80,2)) }
    else if *item == sym(e,"herbal") { Some((sym(e,"herbalSeed"),120,3)) }
    else if *item == sym(e,"coffee") { Some((sym(e,"coffeeSeed"),180,3)) }
    else if *item == sym(e,"grass") { Some((sym(e,"grassSeed"),90,4)) }
    else if *item == sym(e,"flower") { Some((sym(e,"flowerSeed"),120,3)) }
    else if *item == sym(e,"fiber") { Some((sym(e,"fiberSeed"),140,3)) }
    else { None }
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
        ("tool",Role::Craftsman,60,"hammer",&[("wood",3)]),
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

pub fn quote(e: &Env, item: &Symbol) -> (u32,u32) {
    let rows: &[(&str,u32,u32)] = &[
        ("seed",4,0), ("cornSeed",10,0), ("vegetableSeed",4,0),
        ("wheat",7,6), ("corn",8,7), ("vegetables",7,6),
        ("eggs",15,13), ("milk",18,16), ("fertilizer",5,3),
        ("bread",0,30), ("breakfast",0,52), ("soup",0,40),
        ("wood",0,1), ("tool",0,12), ("parts",0,10), ("furniture",0,22),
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

pub(crate) fn role(e:&Env,kind:&Symbol)->Option<Role>{
    for (names,role) in [
        (&["hoe","sickle","wateringCan","sprayer","irrigationKit"][..],Role::Farmer),
        (&["milkBucket","eggBasket","manureShovel","beeSmoker","honeyExtractor"][..],Role::Rancher),
        (&["chefKnife","cookingPot","oven","blender","coffeeMachine"][..],Role::Chef),
        (&["hammer","saw","anvil"][..],Role::Craftsman)
    ]{if names.iter().any(|n|*kind==sym(e,n)){return Some(role);}}None
}
pub(crate) fn max_uses(e:&Env,kind:&Symbol)->Option<u32>{
    role(e,kind)?;
    Some(if *kind==sym(e,"irrigationKit"){24}else if ["honeyExtractor","oven","coffeeMachine"].iter().any(|n|*kind==sym(e,n)){100}else{50})
}
fn equipment_recipe(e:&Env,kind:&Symbol)->Option<EquipmentRecipe>{
    let max_uses=max_uses(e,kind)?;
    let rows:&[(&str,u64,&[(&str,u32)])]=&[
        ("hoe",60,&[("plank",1),("ironIngot",1),("parts",1)]),
        ("sickle",60,&[("plank",1),("ironIngot",1),("parts",1)]),
        ("hammer",60,&[("plank",1),("ironIngot",1),("parts",1)]),
        ("saw",60,&[("plank",1),("ironIngot",1),("parts",1)]),
        ("anvil",90,&[("ironIngot",3),("stone",2),("parts",2)]),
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

fn chef_item(e:&Env,item:&Symbol)->bool{recipe(e,item).is_some_and(|r|r.role==Role::Chef)}
pub fn cap(e:&Env,item:&Symbol)->u32{
    if !chef_item(e,item){return 0;}
    let is=|n:&str|*item==Symbol::new(e,n);
    if is("bread")||is("breakfast")||is("soup"){return quote(e,item).1;}
    let base=if is("mineralWater"){2}
    else if ["freshMilk","herbalTea","coffeeDrink","honeyDrink"].iter().any(|n|is(n)){8}
    else if ["carrotJuice","tomatoJuice","cornMilk","pumpkinMilkshake","vegetableSmoothie","omelette","gardenSalad"].iter().any(|n|is(n)){10}
    else if ["pizza","pumpkinPie","sandwich","pancake"].iter().any(|n|is(n)){18}else{14};
    let Some(r)=recipe(e,item)else{return 0;};
    let mut cost=0u32;
    for good in r.inputs.iter(){
        if good.item==Symbol::new(e,"water"){continue;}
        let (buy,sell)=quote(e,&good.item);
        let unit=if good.item==Symbol::new(e,"bread"){sell}else{buy};
        if unit==0{return base;}
        cost=cost.saturating_add(unit.saturating_mul(good.quantity));
    }
    base.max(cost.saturating_add(((cost+4)/5).max(2))).min(60)
}

fn meal(e:&Env,item:&Symbol)->Option<(u32,u32,u32,u32)>{
    let rows:&[(&str,u32,u32,u32,u32)]=&[
        ("breakfast",35,15,0,0),("bread",30,0,0,0),("soup",40,30,0,0),
        ("pancake",35,5,10,3),("omelette",30,0,8,2),("tomatoSoup",30,25,5,2),
        ("cabbageRolls",35,0,8,2),("carrotSoup",30,25,5,2),("gardenSalad",30,10,5,2),
        ("stuffedPepper",35,0,8,2),("pumpkinPie",40,0,12,4),("cornSoup",30,25,5,2),
        ("pizza",45,0,12,4),("sandwich",40,0,10,2),("mineralWater",0,35,0,0),
        ("freshMilk",10,35,5,1),("carrotJuice",5,35,5,2),("tomatoJuice",5,35,5,2),
        ("vegetableSmoothie",15,30,8,2),("pumpkinMilkshake",15,30,10,3),("cornMilk",15,30,8,2),
        ("herbalTea",0,35,5,5),("coffeeDrink",0,20,20,3),("honeyDrink",8,35,10,5)
    ];

    let (_,s,h,en,hap)=rows.iter().find(|(n,_,_,_,_)|*item==sym(e,n))?;
    Some((*s,*h,*en,*hap))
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
        return Some(ProductivePack{role:role.clone(),price:*price,nfts:a,stock:b,available:true});
    }None
}

fn cosmetic_slot(e:&Env,k:&Symbol)->Option<u32>{
    for (i,kinds) in [
        &["founderHair"][..],&["strawHat","adventurerHat","founderHat"][..],
        &["villageShirt","adventurerJacket","founderJacket"][..],&["villageBottom","adventurerTrousers","founderBottom"][..],
        &["adventurerBoots","founderBoots"][..],&["adventurerBackpack","adventurerGlasses","founderBackpack","founderGlasses","founderBadge","founderCape"][..]
    ].iter().enumerate(){if kinds.iter().any(|n|*k==sym(e,n)){return Some(i as u32);}}None
}
fn cosmetic_terms(e:&Env,k:&Symbol)->Option<(u32,i128,&'static[&'static str])>{
    if *k==sym(e,"villageStyle"){Some((1,5_000_000,&["villageShirt","villageBottom","strawHat"]))}
    else if *k==sym(e,"adventurer"){Some((2,15_000_000,&["adventurerJacket","adventurerTrousers","adventurerBoots","adventurerHat","adventurerBackpack","adventurerGlasses"]))}
    else if *k==sym(e,"founder"){Some((4,30_000_000,&["founderJacket","founderBottom","founderBoots","founderHat","founderBackpack","founderGlasses","founderHair","founderBadge","founderCape"]))}
    else{None}
}
fn cosmetic_pack(e:&Env,k:&Symbol)->Option<(u32,i128,Vec<Symbol>)>{
    let (bit,price,names)=cosmetic_terms(e,k)?;
    Some((bit,price,symbols(e,names)))
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct StakeTerms {
    pub min_atomic: i128,
    pub max_atomic: i128,
    pub lock_seconds: u64,
    pub warmup_seconds: u64,
    pub daily_energy: u32,
    pub max_daily_coin: u32,
    pub normal_recycle_percent: u32,
    pub stake_recycle_percent: u32,
    pub daily_ceiling: u32,
}

fn stake_terms() -> StakeTerms {
    StakeTerms { min_atomic: 10_000_000, max_atomic: 10_000_000_000,
        lock_seconds: 604_800, warmup_seconds: 86_400, daily_energy: 3,
        max_daily_coin: 1, normal_recycle_percent: 24, stake_recycle_percent: 1,
        daily_ceiling: 100_000 }
}

#[contract]
pub struct Rules;
#[contractimpl]
impl Rules{
    pub fn version(_e:Env)->u32{3}
    // Stateless projection only: World must authenticate the actor and validate the actual asset and inputs before applying it.
    pub fn animal_step(e:Env,animal:Animal,action:AnimalAction,feed:Symbol,locked:bool,tired:bool)->Result<AnimalPlan,WorldError>{production::animal_step(&e,animal,action,feed,locked,tired)}
    pub fn bee_step(e:Env,colony:Colony,action:BeeAction,smoker:bool)->Result<BeePlan,WorldError>{production::bee_step(&e,colony,action,smoker)}
    pub fn bee_project(e:Env,colony:Colony)->Colony{production::bee_project(colony,e.ledger().timestamp())}
    pub fn breed_plan(e:Env,mother:Animal,father:Animal)->Result<BreedPlan,WorldError>{production::breed(&e,mother,father)}
    pub fn split_ready(e:Env,colony:Colony)->bool{production::split_ready(&colony,e.ledger().timestamp())}
    pub fn field_env(e:Env,crop:Crop,soil:u32,fenced:bool)->FieldEnvironment{production::environment(&crop,soil,e.ledger().timestamp(),fenced)}
    pub fn weather(e:Env)->(Weather,u64){let t=e.ledger().timestamp();(production::weather(t),(t/900+1)*900)}
    pub fn initial_coin() -> u32 { 20 }
    pub fn npc_remaining(earned: u32) -> u32 { 240u32.saturating_sub(earned) }
    pub fn fertilizer_limit(role: Role) -> u32 { if role == Role::Farmer {4} else {0} }
    pub fn emergency_food() -> (u32,u64,u32) { (15,60,20) }
    pub fn stake_policy() -> StakeTerms { stake_terms() }
    // Pure policy calculation, not proof of custody or entitlement. Use the authoritative Settlement position.
    pub fn stake_eligible(amount: i128, started: u64, unlock: u64, now: u64) -> bool {
        let t = stake_terms();
        amount >= t.min_atomic && amount <= t.max_atomic && started > 0
            && started.checked_add(t.lock_seconds) == Some(unlock)
            && started.checked_add(t.warmup_seconds).is_some_and(|warmup| now >= warmup)
            && now < unlock
    }

    pub fn cosmetic_slot(e:Env,item:Symbol)->Option<u32>{cosmetic_slot(&e,&item)}
    pub fn cosmetic_pack(e:Env,item:Symbol)->Option<(u32,i128,Vec<Symbol>)>{cosmetic_pack(&e,&item)}
    pub fn starter(e:Env,role:Role)->Starter{starter(&e,role)}
    pub fn crop(e:Env,item:Symbol)->Option<(Symbol,u64,u32)>{crop_terms(&e,&item)}
    pub fn recipe(e:Env,item:Symbol)->Option<Recipe>{recipe(&e,&item)}
    pub fn quote(e:Env,item:Symbol)->(u32,u32){quote(&e,&item)}
    pub fn tool_role(e:Env,item:Symbol)->Option<Role>{role(&e,&item)}
    pub fn tool_uses(e:Env,item:Symbol)->Option<u32>{max_uses(&e,&item)}
    pub fn equipment(e:Env,item:Symbol)->Option<EquipmentRecipe>{equipment_recipe(&e,&item)}
    pub fn cafe_cap(e:Env,item:Symbol)->u32{cap(&e,&item)}
    pub fn meal(e:Env,item:Symbol)->Option<(u32,u32,u32,u32)>{meal(&e,&item)}
    pub fn pack(e:Env,item:Symbol)->Option<ProductivePack>{pack(&e,&item)}
}
