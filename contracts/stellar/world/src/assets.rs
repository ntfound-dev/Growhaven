//! OpenZeppelin SEP-50 base ownership ledger for Growhaven starter assets.
//! Only the authenticated character/starter domain operations may mint.
//! One candidate collection, typed classes. No independent admin mint,
//! burn or external mint. Productive transfers preserve the gameplay state.
use crate::{WorldError,Role,RoleState,Player,player::{self,MAX_BALANCE}};
use soroban_sdk::{contracttype,Address,Env,String,Symbol};
use stellar_tokens::non_fungible::{Base,emit_transfer,NFTStorageKey};

#[contracttype]
#[derive(Clone,Debug,Eq,PartialEq)]
pub enum AssetClass { Character, Property, Tool, Animal, Colony, Hive, Cosmetic, Fence, Lamp, Vehicle }
#[contracttype]
#[derive(Clone,Debug,Eq,PartialEq)]
pub struct AssetInfo { pub class:AssetClass, pub kind:Symbol, pub transferable:bool,pub grade:u32 }
#[contracttype]
#[derive(Clone)]
enum AssetKey { AssetSequence, AssetInfo(u32), AssetListing(u32) }

pub fn initialize(e:&Env){
    // Empty URI deliberately: no published Stellar metadata endpoint yet.
    Base::set_metadata(e,String::from_str(e,""),String::from_str(e,"Growhaven Assets"),String::from_str(e,"GH_ASSET"));
}
fn touch(e:&Env,k:&AssetKey){
    let ttl=518400u32.min(e.storage().max_ttl());
    if ttl>1{e.storage().persistent().extend_ttl(k,ttl/2,ttl);}
}
pub fn info(e:&Env,id:u32)->Option<AssetInfo>{
    let key=AssetKey::AssetInfo(id);
    let data=e.storage().persistent().get(&key);
    if data.is_some(){touch(e,&key);}
    data
}
pub(crate) fn mint(e:&Env,owner:&Address,class:AssetClass,kind:Symbol)->Result<u32,WorldError>{
    let key=AssetKey::AssetSequence;
    let id=e.storage().persistent().get::<_,u32>(&key).unwrap_or(0)
        .checked_add(1).filter(|v|*v<=MAX_BALANCE).ok_or(WorldError::Arithmetic)?;
    // Preserve Growhaven's one-based IDs; OZ 0.8 mint_with_id does not check uniqueness.
    // Caller authorization is enforced in player::create / player::start,
    // not by this internal helper. All writes roll back on contract error.
    if e.storage().persistent().has(&NFTStorageKey::Owner(id)) { return Err(WorldError::Arithmetic); }
    Base::mint_with_id(e,owner,id);
    e.storage().persistent().set(&key,&id);touch(e,&key);
    let k=AssetKey::AssetInfo(id);
    let transferable=matches!(class,AssetClass::Tool|AssetClass::Animal|AssetClass::Fence|AssetClass::Lamp|AssetClass::Hive|AssetClass::Colony|AssetClass::Vehicle)||(class==AssetClass::Property&&["land","Chef","Craftsman","coopExpansion","barnExpansion","apiaryLand"].iter().any(|n|kind==Symbol::new(e,n)))||(class==AssetClass::Cosmetic&&kind!=Symbol::new(e,"founderBadge"));
    let grade=if matches!(class,AssetClass::Animal|AssetClass::Colony)||(class==AssetClass::Property&&["land","Chef","Craftsman"].iter().any(|n|kind==Symbol::new(e,n))){1+(id-1)%3}else{0};
    e.storage().persistent().set(&k,&AssetInfo{class,kind,transferable,grade});touch(e,&k);
    Ok(id)
}
/// Checks NFT class and canonical OZ ownership. This is not signature authorization; callers must authorize separately.
pub(crate) fn require_owner(e:&Env,id:u32,owner:&Address,class:AssetClass)->Result<(),WorldError>{
    let info=info(e,id).ok_or(WorldError::Unavailable)?;
    if info.class!=class||Base::owner_of(e,id)!=*owner{return Err(WorldError::Unavailable);}Ok(())
}
pub(crate) fn owner_address(e:&Env,id:u32)->Option<Address>{
    info(e,id).map(|_|Base::owner_of(e,id))
}

