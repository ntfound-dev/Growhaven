//! GROW marketplace, escrow orders, Cafe/repair offers and farm-cart charges.
//! Token movement goes through Settlement. World commits player snapshots.
use crate::{model::{Player,Role,RoleState},GrowListing,GrowOffer,GrowOrder,GrowOrderAction,MarketError,Vehicle};
use soroban_sdk::{contractclient,Address,Env,Symbol};

const MAX_GROW:i128=1_000_000_000_000;
const MAX_LISTINGS:u32=10;
const MAX_ORDERS:u32=10;
const MAX_ACCEPTED:u32=3;

#[contractclient(name="SettleClient")]
pub trait SettleInterface{
    fn commerce_pay(e:Env,buyer:Address,to:Address,amount:i128)->Result<(),MarketError>;
    fn commerce_hold(e:Env,buyer:Address,amount:i128)->Result<(),MarketError>;
    fn commerce_payout(e:Env,to:Address,amount:i128)->Result<(),MarketError>;
    fn treasury(e:Env)->Option<Address>;
}

fn settle(e:&Env)->SettleClient<'_>{SettleClient::new(e,&crate::settlement(e))}
fn stock(p:&Player,item:&Symbol)->u32{p.inventory.get(item.clone()).unwrap_or(0)}
fn take(p:&mut Player,item:Symbol,n:u32)->Result<(),MarketError>{
    let left=stock(p,&item).checked_sub(n).ok_or(MarketError::Unavailable)?;
    if left==0{p.inventory.remove(item);}else{p.inventory.set(item,left);}Ok(())
}
fn give(p:&mut Player,item:Symbol,n:u32)->Result<(),MarketError>{
    let used=p.inventory.iter().try_fold(0u32,|a,(_,q)|a.checked_add(q)).ok_or(MarketError::Arithmetic)?;
    if used.saturating_add(p.order_reserved).saturating_add(p.barter_locked).saturating_add(n)>p.warehouse{return Err(MarketError::Unavailable);}
    p.inventory.set(item.clone(),stock(p,&item).saturating_add(n));Ok(())
}
fn chef_item(e:&Env,item:&Symbol)->bool{
    ["bread","breakfast","soup","pancake","omelette","tomatoSoup","cabbageRolls","carrotSoup","gardenSalad","stuffedPepper","pumpkinPie","cornSoup","pizza","sandwich","mineralWater","freshMilk","carrotJuice","tomatoJuice","vegetableSmoothie","pumpkinMilkshake","cornMilk","herbalTea","coffeeDrink","honeyDrink"].iter().any(|n|*item==Symbol::new(e,n))
}
fn craftsman_item(e:&Env,item:&Symbol)->bool{
    ["parts","furniture","plank","ironIngot","cloth","leatherStrap","henTrough","cowTrough","cafeTable","tool"].iter().any(|n|*item==Symbol::new(e,n))
}
pub fn trade_item(e:&Env,item:&Symbol)->bool{
    if *item==Symbol::new(e,"fence")||*item==Symbol::new(e,"seed"){return false;}
    let names=["wheat","corn","vegetables","eggs","milk","fertilizer","wood","breakfast","bread","soup","parts","furniture","stone","ironOre","leather","plank","ironIngot","cloth","leatherStrap","poultryFeed","cattleFeed","water","animalMedicine","pesticide","cropMedicine","henManure","cowManure","straw","hay","sugarSyrup","honey","beeswax","tomato","cabbage","carrot","lettuce","bellPepper","pumpkin","herbal","coffee","grass","flower","fiber","pancake","omelette","tomatoSoup","cabbageRolls","carrotSoup","gardenSalad","stuffedPepper","pumpkinPie","cornSoup","pizza","sandwich","mineralWater","freshMilk","carrotJuice","tomatoJuice","vegetableSmoothie","pumpkinMilkshake","cornMilk","herbalTea","coffeeDrink","honeyDrink","tool","henTrough","cowTrough","cafeTable"];
    names.iter().any(|n|*item==Symbol::new(e,n))
}
fn meal(e:&Env,p:&mut Player,item:&Symbol)->Result<(),MarketError>{
    let rows=[("breakfast",35,15,0,0),("bread",30,0,0,0),("soup",40,30,0,0),("pancake",35,5,10,3),("omelette",30,0,8,2),("mineralWater",0,35,0,0),("tomatoSoup",40,30,0,0),("cabbageRolls",45,10,5,2),("carrotSoup",35,25,0,1),("gardenSalad",20,15,0,4),("stuffedPepper",40,10,8,2),("pumpkinPie",30,5,10,6),("cornSoup",35,20,5,1),("pizza",50,5,10,4),("sandwich",35,5,8,2),("freshMilk",10,20,5,2),("carrotJuice",5,30,0,2),("tomatoJuice",5,30,0,2),("vegetableSmoothie",15,25,5,3),("pumpkinMilkshake",20,20,8,4),("cornMilk",15,20,5,2),("herbalTea",0,25,5,5),("coffeeDrink",0,15,15,3),("honeyDrink",10,20,10,6)];
    let (_,s,h,en,hap)=rows.iter().find(|(n,_,_,_,_)|*item==Symbol::new(e,n)).ok_or(MarketError::InvalidItem)?;
    if (*s==0||p.satiety>=100)&&(*h==0||p.hydration>=100)&&(*en==0||p.energy>=100)&&(*hap==0||p.happiness>=100){return Err(MarketError::Unavailable);}
    p.satiety=(p.satiety+s).min(100);p.hydration=(p.hydration+h).min(100);p.energy=(p.energy+en).min(100);p.happiness=(p.happiness+hap).min(100);Ok(())
}
fn live_offer(e:&Env,provider:&Address,item:&Symbol,amount:i128,deadline:u64,revision:u64)->Result<GrowOffer,MarketError>{
    let o=crate::Commerce::grow_offer(e.clone(),provider.clone(),item.clone()).ok_or(MarketError::Unavailable)?;
    if o.amount!=amount||o.deadline!=deadline||o.revision!=revision||amount<=0||e.ledger().timestamp()>=deadline{return Err(MarketError::Unavailable);}
    Ok(o)
}
fn require_treasury(e:&Env)->Result<(),MarketError>{
    if settle(e).treasury().is_none(){Err(MarketError::Unavailable)}else{Ok(())}
}

