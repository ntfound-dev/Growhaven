//! Modular V016 actions. World passes player snapshots in and commits the result.
//! Commerce never calls back into World, so the root invocation stays non-reentrant.
use crate::{model::{Player,Role,RoleState},GrowOrderAction,MarketError};
use soroban_sdk::{Address,Env,Symbol,TryFromVal,Val,Vec};

fn stock(p:&Player,item:&Symbol)->u32{p.inventory.get(item.clone()).unwrap_or(0)}
fn arg<T:TryFromVal<Env,Val>>(e:&Env,args:&Vec<Val>,i:u32)->Result<T,MarketError>{
    T::try_from_val(e,&args.get(i).ok_or(MarketError::Unavailable)?).map_err(|_|MarketError::Unavailable)
}
fn ready(p:&Player)->Result<(),MarketError>{
    if p.property_id==0||p.role==RoleState::Unselected{Err(MarketError::Unavailable)}else{Ok(())}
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

pub fn execute(e:&Env,actor:Address,opcode:u32,args:Vec<Val>,mut player:Player,other:Option<Player>)->Result<(Player,Option<Player>,u32),MarketError>{
    ready(&player)?;
    let arity=match opcode{
        1547|1548|4097|4098|4101|4614|4615|8449|8705|9473|9474|9475|9476|9477|9478|9479=>Some(if matches!(opcode,4097|4098|4101|8705){2}else{1}),
        3841|2317|2318|2315|2319|2320=>Some(if opcode==3841{1}else{0}),
        4353|4354|9985=>Some(3),
        8961=>Some(4),
        9217|10497=>Some(6),
        9729=>Some(5),
        10241=>Some(6),
        _=>None,
    };
    if arity.is_some_and(|n|args.len()!=n){return Err(MarketError::Unavailable);}
    let code=match opcode{
        1547=>crate::cafe::serve(e,&actor,&mut player,arg(e,&args,0)?)?,
        1548=>crate::cafe::cancel(e,&actor,&mut player,arg(e,&args,0)?)?,
        2315=>crate::cafe::gather(e,&actor,&mut player)?,
        2319=>crate::grow::craft_vehicle(e,&actor,&mut player)?,
        2320=>crate::grow::repair_vehicle(e,&actor,&mut player)?,
        3841=>crate::cafe::open(e,&actor,&mut player,arg(e,&args,0)?)?,
        4097=>crate::cafe::menu(e,&actor,&mut player,arg(e,&args,0)?,arg(e,&args,1)?)?,
        4098=>crate::cafe::queue(e,&actor,&mut player,arg(e,&args,0)?,arg(e,&args,1)?)?,
        4353|4354=>{
            let mut chef=other.ok_or(MarketError::Unavailable)?;
            let chef_addr:Address=arg(e,&args,0)?;
            let code=crate::cafe::purchase(e,&actor,&mut player,&chef_addr,&mut chef,arg(e,&args,1)?,arg(e,&args,2)?,opcode==4354)?;
            return Ok((player,Some(chef),code));
        }
        4614=>crate::cafe::eat(e,&mut player,arg(e,&args,0)?)?,
        2317=>{
            if player.role!=RoleState::Selected(Role::Farmer)||player.coin>=4||stock(&player,&Symbol::new(e,"seed"))>0||stock(&player,&Symbol::new(e,"wheat"))>0{return Err(MarketError::Unavailable);}
            crate::Commerce::claim_recovery(e.clone(),actor)?;
            give(&mut player,Symbol::new(e,"seed"),1)?;0
        }
        2318=>{
            let item=crate::Commerce::claim_season(e.clone(),actor)?;
            take(&mut player,item,5)?;
            player.coin=player.coin.checked_add(6).ok_or(MarketError::Arithmetic)?;0
        }
        4101=>{
            let item:Symbol=arg(e,&args,0)?;let n:u32=arg(e,&args,1)?;
            if n==0||n>player.warehouse{return Err(MarketError::InvalidQuantity);}
            take(&mut player,item,n)?;0
        }
        4615=>{
            let next=crate::Commerce::apply_leisure(e.clone(),actor,arg(e,&args,0)?,player.happiness)?;
            player.happiness=next;0
        }
        8449=>{crate::Commerce::set_visit(e.clone(),actor,arg(e,&args,0)?)?;0}
        8705=>{
            let slot:u32=arg(e,&args,0)?;let on:bool=arg(e,&args,1)?;
            if on{take(&mut player,Symbol::new(e,"furniture"),1)?;}else{give(&mut player,Symbol::new(e,"furniture"),1)?;}
            crate::Commerce::toggle_furniture(e.clone(),actor,slot,on)?;0
        }
        8961=>crate::grow::list_commodity(e,&actor,&player,arg(e,&args,0)?,arg(e,&args,1)?,arg(e,&args,2)?,arg(e,&args,3)?)?,
        9217=>{
            let mut seller=other.ok_or(MarketError::Unavailable)?;
            let seller_addr:Address=arg(e,&args,1)?;
            crate::grow::buy_commodity(e,&actor,&mut player,&seller_addr,&mut seller,arg(e,&args,0)?,arg(e,&args,2)?,arg(e,&args,3)?,arg(e,&args,4)?,arg(e,&args,5)?)?;
            return Ok((player,Some(seller),0));
        }
        9473=>{crate::grow::close_commodity(e,&actor,arg(e,&args,0)?,false)?;0}
        9474=>{crate::grow::close_commodity(e,&actor,arg(e,&args,0)?,true)?;0}
        9475=>{
            crate::grow::change_order(e,&actor,&mut player,None,arg(e,&args,0)?,GrowOrderAction::Accept(actor.clone()))?;0
        }
        9476=>{
            let mut buyer=other.ok_or(MarketError::Unavailable)?;
            crate::grow::change_order(e,&actor,&mut player,Some(&mut buyer),arg(e,&args,0)?,GrowOrderAction::Deliver(actor.clone()))?;
            return Ok((player,Some(buyer),0));
        }
        9477=>{crate::grow::change_order(e,&actor,&mut player,None,arg(e,&args,0)?,GrowOrderAction::Release(actor.clone()))?;0}
        9478=>{
            let mut buyer=player.clone();
            crate::grow::change_order(e,&actor,&mut player,Some(&mut buyer),arg(e,&args,0)?,GrowOrderAction::Cancel(actor.clone()))?;
            player=buyer;0
        }
        9479=>{
            let mut buyer=other.ok_or(MarketError::Unavailable)?;
            let mut seller=player.clone();
            crate::grow::change_order(e,&actor,&mut seller,Some(&mut buyer),arg(e,&args,0)?,GrowOrderAction::Expire)?;
            if crate::Commerce::grow_order(e.clone(),arg(e,&args,0)?).is_some(){player=seller;}
            return Ok((player,Some(buyer),0));
        }
        9729=>crate::grow::create_order(e,&actor,&mut player,arg(e,&args,0)?,arg(e,&args,1)?,arg(e,&args,2)?,arg(e,&args,3)?,arg(e,&args,4)?)?,
        9985=>crate::grow::set_offer(e,&actor,&player,arg(e,&args,0)?,arg(e,&args,1)?,arg(e,&args,2)?)?,
        10241=>{
            let mut chef=other.ok_or(MarketError::Unavailable)?;
            let chef_addr:Address=arg(e,&args,0)?;
            crate::grow::buy_cafe(e,&actor,&mut player,&chef_addr,&mut chef,arg(e,&args,1)?,arg(e,&args,2)?,arg(e,&args,3)?,arg(e,&args,4)?,arg(e,&args,5)?)?;
            return Ok((player,Some(chef),0));
        }
        10497=>{
            let mut maker=other.ok_or(MarketError::Unavailable)?;
            let maker_addr:Address=arg(e,&args,0)?;
            let restored=crate::grow::buy_repair(e,&actor,&mut player,&maker_addr,&mut maker,arg(e,&args,1)?,arg(e,&args,2)?,arg(e,&args,3)?,arg(e,&args,4)?,arg(e,&args,5)?)?;
            return Ok((player,Some(maker),restored));
        }
        _=>return Err(MarketError::Unavailable),
    };
    Ok((player,None,code))
}