#[contracttype]
#[derive(Clone,Debug,Eq,PartialEq)]
pub struct Listing { pub seller:Address,pub price:u32,pub grow_price:i128,pub nonce:u32,pub deadline:u64 }
fn put_listing(e:&Env,id:u32,l:&Listing){
    let key=AssetKey::AssetListing(id);e.storage().persistent().set(&key,l);touch(e,&key);
}
pub fn listing(e:&Env,id:u32)->Option<Listing>{
    let key=AssetKey::AssetListing(id);let l=e.storage().persistent().get(&key);if l.is_some(){touch(e,&key);}l
}
pub(crate) fn listed(e:&Env,id:u32)->bool{listing(e,id).is_some_and(|l|l.price>0||l.grow_price>0)}
fn idle_asset(e:&Env,p:&Player,id:u32,a:&AssetInfo)->Result<(),WorldError>{
    if !a.transferable{return Err(WorldError::Unavailable);}
    match a.class{
        AssetClass::Tool=>{
            if p.tool_nfts.get(a.kind.clone())!=Some(id)||!p.tool_charges.contains_key(a.kind.clone()){return Err(WorldError::Unavailable);}
            if crate::equipment::equipped_id(e,id){return Err(WorldError::Unavailable);}
        }
        AssetClass::Animal=>{
            let slot=p.animal_nfts.iter().find(|(_,tid)|*tid==id).map(|(slot,_)|slot).ok_or(WorldError::Unavailable)?;
            let state=p.animals.get(slot).ok_or(WorldError::Unavailable)?;
            if crate::ranch::locked(p,id)||state.kind!=a.kind||state.ready!=0||state.manure_ready!=0{return Err(WorldError::Unavailable);}
        }
        AssetClass::Cosmetic=>crate::social::idle(e,id)?,
        AssetClass::Fence=>{if p.fences.get(id)!=Some(0){return Err(WorldError::Unavailable);}}
        AssetClass::Lamp=>crate::fixtures::idle_lamp(e,id)?,
        AssetClass::Property=>crate::estate::idle(e,p,id,&a.kind)?,
        AssetClass::Hive=>{if p.apiary.hives.get(id)!=Some(0){return Err(WorldError::Unavailable);}}
        AssetClass::Colony=>{let c=p.apiary.colonies.get(id).ok_or(WorldError::Unavailable)?;if c.hive!=0||c.ready!=0||c.wax_ready{return Err(WorldError::Unavailable);}}
        AssetClass::Vehicle=>{
            let owner=Base::owner_of(e,id);
            let v=crate::market::client(e).vehicle(&owner).ok_or(WorldError::Unavailable)?;
            if v.id!=id||v.uses<1{return Err(WorldError::Unavailable);}
        }
        _=>return Err(WorldError::Unavailable),
    }Ok(())
}
fn participant(e:&Env,owner:&Address)->Result<Player,WorldError>{
    let p=player::read(e,owner).ok_or(WorldError::MissingCharacter)?;
    if p.property_id==0||p.role==RoleState::Unselected{return Err(WorldError::WrongRole);}
    require_owner(e,p.character_nft,owner,AssetClass::Character)?;
    require_owner(e,p.property_nft,owner,AssetClass::Property)?;Ok(p)
}
// Internal settlement has no auth call: callers must validate explicit owner
// authorization (transfer), or a currently valid owner-authorized listing (buy).
fn relocate(e:&Env,from:&Address,to:&Address,id:u32,p:&mut Player,q:&mut Player)->Result<(),WorldError>{
    if from==to||Base::owner_of(e,id)!=*from{return Err(WorldError::Unavailable);}
    let a=info(e,id).ok_or(WorldError::Unavailable)?;idle_asset(e,p,id,&a)?;
    match a.class{
        AssetClass::Tool=>{
            if q.tool_nfts.contains_key(a.kind.clone()){return Err(WorldError::Unavailable);}
            let uses=p.tool_charges.get(a.kind.clone()).ok_or(WorldError::Unavailable)?;
            p.tool_nfts.remove(a.kind.clone());p.tool_charges.remove(a.kind.clone());
            q.tool_nfts.set(a.kind.clone(),id);q.tool_charges.set(a.kind,uses);
            crate::equipment::set_equipped_id(e,id,false)?;
            crate::equipment::bump_nonce(e,id)?;
        }
        AssetClass::Animal=>{
            if q.role!=RoleState::Selected(Role::Rancher){return Err(WorldError::WrongRole);}
            let source=p.animal_nfts.iter().find(|(_,tid)|*tid==id).map(|(slot,_)|slot).ok_or(WorldError::Unavailable)?;
            let dest=crate::ranch::free_animal_slot(e,q,&a.kind)?;
            let state=p.animals.get(source).ok_or(WorldError::Unavailable)?;
            p.animals.remove(source);p.animal_nfts.remove(source);q.animals.set(dest,state);q.animal_nfts.set(dest,id);
        }
        AssetClass::Cosmetic=>return crate::social::transfer(e,from,to,id),
        AssetClass::Fence=>{if q.fences.len()>=24||q.fences.contains_key(id){return Err(WorldError::Unavailable);}p.fences.remove(id);q.fences.set(id,0);}
        AssetClass::Lamp=>crate::fixtures::move_lamp(e,from,to,id,q)?,
        AssetClass::Property=>crate::estate::relocate(e,p,q,id,&a.kind)?,
        AssetClass::Hive=>{if q.apiary.hives.len()>=crate::ranch::capacity(e,q,&Symbol::new(e,"beeColony")){return Err(WorldError::Unavailable);}p.apiary.hives.remove(id);q.apiary.hives.set(id,0);}
        AssetClass::Colony=>{if q.apiary.colonies.len()>=crate::ranch::capacity(e,q,&Symbol::new(e,"beeColony")){return Err(WorldError::Unavailable);}let c=p.apiary.colonies.get(id).ok_or(WorldError::Unavailable)?;p.apiary.colonies.remove(id);q.apiary.colonies.set(id,c);}
        AssetClass::Vehicle=>{crate::market::client(e).move_vehicle(from,to,&true);}
        _=>return Err(WorldError::Unavailable),
    }
    Base::update(e,Some(from),Some(to),id);emit_transfer(e,from,to,id);Ok(())
}
/// Owner-authorized transfer of idle assets; a listed asset cannot bypass its listing settlement.
pub fn transfer(e:&Env,from:&Address,to:&Address,id:u32)->Result<(),WorldError>{
    from.require_auth();
    if listed(e,id){return Err(WorldError::Unavailable);}
    if info(e,id).is_some_and(|a|a.class==AssetClass::Cosmetic){return crate::social::transfer(e,from,to,id);}
    let mut p=participant(e,from)?;let mut q=participant(e,to)?;
    relocate(e,from,to,id,&mut p,&mut q)?;
    player::save(e,from,&p);player::save(e,to,&q);Ok(())
}
pub fn list(e:&Env,owner:&Address,id:u32,price:u32,ttl:u64)->Result<u32,WorldError>{
    owner.require_auth();
    if price==0||price>100000||!(60..=604800).contains(&ttl)||listed(e,id)||Base::owner_of(e,id)!=*owner{return Err(WorldError::Unavailable);}
    let p=participant(e,owner)?;let a=info(e,id).ok_or(WorldError::Unavailable)?;idle_asset(e,&p,id,&a)?;
    let nonce=listing(e,id).map(|l|l.nonce).unwrap_or(0).checked_add(1).ok_or(WorldError::Arithmetic)?;
    let deadline=e.ledger().timestamp().checked_add(ttl).ok_or(WorldError::Arithmetic)?;
    put_listing(e,id,&Listing{seller:owner.clone(),price,grow_price:0,nonce,deadline});
    cart_lock(e,owner,a.class,true);
    Ok(nonce)
}
fn cart_lock(e:&Env,owner:&Address,class:AssetClass,on:bool){
    if class==AssetClass::Vehicle{crate::market::client(e).lock_vehicle(owner,&on);}
}
fn cart_listed(e:&Env,id:u32,owner:&Address,on:bool){
    if info(e,id).is_some_and(|a|a.class==AssetClass::Vehicle){cart_lock(e,owner,AssetClass::Vehicle,on);}
}
pub fn close(e:&Env,owner:&Address,id:u32,nonce:u32,expire:bool)->Result<(),WorldError>{
    let mut l=listing(e,id).ok_or(WorldError::Unavailable)?;
    if (l.price==0&&l.grow_price==0)||l.nonce!=nonce{return Err(WorldError::Unavailable);}
    if expire{if e.ledger().timestamp()<l.deadline{return Err(WorldError::NotReady);}}
    else{owner.require_auth();if l.seller!=*owner||e.ledger().timestamp()>=l.deadline{return Err(WorldError::Unavailable);}}
    l.price=0;l.grow_price=0;put_listing(e,id,&l);
    cart_listed(e,id,&l.seller,false);
    Ok(())
}
/// Matches the live Coin quote and nonce; moves ownership and both balances atomically.
pub fn buy(e:&Env,buyer:&Address,id:u32,nonce:u32,price:u32)->Result<(),WorldError>{
    buyer.require_auth();
    let mut l=listing(e,id).ok_or(WorldError::Unavailable)?;
    if l.price==0||l.price!=price||l.nonce!=nonce||l.seller==*buyer||e.ledger().timestamp()>=l.deadline{return Err(WorldError::Unavailable);}
    let mut p=participant(e,&l.seller)?;let mut q=participant(e,buyer)?;
    q.coin=q.coin.checked_sub(price).ok_or(WorldError::InsufficientCoin)?;
    player::credit_coin(&mut p,price)?;
    relocate(e,&l.seller,buyer,id,&mut p,&mut q)?;
    player::save(e,&l.seller,&p);player::save(e,buyer,&q);l.price=0;l.grow_price=0;put_listing(e,id,&l);
    cart_listed(e,id,buyer,false);
    Ok(())
}

