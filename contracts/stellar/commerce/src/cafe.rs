//! Cafe actions moved out of World. Coin issue/spend is applied by World.commerce_save.
use crate::{model::{HostError,Player,Role,RoleState},MarketError};
use soroban_sdk::{contracttype,Address,Env,Symbol,Vec};

#[contracttype] #[derive(Clone)]
enum Key{CafeBudget}
#[contracttype] #[derive(Clone,Debug,Eq,PartialEq)]
struct Budget{day:u64,paid:u64}
fn cap(e:&Env,item:&Symbol)->u32{
    if *item==Symbol::new(e,"bread"){30}else if *item==Symbol::new(e,"breakfast"){52}else if *item==Symbol::new(e,"soup"){40}else if chef_item(e,item){60}else{0}
}
fn meal_of(e:&Env,item:&Symbol)->Option<(u32,u32,u32,u32)>{
    let rows=[("breakfast",35,15,0,0),("bread",30,0,0,0),("soup",40,30,0,0),("pancake",35,5,10,3),("omelette",30,0,8,2),("mineralWater",0,35,0,0)];
    rows.iter().find(|(n,_,_,_,_)|*item==Symbol::new(e,n)).map(|(_,s,h,en,hap)|(*s,*h,*en,*hap))
}
fn now(e:&Env)->u64{e.ledger().timestamp()}
fn stock(p:&Player,item:&Symbol)->u32{p.inventory.get(item.clone()).unwrap_or(0)}
fn chef_item(e:&Env,item:&Symbol)->bool{
    ["bread","breakfast","soup","pancake","omelette","tomatoSoup","cabbageRolls","carrotSoup","gardenSalad","stuffedPepper","pumpkinPie","cornSoup","pizza","sandwich","mineralWater","freshMilk","carrotJuice","tomatoJuice","vegetableSmoothie","pumpkinMilkshake","cornMilk","herbalTea","coffeeDrink","honeyDrink"].iter().any(|n|*item==Symbol::new(e,n))
}
fn quote(p:&Player,item:&Symbol,price:u32)->Result<(),MarketError>{
    if p.role!=RoleState::Selected(Role::Chef)||!p.cafe.open||price==0||p.cafe.menu.get(item.clone())!=Some(price)||stock(p,item)==0{Err(MarketError::Unavailable)}else{Ok(())}
}
fn budget(e:&Env,t:u64)->Budget{
    let mut b=e.storage().persistent().get::<_,Budget>(&Key::CafeBudget).unwrap_or(Budget{day:t/86400,paid:0});
    if b.day!=t/86400{b=Budget{day:t/86400,paid:0};}b
}
fn reset(p:&mut Player,t:u64){
    let day=t/86400;
    if p.npc_day!=day{p.npc_day=day;p.npc_bought=0;p.npc_sold=0;p.npc_earned=0;p.fertilizer_bought=0;}
    if p.cafe.day!=day{p.cafe.day=day;p.cafe.npc_count=0;p.cafe.npc_revenue=0;}
}
fn credit_coin(p:&mut Player,n:u32)->Result<(),MarketError>{
    p.coin=p.coin.checked_add(n).ok_or(MarketError::Arithmetic)?;Ok(())
}
fn consume(p:&mut Player,item:Symbol,n:u32)->Result<(),MarketError>{
    let left=stock(p,&item).checked_sub(n).ok_or(MarketError::Unavailable)?;
    if left==0{p.inventory.remove(item);}else{p.inventory.set(item,left);}Ok(())
}
fn credit(e:&Env,p:&mut Player,item:Symbol,n:u32)->Result<(),MarketError>{
    let used=p.inventory.iter().try_fold(0u32,|a,(_,q)|a.checked_add(q)).ok_or(MarketError::Arithmetic)?;
    if used+p.order_reserved+p.barter_locked+n>p.warehouse{return Err(MarketError::Unavailable);}
    let next=stock(p,&item).checked_add(n).ok_or(MarketError::Arithmetic)?;
    p.inventory.set(item,next);let _=e;Ok(())
}
fn cash(e:&Env,p:&mut Player,delta:i64){
    let week=e.ledger().timestamp()/604800;
    if p.rank_activity.week!=week{p.rank_activity.week=week;p.rank_activity.peers=Vec::new(e);p.rank_activity.cash=0;p.rank_activity.cash_active=false;}
    p.rank_activity.cash=p.rank_activity.cash.saturating_add(delta);p.rank_activity.cash_active=true;
}
fn community(e:&Env,a:&mut Player,b:&mut Player){
    let week=e.ledger().timestamp()/604800;
    if a.rank_activity.week!=week{a.rank_activity.week=week;a.rank_activity.peers=Vec::new(e);a.rank_activity.cash=0;}
    if b.rank_activity.week!=week{b.rank_activity.week=week;b.rank_activity.peers=Vec::new(e);b.rank_activity.cash=0;}
    if a.id==b.id||a.rank_activity.peers.len()>=10||b.rank_activity.peers.len()>=10||a.rank_activity.peers.iter().any(|n|n==b.id)||b.rank_activity.peers.iter().any(|n|n==a.id){return;}
    a.rank_activity.peers.push_back(b.id);b.rank_activity.peers.push_back(a.id);
}
fn meal(e:&Env,p:&mut Player,item:&Symbol)->Result<(),MarketError>{
    let (s,h,en,hap)=meal_of(e,item).ok_or(MarketError::InvalidItem)?;
    if (s==0||p.satiety>=100)&&(h==0||p.hydration>=100)&&(en==0||p.energy>=100)&&(hap==0||p.happiness>=100){return Err(MarketError::Unavailable);}
    p.satiety=(p.satiety+s).min(100);p.hydration=(p.hydration+h).min(100);p.energy=(p.energy+en).min(100);p.happiness=(p.happiness+hap).min(100);Ok(())
}

