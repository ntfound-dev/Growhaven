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
    let policy = e.register(SessionPolicy, ());
    let verifier = e.register(SessionVerifier, ());
    let address = e.register(SessionAccount, (owner.clone(), policy.clone(), verifier.clone()));
    let client = SessionAccountClient::new(&e, &address);
    assert_eq!(client.owner(), owner);
    assert_eq!(client.rule(&0).signers, vec![&e, Signer::Delegated(owner)]);
    let key = BytesN::from_array(&e, &[7;32]);
    let next_key = BytesN::from_array(&e, &[8;32]);
    assert_eq!(client.active_session(), None);
    assert!(client.try_grant(&key, &10, &1).is_err());
    assert!(client.try_grant(&key, &20, &0).is_err());
    let id = client.grant(&key, &20, &5);
    assert_eq!(client.active_session(), Some(id));
    let rule = client.rule(&id);
    assert_eq!(rule.context_type, ContextRuleType::CallContract(Address::from_string(&String::from_str(&e, WORLD))));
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
