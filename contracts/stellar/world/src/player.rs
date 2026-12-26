use crate::{assets::{self, AssetClass}, starter, Role, Starter};
use crate::production::{CropState, Job, Animal};
use soroban_sdk::{contracterror, contractevent, contracttype, Address, Env, Map, String, Symbol};

pub(crate) const MAX_BALANCE: u32 = 1_000_000_000;
const TTL: u32 = 518_400;

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub enum Gender { Male, Female }

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub enum RoleState { Unselected, Selected(Role) }

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub enum StarterState { Unclaimed, Claimed(Starter) }

// Durable chain-local state; NFT references are minted atomically with the
// character and starter. Productive state stays attached to the owner while
// ownership changes only through validated NFT relocation. Logical property IDs
// are independent of NFT IDs.
#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Player {
    pub id: u32,
    pub username: String,
    pub gender: Gender,
    pub role: RoleState,
    pub starter: StarterState,
    pub property_id: u32,
    pub character_nft: u32,
    pub property_nft: u32,
    pub tool_nfts: Map<Symbol,u32>,
    pub animal_nfts: Map<u32,u32>,
    pub coin: u32,
    pub warehouse: u32,
    pub facility_slots: u32,
    pub expansions: Map<u32,u32>,
    pub cafe: crate::cafe::Cafe,
    pub workshop: crate::equipment::Workshop,
    pub breeding: Map<Symbol,crate::ranch::BreedingJob>,
    pub ranch_tiers: Map<Symbol,crate::ranch::RanchTier>,
    pub apiary: crate::apiary::Apiary,
    pub locked_coin: u32,
    pub order_reserved: u32,
    pub barter_locked: u32,
    pub open_orders: u32,
    pub accepted_orders: u32,
    pub open_barters: u32,
    pub inventory: Map<Symbol, u32>,
    pub tool_charges: Map<Symbol, u32>,
    pub energy: u32,
    pub satiety: u32,
    pub hydration: u32,
    pub happiness: u32,
    pub water: u32,
    pub activity: crate::daily::Activity,
    pub rank_activity: crate::ranking::RankActivity,
    pub npc_day: u64,
    pub npc_bought: u32,
    pub npc_sold: u32,
    pub npc_earned: u32,
    pub fertilizer_bought: u32,
    pub crop: CropState,
    pub fences: Map<u32,u32>,
    pub land_nfts: Map<u32,u32>,
    pub extra_crops: Map<u32,CropState>,
    pub extra_soil: Map<u32,u32>,
    pub processing: Map<Symbol,crate::processing::ProcessJob>,
    pub soil: u32,
    pub jobs: Map<u32, Job>,
    pub animals: Map<u32, Animal>,
    pub next_rest: u64,
    pub next_drink: u64,
    pub next_meal: u64,
}

#[contracttype]
#[derive(Clone)]
enum Key {
    Player(Address),
    Name(String),
    Count,
    PropertyCount,
    Issued,
    Spent,
    RenamedAt(Address),
}

#[contracterror]
#[derive(Clone, Copy, Debug, Eq, PartialEq, PartialOrd, Ord)]
#[repr(u32)]
pub enum WorldError {
    InvalidUsername = 1,
    CharacterExists = 2,
    UsernameTaken = 3,
    MissingCharacter = 4,
    ProfessionAlreadySelected = 5,
    Arithmetic = 6,
    WrongRole = 7,
    InvalidQuantity = 8,
    InsufficientCoin = 9,
    DailyLimit = 10,
    InvalidItem = 11,
    Unavailable = 12,
    NotReady = 13,
    InsufficientStock = 14,
    WarehouseFull = 15,
    Cooldown = 16,
    QuoteChanged = 17,
    InvalidCommand = 18,
}

