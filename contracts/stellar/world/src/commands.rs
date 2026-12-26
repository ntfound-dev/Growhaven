//! Compact numeric command ABI. The high byte defines the payload shape, low byte the action.
//! The documented numbers are stable; never reuse or renumber a published opcode.
//! No arbitrary storage writes: every branch delegates to the original domain handler.
use crate::*;
use soroban_sdk::{TryFromVal,Val};

#[contracttype]
#[derive(Clone,Debug,Eq,PartialEq)]
pub enum WorldResult{Done,Number(u32),Stake(StakePosition),Amount(i128)}

// Keep SDK value conversion in a shared boundary instead of duplicating it at every call site.
#[inline(never)]
fn arg<T:TryFromVal<Env,Val>>(e:&Env,args:&Vec<Val>,index:u32)->Result<T,WorldError>{
    let v=args.get(index).ok_or(WorldError::InvalidCommand)?;
    T::try_from_val(e,&v).map_err(|_|WorldError::InvalidCommand)
}

fn commerce_peer(env:&Env,opcode:u32,args:&Vec<Val>)->Result<Option<Address>,WorldError>{
    Ok(match opcode{
        4353|4354|10241|10497=>Some(arg(env,args,0)?),
        9217=>Some(arg(env,args,1)?),
        9476|9479=>{
            let id:u32=arg(env,args,0)?;
            crate::market::client(env).grow_buyer(&id)
        }
        _=>None
    })
}

