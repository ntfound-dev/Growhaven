//! Deferred UTC-day reward book. O(1) participant registration and claim.
//! Uses stable admission ordinal, not Gno's address-sorted AVL rank.
//! Allocation rotates by day; ordinal fairness and Sybil resistance require
//! further review before public release.
use crate::{economy,player::{self,active,save,credit_coin,record_issue},Player,Role,RoleState,WorldError};
use soroban_sdk::{contracttype,Address,Env,Symbol,TryFromVal,IntoVal,Val};
#[contracttype]
#[derive(Clone,Debug,Eq,PartialEq)]
pub struct Activity{pub day:u64,pub completed:u32,pub total:u32,pub traded:bool,pub week:u64,pub weekly:u32}
impl Activity{pub(crate) fn new()->Self{Self{day:0,completed:0,total:0,traded:false,week:0,weekly:0}}}
#[contracttype]
#[derive(Clone,Debug,Eq,PartialEq)]
pub struct DailyRequest{pub day:u64,pub item:Symbol,pub price:u32,pub completed:u32,pub traded:bool,pub registered:bool}
#[contracttype]
#[derive(Clone,Debug,Eq,PartialEq)]
pub struct DailyAllocation{pub count:u32,pub budget:u32,pub remaining:u32,pub closed:bool}
#[contracttype]
#[derive(Clone,Debug,Eq,PartialEq)]
pub struct DailyEntry{pub ordinal:u32,pub claimed:bool}
#[contracttype]
#[derive(Clone)]
enum Key{DailyLatest,DailyRecycled,DailyAllocation(u64),DailyEntry(u64,Address),StakeDailyLatest,StakeDailyRecycled,StakeDailyAllocation(u64),StakeDailyEntry(u64,Address)}
fn day(e:&Env)->u64{e.ledger().timestamp()/86400+1}
fn touch(e:&Env,k:&Key){let ttl=518400u32.min(e.storage().max_ttl());if ttl>1{e.storage().persistent().extend_ttl(k,ttl/2,ttl);}}
fn get<T:TryFromVal<Env,Val>>(e:&Env,k:&Key)->Option<T>{let v=e.storage().persistent().get(k);if v.is_some(){touch(e,k);}v}
fn set<T:IntoVal<Env,Val>>(e:&Env,k:&Key,v:&T){e.storage().persistent().set(k,v);touch(e,k);}
fn reset(e:&Env,p:&mut Player){let d=day(e);if p.activity.day!=d{p.activity.day=d;p.activity.completed=0;p.activity.traded=false;}}
pub(crate) fn produced(e:&Env,p:&mut Player){reset(e,p);p.activity.completed=p.activity.completed.saturating_add(1).min(player::MAX_BALANCE);p.activity.total=p.activity.total.saturating_add(1).min(player::MAX_BALANCE);let w=e.ledger().timestamp()/604800;if p.activity.week!=w{p.activity.week=w;p.activity.weekly=0;}p.activity.weekly=p.activity.weekly.saturating_add(1).min(player::MAX_BALANCE);}
pub(crate) fn traded(e:&Env,b:&mut Player,s:&mut Player){if b.role!=s.role{reset(e,b);reset(e,s);b.activity.traded=true;s.activity.traded=true;}}
pub fn allocation(e:&Env,d:u64)->Option<DailyAllocation>{get(e,&Key::DailyAllocation(d))}
pub fn entry(e:&Env,o:&Address,d:u64)->Option<DailyEntry>{get(e,&Key::DailyEntry(d,o.clone()))}
pub(crate) fn checkpoint(e:&Env)->Result<(),WorldError>{
    checkpoint_stake(e)?;
    let latest=get::<u64>(e,&Key::DailyLatest).unwrap_or(0);
    if latest==0||latest>=day(e){return Ok(());}
    let mut a=allocation(e,latest).ok_or(WorldError::Unavailable)?;
    if a.closed{return Ok(());}
    let used=get::<u64>(e,&Key::DailyRecycled).unwrap_or(0);
    let spent=player::spent(e).checked_sub(crate::conversion::state(e).coin_spent).ok_or(WorldError::Arithmetic)?;
    let allowance=spent/100*24+(spent%100)*24/100;
    let available=allowance.checked_sub(used).ok_or(WorldError::Arithmetic)?;
    let budget=(100u64.saturating_add(available)).min(2_900_000).min(u64::from(a.count)*3) as u32;
    a.budget=budget;a.remaining=budget;a.closed=true;
    set(e,&Key::DailyRecycled,&used.checked_add(u64::from(budget.saturating_sub(100))).ok_or(WorldError::Arithmetic)?);
    set(e,&Key::DailyAllocation(latest),&a);Ok(())
}
fn item(e:&Env,p:&Player,d:u64)->Option<Symbol>{
    // Fence is an NFT, never ordinary Craftsman daily stock. Keep the rotation
    // on fungible workshop goods so complete_daily can debit inventory.
    let names:&[&str]=match p.role{RoleState::Selected(Role::Farmer)=>&["wheat","corn","vegetables"],RoleState::Selected(Role::Rancher)=>&["eggs","milk"],RoleState::Selected(Role::Chef)=>&["bread","breakfast","soup"],RoleState::Selected(Role::Craftsman)=>&["parts","furniture"],_=>return None};
    Some(Symbol::new(e,names[((d+u64::from(p.id))%names.len() as u64) as usize]))
}
pub fn request(e:&Env,o:&Address)->Option<DailyRequest>{
    let p=player::read(e,o)?;let d=day(e);let item=item(e,&p,d)?;let price=economy::quote(e,&item).1;
    Some(DailyRequest{day:d,item,price,completed:if p.activity.day==d{p.activity.completed}else{0},traded:p.activity.day==d&&p.activity.traded,registered:entry(e,o,d).is_some()})
}
pub fn complete(e:&Env,o:&Address,d:u64,requested:Symbol)->Result<(),WorldError>{
    let mut p=active(e,o,None)?;
    if d!=day(e)||p.activity.day!=d||p.activity.completed<2||!p.activity.traded||entry(e,o,d).is_some()||item(e,&p,d)!=Some(requested.clone()){return Err(WorldError::Unavailable);}
    checkpoint(e)?;
    let mut a=allocation(e,d).unwrap_or(DailyAllocation{count:0,budget:0,remaining:0,closed:false});
    if a.closed{return Err(WorldError::Unavailable);}
    let ordinal=a.count;a.count=a.count.checked_add(1).filter(|v|*v<=player::MAX_BALANCE).ok_or(WorldError::Arithmetic)?;
    let price=economy::quote(e,&requested).1;
    economy::sell_stock(e,o,&mut p,requested,1,price)?;
    set(e,&Key::DailyLatest,&d);set(e,&Key::DailyAllocation(d),&a);set(e,&Key::DailyEntry(d,o.clone()),&DailyEntry{ordinal,claimed:false});
    if crate::staking::eligible(e,o){register_stake(e,o,d)?;p.energy=p.energy.saturating_add(3).min(100);}
    save(e,o,&p);Ok(())
}
pub fn claim(e:&Env,o:&Address,d:u64)->Result<u32,WorldError>{
    let mut p=active(e,o,None)?;if d>=day(e){return Err(WorldError::NotReady);}checkpoint(e)?;
    let mut a=allocation(e,d).ok_or(WorldError::Unavailable)?;let mut ent=entry(e,o,d).ok_or(WorldError::Unavailable)?;
    if !a.closed||ent.claimed||a.count==0||ent.ordinal>=a.count{return Err(WorldError::Unavailable);}
    let rotation=(d%u64::from(a.count)) as u32;let offset=(ent.ordinal+a.count-rotation)%a.count;
    let n=a.budget/a.count+u32::from(offset<a.budget%a.count);
    a.remaining=a.remaining.checked_sub(n).ok_or(WorldError::Arithmetic)?;ent.claimed=true;
    if n>0{credit_coin(&mut p,n)?;record_issue(e,n)?;}
    set(e,&Key::DailyAllocation(d),&a);set(e,&Key::DailyEntry(d,o.clone()),&ent);save(e,o,&p);Ok(n)
}

