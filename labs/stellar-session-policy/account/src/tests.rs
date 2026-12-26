extern crate std;
use super::*;
use growhaven_session_policy_lab::SessionPolicy;
use growhaven_session_verifier_lab::SessionVerifier;
use soroban_sdk::testutils::Address as _;

#[test]
fn owner_rule_and_single_session_lifecycle() {
    let e = Env::default();
    e.mock_all_auths();
    let owner = Address::generate(&e);
    let world = Address::generate(&e);
    let policy = e.register(SessionPolicy, (world.clone(),));
    let verifier = e.register(SessionVerifier, ());
    let address = e.register(SessionAccount, (owner.clone(), policy.clone(), verifier.clone(), world.clone()));
    let client = SessionAccountClient::new(&e, &address);
    assert_eq!(client.owner(), owner);
    assert_eq!(client.world(), world);
    assert_eq!(client.rule(&0).signers, vec![&e, Signer::Delegated(owner)]);
    let key = BytesN::from_array(&e, &[7;32]);
    let next_key = BytesN::from_array(&e, &[8;32]);
    assert_eq!(client.active_session(), None);
    assert!(client.try_grant(&key, &10, &1).is_err());
    assert!(client.try_grant(&key, &20, &0).is_err());
    let id = client.grant(&key, &20, &5);
    assert_eq!(client.active_session(), Some(id));
    let rule = client.rule(&id);
    assert_eq!(rule.context_type, ContextRuleType::CallContract(world));
    assert_eq!(rule.signers, vec![&e, Signer::External(verifier, Bytes::from(key.clone()))]);
    assert_eq!(rule.policies, vec![&e, policy]);
    assert!(client.try_grant(&next_key, &30, &5).is_err());
    // Neither grant nor revoke can proceed without owner authorization.
    e.mock_auths(&[]);
    assert!(client.try_end_session().is_err());
    e.mock_all_auths();
    client.end_session();
    assert_eq!(client.active_session(), None);
    assert!(client.try_rule(&id).is_err());
    assert!(client.try_grant(&key, &20, &5).is_err());
    e.mock_auths(&[]);
    assert!(client.try_grant(&next_key, &30, &5).is_err());
    e.mock_all_auths();
    assert!(client.grant(&next_key, &30, &5) > id);
    assert_eq!(client.rule(&0).context_type, ContextRuleType::Default);
}

// Native Soroban host test with real Ed25519 signatures and explicit XDR auth
// entries. The probe implements the deployed execute ABI, not the actual World.
// Digest construction follows OpenZeppelin 0.8 AuthDigestPreimage (MIT).
use ed25519_dalek::{Signer as DalekSigner, SigningKey};
use soroban_sdk::{map, symbol_short, testutils::Ledger, TryFromVal,
    xdr::{Hash as XdrHash, HashIdPreimage, HashIdPreimageSorobanAuthorization,
        InvokeContractArgs, Limits, ScVal, SorobanAddressCredentials,
        SorobanAuthorizationEntry, SorobanAuthorizedFunction,
        SorobanAuthorizedInvocation, SorobanCredentials, ToXdr, VecM, WriteXdr}};

#[contract]
struct WorldProbe;
#[contractimpl]
impl WorldProbe {
    pub fn execute(e: Env, actor: Address, _opcode: u32, _args: Vec<Val>) {
        actor.require_auth();
        let count: u32 = e.storage().instance().get(&symbol_short!("count")).unwrap_or(0);
        e.storage().instance().set(&symbol_short!("count"), &(count + 1));
    }
    pub fn count(e: Env) -> u32 {
        e.storage().instance().get(&symbol_short!("count")).unwrap_or(0)
    }
}

fn to_scval<T: IntoVal<Env, Val>>(e: &Env, value: T) -> ScVal {
    ScVal::try_from_val(e, &value.into_val(e)).unwrap()
}

