//! Fixed reserve distribution. No public mint, no mutable controller, no
//! arbitrary reserve withdrawal. Every entitlement reserves its pool cap.
use crate::{policy,vested,Allocation,UNIT,MONTH};
use soroban_sdk::{contracttype,contracterror,contractevent,Address,Env,Symbol,BytesN,TryFromVal,IntoVal,Val};
use stellar_tokens::fungible::{Base,emit_transfer};
#[contracterror]
#[derive(Clone,Copy,Debug,Eq,PartialEq,PartialOrd,Ord)]
#[repr(u32)]
pub enum DistributionError{InvalidConfig=1,InvalidPool=2,Unavailable=3,InvalidAmount=4,CapExceeded=5,NothingVested=6,InvalidRound=7,DuplicateReference=8,Arithmetic=9}
#[contracttype]
#[derive(Clone,Debug,Eq,PartialEq)]
pub struct DistributionConfig{pub controller:Address,pub registrar:Address,pub launch:u64}
#[contracttype]
#[derive(Clone,Debug,Eq,PartialEq)]
pub struct PoolState{pub cap:i128,pub assigned:i128,pub released:i128}
#[contracttype]
#[derive(Clone,Debug,Eq,PartialEq)]
pub struct Grant{pub amount:i128,pub start:u64,pub released:i128}
#[contracttype]
#[derive(Clone,Debug,Eq,PartialEq)]
pub struct InvestorRound{pub cap:i128,pub opens:u64,pub closes:u64,pub assigned:i128,pub paid:i128,pub closed:bool}
#[contracttype]
#[derive(Clone)]
enum Key{DistConfig,DistPool(Symbol),DistGrant(Symbol,Address),DistRound(u32),DistInvestor(u32,Address),DistDigest(BytesN<32>)}
#[contractevent]
pub struct GrantReleased{#[topic]pub pool:Symbol,#[topic]pub beneficiary:Address,pub amount:i128}
fn now(e:&Env)->u64{e.ledger().timestamp()}
fn touch(e:&Env,k:&Key){let t=518400u32.min(e.storage().max_ttl());if t>1{e.storage().persistent().extend_ttl(k,t/2,t);}}
fn get<T:TryFromVal<Env,Val>>(e:&Env,k:&Key)->Option<T>{let v=e.storage().persistent().get(k);if v.is_some(){touch(e,k);}v}
fn set<T:IntoVal<Env,Val>>(e:&Env,k:&Key,v:&T){e.storage().persistent().set(k,v);touch(e,k);}
pub fn initialize(e:&Env,controller:Address,registrar:Address,launch:u64){
    if controller==registrar||controller==e.current_contract_address()||registrar==e.current_contract_address()||launch==0||launch<=now(e){soroban_sdk::panic_with_error!(e,DistributionError::InvalidConfig);}
    controller.require_auth();registrar.require_auth();
    set(e,&Key::DistConfig,&DistributionConfig{controller,registrar,launch});
}
pub fn config(e:&Env)->DistributionConfig{get(e,&Key::DistConfig).unwrap_or_else(||soroban_sdk::panic_with_error!(e,DistributionError::InvalidConfig))}
fn allocation(e:&Env,k:&Symbol)->Option<Allocation>{policy(e).iter().find(|a|a.name==*k)}
pub fn pool(e:&Env,k:&Symbol)->Option<PoolState>{
    let a=allocation(e,k)?;Some(get(e,&Key::DistPool(k.clone())).unwrap_or(PoolState{cap:a.amount,assigned:0,released:0}))
}
pub fn grant(e:&Env,k:&Symbol,o:&Address)->Option<Grant>{get(e,&Key::DistGrant(k.clone(),o.clone()))}
/// Enforces the pool reservation cap. The caller must persist the returned state atomically with its entitlement.
pub(crate) fn reserve(e:&Env,k:&Symbol,amount:i128)->Result<PoolState,DistributionError>{
    if amount<=0{return Err(DistributionError::InvalidAmount);}
    let mut p=pool(e,k).ok_or(DistributionError::InvalidPool)?;
    if amount>p.cap-p.assigned{return Err(DistributionError::CapExceeded);}
    p.assigned+=amount;Ok(p)
}
fn valid_recipient(e:&Env,o:&Address)->bool{*o!=e.current_contract_address()}
fn generic(e:&Env,k:&Symbol)->bool{
    ["player_rewards","public_presale","developer","marketing","partnership"].iter().any(|n|*k==Symbol::new(e,n))
}
pub fn register(e:&Env,k:Symbol,o:Address,n:i128)->Result<(),DistributionError>{
    let c=config(e);c.controller.require_auth();
    if !generic(e,&k){return Err(DistributionError::InvalidPool);}
    if now(e)>=c.launch||!valid_recipient(e,&o)||grant(e,&k,&o).is_some(){return Err(DistributionError::Unavailable);}
    let p=reserve(e,&k,n)?;set(e,&Key::DistPool(k.clone()),&p);
    set(e,&Key::DistGrant(k,o),&Grant{amount:n,start:c.launch,released:0});Ok(())
}
/// Transfers from the fixed reserve, not minting. Grant and pool release counters must commit in the same invocation.
fn release(e:&Env,k:&Symbol,o:&Address,g:&mut Grant,mut a:Allocation)->Result<i128,DistributionError>{
    a.amount=g.amount;let n=vested(&a,g.start,now(e))-g.released;
    if n<=0{return Err(DistributionError::NothingVested);}
    let mut p=pool(e,k).ok_or(DistributionError::InvalidPool)?;
    if n>p.assigned-p.released||n>p.cap-p.released{return Err(DistributionError::CapExceeded);}
    let vault=e.current_contract_address();
    Base::update(e,Some(&vault),Some(o),n);emit_transfer(e,&vault,o,None,n);
    g.released+=n;p.released+=n;set(e,&Key::DistPool(k.clone()),&p);
    GrantReleased{pool:k.clone(),beneficiary:o.clone(),amount:n}.publish(e);Ok(n)
}
pub fn claim(e:&Env,k:Symbol,o:Address)->Result<i128,DistributionError>{
    o.require_auth();if !generic(e,&k){return Err(DistributionError::InvalidPool);}
    let mut g=grant(e,&k,&o).ok_or(DistributionError::Unavailable)?;
    let n=release(e,&k,&o,&mut g,allocation(e,&k).ok_or(DistributionError::InvalidPool)?)?;
    set(e,&Key::DistGrant(k,o),&g);Ok(n)
}
fn round_cap(id:u32)->Option<i128>{match id{1=>Some(1_000_000*UNIT),2=>Some(2_000_000*UNIT),3=>Some(3_000_000*UNIT),4=>Some(2_500_000*UNIT),5=>Some(1_500_000*UNIT),_=>None}}
pub fn round(e:&Env,id:u32)->Option<InvestorRound>{get(e,&Key::DistRound(id))}
pub fn open_round(e:&Env,id:u32,opens:u64,closes:u64)->Result<(),DistributionError>{
    let c=config(e);c.controller.require_auth();
    let cap=round_cap(id).ok_or(DistributionError::InvalidRound)?;
    if opens<now(e)||opens==0||closes<=opens||round(e,id).is_some(){return Err(DistributionError::InvalidRound);}
    set(e,&Key::DistRound(id),&InvestorRound{cap,opens,closes,assigned:0,paid:0,closed:false});Ok(())
}
pub fn investor_grant(e:&Env,id:u32,o:&Address)->Option<Grant>{get(e,&Key::DistInvestor(id,o.clone()))}
pub fn register_investor(e:&Env,id:u32,o:Address,n:i128,start:u64,digest:BytesN<32>)->Result<(),DistributionError>{
    let c=config(e);c.registrar.require_auth();let t=now(e);
    let mut r=round(e,id).ok_or(DistributionError::InvalidRound)?;
    if r.closed||t<r.opens||t>=r.closes||start<t||!valid_recipient(e,&o)||o==c.registrar||investor_grant(e,id,&o).is_some(){return Err(DistributionError::Unavailable);}
    if digest==BytesN::from_array(e,&[0;32])||get::<bool>(e,&Key::DistDigest(digest.clone())).is_some(){return Err(DistributionError::DuplicateReference);}
    if n<=0{return Err(DistributionError::InvalidAmount);}if n>r.cap-r.assigned{return Err(DistributionError::CapExceeded);}
    let k=Symbol::new(e,"private_investor");let p=reserve(e,&k,n)?;
    r.assigned+=n;set(e,&Key::DistRound(id),&r);set(e,&Key::DistPool(k),&p);
    set(e,&Key::DistInvestor(id,o),&Grant{amount:n,start,released:0});set(e,&Key::DistDigest(digest),&true);Ok(())
}
pub fn claim_investor(e:&Env,id:u32,o:Address)->Result<i128,DistributionError>{
    o.require_auth();let mut r=round(e,id).ok_or(DistributionError::InvalidRound)?;
    let mut g=investor_grant(e,id,&o).ok_or(DistributionError::Unavailable)?;
    let k=Symbol::new(e,"private_investor");
    let a=Allocation{name:k.clone(),amount:g.amount,initial_percent:0,cliff:12*MONTH,duration:36*MONTH,enabled:true};
    let n=release(e,&k,&o,&mut g,a)?;
    if n>r.assigned-r.paid{return Err(DistributionError::CapExceeded);}
    r.paid+=n;set(e,&Key::DistRound(id),&r);set(e,&Key::DistInvestor(id,o),&g);Ok(n)
}
/// Permissionless after the registration deadline; existing investor vesting claims remain available.
pub fn close_round(e:&Env,id:u32)->Result<(),DistributionError>{
    let mut r=round(e,id).ok_or(DistributionError::InvalidRound)?;
    if r.closed||now(e)<r.closes{return Err(DistributionError::Unavailable);}
    r.closed=true;set(e,&Key::DistRound(id),&r);Ok(())
}

pub(crate) fn store_pool(e:&Env,k:&Symbol,p:&PoolState){set(e,&Key::DistPool(k.clone()),p);}
