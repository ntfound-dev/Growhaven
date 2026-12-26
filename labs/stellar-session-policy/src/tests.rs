extern crate std;
use super::*;
use soroban_sdk::{auth::ContractContext, testutils::{Address as _, Ledger}, vec, IntoVal, String};

fn registered(e: &Env) -> (Address, Address) {
    let world = Address::generate(e);
    let policy = e.register(SessionPolicy, (world.clone(),));
    (policy, world)
}
fn rule(e: &Env, world: &Address, signer: &Signer) -> ContextRule {
    ContextRule { id: 1, context_type: ContextRuleType::CallContract(world.clone()),
        name: String::from_str(e, "recovery session"), signers: vec![e, signer.clone()],
        signer_ids: Vec::new(e), policies: Vec::new(e), policy_ids: Vec::new(e), valid_until: None }
}
fn invocation(e: &Env, world: &Address, actor: &Address, opcode: u32, action: Symbol) -> Context {
    let variant: Vec<Val> = vec![e, action.into_val(e)];
    let args: Vec<Val> = vec![e, variant.into_val(e)];
    Context::Contract(ContractContext { contract: world.clone(), fn_name: symbol_short!("execute"),
        args: vec![e, actor.into_val(e), opcode.into_val(e), args.into_val(e)] })
}

#[test]
fn complete_invocation_allowlist() {
    let e = Env::default();
    let (policy, world) = registered(&e);
    let actor = Address::generate(&e);
    e.as_contract(&policy, || {
        for action in [symbol_short!("Rest"), symbol_short!("Sleep"), symbol_short!("Drink")] {
            assert!(allowed(&e, invocation(&e, &world, &actor, RECOVER, action), &actor));
        }
        assert!(!allowed(&e, invocation(&e, &world, &actor, 513, symbol_short!("Rest")), &actor));
        assert!(!allowed(&e, invocation(&e, &world, &actor, RECOVER, symbol_short!("Bread")), &actor));
        assert!(!allowed(&e, invocation(&e, &world, &Address::generate(&e), RECOVER, symbol_short!("Rest")), &actor));
        let Context::Contract(mut call) = invocation(&e, &world, &actor, RECOVER, symbol_short!("Rest")) else { unreachable!() };
        call.contract = Address::generate(&e);
        assert!(!allowed(&e, Context::Contract(call), &actor));
        let Context::Contract(mut call) = invocation(&e, &world, &actor, RECOVER, symbol_short!("Rest")) else { unreachable!() };
        call.args.push_back(1u32.into_val(&e));
        assert!(!allowed(&e, Context::Contract(call), &actor));
    });
}

#[test]
fn quota_expiry_and_revocation() {
    let e = Env::default();
    e.mock_all_auths();
    let (policy, world) = registered(&e);
    let client = SessionPolicyClient::new(&e, &policy);
    let account = Address::generate(&e);
    let signer = Signer::Delegated(Address::generate(&e));
    let r = rule(&e, &world, &signer);
    let signers = vec![&e, signer.clone()];
    let context = invocation(&e, &world, &account, RECOVER, symbol_short!("Rest"));
    e.ledger().with_mut(|l| l.timestamp = 100);
    client.install(&GrantParams { minutes: 20, max_operations: 1 }, &r, &account);
    assert!(client.try_enforce(&context, &Vec::new(&e), &r, &account).is_err());
    assert!(client.try_enforce(&context, &vec![&e, Signer::Delegated(Address::generate(&e))], &r, &account).is_err());
    client.enforce(&context, &signers, &r, &account);
    assert!(client.try_enforce(&context, &signers, &r, &account).is_err());
    client.uninstall(&r, &account);
    assert!(client.try_enforce(&context, &signers, &r, &account).is_err());
    client.install(&GrantParams { minutes: 30, max_operations: 2 }, &r, &account);
    e.ledger().with_mut(|l| l.timestamp = 1900);
    assert!(client.try_enforce(&context, &signers, &r, &account).is_err());
}

#[test]
fn session_durations_identity_and_replay() {
    let e = Env::default();
    e.mock_all_auths();
    let (policy, world) = registered(&e);
    let client = SessionPolicyClient::new(&e, &policy);
    let account = Address::generate(&e);
    let other = Address::generate(&e);
    let signer = Signer::Delegated(Address::generate(&e));
    let r = rule(&e, &world, &signer);
    let signers = vec![&e, signer.clone()];
    let context = invocation(&e, &world, &account, RECOVER, symbol_short!("Rest"));
    e.ledger().with_mut(|l| l.timestamp = 1_000);
    for minutes in [20u32, 30, 60] {
        client.install(&GrantParams { minutes, max_operations: 2 }, &r, &account);
        let grant_end = 1_000 + u64::from(minutes) * 60;
        e.ledger().with_mut(|l| l.timestamp = grant_end - 1);
        client.enforce(&context, &signers, &r, &account);
        e.ledger().with_mut(|l| l.timestamp = grant_end);
        assert!(client.try_enforce(&context, &signers, &r, &account).is_err());
        client.uninstall(&r, &account);
        e.ledger().with_mut(|l| l.timestamp = 1_000);
    }
    assert!(client.try_install(&GrantParams { minutes: 15, max_operations: 1 }, &r, &account).is_err());
    client.install(&GrantParams { minutes: 20, max_operations: 1 }, &r, &account);
    assert!(client.try_enforce(&invocation(&e, &world, &other, RECOVER, symbol_short!("Rest")), &signers, &r, &account).is_err());
    client.enforce(&context, &signers, &r, &account);
    assert!(client.try_enforce(&context, &signers, &r, &account).is_err());
    client.uninstall(&r, &account);
    assert!(client.try_enforce(&context, &signers, &r, &account).is_err());
}