pub fn craft_vehicle(e:&Env,owner:&Address,p:&mut Player)->Result<u32,MarketError>{
    if crate::Commerce::vehicle(e.clone(),owner.clone()).is_some()||stock(p,&Symbol::new(e,"wood"))<8||stock(p,&Symbol::new(e,"parts"))<4{return Err(MarketError::Unavailable);}
    take(p,Symbol::new(e,"wood"),8)?;take(p,Symbol::new(e,"parts"),4)?;Ok(0)
}
pub fn repair_vehicle(e:&Env,owner:&Address,p:&mut Player)->Result<u32,MarketError>{
    let mut v=crate::Commerce::vehicle(e.clone(),owner.clone()).ok_or(MarketError::Unavailable)?;
    if v.uses<1||v.uses>5||stock(p,&Symbol::new(e,"parts"))<1{return Err(MarketError::Unavailable);}
    take(p,Symbol::new(e,"parts"),1)?;v.uses=v.uses.saturating_add(5).min(10);
    crate::Commerce::set_vehicle(e.clone(),owner.clone(),Some(v.clone()))?;Ok(v.uses)
}
pub fn put_crafted(e:&Env,owner:&Address,id:u32)->Result<(),MarketError>{
    crate::Commerce::set_vehicle(e.clone(),owner.clone(),Some(Vehicle{id,uses:10}))
}

pub fn list_commodity(e:&Env,seller:&Address,p:&Player,item:Symbol,quantity:u32,amount:i128,ttl:u64)->Result<u32,MarketError>{
    require_treasury(e)?;
    if !trade_item(e,&item)||stock(p,&item)<quantity{return Err(MarketError::Unavailable);}
    if crate::Commerce::grow_active(e.clone(),seller.clone())>=MAX_LISTINGS{return Err(MarketError::Unavailable);}
    let id=crate::Commerce::create_grow_listing(e.clone(),seller.clone(),item,quantity,amount,ttl)?;
    crate::Commerce::bump_grow_active(e.clone(),seller.clone(),1)?;Ok(id)
}
pub fn close_commodity(e:&Env,actor:&Address,id:u32,expire:bool)->Result<(),MarketError>{
    let listing=crate::Commerce::close_grow_listing(e.clone(),id,if expire{None}else{Some(actor.clone())},expire)?;
    crate::Commerce::bump_grow_active(e.clone(),listing.seller,-1)?;Ok(())
}
pub fn buy_commodity(e:&Env,buyer:&Address,b:&mut Player,seller:&Address,s:&mut Player,id:u32,item:Symbol,quantity:u32,amount:i128,deadline:u64)->Result<(),MarketError>{
    require_treasury(e)?;
    if buyer==seller{return Err(MarketError::Unavailable);}
    let listing=crate::Commerce::grow_listing(e.clone(),id).ok_or(MarketError::Unavailable)?;
    if listing.seller!=*seller||listing.item!=item||listing.quantity!=quantity||listing.amount!=amount||listing.deadline!=deadline{return Err(MarketError::Unavailable);}
    take(s,item.clone(),quantity)?;give(b,item.clone(),quantity)?;
    crate::Commerce::sell_grow_listing(e.clone(),id,buyer.clone(),seller.clone(),item,quantity,amount,deadline)?;
    crate::Commerce::bump_grow_active(e.clone(),seller.clone(),-1)?;
    settle(e).commerce_pay(buyer,seller,&amount);Ok(())
}

