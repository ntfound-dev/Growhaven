//! World-owned scoring rules; AVL storage lives in the immutable Ranking contract.
use crate::{player,Player,Role,RoleState,WorldError};
use soroban_sdk::{contracttype,contractclient,Address,Env,Symbol,Vec};
#[contracttype]
#[derive(Clone,Debug,Eq,PartialEq)]
pub struct RankRow{pub owner:Address,pub player_id:u32,pub points:i64}
#[contracttype]
#[derive(Clone,Debug,Eq,PartialEq)]
pub struct RankPosition{pub position:u32,pub points:i64,pub participants:u32}

#[contracttype]
#[derive(Clone,Debug,Eq,PartialEq)]
pub struct RankScore{pub category:Symbol,pub period:u64,pub points:i64}
#[contractclient(name="RankClient")]
pub trait RankInterface{
    fn world(e:Env)->Address;
    fn sync(e:Env,owner:Address,id:u32,scores:Vec<RankScore>)->Result<(),WorldError>;
    fn page(e:Env,category:Symbol,period:u64,offset:u32,limit:u32)->Result<Vec<RankRow>,WorldError>;
    fn position(e:Env,owner:Address,id:u32,category:Symbol,period:u64)->Option<RankPosition>;
    fn finalize(e:Env,category:Symbol,week:u64)->Result<Option<RankRow>,WorldError>;
    fn wins(e:Env,owner:Address,category:Symbol)->u32;
}
#[contracttype]
#[derive(Clone)]
enum Binding{WorldRanking}
pub(crate) fn initialize(e:&Env,rank:Address){
    if rank==e.current_contract_address()||RankClient::new(e,&rank).world()!=e.current_contract_address(){soroban_sdk::panic_with_error!(e,WorldError::Unavailable);}
    e.storage().instance().set(&Binding::WorldRanking,&rank);
}
pub fn address(e:&Env)->Address{
    e.storage().instance().get(&Binding::WorldRanking).unwrap_or_else(||soroban_sdk::panic_with_error!(e,WorldError::Unavailable))
}
fn push(e:&Env,v:&mut Vec<RankScore>,c:&str,p:u64,n:i64){v.push_back(RankScore{category:Symbol::new(e,c),period:p,points:n});}
pub(crate) fn sync(e:&Env,o:&Address,p:&Player){
    if p.property_id==0{return;}
    let mut scores=Vec::new(e);
    push(e,&mut scores,"Wealth",0,i64::from(p.coin)+i64::from(p.locked_coin));
    let category=match p.role{RoleState::Selected(Role::Farmer)=>"Farmer",RoleState::Selected(Role::Rancher)=>"Rancher",RoleState::Selected(Role::Chef)=>"Chef",RoleState::Selected(Role::Craftsman)=>"Craftsman",_=>return};
    let week=e.ledger().timestamp()/604800;
    if p.rank_activity.week==week{
        if !p.rank_activity.peers.is_empty(){push(e,&mut scores,"Community",week,i64::from(p.rank_activity.peers.len()));}
        if p.rank_activity.cash_active{push(e,&mut scores,"WeeklyEarnings",week,p.rank_activity.cash);}
    }
    if p.activity.week==week&&p.activity.weekly>0{push(e,&mut scores,category,week,i64::from(p.activity.weekly));}
    RankClient::new(e,&address(e)).sync(o,&p.id,&scores);
}
pub fn page(e:&Env,c:&Symbol,p:u64,offset:u32,limit:u32)->Result<Vec<RankRow>,WorldError>{
    Ok(RankClient::new(e,&address(e)).page(c,&p,&offset,&limit))
}
pub fn position(e:&Env,o:&Address,c:&Symbol,p:u64)->Option<RankPosition>{
    let id=player::read(e,o)?.id;RankClient::new(e,&address(e)).position(o,&id,c,&p)
}
pub(crate) fn referral_rank(e:&Env,o:&Address,id:u32,week:u64,weekly:u32,total:u32){
    let mut scores=Vec::new(e);push(e,&mut scores,"WeeklyReferral",week,i64::from(weekly));push(e,&mut scores,"AllTimeReferral",0,i64::from(total));
    RankClient::new(e,&address(e)).sync(o,&id,&scores);
}
#[contracttype]
#[derive(Clone,Debug,Eq,PartialEq)]
pub struct RankActivity{pub week:u64,pub peers:Vec<u32>,pub cash:i64,pub cash_active:bool}
impl RankActivity{pub(crate) fn new(e:&Env)->Self{Self{week:e.ledger().timestamp()/604800,peers:Vec::new(e),cash:0,cash_active:false}}}
fn reset(e:&Env,p:&mut Player){if p.rank_activity.week!=e.ledger().timestamp()/604800{p.rank_activity=RankActivity::new(e);}}
pub(crate) fn cash(e:&Env,p:&mut Player,delta:i64)->Result<(),WorldError>{
    reset(e,p);p.rank_activity.cash=p.rank_activity.cash.checked_add(delta).ok_or(WorldError::Arithmetic)?;p.rank_activity.cash_active=true;Ok(())
}
// Gno scoring: a unique bilateral peer per week, max ten peers each.
// No point for repeated trades, cancellations or mere escrow creation.
pub(crate) fn community(e:&Env,a:&mut Player,b:&mut Player){
    if a.id==b.id{return;}
    reset(e,a);reset(e,b);
    if a.rank_activity.peers.len()>=10||b.rank_activity.peers.len()>=10||a.rank_activity.peers.iter().any(|n|n==b.id)||b.rank_activity.peers.iter().any(|n|n==a.id){return;}
    a.rank_activity.peers.push_back(b.id);b.rank_activity.peers.push_back(a.id);
}

pub fn wins(e:&Env,o:&Address,c:&Symbol)->u32{RankClient::new(e,&address(e)).wins(o,c)}
pub fn finalize(e:&Env,c:&Symbol,w:u64)->Result<Option<RankRow>,WorldError>{Ok(RankClient::new(e,&address(e)).finalize(c,&w))}