pub fn stake_allocation(e:&Env,d:u64)->Option<DailyAllocation>{get(e,&Key::StakeDailyAllocation(d))}
pub fn stake_entry(e:&Env,o:&Address,d:u64)->Option<DailyEntry>{get(e,&Key::StakeDailyEntry(d,o.clone()))}
fn checkpoint_stake(e:&Env)->Result<(),WorldError>{
    let latest=get::<u64>(e,&Key::StakeDailyLatest).unwrap_or(0);
    if latest==0||latest>=day(e){return Ok(());}
    let mut a=stake_allocation(e,latest).ok_or(WorldError::Unavailable)?;
    if a.closed{return Ok(());}
    let used=get::<u64>(e,&Key::StakeDailyRecycled).unwrap_or(0);
    let eligible=player::spent(e).checked_sub(crate::conversion::state(e).coin_spent).ok_or(WorldError::Arithmetic)?;
    let available=(eligible/100).checked_sub(used).ok_or(WorldError::Arithmetic)?;
    let budget=available.min(100_000).min(u64::from(a.count)) as u32;
    a.closed=true;a.budget=budget;a.remaining=budget;
    set(e,&Key::StakeDailyAllocation(latest),&a);set(e,&Key::StakeDailyRecycled,&used.checked_add(u64::from(budget)).ok_or(WorldError::Arithmetic)?);Ok(())
}
fn register_stake(e:&Env,o:&Address,d:u64)->Result<(),WorldError>{
    if stake_entry(e,o,d).is_some(){return Err(WorldError::Unavailable);}
    checkpoint_stake(e)?;
    let mut a=stake_allocation(e,d).unwrap_or(DailyAllocation{count:0,budget:0,remaining:0,closed:false});
    if a.closed{return Err(WorldError::Unavailable);}
    let ordinal=a.count;a.count=a.count.checked_add(1).filter(|v|*v<=player::MAX_BALANCE).ok_or(WorldError::Arithmetic)?;
    set(e,&Key::StakeDailyLatest,&d);set(e,&Key::StakeDailyAllocation(d),&a);set(e,&Key::StakeDailyEntry(d,o.clone()),&DailyEntry{ordinal,claimed:false});Ok(())
}
pub fn claim_stake(e:&Env,o:&Address,d:u64)->Result<u32,WorldError>{
    let mut p=active(e,o,None)?;if d>=day(e){return Err(WorldError::NotReady);}checkpoint(e)?;
    let mut a=stake_allocation(e,d).ok_or(WorldError::Unavailable)?;
    let mut x=stake_entry(e,o,d).ok_or(WorldError::Unavailable)?;
    if !a.closed||x.claimed||a.count==0||x.ordinal>=a.count{return Err(WorldError::Unavailable);}
    let offset=(x.ordinal+a.count-(d%u64::from(a.count)) as u32)%a.count;
    let n=a.budget/a.count+u32::from(offset<a.budget%a.count);
    a.remaining=a.remaining.checked_sub(n).ok_or(WorldError::Arithmetic)?;x.claimed=true;
    if n>0{credit_coin(&mut p,n)?;record_issue(e,n)?;}
    set(e,&Key::StakeDailyAllocation(d),&a);set(e,&Key::StakeDailyEntry(d,o.clone()),&x);save(e,o,&p);Ok(n)
}

