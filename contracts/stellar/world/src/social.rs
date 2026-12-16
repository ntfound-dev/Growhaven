//! Gno wardrobe and immutable referral registration. No public cosmetic
//! mint, token checkout or referral qualification before settlement/review.
use crate::{assets::{self,AssetClass},player,WorldError};
use soroban_sdk::{contracttype,Address,Env,Map,Symbol,Vec,TryFromVal,IntoVal,Val};
use stellar_tokens::non_fungible::{Base,emit_transfer};
#[contracttype]
#[derive(Clone,Debug,Eq,PartialEq)]
pub struct Wardrobe{pub items:Map<u32,Symbol>,pub equipped:Map<u32,u32>,pub pack_mask:u32}
#[contracttype]
#[derive(Clone,Debug,Eq,PartialEq)]
pub struct CosmeticPack{pub price:i128,pub items:Vec<Symbol>}
#[contracttype]
#[derive(Clone,Debug,Eq,PartialEq)]
pub struct Referral{pub id:u32,pub parent:u32,pub registered_at:u64,pub invited:u32,pub qualified_at:u64}
#[contracttype]
#[derive(Clone,Debug,Eq,PartialEq)]
pub struct ReferralPage{pub total:u32,pub next:u32,pub children:Vec<Referral>}
#[contracttype]
#[derive(Clone)]
enum Key{SocialWardrobe(Address),SocialReferral(Address),SocialOwner(u32),SocialChild(u32,u32),SocialPeers(Address),SocialReviewer,SocialReview(Address),SocialRewards(Address)}
fn touch(e:&Env,k:&Key){let ttl=518400u32.min(e.storage().max_ttl());if ttl>1{e.storage().persistent().extend_ttl(k,ttl/2,ttl);}}
fn get<T:TryFromVal<Env,Val>>(e:&Env,k:&Key)->Option<T>{let v=e.storage().persistent().get(k);if v.is_some(){touch(e,k);}v}
fn set<T:IntoVal<Env,Val>>(e:&Env,k:&Key,v:&T){e.storage().persistent().set(k,v);touch(e,k);}
pub fn referral(e:&Env,o:&Address)->Option<Referral>{get(e,&Key::SocialReferral(o.clone()))}
pub(crate) fn register(e:&Env,o:&Address,id:u32,parent:u32)->Result<(),WorldError>{
    if id==0||parent>=id||referral(e,o).is_some(){return Err(WorldError::Unavailable);}
    if parent!=0{
        let a:Address=get(e,&Key::SocialOwner(parent)).ok_or(WorldError::InvalidItem)?;
        if a==*o{return Err(WorldError::Unavailable);}
        let mut r=referral(e,&a).ok_or(WorldError::Unavailable)?;
        r.invited=r.invited.checked_add(1).filter(|n|*n<=player::MAX_BALANCE).ok_or(WorldError::Arithmetic)?;
        set(e,&Key::SocialChild(parent,r.invited),&id);set(e,&Key::SocialReferral(a),&r);
    }
    set(e,&Key::SocialOwner(id),o);set(e,&Key::SocialReferral(o.clone()),&Referral{id,parent,registered_at:e.ledger().timestamp(),invited:0,qualified_at:0});Ok(())
}
pub fn history(e:&Env,o:&Address,cursor:u32,limit:u32)->Result<ReferralPage,WorldError>{
    let r=referral(e,o).ok_or(WorldError::MissingCharacter)?;
    if !(1..=25).contains(&limit)||cursor>r.invited{return Err(WorldError::InvalidQuantity);}
    let end=cursor.saturating_add(limit).min(r.invited);let mut children=Vec::new(e);
    for i in cursor+1..=end{
        let id:u32=get(e,&Key::SocialChild(r.id,i)).ok_or(WorldError::Unavailable)?;
        let a:Address=get(e,&Key::SocialOwner(id)).ok_or(WorldError::Unavailable)?;
        children.push_back(referral(e,&a).ok_or(WorldError::Unavailable)?);
    }
    Ok(ReferralPage{total:r.invited,next:if end==r.invited{0}else{end},children})
}
fn sym(e:&Env,s:&str)->Symbol{Symbol::new(e,s)}
pub fn slot(e:&Env,k:&Symbol)->Option<u32>{
    for (i,kinds) in [
        &["founderHair"][..],&["strawHat","adventurerHat","founderHat"][..],
        &["villageShirt","adventurerJacket","founderJacket"][..],&["villageBottom","adventurerTrousers","founderBottom"][..],
        &["adventurerBoots","founderBoots"][..],&["adventurerBackpack","adventurerGlasses","founderBackpack","founderGlasses","founderBadge","founderCape"][..]
    ].iter().enumerate(){if kinds.iter().any(|n|*k==sym(e,n)){return Some(i as u32);}}None
}
fn terms(e:&Env,k:&Symbol)->Option<(u32,i128,&'static[&'static str])>{
    if *k==sym(e,"villageStyle"){Some((1,5_000_000,&["villageShirt","villageBottom","strawHat"]))}
    else if *k==sym(e,"adventurer"){Some((2,15_000_000,&["adventurerJacket","adventurerTrousers","adventurerBoots","adventurerHat","adventurerBackpack","adventurerGlasses"]))}
    else if *k==sym(e,"founder"){Some((4,30_000_000,&["founderJacket","founderBottom","founderBoots","founderHat","founderBackpack","founderGlasses","founderHair","founderBadge","founderCape"]))}
    else{None}
}
pub fn pack(e:&Env,k:&Symbol)->Option<CosmeticPack>{
    let (_,price,names)=terms(e,k)?;let mut items=Vec::new(e);for n in names{items.push_back(sym(e,n));}Some(CosmeticPack{price,items})
}
pub fn wardrobe(e:&Env,o:&Address)->Wardrobe{get(e,&Key::SocialWardrobe(o.clone())).unwrap_or(Wardrobe{items:Map::new(e),equipped:Map::new(e),pack_mask:0})}
fn save(e:&Env,o:&Address,w:&Wardrobe){set(e,&Key::SocialWardrobe(o.clone()),w);}
fn character(e:&Env,o:&Address)->Result<(),WorldError>{
    let p=player::read(e,o).ok_or(WorldError::MissingCharacter)?;
    assets::require_owner(e,p.character_nft,o,AssetClass::Character)
}
// Private delivery only; future GROW settlement must authorize and charge
// the buyer atomically. No callable contract entry point to this helper.
#[allow(dead_code)]
pub(crate) fn mint_pack(e:&Env,o:&Address,k:&Symbol)->Result<(),WorldError>{
    character(e,o)?;let (bit,_,names)=terms(e,k).ok_or(WorldError::InvalidItem)?;
    let mut w=wardrobe(e,o);if w.pack_mask&bit!=0||w.items.len()+names.len() as u32>64{return Err(WorldError::Unavailable);}
    for n in names{let kind=sym(e,n);let id=assets::mint(e,o,AssetClass::Cosmetic,kind.clone())?;w.items.set(id,kind);}
    w.pack_mask|=bit;save(e,o,&w);Ok(())
}
pub fn equip(e:&Env,o:&Address,id:u32)->Result<(),WorldError>{
    o.require_auth();character(e,o)?;if assets::listed(e,id){return Err(WorldError::Unavailable);}assets::require_owner(e,id,o,AssetClass::Cosmetic)?;
    let mut w=wardrobe(e,o);let kind=w.items.get(id).ok_or(WorldError::Unavailable)?;
    let s=slot(e,&kind).ok_or(WorldError::InvalidItem)?;
    w.equipped.set(s,id);save(e,o,&w);Ok(())
}
pub fn unequip(e:&Env,o:&Address,s:u32)->Result<(),WorldError>{
    o.require_auth();character(e,o)?;let mut w=wardrobe(e,o);
    if s>=6||!w.equipped.contains_key(s){return Err(WorldError::Unavailable);}
    w.equipped.remove(s);save(e,o,&w);Ok(())
}
pub fn reset(e:&Env,o:&Address)->Result<(),WorldError>{
    o.require_auth();character(e,o)?;let mut w=wardrobe(e,o);w.equipped=Map::new(e);save(e,o,&w);Ok(())
}
// Called from the SEP-50 transfer path after sender authorization.
pub(crate) fn transfer(e:&Env,from:&Address,to:&Address,id:u32)->Result<(),WorldError>{
    if from==to{return Err(WorldError::Unavailable);}
    character(e,from)?;character(e,to)?;assets::require_owner(e,id,from,AssetClass::Cosmetic)?;
    let a=assets::info(e,id).ok_or(WorldError::Unavailable)?;
    let mut w=wardrobe(e,from);let mut q=wardrobe(e,to);
    let kind=w.items.get(id).ok_or(WorldError::Unavailable)?;
    let s=slot(e,&kind).ok_or(WorldError::InvalidItem)?;
    if !a.transferable||w.equipped.get(s)==Some(id)||q.items.len()>=64||q.items.contains_key(id){return Err(WorldError::Unavailable);}
    Base::update(e,Some(from),Some(to),id);emit_transfer(e,from,to,id);
    w.items.remove(id);q.items.set(id,kind);save(e,from,&w);save(e,to,&q);Ok(())
}

