//! GROW commodity, escrow orders and service offers. Token movement uses Settlement.
use crate::{model::{Player,Role,RoleState},GrowOffer,GrowOrderAction,MarketError,MarketKey};
use soroban_sdk::{contractclient,Address,Env,Symbol,TryFromVal,Val,Vec};

#[contractclient(name="SettlementPay")]
trait SettlementInterface{
    fn treasury(e:Env)->Option<Address>;
    fn commerce_pay(e:Env,buyer:Address,to:Address,amount:i128)->Result<(),MarketError>;
    fn commerce_hold(e:Env,buyer:Address,amount:i128)->Result<(),MarketError>;
    fn commerce_payout(e:Env,to:Address,amount:i128)->Result<(),MarketError>;
}

fn stock(p:&Player,item:&Symbol)->u32{p.inventory.get(item.clone()).unwrap_or(0)}
fn arg<T:TryFromVal<Env,Val>>(e:&Env,args:&Vec<Val>,i:u32)->Result<T,MarketError>{
    T::try_from_val(e,&args.get(i).ok_or(MarketError::Unavailable)?).map_err(|_|MarketError::Unavailable)
}
fn take(p:&mut Player,item:Symbol,n:u32)->Result<(),MarketError>{
    let left=stock(p,&item).checked_sub(n).ok_or(MarketError::Unavailable)?;
    if left==0{p.inventory.remove(item);}else{p.inventory.set(item,left);}Ok(())
}
fn give(p:&mut Player,item:Symbol,n:u32)->Result<(),MarketError>{
    let used=p.inventory.iter().try_fold(0u32,|a,(_,q)|a.checked_add(q)).ok_or(MarketError::Arithmetic)?;
    if used.saturating_add(p.order_reserved).saturating_add(p.barter_locked).saturating_add(n)>p.warehouse{return Err(MarketError::Unavailable);}
    p.inventory.set(item.clone(),stock(p,&item).saturating_add(n));Ok(())
}
fn settle(e:&Env)->Result<SettlementPay<'_>,MarketError>{
    let a=e.storage().instance().get(&crate::Binding::CommerceSettlement).ok_or(MarketError::Unavailable)?;
    let c=SettlementPay::new(e,&a);
    if c.treasury().is_none(){return Err(MarketError::Unavailable);}
    Ok(c)
}
fn chef_item(e:&Env,item:&Symbol)->bool{
    ["bread","breakfast","soup","pancake","omelette","tomatoSoup","cabbageRolls","carrotSoup","gardenSalad","stuffedPepper","pumpkinPie","cornSoup","pizza","sandwich","mineralWater","freshMilk","carrotJuice","tomatoJuice","vegetableSmoothie","pumpkinMilkshake","cornMilk","herbalTea","coffeeDrink","honeyDrink"].iter().any(|n|*item==Symbol::new(e,n))
}
fn trade_item(e:&Env,item:&Symbol)->bool{
    if *item==Symbol::new(e,"fence"){return false;}
    crate::valid_grow_item(e,item)
}
fn meal(e:&Env,p:&mut Player,item:&Symbol)->Result<(),MarketError>{
    let rows=[("breakfast",35,15,0,0),("bread",30,0,0,0),("soup",40,30,0,0),("pancake",35,5,10,3),("omelette",30,0,8,2),("mineralWater",0,35,0,0)];
    let (s,h,en,hap)=rows.iter().find(|(n,_,_,_,_)|*item==Symbol::new(e,n)).map(|(_,s,h,en,hap)|(*s,*h,*en,*hap)).unwrap_or((20,0,5,2));
    p.satiety=(p.satiety+s).min(100);p.hydration=(p.hydration+h).min(100);p.energy=(p.energy+en).min(100);p.happiness=(p.happiness+hap).min(100);Ok(())
}

