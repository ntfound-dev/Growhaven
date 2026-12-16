#![no_std]
use soroban_sdk::{contract, contractimpl, contracttype, Address, Env, MuxedAddress, String, Symbol, Vec};

use stellar_tokens::fungible::{Base, FungibleToken, burnable::FungibleBurnable};

const UNIT: i128 = 1_000_000;
const MONTH: u64 = 30 * 86_400;

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Allocation {
    pub name: Symbol,
    pub amount: i128,
    pub initial_percent: u32,
    pub cliff: u64,
    pub duration: u64,
    pub enabled: bool,
}

// Candidate pool policy; no public distribution authority in this batch.
fn policy(env: &Env) -> Vec<Allocation> {
    let rows = [
        ("player_rewards", 40_000_000, 0, 0, 60, true),
        ("public_presale", 10_000_000, 10, 3, 12, true),
        ("developer", 10_000_000, 0, 12, 36, true),
        ("liquidity", 10_000_000, 0, 0, 0, false),
        ("marketing", 5_000_000, 5, 0, 36, true),
        ("private_investor", 10_000_000, 0, 12, 36, true),
        ("treasury", 5_000_000, 0, 0, 0, false),
        ("partnership", 5_000_000, 0, 6, 24, true),
        ("airdrop", 5_000_000, 0, 0, 0, false),
    ];
    let mut out = Vec::new(env);
    for (name, amount, initial, cliff, duration, enabled) in rows {
        out.push_back(Allocation {
            name: Symbol::new(env, name), amount: amount * UNIT,
            initial_percent: initial, cliff: cliff * MONTH,
            duration: duration * MONTH, enabled,
        });
    }
    out
}

fn vested(a: &Allocation, launch: u64, now: u64) -> i128 {
    if !a.enabled || launch == 0 || now < launch { return 0; }
    let initial = a.amount * i128::from(a.initial_percent) / 100;
    let elapsed = now - launch;
    if elapsed < a.cliff { return initial; }
    let elapsed = elapsed - a.cliff;
    if elapsed >= a.duration { return a.amount; }
    let duration = i128::from(a.duration);
    let elapsed = i128::from(elapsed);
    let remaining = a.amount - initial;
    initial + remaining / duration * elapsed + (remaining % duration) * elapsed / duration
}

#[contract]
pub struct GrowToken;

#[contractimpl]
impl GrowToken {
    // Candidate test deployment only. Entire one-time issuance stays in contract custody.
    // No release, transfer-from-custody or subsequent mint entrypoint exists.
    pub fn __constructor(e: &Env) {
        Base::set_metadata(e, 6, String::from_str(e, "Growhaven Test GROW"), String::from_str(e, "TGROW"));
        Base::mint(e, &e.current_contract_address(), 100_000_000 * UNIT);
    }
    pub fn supply_target() -> i128 { 100_000_000 * UNIT }
    pub fn allocations(env: Env) -> Vec<Allocation> { policy(&env) }
    // Mathematical projection, NOT an entitlement or released balance.
    pub fn vested_quote(env: Env, pool: Symbol, launch: u64, now: u64) -> Option<i128> {
        policy(&env).iter().find(|a| a.name == pool).map(|a| vested(&a, launch, now))
    }
}

#[contractimpl(contracttrait)]
impl FungibleToken for GrowToken { type ContractType = Base; }

#[contractimpl(contracttrait)]
impl FungibleBurnable for GrowToken {}

#[cfg(test)]
mod test;
