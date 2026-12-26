//! World escrow remains authoritative. Commerce owns order/barter state machines.
use crate::{player::{active,read,save,consume,credit,check_capacity,credit_coin}, production::recipe, Player, Role, RoleState, WorldError};
use soroban_sdk::{contracttype,contractclient,Address,Env,Symbol,Val,Vec};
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

#[contractclient(name="CommerceClient")]
pub trait CommerceInterface{
    fn world(e:Env)->Address;
    fn version(e:Env)->u32;
    fn order(e:Env,id:u32)->Option<Order>;
    fn barter(e:Env,id:u32)->Option<Barter>;
    fn create_order(e:Env,buyer:Address,item:Symbol,n:u32,reward:u32,ttl:u64,workshop:bool)->Result<u32,WorldError>;
    fn change_order(e:Env,id:u32,action:OrderAction)->Result<Order,WorldError>;
    fn create_barter(e:Env,maker:Address,give:Symbol,want:Symbol,give_qty:u32,want_qty:u32,ttl:u64)->Result<u32,WorldError>;
    fn change_barter(e:Env,id:u32,action:BarterAction)->Result<Barter,WorldError>;
    fn execute(e:Env,actor:Address,opcode:u32,args:Vec<Val>,player:Player,other:Option<Player>)->Result<(Player,Option<Player>,u32),WorldError>;
    fn vehicle(e:Env,owner:Address)->Option<Vehicle>;
    fn set_vehicle(e:Env,owner:Address,vehicle:Option<Vehicle>)->Result<(),WorldError>;
    fn grow_listing(e:Env,id:u32)->Option<GrowListing>;
    fn grow_order(e:Env,id:u32)->Option<GrowOrder>;
    fn grow_offer(e:Env,provider:Address,item:Symbol)->Option<GrowOffer>;
}
#[contracttype]
#[derive(Clone,Debug,Eq,PartialEq)]
pub struct GrowListing{pub id:u32,pub seller:Address,pub item:Symbol,pub quantity:u32,pub amount:i128,pub deadline:u64,pub status:u32}
#[contracttype]
#[derive(Clone,Debug,Eq,PartialEq)]
pub struct GrowOrder{pub id:u32,pub buyer:Address,pub seller:Option<Address>,pub item:Symbol,pub quantity:u32,pub amount:i128,pub deadline:u64,pub workshop:bool,pub status:u32}
#[contracttype]
#[derive(Clone,Debug,Eq,PartialEq)]
pub struct GrowOffer{pub amount:i128,pub deadline:u64,pub revision:u64}
#[contracttype]
#[derive(Clone,Debug,Eq,PartialEq)]
pub struct Vehicle{pub id:u32,pub uses:u32}
#[contracttype]
#[derive(Clone)]
enum Binding{WorldCommerce}
pub(crate) fn initialize(e:&Env,a:Address){
    let c=CommerceClient::new(e,&a);
    if a==e.current_contract_address()||c.world()!=e.current_contract_address()||c.version()!=1{soroban_sdk::panic_with_error!(e,WorldError::Unavailable);}
    e.storage().instance().set(&Binding::WorldCommerce,&a);
}
pub fn address(e:&Env)->Address{
    e.storage().instance().get(&Binding::WorldCommerce).unwrap_or_else(||soroban_sdk::panic_with_error!(e,WorldError::Unavailable))
}
pub(crate) fn client(e:&Env)->CommerceClient<'_>{CommerceClient::new(e,&address(e))}
fn sub(a:u32,b:u32)->Result<u32,WorldError>{a.checked_sub(b).ok_or(WorldError::Arithmetic)}
fn add(a:u32,b:u32)->Result<u32,WorldError>{a.checked_add(b).ok_or(WorldError::Arithmetic)}
fn participant(e:&Env,a:&Address)->Result<Player,WorldError>{
    let p=read(e,a).ok_or(WorldError::MissingCharacter)?;
    if p.property_id==0||p.role==RoleState::Unselected{return Err(WorldError::WrongRole);}Ok(p)
}
pub(crate) fn valid_item(e:&Env,item:&Symbol)->bool{
    if *item==Symbol::new(e,"fence"){return false;}
    // Commodity allowlist only; no NFT/tool listing, seeds or arbitrary symbols.
    let names=["wheat","corn","vegetables","eggs","milk","fertilizer","wood","breakfast","bread","soup","parts","furniture","stone","ironOre","leather","plank","ironIngot","cloth","leatherStrap","poultryFeed","cattleFeed","water","animalMedicine","pesticide","cropMedicine","henManure","cowManure","straw","hay","sugarSyrup","honey","beeswax","tomato","cabbage","carrot","lettuce","bellPepper","pumpkin","herbal","coffee","grass","flower","fiber"];
    names.iter().any(|name|*item==Symbol::new(e,name))||recipe(e,item).is_some()
}