pub fn execute(e:&Env,actor:Address,opcode:u32,args:Vec<Val>,mut player:Player,other:Option<Player>)->Result<(Player,Option<Player>,u32),MarketError>{
    match opcode{
        8961=>{
            let item:Symbol=arg(e,&args,0)?;let n:u32=arg(e,&args,1)?;let amount:i128=arg(e,&args,2)?;let ttl:u64=arg(e,&args,3)?;
            settle(e)?;
            if !trade_item(e,&item)||stock(&player,&item)<n{return Err(MarketError::Unavailable);}
            let id=crate::Commerce::create_grow_listing(e.clone(),actor,item,n,amount,ttl)?;
            Ok((player,None,id))
        }
        9217=>{
            let id:u32=arg(e,&args,0)?;let seller:Address=arg(e,&args,1)?;let item:Symbol=arg(e,&args,2)?;
            let n:u32=arg(e,&args,3)?;let amount:i128=arg(e,&args,4)?;let deadline:u64=arg(e,&args,5)?;
            let mut s=other.ok_or(MarketError::Unavailable)?;
            let listing=crate::Commerce::sell_grow_listing(e.clone(),id,actor.clone(),seller.clone(),item.clone(),n,amount,deadline)?;
            take(&mut s,item.clone(),n)?;give(&mut player,item,n)?;
            settle(e)?.commerce_pay(&actor,&seller,&amount);
            let _=listing;Ok((player,Some(s),0))
        }
        9473|9474=>{
            let id:u32=arg(e,&args,0)?;
            crate::Commerce::close_grow_listing(e.clone(),id,if opcode==9473{Some(actor)}else{None},opcode==9474)?;
            Ok((player,None,0))
        }
        9729=>{
            let item:Symbol=arg(e,&args,0)?;let n:u32=arg(e,&args,1)?;let amount:i128=arg(e,&args,2)?;
            let ttl:u64=arg(e,&args,3)?;let workshop:bool=arg(e,&args,4)?;
            settle(e)?;
            if !trade_item(e,&item)||n==0||n>100||(workshop&&n>3){return Err(MarketError::InvalidQuantity);}
            let buys=crate::get::<u32>(e,&MarketKey::GrowBuyCount(actor.clone())).unwrap_or(0);
            if buys>=10{return Err(MarketError::Unavailable);}
            give_reserve(&mut player,n)?;
            settle(e)?.commerce_hold(&actor,&amount);
            let id=crate::Commerce::create_grow_order(e.clone(),actor.clone(),item,n,amount,ttl,workshop)?;
            crate::set(e,&MarketKey::GrowBuyCount(actor),&(buys+1));
            Ok((player,None,id))
        }
        9475=>{
            let id:u32=arg(e,&args,0)?;
            let o=crate::Commerce::grow_order(e.clone(),id).ok_or(MarketError::Unavailable)?;
            if o.workshop&&player.role!=RoleState::Selected(Role::Craftsman){return Err(MarketError::Unavailable);}
            let sells=crate::get::<u32>(e,&MarketKey::GrowSellCount(actor.clone())).unwrap_or(0);
            if sells>=3{return Err(MarketError::Unavailable);}
            crate::Commerce::change_grow_order(e.clone(),id,GrowOrderAction::Accept(actor.clone()))?;
            crate::set(e,&MarketKey::GrowSellCount(actor),&(sells+1));
            Ok((player,None,0))
        }
        9476=>{
            let id:u32=arg(e,&args,0)?;
            let mut buyer=other.ok_or(MarketError::Unavailable)?;
            let o=crate::Commerce::change_grow_order(e.clone(),id,GrowOrderAction::Deliver(actor.clone()))?;
            if o.workshop&&player.role!=RoleState::Selected(Role::Craftsman){return Err(MarketError::Unavailable);}
            take(&mut player,o.item.clone(),o.quantity)?;
            buyer.order_reserved=buyer.order_reserved.checked_sub(o.quantity).ok_or(MarketError::Arithmetic)?;
            give(&mut buyer,o.item,o.quantity)?;
            settle(e)?.commerce_payout(&actor,&o.amount);
            dec_buy(e,&o.buyer)?;dec_sell(e,&actor)?;
            Ok((player,Some(buyer),0))
        }
        9477=>{
            let id:u32=arg(e,&args,0)?;
            crate::Commerce::change_grow_order(e.clone(),id,GrowOrderAction::Release(actor.clone()))?;
            dec_sell(e,&actor)?;
            Ok((player,None,0))
        }
        9478|9479=>{
            let id:u32=arg(e,&args,0)?;
            let mut buyer=if opcode==9478{player.clone()}else{other.clone().ok_or(MarketError::Unavailable)?};
            let action=if opcode==9478{GrowOrderAction::Cancel(actor.clone())}else{GrowOrderAction::Expire};
            let o=crate::Commerce::change_grow_order(e.clone(),id,action)?;
            buyer.order_reserved=buyer.order_reserved.checked_sub(o.quantity).ok_or(MarketError::Arithmetic)?;
            settle(e)?.commerce_payout(&o.buyer,&o.amount);
            dec_buy(e,&o.buyer)?;
            if let Some(seller)=o.seller.clone(){dec_sell(e,&seller)?;}
            if opcode==9478{Ok((buyer,None,0))}else{Ok((player,Some(buyer),0))}
        }
        9985=>{
            let item:Symbol=arg(e,&args,0)?;let amount:i128=arg(e,&args,1)?;let ttl:u64=arg(e,&args,2)?;
            settle(e)?;
            if item==Symbol::new(e,"repair"){
                if player.role!=RoleState::Selected(Role::Craftsman){return Err(MarketError::Unavailable);}
            }else if !chef_item(e,&item)||player.role!=RoleState::Selected(Role::Chef){return Err(MarketError::InvalidItem);}
            crate::Commerce::set_grow_offer(e.clone(),actor,item,amount,ttl)?;
            Ok((player,None,0))
        }
        10241=>{
            let chef:Address=arg(e,&args,0)?;let item:Symbol=arg(e,&args,1)?;let dine:bool=arg(e,&args,2)?;
            let amount:i128=arg(e,&args,3)?;let deadline:u64=arg(e,&args,4)?;let revision:u64=arg(e,&args,5)?;
            let mut provider=other.ok_or(MarketError::Unavailable)?;
            match_offer(e,&chef,&item,amount,deadline,revision)?;
            if actor==chef||provider.role!=RoleState::Selected(Role::Chef)||!provider.cafe.open||!chef_item(e,&item){return Err(MarketError::Unavailable);}
            take(&mut provider,item.clone(),1)?;
            if dine{
                let t=e.ledger().timestamp();
                if t<player.workshop.dining_until{return Err(MarketError::Unavailable);}
                meal(e,&mut player,&item)?;player.workshop.dining_until=t+60;
            }else{give(&mut player,item,1)?;}
            settle(e)?.commerce_pay(&actor,&chef,&amount);
            Ok((player,Some(provider),0))
        }
        10497=>{
            let maker:Address=arg(e,&args,0)?;let id:u32=arg(e,&args,1)?;
            let amount:i128=arg(e,&args,2)?;let deadline:u64=arg(e,&args,3)?;let revision:u64=arg(e,&args,4)?;
            let mut provider=other.ok_or(MarketError::Unavailable)?;
            match_offer(e,&maker,&Symbol::new(e,"repair"),amount,deadline,revision)?;
            if actor==maker||provider.role!=RoleState::Selected(Role::Craftsman){return Err(MarketError::Unavailable);}
            take(&mut provider,Symbol::new(e,"parts"),1)?;
            let kind=player.tool_nfts.iter().find(|(_,tid)|*tid==id).map(|(k,_)|k).ok_or(MarketError::Unavailable)?;
            let uses=player.tool_charges.get(kind.clone()).ok_or(MarketError::Unavailable)?;
            let max=10u32; // starter and crafted tools share the V016 10-charge cap except documented exceptions applied below
            let cap=tool_max(e,&kind).unwrap_or(max);
            if uses>=cap{return Err(MarketError::Unavailable);}
            player.tool_charges.set(kind,uses.saturating_add(10).min(cap));
            settle(e)?.commerce_pay(&actor,&maker,&amount);
            Ok((player,Some(provider),0))
        }
        _=>Err(MarketError::Unavailable)
    }
}
fn give_reserve(p:&mut Player,n:u32)->Result<(),MarketError>{
    let used=p.inventory.iter().try_fold(0u32,|a,(_,q)|a.checked_add(q)).ok_or(MarketError::Arithmetic)?;
    if used.saturating_add(p.order_reserved).saturating_add(p.barter_locked).saturating_add(n)>p.warehouse{return Err(MarketError::Unavailable);}
    p.order_reserved=p.order_reserved.checked_add(n).ok_or(MarketError::Arithmetic)?;Ok(())
}
fn dec_buy(e:&Env,owner:&Address)->Result<(),MarketError>{
    let n=crate::get::<u32>(e,&MarketKey::GrowBuyCount(owner.clone())).unwrap_or(0);
    crate::set(e,&MarketKey::GrowBuyCount(owner.clone()),&n.saturating_sub(1));Ok(())
}
fn dec_sell(e:&Env,owner:&Address)->Result<(),MarketError>{
    let n=crate::get::<u32>(e,&MarketKey::GrowSellCount(owner.clone())).unwrap_or(0);
    crate::set(e,&MarketKey::GrowSellCount(owner.clone()),&n.saturating_sub(1));Ok(())
}
fn match_offer(e:&Env,provider:&Address,item:&Symbol,amount:i128,deadline:u64,revision:u64)->Result<GrowOffer,MarketError>{
    let o=crate::Commerce::grow_offer(e.clone(),provider.clone(),item.clone()).ok_or(MarketError::Unavailable)?;
    if amount<1||o.amount!=amount||o.deadline!=deadline||o.revision!=revision||e.ledger().timestamp()>=deadline{return Err(MarketError::Unavailable);}
    Ok(o)
}
fn tool_max(e:&Env,kind:&Symbol)->Option<u32>{
    let rows=[("hoe",24),("sickle",24),("wateringCan",24),("sprayer",16),("irrigationKit",16),("milkBucket",20),("eggBasket",20),("manureShovel",20),("beeSmoker",16),("honeyExtractor",16),("chefKnife",20),("cookingPot",20),("oven",16),("blender",16),("coffeeMachine",16),("hammer",20),("saw",20),("anvil",12)];
    rows.iter().find(|(n,_)|*kind==Symbol::new(e,n)).map(|(_,m)|*m)
}
