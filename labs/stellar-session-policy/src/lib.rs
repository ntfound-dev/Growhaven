#![no_std]
//! Experimental OpenZeppelin Policy implementation; not part of the deployed core.
//! Only the zero-Coin recovery variants Rest, Sleep and Drink are permitted.
//! The OZ smart account must separately authenticate the signer and all contexts.
use soroban_sdk::{auth::Context, contract, contracterror, contractimpl, contracttype,
    panic_with_error, symbol_short, Address, Env, Symbol, TryFromVal, Val, Vec};
use stellar_accounts::{policies::Policy, smart_account::{ContextRule, ContextRuleType, Signer}};

const RECOVER: u32 = 3073;

#[contracterror]
#[derive(Clone, Copy, Debug, Eq, PartialEq)]
#[repr(u32)]
pub enum PolicyError { InvalidRule = 1, InvalidGrant = 2, MissingGrant = 3, Denied = 4, Expired = 5, Exhausted = 6, InvalidConfig = 7 }

#[contracttype]
#[derive(Clone)]
pub struct GrantParams { pub minutes: u32, pub max_operations: u32 }
#[contracttype]
#[derive(Clone)]
pub struct Grant { pub expires: u64, pub remaining: u32, pub signer: Signer }
#[contracttype]
#[derive(Clone)]
enum Key { World, Grant(Address, u32) }

fn world(e: &Env) -> Address {
    e.storage().instance().get(&Key::World).unwrap_or_else(|| panic_with_error!(e, PolicyError::InvalidConfig))
}
fn rule_signer(e: &Env, rule: &ContextRule) -> Signer {
    if rule.context_type != ContextRuleType::CallContract(world(e)) || rule.signers.len() != 1 {
        panic_with_error!(e, PolicyError::InvalidRule);
    }
    rule.signers.get(0).unwrap()
}

// Decode the complete authorized invocation. A method-name-only allowlist would
// authorize every World opcode, including purchases and transfers.
fn allowed(e: &Env, context: Context, owner: &Address) -> bool {
    let Context::Contract(call) = context else { return false; };
    if call.contract != world(e) || call.fn_name != symbol_short!("execute") || call.args.len() != 3 { return false; }
    let Some(actor) = call.args.get(0).and_then(|v| Address::try_from_val(e, &v).ok()) else { return false; };
    let Some(opcode) = call.args.get(1).and_then(|v| u32::try_from_val(e, &v).ok()) else { return false; };
    let Some(args) = call.args.get(2).and_then(|v| Vec::<Val>::try_from_val(e, &v).ok()) else { return false; };
    if actor != *owner || opcode != RECOVER || args.len() != 1 { return false; }
    let Some(variant) = args.get(0).and_then(|v| Vec::<Val>::try_from_val(e, &v).ok()) else { return false; };
    if variant.len() != 1 { return false; }
    let Some(action) = variant.get(0).and_then(|v| Symbol::try_from_val(e, &v).ok()) else { return false; };
    action == symbol_short!("Rest") || action == symbol_short!("Sleep") || action == symbol_short!("Drink")
}

#[contract]
pub struct SessionPolicy;
#[contractimpl]
impl SessionPolicy {
    pub fn __constructor(e: Env, world: Address) {
        if world == e.current_contract_address() { panic_with_error!(&e, PolicyError::InvalidConfig); }
        e.storage().instance().set(&Key::World, &world);
    }
    pub fn world(e: Env) -> Address { world(&e) }
}
#[contractimpl]
impl Policy for SessionPolicy {
    type AccountParams = GrantParams;

    fn install(e: &Env, params: GrantParams, rule: ContextRule, smart_account: Address) {
        smart_account.require_auth();
        let signer = rule_signer(e, &rule);
        let key = Key::Grant(smart_account, rule.id);
        if !matches!(params.minutes, 20 | 30 | 60) || !(1..=60).contains(&params.max_operations)
            || e.storage().persistent().has(&key) { panic_with_error!(e, PolicyError::InvalidGrant); }
        let Some(expires) = e.ledger().timestamp().checked_add(u64::from(params.minutes) * 60)
            else { panic_with_error!(e, PolicyError::InvalidGrant); };
        e.storage().persistent().set(&key, &Grant { expires, remaining: params.max_operations, signer });
    }

    fn enforce(e: &Env, context: Context, authenticated_signers: Vec<Signer>, rule: ContextRule, smart_account: Address) {
        smart_account.require_auth();
        let signer = rule_signer(e, &rule);
        let key = Key::Grant(smart_account.clone(), rule.id);
        let Some(mut grant) = e.storage().persistent().get::<_, Grant>(&key)
            else { panic_with_error!(e, PolicyError::MissingGrant); };
        if e.ledger().timestamp() >= grant.expires { panic_with_error!(e, PolicyError::Expired); }
        if grant.remaining == 0 { panic_with_error!(e, PolicyError::Exhausted); }
        if signer != grant.signer || authenticated_signers.len() != 1 || authenticated_signers.get(0) != Some(grant.signer.clone())
            || !allowed(e, context, &smart_account) { panic_with_error!(e, PolicyError::Denied); }
        // Mutation is atomic with Soroban authorization; a failed invocation rolls back.
        grant.remaining -= 1;
        e.storage().persistent().set(&key, &grant);
    }

    fn uninstall(e: &Env, rule: ContextRule, smart_account: Address) {
        smart_account.require_auth();
        let key = Key::Grant(smart_account, rule.id);
        if !e.storage().persistent().has(&key) { panic_with_error!(e, PolicyError::MissingGrant); }
        e.storage().persistent().remove(&key);
    }
}

#[cfg(test)]
mod tests;