fn signed_entry(e: &Env, account: &Address, target: &Address, signer: &Signer,
    key: &SigningKey, rule: u32, nonce: i64, opcode: u32, args: &Vec<Val>) -> SorobanAuthorizationEntry {
    let invocation = SorobanAuthorizedInvocation {
        function: SorobanAuthorizedFunction::ContractFn(InvokeContractArgs {
            contract_address: target.into(),
            function_name: "execute".try_into().unwrap(),
            args: std::vec![to_scval(e, account.clone()), to_scval(e, opcode),
                to_scval(e, args.clone())].try_into().unwrap(),
        }),
        sub_invocations: VecM::default(),
    };
    let expiration = e.ledger().sequence() + 100;
    let preimage = HashIdPreimage::SorobanAuthorization(HashIdPreimageSorobanAuthorization {
        network_id: XdrHash(e.ledger().get().network_id),
        nonce, signature_expiration_ledger: expiration, invocation: invocation.clone(),
    });
    let payload = e.crypto().sha256(&Bytes::from_slice(e, &preimage.to_xdr(Limits::none()).unwrap())).to_bytes();
    let digest = stellar_accounts::smart_account::AuthDigestPreimage { account: account.clone(), signature_payload: payload, context_rule_ids: vec![e, rule] }.digest(e);
    let signature = key.sign(&digest.to_array());
    let auth = AuthPayload { signers: map![e, (signer.clone(), Bytes::from_array(e, &signature.to_bytes()))],
        context_rule_ids: vec![e, rule] };
    SorobanAuthorizationEntry {
        credentials: SorobanCredentials::Address(SorobanAddressCredentials {
            address: account.into(), nonce, signature_expiration_ledger: expiration,
            signature: to_scval(e, auth),
        }),
        root_invocation: invocation,
    }
}

#[test]
fn signed_session_host_integration() {
    let e = Env::default();
    e.ledger().with_mut(|l| { l.timestamp = 100; l.sequence_number = 10; });
    // Owner authorization is mocked only during setup and revocation.
    e.mock_all_auths();
    let owner = Address::generate(&e);
    let target = Address::generate(&e);
    let policy = e.register(SessionPolicy, (target.clone(),));
    let verifier = e.register(SessionVerifier, ());
    let account = e.register(SessionAccount, (owner, policy, verifier.clone(), target.clone()));
    let client = SessionAccountClient::new(&e, &account);
    e.register_at(&target, WorldProbe, ());
    let probe = WorldProbeClient::new(&e, &target);
    // Deterministic test-only key; never used on a public network.
    let key = SigningKey::from_bytes(&[17;32]);
    let bad_key = SigningKey::from_bytes(&[19;32]);
    let public = BytesN::from_array(&e, key.verifying_key().as_bytes());
    let signer = Signer::External(verifier, Bytes::from(public.clone()));
    let rule = client.grant(&public, &20, &2);
    let variant: Vec<Val> = vec![&e, symbol_short!("Rest").into_val(&e)];
    let args: Vec<Val> = vec![&e, variant.into_val(&e)];
    let entry = signed_entry(&e, &account, &target, &signer, &key, rule, 1, 3073, &args);
    // set_auths replaces mock-all mode: actual host signature verification.
    e.set_auths(&[entry.clone()]);
    probe.execute(&account, &3073, &args);
    assert_eq!(probe.count(), 1);
    e.set_auths(&[entry]);
    assert!(probe.try_execute(&account, &3073, &args).is_err());
    e.set_auths(&[signed_entry(&e, &account, &target, &signer, &bad_key, rule, 2, 3073, &args)]);
    assert!(probe.try_execute(&account, &3073, &args).is_err());
    e.set_auths(&[signed_entry(&e, &account, &target, &signer, &key, rule, 3, 513, &args)]);
    assert!(probe.try_execute(&account, &513, &args).is_err());
    assert_eq!(probe.count(), 1);
    e.set_auths(&[signed_entry(&e, &account, &target, &signer, &key, rule, 4, 3073, &args)]);
    probe.execute(&account, &3073, &args);
    assert_eq!(probe.count(), 2);
    e.set_auths(&[signed_entry(&e, &account, &target, &signer, &key, rule, 5, 3073, &args)]);
    assert!(probe.try_execute(&account, &3073, &args).is_err());
    e.mock_all_auths();
    client.end_session();
    e.set_auths(&[signed_entry(&e, &account, &target, &signer, &key, rule, 6, 3073, &args)]);
    assert!(probe.try_execute(&account, &3073, &args).is_err());
    assert_eq!(probe.count(), 2);
}

