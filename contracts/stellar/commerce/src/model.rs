//! Player XDR mirror. Field names and nesting must stay identical to World.
use soroban_sdk::{contracterror,contracttype,Map,String,Symbol,Vec};
#[contracttype] #[derive(Clone,Debug,Eq,PartialEq)]
pub enum Role{Farmer,Rancher,Chef,Craftsman}
#[contracttype] #[derive(Clone,Debug,Eq,PartialEq)]
pub struct Good{pub item:Symbol,pub quantity:u32}
#[contracttype] #[derive(Clone,Debug,Eq,PartialEq)]
pub struct Starter{pub property:Symbol,pub slots:u32,pub tools:Vec<Symbol>,pub animals:Vec<Symbol>,pub supplies:Vec<Good>}
#[contracttype] #[derive(Clone,Debug,Eq,PartialEq)]
pub enum Gender{Male,Female}
#[contracttype] #[derive(Clone,Debug,Eq,PartialEq)]
pub enum RoleState{Unselected,Selected(Role)}
#[contracttype] #[derive(Clone,Debug,Eq,PartialEq)]
pub enum StarterState{Unclaimed,Claimed(Starter)}
#[contracttype] #[derive(Clone,Debug,Eq,PartialEq)]
pub struct CafeTicket{pub id:u32,pub item:Symbol,pub price:u32,pub ready:u64,pub until:u64,pub served:bool}
#[contracttype] #[derive(Clone,Debug,Eq,PartialEq)]
pub struct Cafe{pub open:bool,pub menu:Map<Symbol,u32>,pub tickets:Map<u32,CafeTicket>,pub sequence:u32,pub next_arrival:u64,pub next_npc:u64,pub day:u64,pub npc_count:u32,pub npc_revenue:u32,pub reputation:u32,pub revenue:u64,pub player_orders:u64}
#[contracttype] #[derive(Clone,Debug,Eq,PartialEq)]
pub struct Workshop{pub repair_price:u32,pub installed:Map<Symbol,bool>,pub hen_water:u32,pub cow_water:u32,pub dining_until:u64,pub kitchen_water_at:u64}
#[contracttype] #[derive(Clone,Debug,Eq,PartialEq)]
pub struct BreedingJob{pub mother:u32,pub father:u32,pub ready:u64}
#[contracttype] #[derive(Clone,Debug,Eq,PartialEq)]
pub struct RanchTier{pub rights:Vec<u32>}
#[contracttype] #[derive(Clone,Debug,Eq,PartialEq)]
pub struct Colony{pub hive:u32,pub ready:u64,pub wax_ready:bool,pub watered_until:u64,pub last_update:u64,pub last_split:u64,pub last_smoke:u64,pub last_treatment:u64,pub last_supplement:u64,pub last_queen:u64,pub health:u32,pub population:u32,pub hunger:u32,pub thirst:u32,pub cleanliness:u32,pub strength:u32,pub quality:u32,pub sick:bool}
#[contracttype] #[derive(Clone,Debug,Eq,PartialEq)]
pub struct Apiary{pub water:u32,pub hives:Map<u32,u32>,pub colonies:Map<u32,Colony>}
#[contracttype] #[derive(Clone,Debug,Eq,PartialEq)]
pub struct Activity{pub day:u64,pub completed:u32,pub total:u32,pub traded:bool,pub week:u64,pub weekly:u32}
#[contracttype] #[derive(Clone,Debug,Eq,PartialEq)]
pub struct RankActivity{pub week:u64,pub peers:Vec<u32>,pub cash:i64,pub cash_active:bool}
#[contracttype] #[derive(Clone,Debug,Eq,PartialEq)]
pub struct Crop{pub item:Symbol,pub started:u64,pub ready:u64,pub watered:bool,pub fertilized:bool,pub sprayed:bool,pub treated:bool,pub irrigated:bool}
#[contracttype] #[derive(Clone,Debug,Eq,PartialEq)]
pub enum CropState{Empty,Active(Crop)}
#[contracttype] #[derive(Clone,Debug,Eq,PartialEq)]
pub struct Job{pub item:Symbol,pub ready:u64}
#[contracttype] #[derive(Clone,Debug,Eq,PartialEq)]
pub struct Animal{pub male:bool,pub mature_at:u64,pub growth_feeds:u32,pub last_breed:u64,pub kind:Symbol,pub ready:u64,pub manure_ready:u64,pub manure_amount:u32,pub fed_until:u64,pub watered_until:u64,pub last_update:u64,pub health:u32,pub hunger:u32,pub thirst:u32,pub cleanliness:u32,pub happiness:u32,pub quality:u32,pub sick:bool}
#[contracttype] #[derive(Clone,Debug,Eq,PartialEq)]
pub struct ProcessJob{pub output:Symbol,pub amount:u32,pub ready:u64}
#[contracttype] #[derive(Clone,Debug,Eq,PartialEq)]
pub struct Player{
    pub id:u32,pub username:String,pub gender:Gender,pub role:RoleState,pub starter:StarterState,
    pub property_id:u32,pub character_nft:u32,pub property_nft:u32,pub tool_nfts:Map<Symbol,u32>,pub animal_nfts:Map<u32,u32>,
    pub coin:u32,pub warehouse:u32,pub facility_slots:u32,pub expansions:Map<u32,u32>,
    pub cafe:Cafe,pub workshop:Workshop,pub breeding:Map<Symbol,BreedingJob>,pub ranch_tiers:Map<Symbol,RanchTier>,pub apiary:Apiary,
    pub locked_coin:u32,pub order_reserved:u32,pub barter_locked:u32,pub open_orders:u32,pub accepted_orders:u32,pub open_barters:u32,
    pub inventory:Map<Symbol,u32>,pub tool_charges:Map<Symbol,u32>,
    pub energy:u32,pub satiety:u32,pub hydration:u32,pub happiness:u32,pub water:u32,
    pub activity:Activity,pub rank_activity:RankActivity,
    pub npc_day:u64,pub npc_bought:u32,pub npc_sold:u32,pub npc_earned:u32,pub fertilizer_bought:u32,
    pub crop:CropState,pub fences:Map<u32,u32>,pub land_nfts:Map<u32,u32>,pub extra_crops:Map<u32,CropState>,pub extra_soil:Map<u32,u32>,
    pub processing:Map<Symbol,ProcessJob>,pub soil:u32,pub jobs:Map<u32,Job>,pub animals:Map<u32,Animal>,
    pub next_rest:u64,pub next_drink:u64,pub next_meal:u64,
}
#[contracterror]
#[derive(Clone,Copy,Debug,Eq,PartialEq)]
#[repr(u32)]
pub enum HostError{Unavailable=12}
