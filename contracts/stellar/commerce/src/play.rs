//! Modular V016 actions. World passes player snapshots in and commits the result.
//! Commerce never calls back into World, so the root invocation stays non-reentrant.
use crate::{model::{Player,Role,RoleState},MarketError};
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
    let code=match opcode{
        1547=>crate::cafe::serve(e,&actor,&mut player,arg(e,&args,0)?)?,
        1548=>crate::cafe::cancel(e,&actor,&mut player,arg(e,&args,0)?)?,
        2315=>crate::cafe::gather(e,&actor,&mut player)?,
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
        2316=>crate::vehicle::gather(e,&actor,&mut player)?,
        2319=>crate::vehicle::craft(e,&actor,&mut player)?,
        2320=>crate::vehicle::repair(e,&actor,&mut player)?,
        8961|9217|9473|9474|9475|9476|9477|9478|9479|9729|9985|10241|10497=>{
            return crate::grow::execute(e,actor,opcode,args,player,other);
        }
        _=>return Err(MarketError::Unavailable),
    };
    Ok((player,None,code))
}
