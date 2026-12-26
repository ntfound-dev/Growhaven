#![no_std]
//! Order/barter records and transition validation. No access to Coin or assets.
use soroban_sdk::{contract,contractimpl,contracterror,contracttype,contractevent,Address,Env,Symbol,TryFromVal,IntoVal,Val,Vec};
mod play;
mod model;
mod cafe;
mod vehicle;
mod grow;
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
enum MarketKey { MarketOrder(u32), MarketBarter(u32), MarketOrderCount, MarketBarterCount, GrowListing(u32), GrowListingCount, GrowOrder(u32), GrowOrderCount, GrowOffer(Address,Symbol), Leisure(Address), Visit(Address), Vehicle(Address), Decor(Address), Recovery(Address), Season(Address), SeasonPaid(u64), GrowLock(Address,Symbol), WoodReady(Address), GrowSellerCount(Address), GrowBuyCount(Address), GrowSellCount(Address), VehicleSeq }
#[contracttype]
#[derive(Clone,Debug,Eq,PartialEq)]
pub struct LeisureState{pub day:u64,pub restored:u32,pub next:u64}
#[contracttype]
#[derive(Clone,Debug,Eq,PartialEq)]
pub struct Vehicle{pub id:u32,pub uses:u32}
#[contracttype]
#[derive(Clone,Debug,Eq,PartialEq)]
pub struct Decor{pub furniture:soroban_sdk::Map<u32,bool>}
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
pub enum GrowOrderAction{Accept(Address),Deliver(Address),Release(Address),Cancel(Address),Expire}
#[contracttype]
#[derive(Clone,Debug,Eq,PartialEq)]
pub enum AuxCall{
    CreateGrowListing(Address,Symbol,u32,i128,u64),
    CloseGrowListing(u32,Option<Address>,bool),
    SellGrowListing(u32,Address,Address,Symbol,u32,i128,u64),
    GrowListing(u32),
    CreateGrowOrder(Address,Symbol,u32,i128,u64,bool),
    ChangeGrowOrder(u32,GrowOrderAction),
    GrowOrder(u32),
    SetGrowOffer(Address,Symbol,i128,u64),
    GrowOffer(Address,Symbol),
    ApplyLeisure(Address,Symbol,u32),
    SetVisit(Address,bool),
    ClaimRecovery(Address),
    ClaimSeason(Address),
    ToggleFurniture(Address,u32,bool),
    Vehicle(Address),
    ClearVehicle(Address),
    PutVehicle(Address,Vehicle),
    GrowLock(Address,Symbol),
    SetGrowLock(Address,Symbol,u32),
    WoodReady(Address),
    AssignVehicle(Address,u32),
    LockVehicle(Address,bool),
    MoveVehicle(Address,Address,bool),
    BindSettlement(Address),
}
#[contracttype]
#[derive(Clone,Debug,Eq,PartialEq)]
pub enum AuxOut{None,Number(u32),Item(Symbol),Listing(GrowListing),Order(GrowOrder),Offer(GrowOffer),Cart(Vehicle)}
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
enum Binding{CommerceWorld,CommerceSettlement}
fn world(e:&Env)->Address{e.storage().instance().get(&Binding::CommerceWorld).unwrap_or_else(||soroban_sdk::panic_with_error!(e,MarketError::Unavailable))}
pub(crate) fn valid_grow_item(e:&Env,item:&Symbol)->bool{
    let names=["wheat","corn","vegetables","eggs","milk","fertilizer","wood","breakfast","bread","soup","parts","furniture","stone","ironOre","leather","plank","ironIngot","cloth","leatherStrap","poultryFeed","cattleFeed","water","animalMedicine","pesticide","cropMedicine","henManure","cowManure","straw","hay","sugarSyrup","honey","beeswax","tomato","cabbage","carrot","lettuce","bellPepper","pumpkin","herbal","coffee","grass","flower","fiber","tool","henTrough","cowTrough","cafeTable","pancake","omelette","tomatoSoup","cabbageRolls","carrotSoup","gardenSalad","stuffedPepper","pumpkinPie","cornSoup","pizza","sandwich","mineralWater","freshMilk","carrotJuice","tomatoJuice","vegetableSmoothie","pumpkinMilkshake","cornMilk","herbalTea","coffeeDrink","honeyDrink"];
    names.iter().any(|name|*item==Symbol::new(e,name))
}
fn deadline(e:&Env,n:u32,ttl:u64)->Result<u64,MarketError>{
    if n==0||n>100||!(60..=604800).contains(&ttl){return Err(MarketError::InvalidQuantity);}
    e.ledger().timestamp().checked_add(ttl).ok_or(MarketError::Arithmetic)
}
#[contract]
pub struct Commerce;
#[contractimpl]
impl Commerce{
    pub fn __constructor(e:Env,bound:Address,settlement:Address){
        if bound==e.current_contract_address()||settlement==bound||settlement==e.current_contract_address(){soroban_sdk::panic_with_error!(&e,MarketError::Unavailable);}
        e.storage().instance().set(&Binding::CommerceWorld,&bound);
        e.storage().instance().set(&Binding::CommerceSettlement,&settlement);
    }
    pub fn world(e:Env)->Address{world(&e)}
    pub fn settlement(e:Env)->Option<Address>{e.storage().instance().get(&Binding::CommerceSettlement)}
    pub fn bind_settlement(e:Env,bound:Address)->Result<(),MarketError>{
        world(&e).require_auth();
        if bound==e.current_contract_address()||bound==world(&e)||e.storage().instance().has(&Binding::CommerceSettlement){return Err(MarketError::Unavailable);}
        e.storage().instance().set(&Binding::CommerceSettlement,&bound);Ok(())
    }
    pub fn execute(e:Env,actor:Address,opcode:u32,args:Vec<Val>,player:model::Player,other:Option<model::Player>)->Result<(model::Player,Option<model::Player>,u32),MarketError>{play::execute(&e,actor,opcode,args,player,other)}
    pub fn wood_ready(e:Env,owner:Address)->u64{vehicle::wood_ready(&e,&owner)}
    pub fn cart_state(e:Env,owner:Address)->(Option<Vehicle>,u64){(Self::vehicle(e.clone(),owner.clone()),Self::wood_ready(e,owner))}
    pub fn move_vehicle(e:Env,from:Address,to:Address,settlement:bool)->Result<(),MarketError>{vehicle::move_cart(&e,&from,&to,settlement).map(|_|())}
    pub fn assign_vehicle(e:Env,owner:Address,id:u32)->Result<(),MarketError>{vehicle::assign_id(&e,&owner,id)}
    pub fn lock_vehicle(e:Env,owner:Address,on:bool)->Result<(),MarketError>{vehicle::listed_lock(&e,&owner,on)}
    pub fn version(_e:Env)->u32{1}
    pub fn order(e:Env,id:u32)->Option<Order>{order(&e,id)}
    pub fn barter(e:Env,id:u32)->Option<Barter>{barter(&e,id)}
    // Only World can create an order after reserving escrow and destination capacity.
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
    // World-only state transition; returns the previous record for atomic goods settlement.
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
    pub fn grow_listing(e:Env,id:u32)->Option<GrowListing>{get(&e,&MarketKey::GrowListing(id))}
    pub fn grow_order(e:Env,id:u32)->Option<GrowOrder>{get(&e,&MarketKey::GrowOrder(id))}
    pub fn grow_buyer(e:Env,id:u32)->Option<Address>{Self::grow_order(e,id).map(|o|o.buyer)}
    pub fn grow_offer(e:Env,provider:Address,item:Symbol)->Option<GrowOffer>{get(&e,&MarketKey::GrowOffer(provider,item))}
    pub fn create_grow_listing(e:Env,seller:Address,item:Symbol,quantity:u32,amount:i128,ttl:u64)->Result<u32,MarketError>{
        world(&e).require_auth();
        if quantity==0||quantity>100||!(1..=1_000_000_000_000).contains(&amount)||!(60..=604800).contains(&ttl){return Err(MarketError::InvalidQuantity);}
        let count=get::<u32>(&e,&MarketKey::GrowSellerCount(seller.clone())).unwrap_or(0);
        if count>=10{return Err(MarketError::Unavailable);}
        let id=next(&e,&MarketKey::GrowListingCount)?;
        set(&e,&MarketKey::GrowSellerCount(seller.clone()),&(count+1));
        let deadline=e.ledger().timestamp().checked_add(ttl).ok_or(MarketError::Arithmetic)?;
        set(&e,&MarketKey::GrowListingCount,&id);
        set(&e,&MarketKey::GrowListing(id),&GrowListing{id,seller,item,quantity,amount,deadline,status:1});
        Ok(id)
    }
    pub fn close_grow_listing(e:Env,id:u32,seller:Option<Address>,expire:bool)->Result<GrowListing,MarketError>{
        world(&e).require_auth();
        let mut l=get::<GrowListing>(&e,&MarketKey::GrowListing(id)).ok_or(MarketError::Unavailable)?;
        if l.status!=1{return Err(MarketError::Unavailable);}
        if expire{if e.ledger().timestamp()<l.deadline{return Err(MarketError::Unavailable); } l.status=4;}
        else{let a=seller.ok_or(MarketError::Unavailable)?;if a!=l.seller{return Err(MarketError::Unavailable);} l.status=3;}
        set(&e,&MarketKey::GrowListing(id),&l);
        let count=get::<u32>(&e,&MarketKey::GrowSellerCount(l.seller.clone())).unwrap_or(0);
        set(&e,&MarketKey::GrowSellerCount(l.seller.clone()),&count.saturating_sub(1));
        Ok(l)
    }
    pub fn sell_grow_listing(e:Env,id:u32,buyer:Address,seller:Address,item:Symbol,quantity:u32,amount:i128,deadline:u64)->Result<GrowListing,MarketError>{
        world(&e).require_auth();
        let mut l=get::<GrowListing>(&e,&MarketKey::GrowListing(id)).ok_or(MarketError::Unavailable)?;
        if l.status!=1||l.seller!=seller||l.item!=item||l.quantity!=quantity||l.amount!=amount||l.deadline!=deadline||e.ledger().timestamp()>=l.deadline||buyer==seller{return Err(MarketError::Unavailable);}
        l.status=2;set(&e,&MarketKey::GrowListing(id),&l);
        let count=get::<u32>(&e,&MarketKey::GrowSellerCount(seller)).unwrap_or(0);
        set(&e,&MarketKey::GrowSellerCount(l.seller.clone()),&count.saturating_sub(1));
        Ok(l)
    }
    pub fn create_grow_order(e:Env,buyer:Address,item:Symbol,quantity:u32,amount:i128,ttl:u64,workshop:bool)->Result<u32,MarketError>{
        world(&e).require_auth();
        if quantity==0||quantity>100||!(1..=1_000_000_000_000).contains(&amount)||!(60..=604800).contains(&ttl){return Err(MarketError::InvalidQuantity);}
        let id=next(&e,&MarketKey::GrowOrderCount)?;
        let deadline=e.ledger().timestamp().checked_add(ttl).ok_or(MarketError::Arithmetic)?;
        set(&e,&MarketKey::GrowOrderCount,&id);
        set(&e,&MarketKey::GrowOrder(id),&GrowOrder{id,buyer,seller:None,item,quantity,amount,deadline,workshop,status:1});
        Ok(id)
    }
    pub fn change_grow_order(e:Env,id:u32,action:GrowOrderAction)->Result<GrowOrder,MarketError>{
        world(&e).require_auth();
        let prior=get::<GrowOrder>(&e,&MarketKey::GrowOrder(id)).ok_or(MarketError::Unavailable)?;
        let mut o=prior.clone();let live=e.ledger().timestamp()<o.deadline;
        match action{
            GrowOrderAction::Accept(a) if live&&o.status==1&&a!=o.buyer=>{o.seller=Some(a);o.status=2;}
            GrowOrderAction::Deliver(a) if live&&o.status==2&&o.seller.as_ref()==Some(&a)=>{o.status=5;}
            GrowOrderAction::Release(a) if live&&o.status==2&&o.seller.as_ref()==Some(&a)=>{o.seller=None;o.status=1;}
            GrowOrderAction::Cancel(a) if live&&o.status==1&&a==o.buyer=>{o.status=3;}
            GrowOrderAction::Expire if !live&&(o.status==1||o.status==2)=>{o.status=4;}
            _=>return Err(MarketError::Unavailable)
        }
        set(&e,&MarketKey::GrowOrder(id),&o);Ok(prior)
    }
    pub fn set_grow_offer(e:Env,provider:Address,item:Symbol,amount:i128,ttl:u64)->Result<GrowOffer,MarketError>{
        world(&e).require_auth();
        if amount<0||amount>1_000_000_000_000||(amount==0&&ttl!=0)||(amount>0&&!(60..=604800).contains(&ttl)){return Err(MarketError::InvalidQuantity);}
        let prev=get::<GrowOffer>(&e,&MarketKey::GrowOffer(provider.clone(),item.clone())).unwrap_or(GrowOffer{amount:0,deadline:0,revision:0});
        let deadline=if amount>0{e.ledger().timestamp().checked_add(ttl).ok_or(MarketError::Arithmetic)?}else{0};
        let next=GrowOffer{amount,deadline,revision:prev.revision+1};
        set(&e,&MarketKey::GrowOffer(provider,item),&next);Ok(next)
    }
    pub fn leisure(e:Env,owner:Address)->Option<LeisureState>{get(&e,&MarketKey::Leisure(owner))}
    pub fn apply_leisure(e:Env,owner:Address,activity:Symbol,happiness:u32)->Result<u32,MarketError>{
        world(&e).require_auth();
        let mut amount=if activity==Symbol::new(&e,"townFeed"){4}else if activity==Symbol::new(&e,"relax"){6}else{return Err(MarketError::InvalidItem);};
        let day=e.ledger().timestamp()/86400+1;
        let mut s=get::<LeisureState>(&e,&MarketKey::Leisure(owner.clone())).unwrap_or(LeisureState{day,restored:0,next:0});
        if s.day!=day{s.day=day;s.restored=0;}
        let now=e.ledger().timestamp();
        if happiness>=100||s.restored>=12||now<s.next{return Err(MarketError::Unavailable);}
        amount=amount.min(12-s.restored).min(100-happiness);
        s.restored+=amount;s.next=now+300;set(&e,&MarketKey::Leisure(owner),&s);Ok(happiness+amount)
    }
    pub fn set_visit(e:Env,owner:Address,allowed:bool)->Result<(),MarketError>{world(&e).require_auth();set(&e,&MarketKey::Visit(owner),&allowed);Ok(())}
    pub fn claim_recovery(e:Env,owner:Address)->Result<(),MarketError>{
        world(&e).require_auth();
        let day=e.ledger().timestamp()/86400+1;
        if get::<u64>(&e,&MarketKey::Recovery(owner.clone()))==Some(day){return Err(MarketError::Unavailable);}
        set(&e,&MarketKey::Recovery(owner),&day);Ok(())
    }
    pub fn claim_season(e:Env,owner:Address)->Result<Symbol,MarketError>{
        world(&e).require_auth();
        let period=e.ledger().timestamp()/2_419_200;
        if get::<u64>(&e,&MarketKey::Season(owner.clone()))==Some(period+1){return Err(MarketError::Unavailable);}
        let paid=get::<u32>(&e,&MarketKey::SeasonPaid(period)).unwrap_or(0);
        if paid.saturating_add(6)>300{return Err(MarketError::Unavailable);}
        set(&e,&MarketKey::Season(owner),&(period+1));set(&e,&MarketKey::SeasonPaid(period),&(paid+6));
        Ok(Symbol::new(&e,if period%2==1{"wheat"}else{"corn"}))
    }
    pub fn toggle_furniture(e:Env,owner:Address,slot:u32,on:bool)->Result<(),MarketError>{
        world(&e).require_auth();
        if slot>=6{return Err(MarketError::InvalidQuantity);}
        let mut d=get::<Decor>(&e,&MarketKey::Decor(owner.clone())).unwrap_or(Decor{furniture:soroban_sdk::Map::new(&e)});
        if d.furniture.get(slot).unwrap_or(false)==on{return Err(MarketError::Unavailable);}
        if on{d.furniture.set(slot,true);}else{d.furniture.remove(slot);}
        set(&e,&MarketKey::Decor(owner),&d);Ok(())
    }
    pub fn vehicle(e:Env,owner:Address)->Option<Vehicle>{get(&e,&MarketKey::Vehicle(owner))}
    pub fn set_vehicle(e:Env,owner:Address,vehicle:Option<Vehicle>)->Result<(),MarketError>{
        world(&e).require_auth();
        if let Some(v)=vehicle{set(&e,&MarketKey::Vehicle(owner),&v);}else{e.storage().persistent().remove(&MarketKey::Vehicle(owner));}
        Ok(())
    }
    pub fn grow_lock(e:Env,owner:Address,item:Symbol)->u32{get(&e,&MarketKey::GrowLock(owner,item)).unwrap_or(0)}
    pub fn set_grow_lock(e:Env,owner:Address,item:Symbol,n:u32)->Result<(),MarketError>{world(&e).require_auth();set(&e,&MarketKey::GrowLock(owner,item),&n);Ok(())}
    // Single World callback so World does not embed a client stub per auxiliary record.
    pub fn aux(e:Env,call:AuxCall)->Result<AuxOut,MarketError>{
        match call{
            AuxCall::CreateGrowListing(a,b,c,d,f)=>Self::create_grow_listing(e,a,b,c,d,f).map(AuxOut::Number),
            AuxCall::CloseGrowListing(a,b,c)=>Self::close_grow_listing(e,a,b,c).map(AuxOut::Listing),
            AuxCall::SellGrowListing(a,b,c,d,f,g,h)=>Self::sell_grow_listing(e,a,b,c,d,f,g,h).map(AuxOut::Listing),
            AuxCall::GrowListing(id)=>Ok(Self::grow_listing(e,id).map(AuxOut::Listing).unwrap_or(AuxOut::None)),
            AuxCall::CreateGrowOrder(a,b,c,d,f,g)=>Self::create_grow_order(e,a,b,c,d,f,g).map(AuxOut::Number),
            AuxCall::ChangeGrowOrder(a,b)=>Self::change_grow_order(e,a,b).map(AuxOut::Order),
            AuxCall::GrowOrder(id)=>Ok(Self::grow_order(e,id).map(AuxOut::Order).unwrap_or(AuxOut::None)),
            AuxCall::SetGrowOffer(a,b,c,d)=>Self::set_grow_offer(e,a,b,c,d).map(AuxOut::Offer),
            AuxCall::GrowOffer(a,b)=>Ok(Self::grow_offer(e,a,b).map(AuxOut::Offer).unwrap_or(AuxOut::None)),
            AuxCall::ApplyLeisure(a,b,c)=>Self::apply_leisure(e,a,b,c).map(AuxOut::Number),
            AuxCall::SetVisit(a,b)=>Self::set_visit(e,a,b).map(|_|AuxOut::None),
            AuxCall::ClaimRecovery(a)=>Self::claim_recovery(e,a).map(|_|AuxOut::None),
            AuxCall::ClaimSeason(a)=>Self::claim_season(e,a).map(AuxOut::Item),
            AuxCall::ToggleFurniture(a,b,c)=>Self::toggle_furniture(e,a,b,c).map(|_|AuxOut::None),
            AuxCall::Vehicle(a)=>Ok(Self::vehicle(e,a).map(AuxOut::Cart).unwrap_or(AuxOut::None)),
            AuxCall::ClearVehicle(a)=>Self::set_vehicle(e,a,None).map(|_|AuxOut::None),
            AuxCall::PutVehicle(a,b)=>Self::set_vehicle(e,a,Some(b)).map(|_|AuxOut::None),
            AuxCall::GrowLock(a,b)=>Ok(AuxOut::Number(Self::grow_lock(e,a,b))),
            AuxCall::SetGrowLock(a,b,c)=>Self::set_grow_lock(e,a,b,c).map(|_|AuxOut::None),
            AuxCall::WoodReady(a)=>Ok(AuxOut::Number(Self::wood_ready(e,a) as u32)),
            AuxCall::AssignVehicle(a,b)=>Self::assign_vehicle(e,a,b).map(|_|AuxOut::None),
            AuxCall::LockVehicle(a,b)=>Self::lock_vehicle(e,a,b).map(|_|AuxOut::None),
            AuxCall::MoveVehicle(a,b,c)=>Self::move_vehicle(e,a,b,c).map(|_|AuxOut::None),
            AuxCall::BindSettlement(a)=>Self::bind_settlement(e,a).map(|_|AuxOut::None),
        }
    }
}
