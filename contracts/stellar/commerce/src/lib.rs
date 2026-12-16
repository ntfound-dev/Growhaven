#![no_std]
//! Order/barter records and transition validation. No access to Coin or assets.
use soroban_sdk::{contract,contractimpl,contracterror,contracttype,contractevent,Address,Env,Symbol,TryFromVal,IntoVal,Val};
const MAX_BALANCE:u32=1_000_000_000;
#[contracterror]
#[derive(Clone,Copy,Debug,Eq,PartialEq,PartialOrd,Ord)]
#[repr(u32)]
pub enum MarketError{Arithmetic=6,InvalidQuantity=8,InvalidItem=11,Unavailable=12}
#[contracttype]
#[derive(Clone,Debug,Eq,PartialEq)]
pub enum MarketStatus { Open, Accepted, Completed, Cancelled, Expired }
#[contracttype]
#[derive(Clone,Debug,Eq,PartialEq)]
pub enum SellerState { None, Assigned(Address) }
#[contracttype]
#[derive(Clone,Debug,Eq,PartialEq)]
pub struct Order {
    pub id:u32,pub buyer:Address,pub seller:SellerState,pub item:Symbol,
    pub quantity:u32,pub reward:u32,pub deadline:u64,pub status:MarketStatus,pub workshop:bool,
}
#[contracttype]
#[derive(Clone,Debug,Eq,PartialEq)]
pub struct Barter {
    pub id:u32,pub maker:Address,pub taker:SellerState,pub give:Symbol,pub want:Symbol,
    pub give_qty:u32,pub want_qty:u32,pub deadline:u64,pub status:MarketStatus,
}

#[contracttype]
#[derive(Clone,Debug,Eq,PartialEq)]
pub enum OrderAction{Accept(Address),Deliver(Address),Release(Address),Cancel(Address),Expire}
#[contracttype]
#[derive(Clone,Debug,Eq,PartialEq)]
pub enum BarterAction{Accept(Address),Cancel(Address),Expire}

