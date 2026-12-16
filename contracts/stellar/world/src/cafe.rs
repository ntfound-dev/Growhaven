//! Gno Cafe queue and shared NPC gross-Coin cap. No autonomous revenue.
use crate::{economy,player::{self,active,save,credit,consume,credit_coin,record_issue},production,Player,Role,RoleState,WorldError};
use soroban_sdk::{contracttype,contractevent,Address,Env,Map,Symbol};
#[contracttype]
#[derive(Clone,Debug,Eq,PartialEq)]
pub struct CafeTicket {pub id:u32,pub item:Symbol,pub price:u32,pub ready:u64,pub until:u64,pub served:bool}
#[contracttype]
#[derive(Clone,Debug,Eq,PartialEq)]
pub struct Cafe{
    pub open:bool,pub menu:Map<Symbol,u32>,pub tickets:Map<u32,CafeTicket>,
    pub sequence:u32,pub next_arrival:u64,pub next_npc:u64,pub day:u64,
    pub npc_count:u32,pub npc_revenue:u32,pub reputation:u32,pub revenue:u64,pub player_orders:u64,
}
impl Cafe{
    pub(crate) fn new(e:&Env)->Self{Self{open:false,menu:Map::new(e),tickets:Map::new(e),sequence:0,next_arrival:0,next_npc:0,day:0,npc_count:0,npc_revenue:0,reputation:0,revenue:0,player_orders:0}}
}
#[contracttype]
#[derive(Clone)]
enum Key{CafeBudget}
#[contracttype]
#[derive(Clone,Debug,Eq,PartialEq)]
struct Budget{day:u64,paid:u64}
#[contractevent]
pub struct CafeSale{#[topic]pub chef:Address,pub item:Symbol,pub price:u32,pub npc:bool}
fn now(e:&Env)->u64{e.ledger().timestamp()}
fn time(t:u64,n:u64)->Result<u64,WorldError>{t.checked_add(n).ok_or(WorldError::Arithmetic)}
fn chef_item(e:&Env,item:&Symbol)->bool{production::recipe(e,item).is_some_and(|r|r.role==Role::Chef)}
pub fn cap(e:&Env,item:&Symbol)->u32{
    if !chef_item(e,item){return 0;}
    let is=|n:&str|*item==Symbol::new(e,n);
    if is("bread")||is("breakfast")||is("soup"){return economy::quote(e,item).1;}
    let base=if is("mineralWater"){2}
    else if ["freshMilk","herbalTea","coffeeDrink","honeyDrink"].iter().any(|n|is(n)){8}
    else if ["carrotJuice","tomatoJuice","cornMilk","pumpkinMilkshake","vegetableSmoothie","omelette","gardenSalad"].iter().any(|n|is(n)){10}
    else if ["pizza","pumpkinPie","sandwich","pancake"].iter().any(|n|is(n)){18}else{14};
    let Some(r)=production::recipe(e,item)else{return 0;};
    let mut cost=0u32;
    for good in r.inputs.iter(){
        if good.item==Symbol::new(e,"water"){continue;}
        let (buy,sell)=economy::quote(e,&good.item);
        let unit=if good.item==Symbol::new(e,"bread"){sell}else{buy};
        if unit==0{return base;}
        cost=cost.saturating_add(unit.saturating_mul(good.quantity));
    }
    base.max(cost.saturating_add(((cost+4)/5).max(2))).min(60)
}
pub fn open(e:&Env,owner:&Address,on:bool)->Result<(),WorldError>{
    let mut p=active(e,owner,Some(Role::Chef))?;
    if p.cafe.open==on{return Err(WorldError::Unavailable);}
    p.cafe.open=on;save(e,owner,&p);Ok(())
}
pub fn menu(e:&Env,owner:&Address,item:Symbol,price:u32)->Result<(),WorldError>{
    let mut p=active(e,owner,Some(Role::Chef))?;
    if !chef_item(e,&item)||price>100{return Err(WorldError::InvalidItem);}
    if price==0{p.cafe.menu.remove(item);}else{p.cafe.menu.set(item,price);}
    save(e,owner,&p);Ok(())
}
fn quote(p:&Player,item:&Symbol,price:u32)->Result<(),WorldError>{
    if p.role!=RoleState::Selected(Role::Chef)||!p.cafe.open||price==0||p.cafe.menu.get(item.clone())!=Some(price){return Err(WorldError::QuoteChanged);}
    if p.inventory.get(item.clone()).unwrap_or(0)==0{return Err(WorldError::InsufficientStock);}Ok(())
}
fn budget(e:&Env,t:u64)->Budget{
    let mut b=e.storage().persistent().get::<_,Budget>(&Key::CafeBudget).unwrap_or(Budget{day:t/86400,paid:0});
    if b.day!=t/86400{b=Budget{day:t/86400,paid:0};}b
}
fn put_budget(e:&Env,b:&Budget){
    let k=Key::CafeBudget;e.storage().persistent().set(&k,b);
    let ttl=518400u32.min(e.storage().max_ttl());
    if ttl>1{e.storage().persistent().extend_ttl(&k,ttl/2,ttl);}
}
fn reset(p:&mut Player,t:u64){
    economy::reset(p,t);
    if p.cafe.day!=t/86400{p.cafe.day=t/86400;p.cafe.npc_count=0;p.cafe.npc_revenue=0;}
}
fn check_budget(e:&Env,p:&Player,b:&Budget,item:&Symbol,price:u32)->Result<(),WorldError>{
    let world=240u64.max(u64::from(player::farm_count(e))*60);
    if price>cap(e,item)||p.cafe.npc_count>=6||p.cafe.npc_revenue.saturating_add(price)>60||
        p.npc_earned.saturating_add(price)>240||b.paid.saturating_add(u64::from(price))>world{return Err(WorldError::DailyLimit);}Ok(())
}
pub fn queue(e:&Env,owner:&Address,item:Symbol,price:u32)->Result<u32,WorldError>{
    let mut p=active(e,owner,Some(Role::Chef))?;let t=now(e);
    quote(&p,&item,price)?;reset(&mut p,t);check_budget(e,&p,&budget(e,t),&item,price)?;
    if t<p.cafe.next_arrival{return Err(WorldError::Cooldown);}
    let count=p.cafe.tickets.iter().filter(|(_,q)|q.until>t).count() as u32;
    if count>=seats(e,&p)||p.cafe.tickets.iter().any(|(_,q)|q.until>t&&!q.served&&q.item==item){return Err(WorldError::Unavailable);}
    let slot=(0..seats(e,&p)).find(|i|p.cafe.tickets.get(*i).is_none_or(|q|q.until<=t)).ok_or(WorldError::Unavailable)?;
    let id=p.cafe.sequence.checked_add(1).filter(|v|*v<=player::MAX_BALANCE).ok_or(WorldError::Arithmetic)?;
    p.cafe.sequence=id;p.cafe.next_arrival=time(t,30)?;
    p.cafe.tickets.set(slot,CafeTicket{id,item,price,ready:time(t,15)?,until:time(t,600)?,served:false});
    save(e,owner,&p);Ok(id)
}
fn find(p:&Player,id:u32,t:u64)->Result<(u32,CafeTicket),WorldError>{
    p.cafe.tickets.iter().find(|(_,q)|q.id==id&&q.until>t&&!q.served).ok_or(WorldError::Unavailable)
}
pub fn serve(e:&Env,owner:&Address,id:u32)->Result<(),WorldError>{
    let mut p=active(e,owner,Some(Role::Chef))?;let t=now(e);
    let (slot,mut q)=find(&p,id,t)?;
    if t<q.ready||t<p.cafe.next_npc{return Err(WorldError::NotReady);}
    quote(&p,&q.item,q.price)?;reset(&mut p,t);let mut b=budget(e,t);check_budget(e,&p,&b,&q.item,q.price)?;
    consume(&mut p,q.item.clone(),1)?;credit_coin(&mut p,q.price)?;
    p.npc_earned+=q.price;p.cafe.npc_count+=1;p.cafe.npc_revenue+=q.price;
    p.cafe.reputation=p.cafe.reputation.saturating_add(1).min(100);
    p.cafe.revenue=p.cafe.revenue.checked_add(u64::from(q.price)).ok_or(WorldError::Arithmetic)?;
    p.cafe.next_npc=time(t,120)?;b.paid+=u64::from(q.price);
    q.served=true;q.until=time(t,60)?;
    let item=q.item.clone();let price=q.price;p.cafe.tickets.set(slot,q);
    record_issue(e,price)?;crate::ranking::cash(e,&mut p,i64::from(price))?;put_budget(e,&b);save(e,owner,&p);
    CafeSale{chef:owner.clone(),item,price,npc:true}.publish(e);Ok(())
}
pub fn cancel(e:&Env,owner:&Address,id:u32)->Result<(),WorldError>{
    let mut p=active(e,owner,Some(Role::Chef))?;
    let(slot,_)=find(&p,id,now(e))?;p.cafe.tickets.remove(slot);save(e,owner,&p);Ok(())
}
pub fn buy(e:&Env,buyer:&Address,chef:&Address,item:Symbol,price:u32)->Result<(),WorldError>{purchase(e,buyer,chef,item,price,false)}
pub fn dine(e:&Env,buyer:&Address,chef:&Address,item:Symbol,price:u32)->Result<(),WorldError>{purchase(e,buyer,chef,item,price,true)}
fn purchase(e:&Env,buyer:&Address,chef:&Address,item:Symbol,price:u32,dine:bool)->Result<(),WorldError>{
    if buyer==chef{return Err(WorldError::Unavailable);}
    let mut b=active(e,buyer,None)?;let mut p=player::read(e,chef).ok_or(WorldError::MissingCharacter)?;
    quote(&p,&item,price)?;
    b.coin=b.coin.checked_sub(price).ok_or(WorldError::InsufficientCoin)?;
    if dine{
        let t=now(e);if t<b.workshop.dining_until{return Err(WorldError::Cooldown);}
        let slot=(0..seats(e,&p)).find(|i|p.cafe.tickets.get(*i).is_none_or(|q|q.until<=t)).ok_or(WorldError::Unavailable)?;
        apply_meal(e,&mut b,&item)?;
        let id=p.cafe.sequence.checked_add(1).filter(|v|*v<=player::MAX_BALANCE).ok_or(WorldError::Arithmetic)?;
        p.cafe.sequence=id;b.workshop.dining_until=time(t,60)?;
        p.cafe.tickets.set(slot,CafeTicket{id,item:item.clone(),price,ready:t,until:b.workshop.dining_until,served:true});
    }else{credit(&mut b,item.clone(),1)?;}
    consume(&mut p,item.clone(),1)?;credit_coin(&mut p,price)?;
    p.cafe.revenue=p.cafe.revenue.checked_add(u64::from(price)).ok_or(WorldError::Arithmetic)?;
    p.cafe.player_orders=p.cafe.player_orders.checked_add(1).ok_or(WorldError::Arithmetic)?;
    crate::ranking::cash(e,&mut b,-i64::from(price))?;crate::ranking::cash(e,&mut p,i64::from(price))?;
    crate::ranking::community(e,&mut b,&mut p);
    save(e,buyer,&b);save(e,chef,&p);
    CafeSale{chef:chef.clone(),item,price,npc:false}.publish(e);Ok(())
}

pub(crate) fn seats(e:&Env,p:&Player)->u32{
    if p.role!=RoleState::Selected(Role::Chef){return 0;}
    (crate::estate::facility_usable(e,p)*2+2*u32::from(crate::equipment::installed(e,p,"cafeTable"))).min(12)
}
fn apply_meal(e:&Env,p:&mut Player,item:&Symbol)->Result<(),WorldError>{
    let rows:&[(&str,u32,u32,u32,u32)]=&[
        ("breakfast",35,15,0,0),("bread",30,0,0,0),("soup",40,30,0,0),
        ("pancake",35,5,10,3),("omelette",30,0,8,2),("tomatoSoup",30,25,5,2),
        ("cabbageRolls",35,0,8,2),("carrotSoup",30,25,5,2),("gardenSalad",30,10,5,2),
        ("stuffedPepper",35,0,8,2),("pumpkinPie",40,0,12,4),("cornSoup",30,25,5,2),
        ("pizza",45,0,12,4),("sandwich",40,0,10,2),("mineralWater",0,35,0,0),
        ("freshMilk",10,35,5,1),("carrotJuice",5,35,5,2),("tomatoJuice",5,35,5,2),
        ("vegetableSmoothie",15,30,8,2),("pumpkinMilkshake",15,30,10,3),("cornMilk",15,30,8,2),
        ("herbalTea",0,35,5,5),("coffeeDrink",0,20,20,3),("honeyDrink",8,35,10,5)
    ];
    let (_,s,h,en,hap)=rows.iter().find(|(n,_,_,_,_)|*item==Symbol::new(e,n)).ok_or(WorldError::InvalidItem)?;
    if (*s==0||p.satiety>=100)&&(*h==0||p.hydration>=100)&&(*en==0||p.energy>=100)&&(*hap==0||p.happiness>=100){return Err(WorldError::Unavailable);}
    p.satiety=(p.satiety+s).min(100);p.hydration=(p.hydration+h).min(100);p.energy=(p.energy+en).min(100);p.happiness=(p.happiness+hap).min(100);Ok(())
}
pub fn eat(e:&Env,o:&Address,item:Symbol)->Result<Player,WorldError>{
    let mut p=active(e,o,None)?;apply_meal(e,&mut p,&item)?;consume(&mut p,item,1)?;save(e,o,&p);Ok(p)
}
pub fn gather_water(e:&Env,o:&Address)->Result<(),WorldError>{
    let mut p=active(e,o,Some(Role::Chef))?;let t=now(e);
    if t<p.workshop.kitchen_water_at{return Err(WorldError::Cooldown);}
    credit(&mut p,Symbol::new(e,"water"),1)?;p.workshop.kitchen_water_at=time(t,60)?;save(e,o,&p);Ok(())
}