pub fn create_order(e:&Env,buyer:&Address,p:&mut Player,item:Symbol,quantity:u32,amount:i128,ttl:u64,workshop:bool)->Result<u32,MarketError>{
    require_treasury(e)?;
    if !trade_item(e,&item)||(workshop&&(quantity>3||!craftsman_item(e,&item))){return Err(MarketError::InvalidItem);}
    if crate::Commerce::grow_open(e.clone(),buyer.clone())>=MAX_ORDERS{return Err(MarketError::Unavailable);}
    give(p,item.clone(),0)?; // capacity probe uses current reserved totals
    let used=p.inventory.iter().try_fold(0u32,|a,(_,q)|a.checked_add(q)).ok_or(MarketError::Arithmetic)?;
    if used.saturating_add(p.order_reserved).saturating_add(p.barter_locked).saturating_add(quantity)>p.warehouse{return Err(MarketError::Unavailable);}
    p.order_reserved=p.order_reserved.checked_add(quantity).ok_or(MarketError::Arithmetic)?;
    settle(e).commerce_hold(buyer,&amount);
    let id=crate::Commerce::create_grow_order(e.clone(),buyer.clone(),item,quantity,amount,ttl,workshop)?;
    crate::Commerce::bump_grow_open(e.clone(),buyer.clone(),1)?;Ok(id)
}
pub fn change_order(e:&Env,actor:&Address,seller:&mut Player,buyer:Option<&mut Player>,id:u32,action:GrowOrderAction)->Result<(GrowOrder,bool),MarketError>{
    let prior=crate::Commerce::grow_order(e.clone(),id).ok_or(MarketError::Unavailable)?;
    match &action{
        GrowOrderAction::Accept(a)=>{
            if prior.workshop&&seller.role!=RoleState::Selected(Role::Craftsman){return Err(MarketError::Unavailable);}
            if crate::Commerce::grow_accepted(e.clone(),a.clone())>=MAX_ACCEPTED{return Err(MarketError::Unavailable);}
        }
        GrowOrderAction::Deliver(a)=>{
            if prior.seller.as_ref()!=Some(a){return Err(MarketError::Unavailable);}
            if prior.workshop&&seller.role!=RoleState::Selected(Role::Craftsman){return Err(MarketError::Unavailable);}
        }
        _=>{}
    }
    let previous=crate::Commerce::change_grow_order(e.clone(),id,action.clone())?;
    match action{
        GrowOrderAction::Accept(a)=>{crate::Commerce::bump_grow_accepted(e.clone(),a,1)?;Ok((previous,false))}
        GrowOrderAction::Release(a)=>{crate::Commerce::bump_grow_accepted(e.clone(),a,-1)?;Ok((previous,false))}
        GrowOrderAction::Deliver(a)=>{
            let b=buyer.ok_or(MarketError::Unavailable)?;
            take(seller,previous.item.clone(),previous.quantity)?;
            b.order_reserved=b.order_reserved.checked_sub(previous.quantity).ok_or(MarketError::Arithmetic)?;
            give(b,previous.item.clone(),previous.quantity)?;
            crate::Commerce::bump_grow_accepted(e.clone(),a.clone(),-1)?;
            crate::Commerce::bump_grow_open(e.clone(),previous.buyer.clone(),-1)?;
            settle(e).commerce_payout(&a,&previous.amount);Ok((previous,true))
        }
        GrowOrderAction::Cancel(_)=>{
            let b=buyer.ok_or(MarketError::Unavailable)?;
            b.order_reserved=b.order_reserved.checked_sub(previous.quantity).ok_or(MarketError::Arithmetic)?;
            crate::Commerce::bump_grow_open(e.clone(),previous.buyer.clone(),-1)?;
            settle(e).commerce_payout(&previous.buyer,&previous.amount);Ok((previous,true))
        }
        GrowOrderAction::Expire=>{
            let b=buyer.ok_or(MarketError::Unavailable)?;
            b.order_reserved=b.order_reserved.checked_sub(previous.quantity).ok_or(MarketError::Arithmetic)?;
            if let Some(s)=previous.seller.clone(){crate::Commerce::bump_grow_accepted(e.clone(),s,-1)?;}
            crate::Commerce::bump_grow_open(e.clone(),previous.buyer.clone(),-1)?;
            settle(e).commerce_payout(&previous.buyer,&previous.amount);Ok((previous,true))
        }
    }
}

