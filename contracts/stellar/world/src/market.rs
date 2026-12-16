//! Gno market.gno Coin orders and continuation.gno barter, adapted to Soroban.
//! All escrow is internal to World. No external token, mint or spend operation.
//! Persistent records and capacity reservations survive ordinary TTL restoration.
use crate::{player::{active,read,save,consume,credit,check_capacity,credit_coin,MAX_BALANCE}, production::recipe, Player, Role, RoleState, WorldError};
use soroban_sdk::{contracttype,contractevent,Address,Env,Symbol,TryFromVal,IntoVal,Val};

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
fn next(e:&Env,key:&MarketKey)->Result<u32,WorldError>{
    get::<u32>(e,key).unwrap_or(0).checked_add(1).filter(|v|*v<=MAX_BALANCE).ok_or(WorldError::Arithmetic)
}
fn sub(a:u32,b:u32)->Result<u32,WorldError>{a.checked_sub(b).ok_or(WorldError::Arithmetic)}
fn add(a:u32,b:u32)->Result<u32,WorldError>{a.checked_add(b).ok_or(WorldError::Arithmetic)}
fn participant(e:&Env,a:&Address)->Result<Player,WorldError>{
    let p=read(e,a).ok_or(WorldError::MissingCharacter)?;
    if p.property_id==0||p.role==RoleState::Unselected{return Err(WorldError::WrongRole);}Ok(p)
}
fn valid_item(e:&Env,item:&Symbol)->bool{
    if *item==Symbol::new(e,"fence"){return false;}
    // Commodity allowlist only; no NFT/tool listing, seeds or arbitrary symbols.
    let names=["wheat","corn","vegetables","eggs","milk","fertilizer","wood","breakfast","bread","soup","parts","furniture","stone","ironOre","leather","plank","ironIngot","cloth","leatherStrap","poultryFeed","cattleFeed","water","animalMedicine","pesticide","cropMedicine","henManure","cowManure","straw","hay","sugarSyrup","honey","beeswax","tomato","cabbage","carrot","lettuce","bellPepper","pumpkin","herbal","coffee","grass","flower","fiber"];
    names.iter().any(|name|*item==Symbol::new(e,name))||recipe(e,item).is_some()
}
fn terms(e:&Env,item:&Symbol,n:u32,ttl:u64)->Result<u64,WorldError>{
    if !valid_item(e,item){return Err(WorldError::InvalidItem);}
    if n==0||n>100||!(60..=604800).contains(&ttl){return Err(WorldError::InvalidQuantity);}
    e.ledger().timestamp().checked_add(ttl).ok_or(WorldError::Arithmetic)
}
pub fn order(e:&Env,id:u32)->Option<Order>{get(e,&MarketKey::MarketOrder(id))}
pub fn barter(e:&Env,id:u32)->Option<Barter>{get(e,&MarketKey::MarketBarter(id))}
fn save_order(e:&Env,o:&Order){set(e,&MarketKey::MarketOrder(o.id),o);emit(e,o.id,"order",o.status.clone());}
fn save_barter(e:&Env,b:&Barter){set(e,&MarketKey::MarketBarter(b.id),b);emit(e,b.id,"barter",b.status.clone());}

