#![no_std]
//! Isolated smart account. No generic rule/signer/policy management entry points.
//! The owner is the only principal who can create or revoke a recovery session.
use soroban_sdk::{auth::{Context, CustomAccountInterface}, contract, contracterror, contractimpl, contracttype,
    crypto::Hash, panic_with_error, vec, Address, Bytes, BytesN, Env, IntoVal, Map, String, Val, Vec};
use stellar_accounts::smart_account::{self, AuthPayload, ContextRule, ContextRuleType, Signer, SmartAccountError};

#[contracterror]
#[derive(Clone, Copy, Debug, Eq, PartialEq)]
#[repr(u32)]
pub enum AccountError { InvalidConfig = 1, ActiveSession = 2, MissingSession = 3, InvalidGrant = 4, UsedKey = 5 }
#[contracttype]
#[derive(Clone)]
enum Key { Config, Active, Used(BytesN<32>) }
#[contracttype]
#[derive(Clone)]
struct Config { owner: Address, policy: Address, verifier: Address, world: Address }
#[contracttype]
#[derive(Clone)]
struct GrantParams { minutes: u32, max_operations: u32 }
fn config(e: &Env) -> Config {
    e.storage().instance().get(&Key::Config).unwrap_or_else(|| panic_with_error!(e, AccountError::InvalidConfig))
}
fn active(e: &Env) -> Option<u32> { e.storage().instance().get(&Key::Active) }

#[contract]
pub struct SessionAccount;
#[contractimpl]
impl SessionAccount {
    pub fn __constructor(e: &Env, owner: Address, policy: Address, verifier: Address, world: Address) {
        owner.require_auth();
        let this = e.current_contract_address();
        if owner == this || policy == this || verifier == this || world == this
            || owner == policy || owner == verifier || policy == verifier
            || world == owner || world == policy || world == verifier {
            panic_with_error!(e, AccountError::InvalidConfig);
        }
        // Owner's permanent default rule is independent from any recovery session.
        // No generic SmartAccount trait is exposed, preventing rule replacement,
        // unscoped signer grants, policy removal, or account upgrades by a session key.
        let rule = smart_account::add_context_rule(e, &ContextRuleType::Default,
            &String::from_str(e, "owner"), None, &vec![e, Signer::Delegated(owner.clone())], &Map::new(e));
        if rule.id != 0 { panic_with_error!(e, AccountError::InvalidConfig); }
        e.storage().instance().set(&Key::Config, &Config { owner, policy, verifier, world });
    }

    pub fn owner(e: &Env) -> Address { config(e).owner }
    pub fn world(e: &Env) -> Address { config(e).world }
    pub fn active_session(e: &Env) -> Option<u32> { active(e) }
    pub fn rule(e: &Env, id: u32) -> ContextRule { smart_account::get_context_rule(e, id) }

    pub fn grant(e: &Env, public_key: BytesN<32>, minutes: u32, max_operations: u32) -> u32 {
        let cfg = config(e);
        cfg.owner.require_auth();
        if active(e).is_some() { panic_with_error!(e, AccountError::ActiveSession); }
        if !matches!(minutes, 20 | 30 | 60) || !(1..=60).contains(&max_operations)
            || public_key == BytesN::from_array(e, &[0;32]) {
            panic_with_error!(e, AccountError::InvalidGrant);
        }
        let used = Key::Used(public_key.clone());
        if e.storage().persistent().has(&used) { panic_with_error!(e, AccountError::UsedKey); }
        let mut policies: Map<Address, Val> = Map::new(e);
        policies.set(cfg.policy, GrantParams { minutes, max_operations }.into_val(e));
        let signer = Signer::External(cfg.verifier, Bytes::from(public_key));
        let rule = smart_account::add_context_rule(e,
            &ContextRuleType::CallContract(cfg.world.clone()),
            &String::from_str(e, "recovery"), None, &vec![e, signer], &policies);
        // Rule IDs never repeat; an expired or revoked rule cannot authenticate a new grant.
        e.storage().persistent().set(&used, &true);
        e.storage().instance().set(&Key::Active, &rule.id);
        rule.id
    }

    pub fn end_session(e: &Env) {
        config(e).owner.require_auth();
        let Some(id) = active(e) else { panic_with_error!(e, AccountError::MissingSession); };
        if id == 0 { panic_with_error!(e, AccountError::InvalidConfig); }
        smart_account::remove_context_rule(e, id);
        e.storage().instance().remove(&Key::Active);
    }
}

#[contractimpl]
impl CustomAccountInterface for SessionAccount {
    type Error = SmartAccountError;
    type Signature = AuthPayload;

    fn __check_auth(e: Env, signature_payload: Hash<32>, signatures: AuthPayload,
        contexts: Vec<Context>) -> Result<(), Self::Error> {
        // All cryptographic verification, context-rule matching and policy
        // enforcement use the pinned OpenZeppelin implementation.
        smart_account::do_check_auth(&e, &signature_payload, &signatures, &contexts)
    }
}
#[cfg(test)]
mod tests;