pub fn list_grow(e:&Env,owner:&Address,id:u32,amount:i128,ttl:u64)->Result<u32,WorldError>{
    owner.require_auth();
    if crate::staking::treasury(e).is_none()||!(1..=100_000_000_000_000i128).contains(&amount)||!(60..=604800).contains(&ttl)||listed(e,id)||Base::owner_of(e,id)!=*owner{return Err(WorldError::Unavailable);}
    let p=participant(e,owner)?;let a=info(e,id).ok_or(WorldError::Unavailable)?;idle_asset(e,&p,id,&a)?;
    let nonce=listing(e,id).map(|l|l.nonce).unwrap_or(0).checked_add(1).ok_or(WorldError::Arithmetic)?;
    let deadline=e.ledger().timestamp().checked_add(ttl).ok_or(WorldError::Arithmetic)?;
    put_listing(e,id,&Listing{seller:owner.clone(),price:0,grow_price:amount,nonce,deadline});
    cart_lock(e,owner,a.class,true);
    Ok(nonce)
}
/// Matches the live GROW quote and nonce. A failed token payment must roll back the NFT relocation.
pub fn buy_grow(e:&Env,buyer:&Address,id:u32,nonce:u32,amount:i128)->Result<(),WorldError>{
    buyer.require_auth();let mut l=listing(e,id).ok_or(WorldError::Unavailable)?;
    if l.grow_price<=0||l.grow_price!=amount||l.price!=0||l.nonce!=nonce||l.seller==*buyer||e.ledger().timestamp()>=l.deadline{return Err(WorldError::Unavailable);}
    let mut p=participant(e,&l.seller)?;let mut q=participant(e,buyer)?;
    relocate(e,&l.seller,buyer,id,&mut p,&mut q)?;
    crate::checkout::pay(e,buyer,&l.seller,amount)?;
    player::save(e,&l.seller,&p);player::save(e,buyer,&q);l.price=0;l.grow_price=0;put_listing(e,id,&l);
    cart_listed(e,id,buyer,false);
    Ok(())
}