pub fn create_order(e:&Env,buyer:&Address,item:Symbol,n:u32,reward:u32,ttl:u64,workshop:bool)->Result<u32,WorldError>{
    let mut p=active(e,buyer,None)?;let deadline=terms(e,&item,n,ttl)?;
    if reward==0||reward>100000{return Err(WorldError::InvalidQuantity);}
    if workshop&&(n>3||!recipe(e,&item).is_some_and(|r|r.role==Role::Craftsman)){return Err(WorldError::InvalidItem);}
    if p.open_orders>=10{return Err(WorldError::DailyLimit);}
    check_capacity(&p,n)?;
    p.coin=p.coin.checked_sub(reward).ok_or(WorldError::InsufficientCoin)?;
    p.locked_coin=add(p.locked_coin,reward)?;p.order_reserved=add(p.order_reserved,n)?;p.open_orders+=1;
    let key=MarketKey::MarketOrderCount;let id=next(e,&key)?;
    let o=Order{id,buyer:buyer.clone(),seller:SellerState::None,item,quantity:n,reward,deadline,status:MarketStatus::Open,workshop};
    set(e,&key,&id);save(e,buyer,&p);save_order(e,&o);Ok(id)
}
pub fn accept_order(e:&Env,seller:&Address,id:u32)->Result<(),WorldError>{
    let mut p=active(e,seller,None)?;let mut o=order(e,id).ok_or(WorldError::Unavailable)?;
    if o.status!=MarketStatus::Open||e.ledger().timestamp()>=o.deadline||o.buyer==*seller{return Err(WorldError::Unavailable);}
    if o.workshop&&p.role!=RoleState::Selected(Role::Craftsman){return Err(WorldError::WrongRole);}
    if p.accepted_orders>=3{return Err(WorldError::DailyLimit);}
    p.accepted_orders+=1;o.seller=SellerState::Assigned(seller.clone());o.status=MarketStatus::Accepted;
    save(e,seller,&p);save_order(e,&o);Ok(())
}
fn assigned(e:&Env,seller:&Address,id:u32)->Result<Order,WorldError>{
    let o=order(e,id).ok_or(WorldError::Unavailable)?;
    if o.status!=MarketStatus::Accepted||o.seller!=SellerState::Assigned(seller.clone())||e.ledger().timestamp()>=o.deadline{return Err(WorldError::Unavailable);}Ok(o)
}
pub fn deliver_order(e:&Env,seller:&Address,id:u32)->Result<(),WorldError>{
    let mut s=active(e,seller,None)?;let mut o=assigned(e,seller,id)?;
    if o.workshop&&s.role!=RoleState::Selected(Role::Craftsman){return Err(WorldError::WrongRole);}
    let mut b=participant(e,&o.buyer)?;
    consume(&mut s,o.item.clone(),o.quantity)?;
    b.order_reserved=sub(b.order_reserved,o.quantity)?;b.locked_coin=sub(b.locked_coin,o.reward)?;
    credit(&mut b,o.item.clone(),o.quantity)?;credit_coin(&mut s,o.reward)?;
    b.open_orders=sub(b.open_orders,1)?;s.accepted_orders=sub(s.accepted_orders,1)?;
    o.status=MarketStatus::Completed;
    crate::daily::traded(e,&mut b,&mut s);
    crate::ranking::cash(e,&mut b,-i64::from(o.reward))?;crate::ranking::cash(e,&mut s,i64::from(o.reward))?;
    crate::ranking::community(e,&mut b,&mut s);
    crate::social::record_order(e,&o.buyer,seller,&b,&s,&o.item);
    save(e,&o.buyer,&b);save(e,seller,&s);save_order(e,&o);Ok(())
}
pub fn release_order(e:&Env,seller:&Address,id:u32)->Result<(),WorldError>{
    let mut s=active(e,seller,None)?;let mut o=assigned(e,seller,id)?;
    s.accepted_orders=sub(s.accepted_orders,1)?;o.seller=SellerState::None;o.status=MarketStatus::Open;
    save(e,seller,&s);save_order(e,&o);Ok(())
}
fn refund(e:&Env,mut o:Order,status:MarketStatus)->Result<(),WorldError>{
    let mut b=participant(e,&o.buyer)?;
    b.locked_coin=sub(b.locked_coin,o.reward)?;b.order_reserved=sub(b.order_reserved,o.quantity)?;
    b.open_orders=sub(b.open_orders,1)?;credit_coin(&mut b,o.reward)?;
    if o.status==MarketStatus::Accepted{
        let SellerState::Assigned(seller)=o.seller.clone()else{return Err(WorldError::Unavailable);};
        let mut s=participant(e,&seller)?;s.accepted_orders=sub(s.accepted_orders,1)?;save(e,&seller,&s);
    }
    o.status=status;save(e,&o.buyer,&b);save_order(e,&o);Ok(())
}
pub fn cancel_order(e:&Env,buyer:&Address,id:u32)->Result<(),WorldError>{
    buyer.require_auth();let o=order(e,id).ok_or(WorldError::Unavailable)?;
    if o.buyer!=*buyer||o.status!=MarketStatus::Open||e.ledger().timestamp()>=o.deadline{return Err(WorldError::Unavailable);}
    refund(e,o,MarketStatus::Cancelled)
}
pub fn expire_order(e:&Env,id:u32)->Result<(),WorldError>{
    let o=order(e,id).ok_or(WorldError::Unavailable)?;
    if !matches!(o.status,MarketStatus::Open|MarketStatus::Accepted)||e.ledger().timestamp()<o.deadline{return Err(WorldError::Unavailable);}
    refund(e,o,MarketStatus::Expired)
}
pub fn create_barter(e:&Env,maker:&Address,give:Symbol,want:Symbol,give_qty:u32,want_qty:u32,ttl:u64)->Result<u32,WorldError>{
    let mut p=active(e,maker,None)?;let deadline=terms(e,&give,give_qty,ttl)?;terms(e,&want,want_qty,ttl)?;
    if give==want{return Err(WorldError::InvalidItem);}if p.open_barters>=10{return Err(WorldError::DailyLimit);}
    consume(&mut p,give.clone(),give_qty)?;p.barter_locked=add(p.barter_locked,give_qty)?;p.open_barters+=1;check_capacity(&p,0)?;
    let key=MarketKey::MarketBarterCount;let id=next(e,&key)?;
    let b=Barter{id,maker:maker.clone(),taker:SellerState::None,give,want,give_qty,want_qty,deadline,status:MarketStatus::Open};
    set(e,&key,&id);save(e,maker,&p);save_barter(e,&b);Ok(id)
}
pub fn accept_barter(e:&Env,taker:&Address,id:u32)->Result<(),WorldError>{
    let mut t=active(e,taker,None)?;let mut b=barter(e,id).ok_or(WorldError::Unavailable)?;
    if b.status!=MarketStatus::Open||e.ledger().timestamp()>=b.deadline||b.maker==*taker{return Err(WorldError::Unavailable);}
    let mut m=participant(e,&b.maker)?;
    consume(&mut t,b.want.clone(),b.want_qty)?;
    m.barter_locked=sub(m.barter_locked,b.give_qty)?;m.open_barters=sub(m.open_barters,1)?;
    credit(&mut t,b.give.clone(),b.give_qty)?;credit(&mut m,b.want.clone(),b.want_qty)?;
    b.status=MarketStatus::Completed;b.taker=SellerState::Assigned(taker.clone());
    crate::ranking::community(e,&mut t,&mut m);
    save(e,taker,&t);save(e,&b.maker,&m);save_barter(e,&b);Ok(())
}
fn return_barter(e:&Env,mut b:Barter,status:MarketStatus)->Result<(),WorldError>{
    let mut m=participant(e,&b.maker)?;
    m.barter_locked=sub(m.barter_locked,b.give_qty)?;m.open_barters=sub(m.open_barters,1)?;
    credit(&mut m,b.give.clone(),b.give_qty)?;b.status=status;
    save(e,&b.maker,&m);save_barter(e,&b);Ok(())
}
pub fn cancel_barter(e:&Env,maker:&Address,id:u32)->Result<(),WorldError>{
    maker.require_auth();let b=barter(e,id).ok_or(WorldError::Unavailable)?;
    if b.maker!=*maker||b.status!=MarketStatus::Open||e.ledger().timestamp()>=b.deadline{return Err(WorldError::Unavailable);}
    return_barter(e,b,MarketStatus::Cancelled)
}
pub fn expire_barter(e:&Env,id:u32)->Result<(),WorldError>{
    let b=barter(e,id).ok_or(WorldError::Unavailable)?;
    if b.status!=MarketStatus::Open||e.ledger().timestamp()<b.deadline{return Err(WorldError::Unavailable);}
    return_barter(e,b,MarketStatus::Expired)
}
