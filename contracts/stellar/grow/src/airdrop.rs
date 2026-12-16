//! Direct airdrop campaigns, not a proof of unique identity. Fixed category
//! caps; reservation includes paid tokens and returns only unused budget.
use crate::{distribution::{self,DistributionError},UNIT};
use soroban_sdk::{contracttype,contractevent,Address,Env,BytesN,Symbol,TryFromVal,IntoVal,Val};
use stellar_tokens::fungible::{Base,emit_transfer};
#[contracttype]
#[derive(Clone,Debug,Eq,PartialEq)]
pub struct Category{pub cap:i128,pub reserved:i128,pub paid:i128}
#[contracttype]
#[derive(Clone,Debug,Eq,PartialEq)]
pub struct Campaign{pub category:u32,pub budget:i128,pub wallet_limit:i128,pub opens:u64,pub closes:u64,pub snapshot:BytesN<32>,pub assigned:i128,pub paid:i128,pub closed:bool}
#[contracttype]
#[derive(Clone,Debug,Eq,PartialEq)]
pub struct DropGrant{pub amount:i128,pub claimed:bool}
#[contracttype]
#[derive(Clone)]
enum Key{DropCount,DropCategory(u32),DropCampaign(u32),DropEntitlement(u32,Address)}
#[contractevent]
pub struct AirdropPaid{#[topic]pub id:u32,#[topic]pub owner:Address,pub amount:i128}
fn now(e:&Env)->u64{e.ledger().timestamp()}
fn touch(e:&Env,k:&Key){let t=518400u32.min(e.storage().max_ttl());if t>1{e.storage().persistent().extend_ttl(k,t/2,t);}}
fn get<T:TryFromVal<Env,Val>>(e:&Env,k:&Key)->Option<T>{let v=e.storage().persistent().get(k);if v.is_some(){touch(e,k);}v}
fn set<T:IntoVal<Env,Val>>(e:&Env,k:&Key,v:&T){e.storage().persistent().set(k,v);touch(e,k);}
pub fn category(e:&Env,k:u32)->Option<Category>{
    let cap=match k{0=>2_000_000,1=>1_000_000,2=>750_000,3=>750_000,4=>500_000,_=>return None}*UNIT;
    Some(get(e,&Key::DropCategory(k)).unwrap_or(Category{cap,reserved:0,paid:0}))
}
pub fn campaign(e:&Env,id:u32)->Option<Campaign>{get(e,&Key::DropCampaign(id))}
pub fn grant(e:&Env,id:u32,o:&Address)->Option<DropGrant>{get(e,&Key::DropEntitlement(id,o.clone()))}
/// Reserves budget against both the category cap and the shared airdrop pool before accepting registrations.
pub fn create(e:&Env,k:u32,budget:i128,limit:i128,opens:u64,closes:u64,snapshot:BytesN<32>)->Result<u32,DistributionError>{
    let cfg=distribution::config(e);cfg.controller.require_auth();
    let mut cat=category(e,k).ok_or(DistributionError::InvalidPool)?;
    if opens<cfg.launch||opens<=now(e)||closes<=opens||budget<=0||limit<=0||limit>budget||snapshot==BytesN::from_array(e,&[0;32]){return Err(DistributionError::InvalidConfig);}
    if budget>cat.cap-cat.reserved{return Err(DistributionError::CapExceeded);}
    let id=get::<u32>(e,&Key::DropCount).unwrap_or(0).checked_add(1).filter(|n|*n<=256).ok_or(DistributionError::CapExceeded)?;
    let pool=Symbol::new(e,"airdrop");let p=distribution::reserve(e,&pool,budget)?;
    cat.reserved+=budget;distribution::store_pool(e,&pool,&p);set(e,&Key::DropCategory(k),&cat);
    set(e,&Key::DropCampaign(id),&Campaign{category:k,budget,wallet_limit:limit,opens,closes,snapshot,assigned:0,paid:0,closed:false});set(e,&Key::DropCount,&id);Ok(id)
}
pub fn register(e:&Env,id:u32,o:Address,n:i128)->Result<(),DistributionError>{
    distribution::config(e).controller.require_auth();
    let mut c=campaign(e,id).ok_or(DistributionError::Unavailable)?;
    if c.closed||now(e)>=c.opens||o==e.current_contract_address()||grant(e,id,&o).is_some(){return Err(DistributionError::Unavailable);}
    if n<=0||n>c.wallet_limit||n>c.budget-c.assigned{return Err(DistributionError::CapExceeded);}
    c.assigned+=n;set(e,&Key::DropCampaign(id),&c);set(e,&Key::DropEntitlement(id,o),&DropGrant{amount:n,claimed:false});Ok(())
}
/// A claim consumes its entitlement once; campaign, category and pool accounting must remain consistent.
pub fn claim(e:&Env,id:u32,o:Address)->Result<i128,DistributionError>{
    o.require_auth();let mut c=campaign(e,id).ok_or(DistributionError::Unavailable)?;
    let mut g=grant(e,id,&o).ok_or(DistributionError::Unavailable)?;
    if c.closed||now(e)<c.opens||now(e)>=c.closes||g.claimed{return Err(DistributionError::Unavailable);}
    let mut cat=category(e,c.category).ok_or(DistributionError::InvalidPool)?;
    let k=Symbol::new(e,"airdrop");let mut p=distribution::pool(e,&k).ok_or(DistributionError::InvalidPool)?;
    let n=g.amount;
    if n<=0||n>c.assigned-c.paid||n>c.budget-c.paid||n>cat.reserved-cat.paid||n>p.assigned-p.released{return Err(DistributionError::CapExceeded);}
    let vault=e.current_contract_address();Base::update(e,Some(&vault),Some(&o),n);emit_transfer(e,&vault,&o,None,n);
    c.paid+=n;cat.paid+=n;p.released+=n;g.claimed=true;
    distribution::store_pool(e,&k,&p);set(e,&Key::DropCategory(c.category),&cat);set(e,&Key::DropCampaign(id),&c);set(e,&Key::DropEntitlement(id,o.clone()),&g);
    AirdropPaid{id,owner:o,amount:n}.publish(e);Ok(n)
}
/// Anyone may close an expired campaign. Only unpaid reservation is returned to the available budget.
pub fn close(e:&Env,id:u32)->Result<(),DistributionError>{
    let mut c=campaign(e,id).ok_or(DistributionError::Unavailable)?;
    if c.closed||now(e)<c.closes{return Err(DistributionError::Unavailable);}
    let mut cat=category(e,c.category).ok_or(DistributionError::InvalidPool)?;
    let k=Symbol::new(e,"airdrop");let mut p=distribution::pool(e,&k).ok_or(DistributionError::InvalidPool)?;
    let unused=c.budget-c.paid;
    if unused<0||unused>cat.reserved-cat.paid||unused>p.assigned-p.released{return Err(DistributionError::Arithmetic);}
    cat.reserved-=unused;p.assigned-=unused;c.closed=true;
    distribution::store_pool(e,&k,&p);set(e,&Key::DropCategory(c.category),&cat);set(e,&Key::DropCampaign(id),&c);Ok(())
}
