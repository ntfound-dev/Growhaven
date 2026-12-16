//! Gno ranch feed and compost: one timed job of each type.
use crate::{player::{active,consume,credit,save},production,Role,WorldError};
use soroban_sdk::{contracttype,Address,Env,Symbol};
#[contracttype]
#[derive(Clone,Debug,Eq,PartialEq)]
pub struct ProcessJob{pub output:Symbol,pub amount:u32,pub ready:u64}
fn sym(e:&Env,n:&str)->Symbol{Symbol::new(e,n)}
pub fn feed(e:&Env,o:&Address,kind:Symbol,batches:u32)->Result<(),WorldError>{
    let mut p=active(e,o,Some(Role::Rancher))?;let key=sym(e,"feed");
    if !(1..=3).contains(&batches)||p.processing.contains_key(key.clone()){return Err(WorldError::Unavailable);}
    let (first,n,second,m,seconds)=if kind==sym(e,"hay"){("grass",2,"",0,60u64)}else if kind==sym(e,"poultryFeed"){("corn",1,"wheat",1,90)}else if kind==sym(e,"cattleFeed"){("hay",2,"corn",1,120)}else{return Err(WorldError::InvalidItem);};
    consume(&mut p,sym(e,first),n*batches)?;if m>0{consume(&mut p,sym(e,second),m*batches)?;}
    let ready=e.ledger().timestamp().checked_add(seconds*u64::from(batches)).ok_or(WorldError::Arithmetic)?;
    p.processing.set(key,ProcessJob{output:kind,amount:2*batches,ready});production::work(&mut p);save(e,o,&p);Ok(())
}
pub fn compost(e:&Env,o:&Address,hen:u32,cow:u32)->Result<(),WorldError>{
    let mut p=active(e,o,Some(Role::Rancher))?;let key=sym(e,"compost");
    let n=hen.checked_add(cow).ok_or(WorldError::Arithmetic)?;
    if !(1..=6).contains(&n)||p.processing.contains_key(key.clone()){return Err(WorldError::Unavailable);}
    if hen>0{consume(&mut p,sym(e,"henManure"),hen)?;}if cow>0{consume(&mut p,sym(e,"cowManure"),cow)?;}
    let ready=e.ledger().timestamp().checked_add(60).ok_or(WorldError::Arithmetic)?;
    p.processing.set(key,ProcessJob{output:sym(e,"fertilizer"),amount:n,ready});production::work(&mut p);save(e,o,&p);Ok(())
}
pub fn collect(e:&Env,o:&Address,compost:bool)->Result<(),WorldError>{
    let mut p=active(e,o,Some(Role::Rancher))?;let key=sym(e,if compost{"compost"}else{"feed"});
    let j=p.processing.get(key.clone()).ok_or(WorldError::Unavailable)?;
    if e.ledger().timestamp()<j.ready{return Err(WorldError::NotReady);}
    credit(&mut p,j.output,j.amount)?;p.processing.remove(key);crate::daily::produced(e,&mut p);production::work(&mut p);save(e,o,&p);Ok(())
}
