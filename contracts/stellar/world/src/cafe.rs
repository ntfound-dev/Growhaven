//! Cafe state remains on Player. Gameplay writes live in Commerce.
use crate::{Player,Role,RoleState};
use soroban_sdk::{contracttype,Env,Map,Symbol};
#[contracttype]
#[derive(Clone,Debug,Eq,PartialEq)]
pub struct CafeTicket {pub id:u32,pub item:Symbol,pub price:u32,pub ready:u64,pub until:u64,pub served:bool}
#[contracttype]
#[derive(Clone,Debug,Eq,PartialEq)]
pub struct Cafe{
    pub open:bool,pub menu:Map<Symbol,u32>,pub tickets:Map<u32,CafeTicket>,
    pub sequence:u32,pub next_arrival:u64,pub next_npc:u64,pub day:u64,
    pub npc_count:u32,pub npc_revenue:u32,pub reputation:u32,pub revenue:u64,pub player_orders:u64,
}
impl Cafe{
    pub(crate) fn new(e:&Env)->Self{Self{open:false,menu:Map::new(e),tickets:Map::new(e),sequence:0,next_arrival:0,next_npc:0,day:0,npc_count:0,npc_revenue:0,reputation:0,revenue:0,player_orders:0}}
}
pub(crate) fn seats(e:&Env,p:&Player)->u32{
    if p.role!=RoleState::Selected(Role::Chef){return 0;}
    (crate::estate::facility_usable(e,p)*2+2*u32::from(crate::equipment::installed(e,p,"cafeTable"))).min(12)
}