#[contracttype]
#[derive(Clone,Debug,Eq,PartialEq)]
pub struct ReferralEvidence{pub registered:bool,pub starter:bool,pub production:u32,pub peers:Vec<u32>,pub ready_for_review:bool}
pub fn evidence(e:&Env,o:&Address)->Option<ReferralEvidence>{
    let r=referral(e,o)?;let p=player::read(e,o)?;
    let peers=get::<Vec<u32>>(e,&Key::SocialPeers(o.clone())).unwrap_or(Vec::new(e));
    let started=p.property_id!=0;
    Some(ReferralEvidence{registered:r.parent!=0,starter:started,production:p.activity.total,ready_for_review:r.parent!=0&&started&&p.activity.total>0&&peers.len()==2,peers})
}
pub(crate) fn record_order(e:&Env,buyer:&Address,seller:&Address,b:&crate::Player,s:&crate::Player,item:&Symbol){
    if b.id==s.id||b.role==s.role||s.activity.total==0{return;}
    let Some(sr)=referral(e,seller)else{return;};let Some(br)=referral(e,buyer)else{return;};
    if sr.parent==0||sr.parent==br.id||br.parent==sr.id||sr.parent==br.parent{return;}
    let role=match &s.role{
        crate::RoleState::Selected(crate::Role::Farmer)=>["wheat","corn","vegetables","tomato","cabbage","carrot","lettuce","bellPepper","pumpkin","herbal","coffee","grass","flower","fiber"].iter().any(|n|*item==sym(e,n)),
        crate::RoleState::Selected(crate::Role::Rancher)=>["eggs","milk","honey","beeswax","fertilizer","hay","poultryFeed","cattleFeed","henManure","cowManure"].iter().any(|n|*item==sym(e,n)),
        crate::RoleState::Selected(r)=>crate::production::recipe(e,item).is_some_and(|x|&x.role==r),
        _=>false
    };if !role{return;}
    let k=Key::SocialPeers(seller.clone());let mut peers=get::<Vec<u32>>(e,&k).unwrap_or(Vec::new(e));
    if peers.len()<2&&!peers.iter().any(|id|id==br.id){peers.push_back(br.id);set(e,&k,&peers);}
}