#[cfg(test)]
mod allocation_tests{
    use super::*;
    use soroban_sdk::testutils::{Address as _,Ledger};
    #[test]
    fn positive_stake_recycling_and_day_checkpoint(){
        let e=Env::default();e.mock_all_auths();e.ledger().set_timestamp(1000);
        let id=crate::test::register_world(&e,crate::StakeConfig::Disabled,crate::ReviewConfig::Disabled);
        let c=crate::WorldClient::new(&e,&id);let a=Address::generate(&e);let b=Address::generate(&e);
        for (o,name) in [(&a,"RewardAuditA"),(&b,"RewardAuditB")]{
            crate::test::command_done(crate::test::run_command(&c,o,&crate::WorldCmd::CreateCharacter((*(&soroban_sdk::String::from_str(&e,name))).clone(),(*(&crate::Gender::Female)).clone())));
            crate::test::command_done(crate::test::run_command(&c,o,&crate::WorldCmd::StartProfession((*(&Role::Farmer)).clone())));
        }
        // Isolate the reward-book math. Register entitlements through the
        // private helper, not a public bypass of stake eligibility.
        e.as_contract(&id,||{
            let mut p=player::read(&e,&a).unwrap();
            player::credit_coin(&mut p,200).unwrap();player::record_issue(&e,200).unwrap();
            p.coin-=100;player::record_spend(&e,100).unwrap();save(&e,&a,&p);
            register_stake(&e,&a,1).unwrap();register_stake(&e,&b,1).unwrap();
        });
        e.ledger().set_timestamp(86400);
        e.as_contract(&id,||{
            let mut p=player::read(&e,&a).unwrap();
            p.coin-=100;player::record_spend(&e,100).unwrap();save(&e,&a,&p);
        });
        let book=c.stake_daily_allocation(&1).unwrap();
        assert_eq!((book.count,book.budget,book.remaining,book.closed),(2,1,1,true));
        assert_eq!(crate::test::command_number(crate::test::run_command(&c,&a,&crate::WorldCmd::U64(crate::OpU64::ClaimStakeDaily,*(&1))))+crate::test::command_number(crate::test::run_command(&c,&b,&crate::WorldCmd::U64(crate::OpU64::ClaimStakeDaily,*(&1)))),1);
        assert!(crate::test::try_command(&c,&a,&crate::WorldCmd::U64(crate::OpU64::ClaimStakeDaily,*(&1))).is_err());
        assert_eq!(c.stake_daily_allocation(&1).unwrap().remaining,0);
        assert_eq!(c.stat(&3),41);
        e.as_contract(&id,||{register_stake(&e,&a,2).unwrap();});
        e.ledger().set_timestamp(172800);
        assert_eq!(crate::test::command_number(crate::test::run_command(&c,&a,&crate::WorldCmd::U64(crate::OpU64::ClaimStakeDaily,*(&2)))),1);
        assert_eq!(c.stat(&3),42);
    }

    #[test]
    fn craftsman_daily_rotation_never_requests_fence(){
        let e=Env::default();e.mock_all_auths();
        let id=crate::test::register_world(&e,crate::StakeConfig::Disabled,crate::ReviewConfig::Disabled);
        let c=crate::WorldClient::new(&e,&id);let maker=Address::generate(&e);
        crate::test::command_done(crate::test::run_command(&c,&maker,&crate::WorldCmd::CreateCharacter((*(&soroban_sdk::String::from_str(&e,"DailyCraft"))).clone(),(*(&crate::Gender::Female)).clone())));
        crate::test::command_done(crate::test::run_command(&c,&maker,&crate::WorldCmd::StartProfession((*(&crate::Role::Craftsman)).clone())));
        let fence=Symbol::new(&e,"fence");
        for day in 1u64..=12 {
            e.ledger().set_timestamp(day*86400);
            let req=c.daily_request(&maker).unwrap();
            assert_ne!(req.item,fence);
            assert!(req.item==Symbol::new(&e,"parts")||req.item==Symbol::new(&e,"furniture"));
        }
    }
}