pub fn open(e:&Env,owner:&Address,p:&mut Player,on:bool)->Result<u32,MarketError>{
    if p.role!=RoleState::Selected(Role::Chef)||p.cafe.open==on{return Err(MarketError::Unavailable);}
    p.cafe.open=on;Ok(0)
}
pub fn menu(e:&Env,owner:&Address,p:&mut Player,item:Symbol,price:u32)->Result<u32,MarketError>{
    if p.role!=RoleState::Selected(Role::Chef)||!chef_item(e,&item)||price>100{return Err(MarketError::InvalidItem);}
    if price==0{p.cafe.menu.remove(item);}else{p.cafe.menu.set(item,price);}
    Ok(0)
}
pub fn queue(e:&Env,owner:&Address,p:&mut Player,item:Symbol,price:u32)->Result<u32,MarketError>{let t=now(e);
    if p.role!=RoleState::Selected(Role::Chef){return Err(MarketError::Unavailable);}
    quote(&p,&item,price)?;reset(p,t);
    let mut b=budget(e,t);let world=240u64.max(60u64);
    if price>cap(e,&item)||p.cafe.npc_count>=6||p.cafe.npc_revenue.saturating_add(price)>60||p.npc_earned.saturating_add(price)>240||b.paid.saturating_add(u64::from(price))>world||t<p.cafe.next_arrival{return Err(MarketError::Unavailable);}
    let seats=(p.facility_slots*2+2*u32::from(p.workshop.installed.get(Symbol::new(e,"cafeTable")).unwrap_or(false))).min(12);
    let count=p.cafe.tickets.iter().filter(|(_,q)|q.until>t).count() as u32;
    if count>=seats||p.cafe.tickets.iter().any(|(_,q)|q.until>t&&!q.served&&q.item==item){return Err(MarketError::Unavailable);}
    let slot=(0..seats).find(|i|p.cafe.tickets.get(*i).is_none_or(|q|q.until<=t)).ok_or(MarketError::Unavailable)?;
    let id=p.cafe.sequence.checked_add(1).ok_or(MarketError::Arithmetic)?;
    p.cafe.sequence=id;p.cafe.next_arrival=t+30;
    p.cafe.tickets.set(slot,crate::model::CafeTicket{id,item,price,ready:t+15,until:t+600,served:false});
    let _=b;Ok(id)
}
pub fn serve(e:&Env,owner:&Address,p:&mut Player,id:u32)->Result<u32,MarketError>{let t=now(e);
    if p.role!=RoleState::Selected(Role::Chef){return Err(MarketError::Unavailable);}
    let (slot,mut q)=p.cafe.tickets.iter().find(|(_,q)|q.id==id&&q.until>t&&!q.served).ok_or(MarketError::Unavailable)?;
    if t<q.ready||t<p.cafe.next_npc{return Err(MarketError::Unavailable);}
    quote(&p,&q.item,q.price)?;reset(p,t);
    let mut b=budget(e,t);let world=240u64.max(60u64);
    if q.price>cap(e,&q.item)||p.cafe.npc_count>=6||p.cafe.npc_revenue.saturating_add(q.price)>60||p.npc_earned.saturating_add(q.price)>240||b.paid.saturating_add(u64::from(q.price))>world{return Err(MarketError::Unavailable);}
    consume(p,q.item.clone(),1)?;credit_coin(p,q.price)?;
    p.npc_earned+=q.price;p.cafe.npc_count+=1;p.cafe.npc_revenue+=q.price;
    p.cafe.reputation=p.cafe.reputation.saturating_add(1).min(100);
    p.cafe.revenue=p.cafe.revenue.checked_add(u64::from(q.price)).ok_or(MarketError::Arithmetic)?;
    p.cafe.next_npc=t+120;b.paid+=u64::from(q.price);q.served=true;q.until=t+60;
    cash(e,p,i64::from(q.price));p.cafe.tickets.set(slot,q);
    e.storage().persistent().set(&Key::CafeBudget,&b);Ok(0)
}
pub fn cancel(e:&Env,owner:&Address,p:&mut Player,id:u32)->Result<u32,MarketError>{let t=now(e);
    let (slot,_)=p.cafe.tickets.iter().find(|(_,q)|q.id==id&&q.until>t&&!q.served).ok_or(MarketError::Unavailable)?;
    p.cafe.tickets.remove(slot);Ok(0)
}
pub fn purchase(e:&Env,buyer:&Address,b:&mut Player,chef:&Address,p:&mut Player,item:Symbol,price:u32,dine:bool)->Result<u32,MarketError>{
    if buyer==chef{return Err(MarketError::Unavailable);}
    quote(&p,&item,price)?;
    b.coin=b.coin.checked_sub(price).ok_or(MarketError::Unavailable)?;
    if dine{
        let t=now(e);if t<b.workshop.dining_until{return Err(MarketError::Unavailable);}
        let seats=(p.facility_slots*2+2*u32::from(p.workshop.installed.get(Symbol::new(e,"cafeTable")).unwrap_or(false))).min(12);
        let slot=(0..seats).find(|i|p.cafe.tickets.get(*i).is_none_or(|q|q.until<=t)).ok_or(MarketError::Unavailable)?;
        meal(e,b,&item)?;
        let id=p.cafe.sequence.checked_add(1).ok_or(MarketError::Arithmetic)?;
        p.cafe.sequence=id;b.workshop.dining_until=t+60;
        p.cafe.tickets.set(slot,crate::model::CafeTicket{id,item:item.clone(),price,ready:t,until:b.workshop.dining_until,served:true});
    }else{credit(e,b,item.clone(),1)?;}
    consume(p,item,1)?;credit_coin(p,price)?;
    p.cafe.revenue=p.cafe.revenue.checked_add(u64::from(price)).ok_or(MarketError::Arithmetic)?;
    p.cafe.player_orders=p.cafe.player_orders.checked_add(1).ok_or(MarketError::Arithmetic)?;
    cash(e,b,-i64::from(price));cash(e,p,i64::from(price));community(e,b,p);
    Ok(0)
}
pub fn eat(e:&Env,p:&mut Player,item:Symbol)->Result<u32,MarketError>{
    meal(e,p,&item)?;consume(p,item,1)?;Ok(0)
}
pub fn gather(e:&Env,owner:&Address,p:&mut Player)->Result<u32,MarketError>{let t=now(e);
    if p.role!=RoleState::Selected(Role::Chef)||t<p.workshop.kitchen_water_at{return Err(MarketError::Unavailable);}
    credit(e,p,Symbol::new(e,"water"),1)?;p.workshop.kitchen_water_at=t+60;Ok(0)
}