/// Treat actor and payload as untrusted. Domain handlers must require the relevant actor's authorization before writes.
/// New opcode routes must have negative authorization and malformed-payload regression tests.
#[inline(never)]
pub(crate) fn dispatch(env:Env,actor:Address,opcode:u32,args:Vec<Val>)->Result<WorldResult,WorldError>{
    if opcode>>8>=33||matches!(opcode,1547|1548|2315|2316|2317|2318|2319|2320|3841|4097|4098|4101|4353|4354|4614|4615){
        let arity=match opcode{
            2315..=2320=>0,
            1547|1548|3841|4614|4615|8449|9473..=9479=>1,
            4097|4098|4101|8705=>2,
            4353|4354|9985=>3,
            8961=>4,
            9729|10497=>5,
            9217|10241=>6,
            _=>return Err(WorldError::InvalidCommand),
        };
        if args.len()!=arity{return Err(WorldError::InvalidCommand);}
        actor.require_auth();
        let player=crate::player::read(&env,&actor).ok_or(WorldError::MissingCharacter)?;
        let prior=if opcode==2316{crate::market::client(&env).vehicle(&actor)}else{None};
        let peer_addr=commerce_peer(&env,opcode,&args)?;
        let other=peer_addr.as_ref().and_then(|a|crate::player::read(&env,a));
        let (next,peer,n)=crate::market::client(&env).execute(&actor,&opcode,&args,&player,&other);
        if opcode==1547&&next.coin>player.coin{crate::player::record_issue(&env,next.coin-player.coin)?;}
        if opcode==2318&&next.coin>player.coin{crate::player::record_issue(&env,next.coin-player.coin)?;}
        crate::player::commit(&env,&actor,&next)?;
        if let (Some(addr),Some(saved))=(peer_addr,peer){crate::player::commit(&env,&addr,&saved)?;}
        if let Some(id)=crate::assets::finish_cart(&env,&actor,opcode,prior)?{return Ok(WorldResult::Number(id));}
        return Ok(if n==0{WorldResult::Done}else{WorldResult::Number(n)});
    }
    let operation=opcode & 255;
    // The high byte selects the exact payload layout; the low byte selects a fixed action.
    // Reject unknown opcodes and malformed payloads before any domain write.
    match opcode >> 8 {
        1=>{
            if args.len()!=3||operation!=1{return Err(WorldError::InvalidCommand);}
            let v0:u32=arg(&env,&args,0)?;
            let v1:u32=arg(&env,&args,1)?;
            let v2:u64=arg(&env,&args,2)?;
            assets::list(&env,&actor,v0,v1,v2).map(WorldResult::Number)
        },
        2=>{
            if args.len()!=3||operation!=1{return Err(WorldError::InvalidCommand);}
            let v0:u32=arg(&env,&args,0)?;
            let v1:u32=arg(&env,&args,1)?;
            let v2:u32=arg(&env,&args,2)?;
            assets::buy(&env,&actor,v0,v1,v2).map(|_|WorldResult::Done)
        },
        3=>{
            if args.len()!=2||operation==0||operation>7{return Err(WorldError::InvalidCommand);}
            let v0:u32=arg(&env,&args,0)?;
            let v1:u32=arg(&env,&args,1)?;
            match operation{
            1=>assets::close(&env,&actor,v0,v1,false).map(|_|WorldResult::Done),
            2=>apiary::assign(&env,&actor,v0,v1).map(|_|WorldResult::Done),
            3=>ranch::start_breeding(&env,&actor,v0,v1).map(|_|WorldResult::Done),
            4=>apiary::split(&env,&actor,v0,v1).map(WorldResult::Number),
            5=>processing::compost(&env,&actor,v0,v1).map(|_|WorldResult::Done),
            6=>fixtures::fence(&env,&actor,v0,v1,true).map(|_|WorldResult::Done),
            7=>fixtures::fence(&env,&actor,v0,v1,false).map(|_|WorldResult::Done),
            _=>Err(WorldError::InvalidCommand),
        }
        },
        4=>{
            if args.len()!=2||operation!=1{return Err(WorldError::InvalidCommand);}
            let v0:String=arg(&env,&args,0)?;
            let v1:Gender=arg(&env,&args,1)?;
            player::create(&env, &actor, v0, v1).map(|_| ()).map(|_|WorldResult::Done)
        },
        5=>{
            if args.len()!=1||operation!=1{return Err(WorldError::InvalidCommand);}
            let v0:Role=arg(&env,&args,0)?;
            player::start(&env, &actor, v0).map(|_| ()).map(|_|WorldResult::Done)
        },
        6=>{
            if args.len()!=1||operation==0||operation>21{return Err(WorldError::InvalidCommand);}
            let v0:u32=arg(&env,&args,0)?;
            match operation{
            1=>economy::buy_seed(&env, &actor, v0).map(|_| ()).map(|_|WorldResult::Done),
            2=>production::collect_job(&env, &actor, v0).map(|_| ()).map(|_|WorldResult::Done),
            3=>market::accept_order(&env,&actor,v0).map(|_|WorldResult::Done),
            4=>market::deliver_order(&env,&actor,v0).map(|_|WorldResult::Done),
            5=>market::release_order(&env,&actor,v0).map(|_|WorldResult::Done),
            6=>market::cancel_order(&env,&actor,v0).map(|_|WorldResult::Done),
            7=>market::accept_barter(&env,&actor,v0).map(|_|WorldResult::Done),
            8=>market::cancel_barter(&env,&actor,v0).map(|_|WorldResult::Done),
            9=>equipment::finish(&env,&actor,v0).map(WorldResult::Number),
            10=>equipment::repair(&env,&actor,v0).map(WorldResult::Number),
            11=>Err(WorldError::InvalidCommand),
            12=>Err(WorldError::InvalidCommand),
            13=>apiary::unassign(&env,&actor,v0).map(|_|WorldResult::Done),
            14=>apiary::water(&env,&actor,v0).map(|_|WorldResult::Done),
            15=>social::equip(&env,&actor,v0).map(|_|WorldResult::Done),
            16=>social::unequip(&env,&actor,v0).map(|_|WorldResult::Done),
            17=>fixtures::finish_fence(&env,&actor,v0).map(WorldResult::Number),
            18=>fixtures::remove(&env,&actor,v0).map(|_|WorldResult::Done),
            19=>equipment::set_price(&env,&actor,v0).map(|_|WorldResult::Done),
            20=>equipment::set_equip(&env,&actor,v0,true).map(|_|WorldResult::Done),
            21=>equipment::set_equip(&env,&actor,v0,false).map(|_|WorldResult::Done),
            _=>Err(WorldError::InvalidCommand),
        }
        },
        7=>{
            if args.len()!=3||operation==0||operation>2{return Err(WorldError::InvalidCommand);}
            let v0:Symbol=arg(&env,&args,0)?;
            let v1:u32=arg(&env,&args,1)?;
            let v2:u32=arg(&env,&args,2)?;
            match operation{
            1=>economy::buy(&env, &actor, v0, v1, v2).map(|_| ()).map(|_|WorldResult::Done),
            2=>economy::sell(&env, &actor, v0, v1, v2).map(|_| ()).map(|_|WorldResult::Done),
            _=>Err(WorldError::InvalidCommand),
        }
        },
        8=>{
            if args.len()!=2||operation!=1{return Err(WorldError::InvalidCommand);}
            let v0:CropAction=arg(&env,&args,0)?;
            let v1:Symbol=arg(&env,&args,1)?;
            production::crop_action(&env, &actor, v0, v1).map(|_| ()).map(|_|WorldResult::Done)
        },
        9=>{
            if args.len()!=0||operation==0||operation>12{return Err(WorldError::InvalidCommand);}
            match operation{
            1=>production::refill(&env, &actor).map(|_| ()).map(|_|WorldResult::Done),
            2=>estate::warehouse(&env,&actor).map(WorldResult::Number),
            3=>estate::facility(&env,&actor).map(WorldResult::Number),
            4=>apiary::buy_hive(&env,&actor).map(WorldResult::Number),
            5=>apiary::buy_colony(&env,&actor).map(WorldResult::Number),
            6=>estate::land(&env,&actor).map(WorldResult::Number),
            7=>processing::collect(&env,&actor,false).map(|_|WorldResult::Done),
            8=>processing::collect(&env,&actor,true).map(|_|WorldResult::Done),
            9=>social::reset(&env,&actor).map(|_|WorldResult::Done),
            10=>social::qualify(&env,&actor).map(|_|WorldResult::Done),
            11=>Err(WorldError::InvalidCommand),
            12=>Err(WorldError::InvalidCommand),
            _=>Err(WorldError::InvalidCommand),
        }
        },
        10=>{
            if args.len()!=2||operation==0||operation>2{return Err(WorldError::InvalidCommand);}
            let v0:u32=arg(&env,&args,0)?;
            let v1:Symbol=arg(&env,&args,1)?;
            match operation{
            1=>production::start_job(&env, &actor, v0, v1).map(|_| ()).map(|_|WorldResult::Done),
            2=>equipment::start(&env,&actor,v0,v1).map(|_| ()).map(|_|WorldResult::Done),
            _=>Err(WorldError::InvalidCommand),
        }
        },
        11=>{
            if args.len()!=3||operation!=1{return Err(WorldError::InvalidCommand);}
            let v0:u32=arg(&env,&args,0)?;
            let v1:AnimalAction=arg(&env,&args,1)?;
            let v2:Symbol=arg(&env,&args,2)?;
            production::animal_action(&env, &actor, v0, v1, v2).map(|_| ()).map(|_|WorldResult::Done)
        },
        12=>{
            if args.len()!=1||operation!=1{return Err(WorldError::InvalidCommand);}
            let v0:Recovery=arg(&env,&args,0)?;
            production::recover(&env, &actor, v0).map(|_| ()).map(|_|WorldResult::Done)
        },
        13=>{
            if args.len()!=5||operation!=1{return Err(WorldError::InvalidCommand);}
            let v0:Symbol=arg(&env,&args,0)?;
            let v1:u32=arg(&env,&args,1)?;
            let v2:u32=arg(&env,&args,2)?;
            let v3:u64=arg(&env,&args,3)?;
            let v4:bool=arg(&env,&args,4)?;
            market::create_order(&env,&actor,v0,v1,v2,v3,v4).map(WorldResult::Number)
        },
        14=>{
            if args.len()!=5||operation!=1{return Err(WorldError::InvalidCommand);}
            let v0:Symbol=arg(&env,&args,0)?;
            let v1:Symbol=arg(&env,&args,1)?;
            let v2:u32=arg(&env,&args,2)?;
            let v3:u32=arg(&env,&args,3)?;
            let v4:u64=arg(&env,&args,4)?;
            market::create_barter(&env,&actor,v0,v1,v2,v3,v4).map(WorldResult::Number)
        },
        15=>Err(WorldError::InvalidCommand),
        16=>{
            if args.len()!=2||operation<3||operation>4{return Err(WorldError::InvalidCommand);}
            let v0:Symbol=arg(&env,&args,0)?;
            let v1:u32=arg(&env,&args,1)?;
            if operation==3{processing::feed(&env,&actor,v0,v1).map(|_|WorldResult::Done)}
            else{equipment::refill(&env,&actor,v0,v1).map(|_|WorldResult::Done)}
        },
        17=>Err(WorldError::InvalidCommand),
        18=>{
            if args.len()!=1||operation==0||operation>6{return Err(WorldError::InvalidCommand);}
            let v0:Symbol=arg(&env,&args,0)?;
            match operation{
            1=>ranch::expand(&env,&actor,v0).map(WorldResult::Number),
            2=>ranch::buy_animal(&env,&actor,v0).map(WorldResult::Number),
            3=>ranch::buy_male(&env,&actor,v0).map(WorldResult::Number),
            4=>ranch::finish_breeding(&env,&actor,v0).map(WorldResult::Number),
            5=>social::claim_cosmetic(&env,&actor,v0).map(WorldResult::Number),
            6=>Err(WorldError::InvalidCommand),
            _=>Err(WorldError::InvalidCommand),
        }
        },
        19=>{
            if args.len()!=2||operation!=1{return Err(WorldError::InvalidCommand);}
            let v0:u32=arg(&env,&args,0)?;
            let v1:BeeAction=arg(&env,&args,1)?;
            apiary::act(&env,&actor,v0,v1).map(|_|WorldResult::Done)
        },
        20=>{
            if args.len()!=3||operation!=1{return Err(WorldError::InvalidCommand);}
            let v0:u32=arg(&env,&args,0)?;
            let v1:CropAction=arg(&env,&args,1)?;
            let v2:Symbol=arg(&env,&args,2)?;
            production::field_action(&env,&actor,v0,v1,v2).map(|_| ()).map(|_|WorldResult::Done)
        },
        21=>{
            if args.len()!=3||operation!=1{return Err(WorldError::InvalidCommand);}
            let v0:String=arg(&env,&args,0)?;
            let v1:Gender=arg(&env,&args,1)?;
            let v2:u32=arg(&env,&args,2)?;
            player::create_referred(&env,&actor,v0,v1,v2).map(|_| ()).map(|_|WorldResult::Done)
        },
        22=>{
            if args.len()!=2||operation!=1{return Err(WorldError::InvalidCommand);}
            let v0:u64=arg(&env,&args,0)?;
            let v1:Symbol=arg(&env,&args,1)?;
            daily::complete(&env,&actor,v0,v1).map(|_|WorldResult::Done)
        },
        23=>{
            if args.len()!=1||operation==0||operation>2{return Err(WorldError::InvalidCommand);}
            let v0:u64=arg(&env,&args,0)?;
            match operation{
            1=>daily::claim(&env,&actor,v0).map(WorldResult::Number),
            2=>daily::claim_stake(&env,&actor,v0).map(WorldResult::Number),
            _=>Err(WorldError::InvalidCommand),
        }
        },
        24=>{
            if args.len()!=1||operation!=1{return Err(WorldError::InvalidCommand);}
            let v0:i128=arg(&env,&args,0)?;
            staking::stake(&env,&actor,v0).map(WorldResult::Stake)
        },
        25=>{
            if args.len()!=3||operation!=1{return Err(WorldError::InvalidCommand);}
            let v0:u32=arg(&env,&args,0)?;
            let v1:Symbol=arg(&env,&args,1)?;
            let v2:u32=arg(&env,&args,2)?;
            fixtures::place(&env,&actor,v0,v1,v2).map(|_|WorldResult::Done)
        },
        26=>{
            if args.len()!=5||operation!=1{return Err(WorldError::InvalidCommand);}
            let v0:Address=arg(&env,&args,0)?;
            let v1:u32=arg(&env,&args,1)?;
            let v2:u32=arg(&env,&args,2)?;
            let v3:u32=arg(&env,&args,3)?;
            let v4:u32=arg(&env,&args,4)?;
            equipment::buy_repair(&env,&actor,&v0,v1,v2,v3,v4).map(WorldResult::Number)
        },
        27=>{
            if args.len()!=2||operation!=1{return Err(WorldError::InvalidCommand);}
            let v0:Symbol=arg(&env,&args,0)?;
            let v1:bool=arg(&env,&args,1)?;
            equipment::install(&env,&actor,v0,v1).map(|_|WorldResult::Done)
        },
        28=>{
            if args.len()!=3||operation==0||operation>2{return Err(WorldError::InvalidCommand);}
            let v0:u32=arg(&env,&args,0)?;
            let v1:i128=arg(&env,&args,1)?;
            let v2:u64=arg(&env,&args,2)?;
            match operation{
            1=>conversion::convert(&env,&actor,v0,v1,v2).map(WorldResult::Amount),
            2=>assets::list_grow(&env,&actor,v0,v1,v2).map(WorldResult::Number),
            _=>Err(WorldError::InvalidCommand),
        }
        },
        29=>{
            if args.len()!=3||operation!=1{return Err(WorldError::InvalidCommand);}
            let v0:u32=arg(&env,&args,0)?;
            let v1:u32=arg(&env,&args,1)?;
            let v2:i128=arg(&env,&args,2)?;
            assets::buy_grow(&env,&actor,v0,v1,v2).map(|_|WorldResult::Done)
        },
        30=>{
            if args.len()!=3||operation==0||operation>2{return Err(WorldError::InvalidCommand);}
            let v0:Symbol=arg(&env,&args,0)?;
            let v1:u32=arg(&env,&args,1)?;
            let v2:i128=arg(&env,&args,2)?;
            match operation{
            1=>checkout::cosmetic(&env,&actor,v0,v1,v2).map(|_|WorldResult::Done),
            2=>checkout::productive(&env,&actor,v0,v1,v2).map(|_|WorldResult::Done),
            _=>Err(WorldError::InvalidCommand),
        }
        },
        31=>{
            if operation==0||operation>3{return Err(WorldError::InvalidCommand);}
            match operation{
            1=>{
                if args.len()!=3{return Err(WorldError::InvalidCommand);}
                let v0:u32=arg(&env,&args,0)?;
                let v1:CropAction=arg(&env,&args,1)?;
                let v2:Symbol=arg(&env,&args,2)?;
                production::field_batch(&env,&actor,v0,v1,v2).map(|_|WorldResult::Done)
            }
            2=>{
                if args.len()!=2{return Err(WorldError::InvalidCommand);}
                let v0:u32=arg(&env,&args,0)?;
                let v1:Symbol=arg(&env,&args,1)?;
                production::start_job_batch(&env,&actor,v0,v1).map(|_|WorldResult::Done)
            }
            3=>{
                if args.len()!=1{return Err(WorldError::InvalidCommand);}
                let v0:u32=arg(&env,&args,0)?;
                production::finish_job_batch(&env,&actor,v0).map(|_|WorldResult::Done)
            }
            _=>Err(WorldError::InvalidCommand),
            }
        }
        32=>{
            if args.len()!=1||operation!=1{return Err(WorldError::InvalidCommand);}
            let v0:soroban_sdk::String=arg(&env,&args,0)?;
            player::rename(&env,&actor,v0).map(|_|WorldResult::Done)
        },
        _=>Err(WorldError::InvalidCommand),
    }
}