#[contractevent]
pub struct CharacterCreated { #[topic] pub owner: Address, pub id: u32 }
#[contractevent]
pub struct ProfessionStarted { #[topic] pub owner: Address, pub role: Role, pub property_id: u32 }
#[contractevent]
pub struct SeedPurchased { #[topic] pub owner: Address, pub quantity: u32, pub coin_spent: u32 }

fn touch(e: &Env, key: &Key) {
    let max = e.storage().max_ttl();
    let extend = TTL.min(max);
    if extend > 1 {
        e.storage().persistent().extend_ttl(key, extend / 2, extend);
    }
}

fn get<T: soroban_sdk::TryFromVal<Env, soroban_sdk::Val>>(e: &Env, key: &Key) -> Option<T> {
    let value = e.storage().persistent().get(key);
    if value.is_some() { touch(e, key); }
    value
}

fn set<T: soroban_sdk::IntoVal<Env, soroban_sdk::Val>>(e: &Env, key: &Key, value: &T) {
    e.storage().persistent().set(key, value);
    touch(e, key);
}

fn canonical_name(e: &Env, value: &String) -> Result<String, WorldError> {
    let n = value.len() as usize;
    if !(3..=20).contains(&n) { return Err(WorldError::InvalidUsername); }
    let mut bytes = [0u8; 20];
    value.copy_into_slice(&mut bytes[..n]);
    for b in &mut bytes[..n] {
        if !(b.is_ascii_alphanumeric() || *b == b'_') { return Err(WorldError::InvalidUsername); }
        *b = b.to_ascii_lowercase();
    }
    let raw = &bytes[..n];
    for reserved in [b"admin".as_slice(), b"administrator", b"growhaven", b"moderator", b"support", b"system", b"official"] {
        if raw == reserved { return Err(WorldError::InvalidUsername); }
    }
    Ok(String::from_bytes(e, raw))
}

pub fn available(e: &Env, username: &String) -> bool {
    canonical_name(e, username).is_ok_and(|name| get::<Address>(e, &Key::Name(name)).is_none())
}
pub fn rename(e:&Env,owner:&Address,username:String)->Result<(),WorldError>{
    owner.require_auth();
    let mut p=read(e,owner).ok_or(WorldError::MissingCharacter)?;
    let next=canonical_name(e,&username)?;
    if !available(e,&username)||canonical_name(e,&p.username)?==next{return Err(WorldError::UsernameTaken);}
    let key=Key::RenamedAt(owner.clone());
    let renamed=e.storage().persistent().get::<_,u64>(&key).unwrap_or(0);
    if renamed!=0&&e.ledger().timestamp()<renamed+30*86400{return Err(WorldError::Cooldown);}
    e.storage().persistent().remove(&Key::Name(canonical_name(e,&p.username)?));
    set(e,&Key::Name(next),owner);
    p.username=username;write_player(e,owner,&p);
    e.storage().persistent().set(&key,&e.ledger().timestamp());
    Ok(())
}

// Centralize the large Player XDR decoder; avoid repeated LLVM inlining into handlers.
#[inline(never)]
pub fn read(e: &Env, owner: &Address) -> Option<Player> {
    let p: Option<Player> = get(e, &Key::Player(owner.clone()));
    if let Some(ref player) = p {
        // Keep identity index live together with a read of the player.
        if let Ok(name) = canonical_name(e, &player.username) { touch(e, &Key::Name(name)); }
    }
    p
}

pub fn issued(e: &Env) -> u64 { get(e, &Key::Issued).unwrap_or(0) }
pub fn spent(e: &Env) -> u64 { get(e, &Key::Spent).unwrap_or(0) }

pub fn create(e: &Env, owner: &Address, username: String, gender: Gender) -> Result<Player, WorldError> {
    create_referred(e,owner,username,gender,0)
}
pub fn create_referred(e: &Env, owner: &Address, username: String, gender: Gender, parent:u32) -> Result<Player, WorldError> {
    owner.require_auth();
    if read(e, owner).is_some() { return Err(WorldError::CharacterExists); }
    let name = canonical_name(e, &username)?;
    if get::<Address>(e, &Key::Name(name.clone())).is_some() { return Err(WorldError::UsernameTaken); }
    let id = get::<u32>(e, &Key::Count).unwrap_or(0).checked_add(1).filter(|n| *n <= MAX_BALANCE).ok_or(WorldError::Arithmetic)?;
    crate::social::register(e,owner,id,parent)?;
    let character_nft = assets::mint(e, owner, AssetClass::Character, Symbol::new(e,"character"))?;
    let p = Player {
        id, username, gender, role: RoleState::Unselected, starter: StarterState::Unclaimed, property_id: 0, coin: 0,
        warehouse: 48, facility_slots: 0, expansions: Map::new(e), cafe: crate::cafe::Cafe::new(e), workshop: crate::equipment::Workshop::new(e), breeding: Map::new(e), ranch_tiers: Map::new(e), apiary: crate::apiary::Apiary::new(e),
        character_nft, property_nft: 0, tool_nfts: Map::new(e), animal_nfts: Map::new(e),
        locked_coin: 0, order_reserved: 0, barter_locked: 0, open_orders: 0, accepted_orders: 0, open_barters: 0,
        inventory: Map::new(e), tool_charges: Map::new(e),
        energy: 100, satiety: 100, hydration: 100, happiness: 100, water: 0,
        activity: crate::daily::Activity::new(), rank_activity: crate::ranking::RankActivity::new(e), npc_day: 0, npc_bought: 0, npc_sold: 0, npc_earned: 0, fertilizer_bought: 0,
        crop: CropState::Empty, fences: Map::new(e), land_nfts: Map::new(e), extra_crops: Map::new(e), extra_soil: Map::new(e), processing: Map::new(e), soil: 70, jobs: Map::new(e), animals: Map::new(e),
        next_rest: 0, next_drink: 0, next_meal: 0,
    };
    set(e, &Key::Count, &id);
    set(e, &Key::Name(name), owner);
    write_player(e,owner,&p);
    CharacterCreated { owner: owner.clone(), id }.publish(e);
    Ok(p)
}

fn add_stock(e: &Env, p: &mut Player, item: &str, n: u32) -> Result<(), WorldError> {
    credit(p, Symbol::new(e, item), n)
}
pub(crate) fn credit(p: &mut Player, item: Symbol, n: u32) -> Result<(), WorldError> {
    check_capacity(p,n)?;
    let next = p.inventory.get(item.clone()).unwrap_or(0).checked_add(n)
        .filter(|v| *v <= MAX_BALANCE).ok_or(WorldError::Arithmetic)?;
    p.inventory.set(item, next);
    Ok(())
}

// V016 StartProfession: create base farm and grant its permanent role plus
// one starter package in the same transaction. No separate claim or reset.
pub fn start(e: &Env, owner: &Address, role: Role) -> Result<Player, WorldError> {
    owner.require_auth();
    let mut p = read(e, owner).ok_or(WorldError::MissingCharacter)?;
    if p.role != RoleState::Unselected || p.starter != StarterState::Unclaimed || p.property_id != 0 { return Err(WorldError::ProfessionAlreadySelected); }
    let property = get::<u32>(e, &Key::PropertyCount).unwrap_or(0).checked_add(1)
        .filter(|n| *n <= MAX_BALANCE).ok_or(WorldError::Arithmetic)?;
    let next_issued = issued(e).checked_add(20).ok_or(WorldError::Arithmetic)?;
    let terms = starter(e, role.clone());
    p.role = RoleState::Selected(role.clone());
    p.facility_slots=terms.slots;
    p.property_id = property;
    p.coin = 20;
    p.water = 6;
    add_stock(e, &mut p, "seed", 6)?;
    add_stock(e, &mut p, "cornSeed", 2)?;
    for good in terms.supplies.iter() { credit(&mut p, good.item, good.quantity)?; }
    p.property_nft=assets::mint(e,owner,AssetClass::Property,terms.property.clone())?;
    for tool in terms.tools.iter() {
        let id=assets::mint(e,owner,AssetClass::Tool,tool.clone())?;
        p.tool_nfts.set(tool.clone(),id);
        p.tool_charges.set(tool,10);
        crate::equipment::set_equipped_id(e,id,true)?;
    }
    if role == Role::Rancher {
        for (slot,kind) in [(0u32,"hen"),(1u32,"cow")] {
            let token=assets::mint(e,owner,AssetClass::Animal,Symbol::new(e,kind))?;
            assets::starter_grade(e,token);
            p.animal_nfts.set(slot,token);
            p.animals.set(slot,Animal::new(e,kind));
        }
    }
    p.starter = StarterState::Claimed(terms);
    set(e, &Key::PropertyCount, &property);
    set(e, &Key::Issued, &next_issued);
    write_player(e,owner,&p);
    crate::ranking::sync(e,owner,&p);
    ProfessionStarted { owner: owner.clone(), role, property_id: property }.publish(e);
    Ok(p)
}

// Only validated domain operations may mutate issuance and spending.
pub(crate) fn record_issue(e: &Env, n: u32) -> Result<(), WorldError> {
    let total = issued(e).checked_add(u64::from(n)).ok_or(WorldError::Arithmetic)?;
    set(e, &Key::Issued, &total); Ok(())
}
pub(crate) fn record_spend(e: &Env, n: u32) -> Result<(), WorldError> {
    crate::daily::checkpoint(e)?;
    let total = spent(e).checked_add(u64::from(n)).ok_or(WorldError::Arithmetic)?;
    if total > issued(e) { return Err(WorldError::Arithmetic); }
    set(e, &Key::Spent, &total); Ok(())
}

// No external player mutation entrypoint: only validated domain operations call this.
#[inline(never)]
fn write_player(e:&Env,owner:&Address,p:&Player){set(e,&Key::Player(owner.clone()),p);}
// Ranking synchronization remains atomic with the authorized Player write.
#[inline(never)]
pub(crate) fn save(e: &Env, owner: &Address, p: &Player) { crate::ranking::sync(e,owner,p);write_player(e,owner,p); }
// Actor signature alone is insufficient: verify immutable role and title ownership.
#[inline(never)]
pub(crate) fn active(e: &Env, owner: &Address, role: Option<Role>) -> Result<Player, WorldError> {
    owner.require_auth();
    let p = read(e, owner).ok_or(WorldError::MissingCharacter)?;
    if p.property_id == 0 || p.starter == StarterState::Unclaimed || p.role == RoleState::Unselected || role.is_some_and(|r| p.role != RoleState::Selected(r)) { return Err(WorldError::WrongRole); }
    assets::require_owner(e,p.character_nft,owner,AssetClass::Character)?;
    assets::require_owner(e,p.property_nft,owner,AssetClass::Property)?;
    Ok(p)
}
pub(crate) fn consume(p: &mut Player, item: Symbol, n: u32) -> Result<(), WorldError> {
    let left = p.inventory.get(item.clone()).unwrap_or(0).checked_sub(n).ok_or(WorldError::InsufficientStock)?;
    if left == 0 { p.inventory.remove(item); } else { p.inventory.set(item, left); }
    Ok(())
}

/// Counts spendable goods plus order and barter reservations so refunds and deliveries retain their reserved space.
pub(crate) fn check_capacity(p:&Player,n:u32)->Result<(),WorldError>{
    let used=p.inventory.iter().try_fold(0u32,|acc,(_,qty)|acc.checked_add(qty)).ok_or(WorldError::Arithmetic)?;
    let total=used.checked_add(p.order_reserved).and_then(|v|v.checked_add(p.barter_locked)).and_then(|v|v.checked_add(n)).ok_or(WorldError::Arithmetic)?;
    if total>p.warehouse{return Err(WorldError::WarehouseFull);}Ok(())
}
/// Includes locked Coin in the balance cap, preserving room for an escrow refund.
pub(crate) fn credit_coin(p:&mut Player,n:u32)->Result<(),WorldError>{
    let next=p.coin.checked_add(n).ok_or(WorldError::Arithmetic)?;
    if next.checked_add(p.locked_coin).filter(|v|*v<=MAX_BALANCE).is_none(){return Err(WorldError::Arithmetic);}
    p.coin=next;Ok(())
}

pub fn farm_count(e:&Env)->u32{get(e,&Key::PropertyCount).unwrap_or(0)}

pub fn commerce_stock(e:&Env,owner:&Address,item:Symbol,n:u32,take:bool)->Result<(),WorldError>{
    crate::market::address(e).require_auth();
    let mut p=read(e,owner).ok_or(WorldError::MissingCharacter)?;
    if take{consume(&mut p,item,n)?;}else{credit(&mut p,item,n)?;}
    save(e,owner,&p);Ok(())
}
pub fn commit(e:&Env,owner:&Address,next:&Player)->Result<(),WorldError>{
    let prev=read(e,owner).ok_or(WorldError::MissingCharacter)?;
    if prev.id!=next.id||prev.character_nft!=next.character_nft||prev.property_nft!=next.property_nft||prev.property_id!=next.property_id||prev.role!=next.role||prev.username!=next.username{return Err(WorldError::Unavailable);}
    save(e,owner,next);Ok(())
}
pub fn commerce_save(e:&Env,owner:&Address,next:&Player)->Result<(),WorldError>{
    crate::market::address(e).require_auth();
    commit(e,owner,next)
}
pub fn commerce_pay(e:&Env,buyer:&Address,to:&Address,amount:i128)->Result<(),WorldError>{
    crate::market::address(e).require_auth();
    crate::checkout::pay(e,buyer,to,amount)
}
pub fn commerce_hold(e:&Env,buyer:&Address,amount:i128)->Result<(),WorldError>{
    crate::market::address(e).require_auth();
    crate::staking::client(e).hold(buyer,&amount);Ok(())
}
pub fn commerce_payout(e:&Env,to:&Address,amount:i128)->Result<(),WorldError>{
    crate::market::address(e).require_auth();
    crate::staking::client(e).payout(to,&amount);Ok(())
}