#[test]
fn protocol30_auth_digest_vector() {
    let e = Env::default();
    let account = Address::from_string(&String::from_str(&e, "CATC74L36BCGYLDN3RKKD4RKAMTWMDGXU2WS2LMY2J5MDFJE62Z55PA7"));
    let digest = stellar_accounts::smart_account::AuthDigestPreimage {
        account, signature_payload: BytesN::from_array(&e, &[42;32]),
        context_rule_ids: vec![&e, 7u32],
    }.digest(&e);
    std::println!("OZ08_DIGEST_VECTOR={:?}", digest.to_array());
}


#[test]
fn expired_session_signature_cannot_survive_owner_rotation() {
    let e = Env::default();
    e.ledger().with_mut(|l| { l.timestamp = 100; l.sequence_number = 10; });
    e.mock_all_auths();
    let owner = Address::generate(&e);
    let target = Address::generate(&e);
    let policy = e.register(SessionPolicy, (target.clone(),));
    let verifier = e.register(SessionVerifier, ());
    let account = e.register(SessionAccount, (owner, policy, verifier.clone(), target.clone()));
    let client = SessionAccountClient::new(&e, &account);
    e.register_at(&target, WorldProbe, ());
    let probe = WorldProbeClient::new(&e, &target);
    let old_key = SigningKey::from_bytes(&[31;32]);
    let next_key = SigningKey::from_bytes(&[32;32]);
    let public = BytesN::from_array(&e, old_key.verifying_key().as_bytes());
    let new_public = BytesN::from_array(&e, next_key.verifying_key().as_bytes());
    let signer = Signer::External(verifier.clone(), Bytes::from(public.clone()));
    let next_signer = Signer::External(verifier, Bytes::from(new_public.clone()));
    let old_rule = client.grant(&public, &20, &5);
    let variant: Vec<Val> = vec![&e, symbol_short!("Drink").into_val(&e)];
    let args: Vec<Val> = vec![&e, variant.into_val(&e)];
    e.ledger().set_timestamp(1299);
    e.set_auths(&[signed_entry(&e,&account,&target,&signer,&old_key,old_rule,20,3073,&args)]);
    probe.execute(&account,&3073,&args);
    assert_eq!(probe.count(),1);
    // Signature's ledger window remains valid, but policy time is expired.
    e.ledger().set_timestamp(1300);
    let obsolete = signed_entry(&e,&account,&target,&signer,&old_key,old_rule,21,3073,&args);
    e.set_auths(&[obsolete.clone()]);
    assert!(probe.try_execute(&account,&3073,&args).is_err());
    assert!(client.try_end_session().is_err());
    e.mock_all_auths();
    client.end_session();
    assert_eq!(client.active_session(),None);
    assert!(client.try_grant(&public,&30,&5).is_err());
    let new_rule=client.grant(&new_public,&60,&5);
    assert!(new_rule>old_rule);
    e.set_auths(&[obsolete]);
    assert!(probe.try_execute(&account,&3073,&args).is_err());
    e.set_auths(&[signed_entry(&e,&account,&target,&signer,&old_key,new_rule,22,3073,&args)]);
    assert!(probe.try_execute(&account,&3073,&args).is_err());
    e.set_auths(&[signed_entry(&e,&account,&target,&next_signer,&next_key,new_rule,23,3073,&args)]);
    probe.execute(&account,&3073,&args);
    assert_eq!(probe.count(),2);
}
