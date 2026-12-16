//! Typed client to constructor-bound, immutable Rules v3 / Production Engine.
use crate::{Role,Starter,Recipe,EquipmentRecipe,ProductivePack,WorldError,Animal,AnimalAction,BeeAction,Colony,Crop,FieldEnvironment,Weather,StakeTerms};
#[contracttype]
#[derive(Clone,Debug,Eq,PartialEq)]
pub struct AnimalPlan{pub animal:Animal,pub input:u32,pub output:u32}
#[contracttype]
#[derive(Clone,Debug,Eq,PartialEq)]
pub struct BeePlan{pub colony:Colony,pub water:bool,pub output:u32}
#[contracttype]
#[derive(Clone,Debug,Eq,PartialEq)]
pub struct BreedPlan{pub mother:Animal,pub father:Animal,pub ready:u64,pub cost:u32,pub input:Symbol}

use soroban_sdk::{contractclient,contracttype,Address,Env,Symbol,Vec};
#[contractclient(name="RulesClient")]
pub trait RulesInterface{
    fn version(e:Env)->u32;
    fn animal_step(e:Env,animal:Animal,action:AnimalAction,feed:Symbol,locked:bool,tired:bool)->Result<AnimalPlan,WorldError>;
    fn bee_step(e:Env,colony:Colony,action:BeeAction,smoker:bool)->Result<BeePlan,WorldError>;
    fn bee_project(e:Env,colony:Colony)->Colony;
    fn breed_plan(e:Env,mother:Animal,father:Animal)->Result<BreedPlan,WorldError>;
    fn split_ready(e:Env,colony:Colony)->bool;
    fn field_env(e:Env,crop:Crop,soil:u32,fenced:bool)->FieldEnvironment;
    fn weather(e:Env)->(Weather,u64);
    fn initial_coin(e:Env)->u32;
    fn npc_remaining(e:Env,earned:u32)->u32;
    fn fertilizer_limit(e:Env,role:Role)->u32;
    fn emergency_food(e:Env)->(u32,u64,u32);
    fn stake_policy(e:Env)->StakeTerms;
    fn stake_eligible(e:Env,amount:i128,started:u64,unlock:u64,now:u64)->bool;
    fn cosmetic_slot(e:Env,item:Symbol)->Option<u32>;
    fn cosmetic_pack(e:Env,item:Symbol)->Option<(u32,i128,Vec<Symbol>)>;
    fn starter(e:Env,role:Role)->Starter;
    fn crop(e:Env,item:Symbol)->Option<(Symbol,u64,u32)>;
    fn recipe(e:Env,item:Symbol)->Option<Recipe>;
    fn quote(e:Env,item:Symbol)->(u32,u32);
    fn tool_role(e:Env,item:Symbol)->Option<Role>;
    fn tool_uses(e:Env,item:Symbol)->Option<u32>;
    fn equipment(e:Env,item:Symbol)->Option<EquipmentRecipe>;
    fn cafe_cap(e:Env,item:Symbol)->u32;
    fn meal(e:Env,item:Symbol)->Option<(u32,u32,u32,u32)>;
    fn pack(e:Env,item:Symbol)->Option<ProductivePack>;
}
#[contracttype]
#[derive(Clone)]
enum Binding{WorldRules}
pub(crate) fn initialize(e:&Env,a:Address){
    if a==e.current_contract_address()||RulesClient::new(e,&a).version()!=3{soroban_sdk::panic_with_error!(e,WorldError::Unavailable);}
    e.storage().instance().set(&Binding::WorldRules,&a);
}
pub fn address(e:&Env)->Address{
    e.storage().instance().get(&Binding::WorldRules).unwrap_or_else(||soroban_sdk::panic_with_error!(e,WorldError::Unavailable))
}
pub fn client(e:&Env)->RulesClient<'_>{RulesClient::new(e,&address(e))}
