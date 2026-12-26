//! Auxiliary V016 actions. World keeps player inventory; this entry stays
//! fail-closed until the matching World stock helper is invoked by a later
//! candidate that still fits the World size cap.
use crate::MarketError;
use soroban_sdk::{Address,Env,Val,Vec};
pub fn execute(e:&Env,actor:Address,opcode:u32,args:Vec<Val>)->Result<u32,MarketError>{
    let _=(e,actor,opcode,args);
    Err(MarketError::Unavailable)
}