pub(crate) fn finish_cart(e:&Env,owner:&Address,opcode:u32,prior:Option<crate::market::Vehicle>)->Result<Option<u32>,WorldError>{
    if opcode==2319{
        let id=mint(e,owner,AssetClass::Vehicle,Symbol::new(e,"vehicle"))?;
        crate::market::client(e).assign_vehicle(owner,&id);
        return Ok(Some(id));
    }
    if opcode==2316{
        if let Some(v)=prior{
            if crate::market::client(e).vehicle(owner).is_none(){burn(e,owner,v.id)?;}
        }
    }
    Ok(None)
}

pub(crate) fn burn(e:&Env,owner:&Address,id:u32)->Result<(),WorldError>{
    if Base::owner_of(e,id)!=*owner{return Err(WorldError::Unavailable);}
    Base::update(e,Some(owner),None,id);Ok(())
}

pub fn grade(e:&Env,id:u32)->u32{info(e,id).map(|a|a.grade).unwrap_or(0)}
pub(crate) fn starter_grade(e:&Env,id:u32){if let Some(mut a)=info(e,id){a.grade=0;let k=AssetKey::AssetInfo(id);e.storage().persistent().set(&k,&a);touch(e,&k);}}
pub(crate) fn reduce(e:&Env,id:Option<u32>,seconds:u64)->u64{if seconds<=10{seconds}else{seconds.saturating_sub(u64::from(id.map(|n|grade(e,n)).unwrap_or(0))).max(10)}}