pub fn set_offer(e:&Env,provider:&Address,p:&Player,item:Symbol,amount:i128,ttl:u64)->Result<u32,MarketError>{
    require_treasury(e)?;
    if item==Symbol::new(e,"repair"){
        if p.role!=RoleState::Selected(Role::Craftsman){return Err(MarketError::Unavailable);}
    }else if p.role!=RoleState::Selected(Role::Chef)||!chef_item(e,&item){return Err(MarketError::InvalidItem);}
    crate::Commerce::set_grow_offer(e.clone(),provider.clone(),item,amount,ttl)?;Ok(0)
}
pub fn buy_cafe(e:&Env,buyer:&Address,b:&mut Player,chef:&Address,c:&mut Player,item:Symbol,dine:bool,amount:i128,deadline:u64,revision:u64)->Result<(),MarketError>{
    require_treasury(e)?;
    if buyer==chef||c.role!=RoleState::Selected(Role::Chef)||!c.cafe.open||!chef_item(e,&item)||stock(c,&item)==0{return Err(MarketError::Unavailable);}
    live_offer(e,chef,&item,amount,deadline,revision)?;
    take(c,item.clone(),1)?;
    if dine{
        let t=e.ledger().timestamp();if t<b.workshop.dining_until{return Err(MarketError::Unavailable);}
        let seats=(c.facility_slots*2+2*u32::from(c.workshop.installed.get(Symbol::new(e,"cafeTable")).unwrap_or(false))).min(12);
        let slot=(0..seats).find(|i|c.cafe.tickets.get(*i).is_none_or(|q|q.until<=t)).ok_or(MarketError::Unavailable)?;
        meal(e,b,&item)?;
        let id=c.cafe.sequence.checked_add(1).ok_or(MarketError::Arithmetic)?;
        c.cafe.sequence=id;b.workshop.dining_until=t+60;
        c.cafe.tickets.set(slot,crate::model::CafeTicket{id,item:item.clone(),price:0,ready:t,until:b.workshop.dining_until,served:true});
    }else{give(b,item,1)?;}
    settle(e).commerce_pay(buyer,chef,&amount);Ok(())
}
pub fn buy_repair(e:&Env,buyer:&Address,b:&mut Player,maker:&Address,m:&mut Player,id:u32,uses:u32,amount:i128,deadline:u64,revision:u64)->Result<u32,MarketError>{
    require_treasury(e)?;
    if buyer==maker||m.role!=RoleState::Selected(Role::Craftsman)||stock(m,&Symbol::new(e,"parts"))==0{return Err(MarketError::Unavailable);}
    live_offer(e,maker,&Symbol::new(e,"repair"),amount,deadline,revision)?;
    let kind=b.tool_nfts.iter().find(|(_,tid)|*tid==id).map(|(k,_)|k).ok_or(MarketError::Unavailable)?;
    let current=b.tool_charges.get(kind.clone()).ok_or(MarketError::Unavailable)?;
    if current!=uses||current==0{return Err(MarketError::Unavailable);}
    let max=if kind==Symbol::new(e,"irrigationKit"){24}else if ["honeyExtractor","oven","coffeeMachine"].iter().any(|n|kind==Symbol::new(e,n)){100}else if ["hoe","sickle","wateringCan","sprayer","milkBucket","eggBasket","manureShovel","beeSmoker","chefKnife","cookingPot","blender","hammer","saw","anvil"].iter().any(|n|kind==Symbol::new(e,n)){50}else{return Err(MarketError::InvalidItem);};
    if current>=max{return Err(MarketError::Unavailable);}
    take(m,Symbol::new(e,"parts"),1)?;
    let restored=current.saturating_add(10).min(max);b.tool_charges.set(kind,restored);
    settle(e).commerce_pay(buyer,maker,&amount);Ok(restored)
}