/// Locks buyer Coin and destination capacity before committing the matching Commerce order.
pub fn create_order(e:&Env,buyer:&Address,item:Symbol,n:u32,reward:u32,ttl:u64,workshop:bool)->Result<u32,WorldError>{
    let mut p=active(e,buyer,None)?;
    if !valid_item(e,&item){return Err(WorldError::InvalidItem);}
    if workshop&&(n>3||!recipe(e,&item).is_some_and(|r|r.role==Role::Craftsman)){return Err(WorldError::InvalidItem);}
    if p.open_orders>=10{return Err(WorldError::DailyLimit);}
    check_capacity(&p,n)?;
    p.coin=p.coin.checked_sub(reward).ok_or(WorldError::InsufficientCoin)?;
    p.locked_coin=add(p.locked_coin,reward)?;p.order_reserved=add(p.order_reserved,n)?;p.open_orders+=1;
    let id=client(e).create_order(buyer,&item,&n,&reward,&ttl,&workshop);
    save(e,buyer,&p);Ok(id)
}
pub fn accept_order(e:&Env,seller:&Address,id:u32)->Result<(),WorldError>{
    let mut p=active(e,seller,None)?;
    let o=client(e).change_order(&id,&OrderAction::Accept(seller.clone()));
    if o.workshop&&p.role!=RoleState::Selected(Role::Craftsman){return Err(WorldError::WrongRole);}
    if p.accepted_orders>=3{return Err(WorldError::DailyLimit);}
    p.accepted_orders+=1;save(e,seller,&p);Ok(())
}
/// Consumes seller goods, releases buyer escrow and credits both parties atomically with the Commerce transition.
pub fn deliver_order(e:&Env,seller:&Address,id:u32)->Result<(),WorldError>{
    let mut s=active(e,seller,None)?;let o=client(e).change_order(&id,&OrderAction::Deliver(seller.clone()));
    if o.workshop&&s.role!=RoleState::Selected(Role::Craftsman){return Err(WorldError::WrongRole);}
    let mut b=participant(e,&o.buyer)?;
    consume(&mut s,o.item.clone(),o.quantity)?;
    b.order_reserved=sub(b.order_reserved,o.quantity)?;b.locked_coin=sub(b.locked_coin,o.reward)?;
    credit(&mut b,o.item.clone(),o.quantity)?;credit_coin(&mut s,o.reward)?;
    b.open_orders=sub(b.open_orders,1)?;s.accepted_orders=sub(s.accepted_orders,1)?;
    crate::daily::traded(e,&mut b,&mut s);
    crate::ranking::cash(e,&mut b,-i64::from(o.reward))?;crate::ranking::cash(e,&mut s,i64::from(o.reward))?;
    crate::ranking::community(e,&mut b,&mut s);
    crate::social::record_order(e,&o.buyer,seller,&b,&s,&o.item);
    save(e,&o.buyer,&b);save(e,seller,&s);Ok(())
}
pub fn release_order(e:&Env,seller:&Address,id:u32)->Result<(),WorldError>{
    let mut s=active(e,seller,None)?;client(e).change_order(&id,&OrderAction::Release(seller.clone()));
    s.accepted_orders=sub(s.accepted_orders,1)?;save(e,seller,&s);Ok(())
}
/// Uses the prior authenticated Commerce record, never a caller-supplied reward or recipient.
fn refund(e:&Env,o:Order)->Result<(),WorldError>{
    let mut b=participant(e,&o.buyer)?;
    b.locked_coin=sub(b.locked_coin,o.reward)?;b.order_reserved=sub(b.order_reserved,o.quantity)?;
    b.open_orders=sub(b.open_orders,1)?;credit_coin(&mut b,o.reward)?;
    if o.status==MarketStatus::Accepted{
        let SellerState::Assigned(seller)=o.seller.clone()else{return Err(WorldError::Unavailable);};
        let mut s=participant(e,&seller)?;s.accepted_orders=sub(s.accepted_orders,1)?;save(e,&seller,&s);
    }
    save(e,&o.buyer,&b);Ok(())
}
pub fn cancel_order(e:&Env,buyer:&Address,id:u32)->Result<(),WorldError>{
    buyer.require_auth();let o=client(e).change_order(&id,&OrderAction::Cancel(buyer.clone()));refund(e,o)
}
pub fn expire_order(e:&Env,id:u32)->Result<(),WorldError>{
    let o=client(e).change_order(&id,&OrderAction::Expire);refund(e,o)
}
pub fn create_barter(e:&Env,maker:&Address,give:Symbol,want:Symbol,give_qty:u32,want_qty:u32,ttl:u64)->Result<u32,WorldError>{
    let mut p=active(e,maker,None)?;
    if !valid_item(e,&give)||!valid_item(e,&want){return Err(WorldError::InvalidItem);}
    if p.open_barters>=10{return Err(WorldError::DailyLimit);}
    consume(&mut p,give.clone(),give_qty)?;p.barter_locked=add(p.barter_locked,give_qty)?;p.open_barters+=1;check_capacity(&p,0)?;
    let id=client(e).create_barter(maker,&give,&want,&give_qty,&want_qty,&ttl);save(e,maker,&p);Ok(id)
}
/// Exchanges recorded quantities atomically; a failed debit or capacity check reverts the Commerce transition.
pub fn accept_barter(e:&Env,taker:&Address,id:u32)->Result<(),WorldError>{
    let mut t=active(e,taker,None)?;let b=client(e).change_barter(&id,&BarterAction::Accept(taker.clone()));
    let mut m=participant(e,&b.maker)?;
    consume(&mut t,b.want.clone(),b.want_qty)?;
    m.barter_locked=sub(m.barter_locked,b.give_qty)?;m.open_barters=sub(m.open_barters,1)?;
    credit(&mut t,b.give.clone(),b.give_qty)?;credit(&mut m,b.want.clone(),b.want_qty)?;
    crate::ranking::community(e,&mut t,&mut m);
    save(e,taker,&t);save(e,&b.maker,&m);Ok(())
}
fn return_barter(e:&Env,b:Barter)->Result<(),WorldError>{
    let mut m=participant(e,&b.maker)?;
    m.barter_locked=sub(m.barter_locked,b.give_qty)?;m.open_barters=sub(m.open_barters,1)?;
    credit(&mut m,b.give.clone(),b.give_qty)?;save(e,&b.maker,&m);Ok(())
}
pub fn cancel_barter(e:&Env,maker:&Address,id:u32)->Result<(),WorldError>{
    maker.require_auth();let b=client(e).change_barter(&id,&BarterAction::Cancel(maker.clone()));return_barter(e,b)
}
pub fn expire_barter(e:&Env,id:u32)->Result<(),WorldError>{
    let b=client(e).change_barter(&id,&BarterAction::Expire);return_barter(e,b)
}
