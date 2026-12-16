use crate::{starter, Role, Starter};
use crate::production::{CropState, Job, Animal};
use soroban_sdk::{contracterror, contractevent, contracttype, Address, Env, Map, String, Symbol};

const MAX_BALANCE: u32 = 1_000_000_000;
const DAY: u64 = 86_400;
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

// Durable, chain-local player state. The property and tool titles in this
// batch are internal non-transferable records, not SEP-50 NFT assets.
#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Player {
    pub id: u32,
    pub username: String,
    pub gender: Gender,
    pub role: RoleState,
    pub starter: StarterState,
    pub property_id: u32,
    pub coin: u32,
    pub inventory: Map<Symbol, u32>,
    pub tool_charges: Map<Symbol, u32>,
    pub energy: u32,
    pub satiety: u32,
    pub hydration: u32,
    pub happiness: u32,
    pub water: u32,
    pub npc_day: u64,
    pub npc_bought: u32,
    pub crop: CropState,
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
    owner.require_auth();
    if read(e, owner).is_some() { return Err(WorldError::CharacterExists); }
    let name = canonical_name(e, &username)?;
    if get::<Address>(e, &Key::Name(name.clone())).is_some() { return Err(WorldError::UsernameTaken); }
    let id = get::<u32>(e, &Key::Count).unwrap_or(0).checked_add(1).filter(|n| *n <= MAX_BALANCE).ok_or(WorldError::Arithmetic)?;
    let p = Player {
        id, username, gender, role: RoleState::Unselected, starter: StarterState::Unclaimed, property_id: 0, coin: 0,
        inventory: Map::new(e), tool_charges: Map::new(e),
        energy: 100, satiety: 100, hydration: 100, happiness: 100, water: 0,
        npc_day: 0, npc_bought: 0,
        crop: CropState::Empty, soil: 70, jobs: Map::new(e), animals: Map::new(e),
        next_rest: 0, next_drink: 0, next_meal: 0,
    };
    set(e, &Key::Count, &id);
    set(e, &Key::Name(name), owner);
    set(e, &Key::Player(owner.clone()), &p);
    CharacterCreated { owner: owner.clone(), id }.publish(e);
    Ok(p)
}

fn add_stock(e: &Env, p: &mut Player, item: &str, n: u32) -> Result<(), WorldError> {
    credit(p, Symbol::new(e, item), n)
}
pub(crate) fn credit(p: &mut Player, item: Symbol, n: u32) -> Result<(), WorldError> {
    let used = p.inventory.iter().try_fold(0u32, |acc, (_, qty)| acc.checked_add(qty)).ok_or(WorldError::Arithmetic)?;
    if used.checked_add(n).ok_or(WorldError::Arithmetic)? > 48 { return Err(WorldError::WarehouseFull); }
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
    p.property_id = property;
    p.coin = 20;
    p.water = 6;
    add_stock(e, &mut p, "seed", 6)?;
    add_stock(e, &mut p, "cornSeed", 2)?;
    for good in terms.supplies.iter() { credit(&mut p, good.item, good.quantity)?; }
    for tool in terms.tools.iter() { p.tool_charges.set(tool, 10); }
    if role == Role::Rancher {
        p.animals.set(0, Animal::new(e, "hen"));
        p.animals.set(1, Animal::new(e, "cow"));
    }
    p.starter = StarterState::Claimed(terms);
    set(e, &Key::PropertyCount, &property);
    set(e, &Key::Issued, &next_issued);
    set(e, &Key::Player(owner.clone()), &p);
    ProfessionStarted { owner: owner.clone(), role, property_id: property }.publish(e);
    Ok(p)
}

// Canonical base wheat seed price (4 Coin) and shared 12-unit daily NPC buy
// quota. Only wheat seed is implemented; other NPC goods are not advertised.
pub fn buy_seed(e: &Env, owner: &Address, quantity: u32) -> Result<Player, WorldError> {
    owner.require_auth();
    let mut p = read(e, owner).ok_or(WorldError::MissingCharacter)?;
    if p.role != RoleState::Selected(Role::Farmer) { return Err(WorldError::WrongRole); }
    if quantity == 0 || quantity > 12 { return Err(WorldError::InvalidQuantity); }
    let day = e.ledger().timestamp() / DAY;
    if p.npc_day != day { p.npc_day = day; p.npc_bought = 0; }
    let bought = p.npc_bought.checked_add(quantity).filter(|v| *v <= 12).ok_or(WorldError::DailyLimit)?;
    let cost = quantity.checked_mul(4).ok_or(WorldError::Arithmetic)?;
    p.coin = p.coin.checked_sub(cost).ok_or(WorldError::InsufficientCoin)?;
    let next_spent = spent(e).checked_add(u64::from(cost)).ok_or(WorldError::Arithmetic)?;
    add_stock(e, &mut p, "seed", quantity)?;
    p.npc_bought = bought;
    set(e, &Key::Spent, &next_spent);
    set(e, &Key::Player(owner.clone()), &p);
    SeedPurchased { owner: owner.clone(), quantity, coin_spent: cost }.publish(e);
    Ok(p)
}

// No external player mutation entrypoint: only validated domain operations call this.
pub(crate) fn save(e: &Env, owner: &Address, p: &Player) { set(e, &Key::Player(owner.clone()), p); }
pub(crate) fn active(e: &Env, owner: &Address, role: Option<Role>) -> Result<Player, WorldError> {
    owner.require_auth();
    let p = read(e, owner).ok_or(WorldError::MissingCharacter)?;
    if p.property_id == 0 || p.starter == StarterState::Unclaimed || p.role == RoleState::Unselected || role.is_some_and(|r| p.role != RoleState::Selected(r)) { return Err(WorldError::WrongRole); }
    Ok(p)
}
pub(crate) fn consume(p: &mut Player, item: Symbol, n: u32) -> Result<(), WorldError> {
    let left = p.inventory.get(item.clone()).unwrap_or(0).checked_sub(n).ok_or(WorldError::InsufficientStock)?;
    if left == 0 { p.inventory.remove(item); } else { p.inventory.set(item, left); }
    Ok(())
}