pub(crate) fn idle(e:&Env,id:u32)->Result<(),WorldError>{
    let o=Base::owner_of(e,id);let w=wardrobe(e,&o);let kind=w.items.get(id).ok_or(WorldError::Unavailable)?;
    let s=slot(e,&kind).ok_or(WorldError::InvalidItem)?;
    if w.equipped.get(s)==Some(id){return Err(WorldError::Unavailable);}Ok(())
}

#[contracttype]
#[derive(Clone,Debug,Eq,PartialEq)]
pub enum ReviewConfig{Disabled,Reviewer(Address)}
#[contracttype]
#[derive(Clone,Debug,Eq,PartialEq)]
pub enum ReviewDecision{Pending,Approved,Invalid}
#[contracttype]
#[derive(Clone,Debug,Eq,PartialEq)]
pub struct ReferralReview{pub sequence:u32,pub decision:ReviewDecision,pub expires:u64}
#[contracttype]
#[derive(Clone,Debug,Eq,PartialEq)]
pub struct ReferralRewards{pub valid:u32,pub points:u32,pub week:u64,pub weekly:u32,pub banner:u32,pub crest:u32}
pub fn initialize_review(e:&Env,c:ReviewConfig){
    if let ReviewConfig::Reviewer(a)=c{
        if a==e.current_contract_address(){soroban_sdk::panic_with_error!(e,WorldError::Unavailable);}
        a.require_auth();set(e,&Key::SocialReviewer,&a);
    }
}
pub fn reviewer(e:&Env)->Option<Address>{get(e,&Key::SocialReviewer)}
fn raw_review(e:&Env,o:&Address)->Option<ReferralReview>{get(e,&Key::SocialReview(o.clone()))}
pub fn review(e:&Env,o:&Address)->Option<ReferralReview>{
    let mut r=raw_review(e,o)?;
    if r.decision==ReviewDecision::Approved&&e.ledger().timestamp()>=r.expires{r.decision=ReviewDecision::Pending;}
    Some(r)
}
pub fn record_review(e:&Env,o:&Address,sequence:u32,decision:ReviewDecision,expires:u64)->Result<(),WorldError>{
    let a=reviewer(e).ok_or(WorldError::Unavailable)?;a.require_auth();
    let rec=referral(e,o).ok_or(WorldError::MissingCharacter)?;
    let now=e.ledger().timestamp();
    if a==*o||rec.parent==0||rec.qualified_at!=0||now==0{return Err(WorldError::Unavailable);}
    let prev=raw_review(e,o).map(|r|r.sequence).unwrap_or(0);
    if prev.checked_add(1)!=Some(sequence)||sequence>player::MAX_BALANCE{return Err(WorldError::QuoteChanged);}
    if decision==ReviewDecision::Approved{
        if expires<=now||expires-now>86400{return Err(WorldError::InvalidQuantity);}
    }else if expires!=0{return Err(WorldError::InvalidQuantity);}
    set(e,&Key::SocialReview(o.clone()),&ReferralReview{sequence,decision,expires});Ok(())
}
pub fn rewards(e:&Env,o:&Address)->ReferralRewards{
    let mut r=get::<ReferralRewards>(e,&Key::SocialRewards(o.clone())).unwrap_or(ReferralRewards{valid:0,points:0,week:0,weekly:0,banner:0,crest:0});
    let w=e.ledger().timestamp()/604800;if r.week!=w{r.week=w;r.weekly=0;}r
}
pub fn qualify(e:&Env,o:&Address)->Result<(),WorldError>{
    reviewer(e).ok_or(WorldError::Unavailable)?;
    player::active(e,o,None)?;
    let mut rec=referral(e,o).ok_or(WorldError::MissingCharacter)?;
    let now=e.ledger().timestamp();
    if now==0||rec.parent==0||rec.qualified_at!=0||!evidence(e,o).is_some_and(|v|v.ready_for_review)||!review(e,o).is_some_and(|r|r.decision==ReviewDecision::Approved){return Err(WorldError::Unavailable);}
    let parent:Address=get(e,&Key::SocialOwner(rec.parent)).ok_or(WorldError::Unavailable)?;
    if parent==*o{return Err(WorldError::Unavailable);}
    let p=player::read(e,&parent).ok_or(WorldError::MissingCharacter)?;
    if p.property_id==0{return Err(WorldError::Unavailable);}
    assets::require_owner(e,p.property_nft,&parent,AssetClass::Property)?;
    assets::require_owner(e,p.character_nft,&parent,AssetClass::Character)?;
    let mut r=rewards(e,&parent);
    r.valid=r.valid.checked_add(1).filter(|n|*n<=player::MAX_BALANCE).ok_or(WorldError::Arithmetic)?;
    r.points=r.points.checked_add(1).ok_or(WorldError::Arithmetic)?;
    r.weekly=r.weekly.checked_add(1).ok_or(WorldError::Arithmetic)?;
    rec.qualified_at=now;
    set(e,&Key::SocialReferral(o.clone()),&rec);set(e,&Key::SocialRewards(parent.clone()),&r);
    crate::ranking::referral_rank(e,&parent,p.id,r.week,r.weekly,r.valid);
    Ok(())
}
pub fn claim_cosmetic(e:&Env,o:&Address,k:Symbol)->Result<u32,WorldError>{
    reviewer(e).ok_or(WorldError::Unavailable)?;
    player::active(e,o,None)?;
    let mut r=rewards(e,o);let banner=k==sym(e,"referral_banner");
    if banner{if r.valid<10||r.banner!=0{return Err(WorldError::Unavailable);}}
    else if k==sym(e,"referral_crest"){if r.valid<25||r.crest!=0{return Err(WorldError::Unavailable);}}
    else{return Err(WorldError::InvalidItem);}
    // Non-transferable property achievement, not production capacity or wardrobe.
    let id=assets::mint(e,o,AssetClass::Property,k)?;
    if banner{r.banner=id;}else{r.crest=id;}set(e,&Key::SocialRewards(o.clone()),&r);Ok(id)
}