#[contracttype]
#[derive(Clone)]
enum MarketKey { MarketOrder(u32), MarketBarter(u32), MarketOrderCount, MarketBarterCount }
#[contractevent]
pub struct MarketChanged { #[topic] pub id:u32, #[topic] pub kind:Symbol, pub status:MarketStatus }
fn emit(e:&Env,id:u32,kind:&str,status:MarketStatus){MarketChanged{id,kind:Symbol::new(e,kind),status}.publish(e);}
fn touch(e:&Env,key:&MarketKey){
    let ttl=518400u32.min(e.storage().max_ttl());
    if ttl>1{e.storage().persistent().extend_ttl(key,ttl/2,ttl);}
}
fn get<T:TryFromVal<Env,Val>>(e:&Env,key:&MarketKey)->Option<T>{
    let v=e.storage().persistent().get(key);if v.is_some(){touch(e,key);}v
}
fn set<T:IntoVal<Env,Val>>(e:&Env,key:&MarketKey,v:&T){e.storage().persistent().set(key,v);touch(e,key);}
fn next(e:&Env,key:&MarketKey)->Result<u32,MarketError>{
    get::<u32>(e,key).unwrap_or(0).checked_add(1).filter(|v|*v<=MAX_BALANCE).ok_or(MarketError::Arithmetic)
}

pub fn order(e:&Env,id:u32)->Option<Order>{get(e,&MarketKey::MarketOrder(id))}
pub fn barter(e:&Env,id:u32)->Option<Barter>{get(e,&MarketKey::MarketBarter(id))}
fn save_order(e:&Env,o:&Order){set(e,&MarketKey::MarketOrder(o.id),o);emit(e,o.id,"order",o.status.clone());}
fn save_barter(e:&Env,b:&Barter){set(e,&MarketKey::MarketBarter(b.id),b);emit(e,b.id,"barter",b.status.clone());}


#[contracttype]
#[derive(Clone)]
enum Binding{CommerceWorld}
fn world(e:&Env)->Address{e.storage().instance().get(&Binding::CommerceWorld).unwrap_or_else(||soroban_sdk::panic_with_error!(e,MarketError::Unavailable))}
fn deadline(e:&Env,n:u32,ttl:u64)->Result<u64,MarketError>{
    if n==0||n>100||!(60..=604800).contains(&ttl){return Err(MarketError::InvalidQuantity);}
    e.ledger().timestamp().checked_add(ttl).ok_or(MarketError::Arithmetic)
}
#[contract]
pub struct Commerce;
#[contractimpl]
impl Commerce{
    pub fn __constructor(e:Env,bound:Address){
        if bound==e.current_contract_address(){soroban_sdk::panic_with_error!(&e,MarketError::Unavailable);}
        e.storage().instance().set(&Binding::CommerceWorld,&bound);
    }
    pub fn world(e:Env)->Address{world(&e)}
    pub fn version(_e:Env)->u32{1}
    pub fn order(e:Env,id:u32)->Option<Order>{order(&e,id)}
    pub fn barter(e:Env,id:u32)->Option<Barter>{barter(&e,id)}
    /// Only World can create an order after reserving escrow and destination capacity.
    pub fn create_order(e:Env,buyer:Address,item:Symbol,n:u32,reward:u32,ttl:u64,workshop:bool)->Result<u32,MarketError>{
        world(&e).require_auth();let end=deadline(&e,n,ttl)?;
        if reward==0||reward>100000{return Err(MarketError::InvalidQuantity);}
        let key=MarketKey::MarketOrderCount;let id=next(&e,&key)?;
        let o=Order{id,buyer,seller:SellerState::None,item,quantity:n,reward,deadline:end,status:MarketStatus::Open,workshop};
        set(&e,&key,&id);save_order(&e,&o);Ok(id)
    }
    // Return previous record, so World applies exactly the escrow associated
    // with this transition. The new record and World changes commit together.
    pub fn change_order(e:Env,id:u32,action:OrderAction)->Result<Order,MarketError>{
        world(&e).require_auth();let prior=order(&e,id).ok_or(MarketError::Unavailable)?;
        let mut o=prior.clone();let live=e.ledger().timestamp()<o.deadline;
        match action{
            OrderAction::Accept(a) if live&&o.status==MarketStatus::Open&&a!=o.buyer=>{o.seller=SellerState::Assigned(a);o.status=MarketStatus::Accepted;}
            OrderAction::Deliver(a) if live&&o.status==MarketStatus::Accepted&&o.seller==SellerState::Assigned(a.clone())=>{o.status=MarketStatus::Completed;}
            OrderAction::Release(a) if live&&o.status==MarketStatus::Accepted&&o.seller==SellerState::Assigned(a.clone())=>{o.seller=SellerState::None;o.status=MarketStatus::Open;}
            OrderAction::Cancel(a) if live&&o.status==MarketStatus::Open&&a==o.buyer=>{o.status=MarketStatus::Cancelled;}
            OrderAction::Expire if !live&&matches!(o.status,MarketStatus::Open|MarketStatus::Accepted)=>{o.status=MarketStatus::Expired;}
            _=>return Err(MarketError::Unavailable)
        }
        save_order(&e,&o);Ok(prior)
    }
    pub fn create_barter(e:Env,maker:Address,give:Symbol,want:Symbol,give_qty:u32,want_qty:u32,ttl:u64)->Result<u32,MarketError>{
        world(&e).require_auth();let end=deadline(&e,give_qty,ttl)?;deadline(&e,want_qty,ttl)?;
        if give==want{return Err(MarketError::InvalidItem);}
        let key=MarketKey::MarketBarterCount;let id=next(&e,&key)?;
        let b=Barter{id,maker,taker:SellerState::None,give,want,give_qty,want_qty,deadline:end,status:MarketStatus::Open};
        set(&e,&key,&id);save_barter(&e,&b);Ok(id)
    }
    /// World-only state transition; returns the previous record for atomic goods settlement.
    pub fn change_barter(e:Env,id:u32,action:BarterAction)->Result<Barter,MarketError>{
        world(&e).require_auth();let prior=barter(&e,id).ok_or(MarketError::Unavailable)?;
        let mut b=prior.clone();let live=e.ledger().timestamp()<b.deadline;
        if b.status!=MarketStatus::Open{return Err(MarketError::Unavailable);}
        match action{
            BarterAction::Accept(a) if live&&a!=b.maker=>{b.taker=SellerState::Assigned(a);b.status=MarketStatus::Completed;}
            BarterAction::Cancel(a) if live&&a==b.maker=>{b.status=MarketStatus::Cancelled;}
            BarterAction::Expire if !live=>{b.status=MarketStatus::Expired;}
            _=>return Err(MarketError::Unavailable)
        }
        save_barter(&e,&b);Ok(prior)
    }
}
