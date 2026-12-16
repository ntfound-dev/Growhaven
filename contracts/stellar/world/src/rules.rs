//! Typed client to constructor-bound, immutable version-2 Rules.
use crate::{Role,Starter,Recipe,EquipmentRecipe,ProductivePack,WorldError};
use soroban_sdk::{contractclient,contracttype,Address,Env,Symbol,Vec};
#[contractclient(name="RulesClient")]
pub trait RulesInterface{
    fn version(e:Env)->u32;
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
    if a==e.current_contract_address()||RulesClient::new(e,&a).version()!=2{soroban_sdk::panic_with_error!(e,WorldError::Unavailable);}
    e.storage().instance().set(&Binding::WorldRules,&a);
}
pub fn address(e:&Env)->Address{
    e.storage().instance().get(&Binding::WorldRules).unwrap_or_else(||soroban_sdk::panic_with_error!(e,WorldError::Unavailable))
}
pub fn client(e:&Env)->RulesClient<'_>{RulesClient::new(e,&address(e))}
