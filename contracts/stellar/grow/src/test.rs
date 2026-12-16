use super::*;
use soroban_sdk::testutils::{Address as _, Ledger};
fn setup(e:&Env)->Address{
    let controller=Address::generate(e);let registrar=Address::generate(e);
    e.mock_all_auths();let id=e.register(GrowToken,(controller,registrar,1000u64));e.set_auths(&[]);id
}

#[test]
fn nine_pools_and_supply() {
    let env = Env::default();
    let id = setup(&env);
    let c = GrowTokenClient::new(&env, &id);
    let rows = c.allocations();
    assert_eq!(rows.len(), 9);
    assert_eq!(rows.iter().map(|a| a.amount).sum::<i128>(), c.supply_target());
    assert_eq!(c.decimals(), 6);
}

#[test]
fn vesting_boundaries_and_closed_generic_pools() {
    let env = Env::default();
    let id = setup(&env);
    let c = GrowTokenClient::new(&env, &id);
    let launch = 1000;
    let presale = Symbol::new(&env, "public_presale");
    let investor = Symbol::new(&env, "private_investor");
    assert_eq!(c.vested_quote(&presale, &launch, &(launch - 1)), Some(0));
    assert_eq!(c.vested_quote(&presale, &launch, &launch), Some(1_000_000 * UNIT));
    assert_eq!(c.vested_quote(&presale, &launch, &(launch + 15 * MONTH)), Some(10_000_000 * UNIT));
    assert_eq!(c.vested_quote(&investor, &launch, &(launch + 12 * MONTH)), Some(0));
    assert_eq!(c.vested_quote(&investor, &launch, &(launch + 30 * MONTH)), Some(5_000_000 * UNIT));
    assert_eq!(c.vested_quote(&investor, &launch, &(launch + 48 * MONTH)), Some(10_000_000 * UNIT));
    for name in ["liquidity", "treasury", "airdrop"] {
        assert_eq!(c.vested_quote(&Symbol::new(&env, name), &launch, &u64::MAX), Some(0));
    }
    assert_eq!(c.vested_quote(&Symbol::new(&env, "unknown"), &launch, &launch), None);
}

#[test]
fn candidate_supply_is_locked_and_not_reissued() {
    use soroban_sdk::testutils::Address as _;
    let env = Env::default();
    let id = setup(&env);
    let c = GrowTokenClient::new(&env, &id);
    let outsider = soroban_sdk::Address::generate(&env);
    assert_eq!(c.total_supply(), 100_000_000 * UNIT);
    assert_eq!(c.balance(&id), c.total_supply());
    assert_eq!(c.balance(&outsider), 0);
    // No mocked authorization: external caller cannot spend the reserve.
    assert!(c.try_transfer(&id, &outsider, &1).is_err());
    assert_eq!(c.balance(&id), c.total_supply());
}

#[test]
fn pool_grants_and_independent_investor_rounds(){
    let e=Env::default();e.ledger().set_timestamp(100);e.mock_all_auths();
    let admin=Address::generate(&e);let registrar=Address::generate(&e);let buyer=Address::generate(&e);
    let id=e.register(GrowToken,(admin,registrar,1000u64));let c=GrowTokenClient::new(&e,&id);
    let presale=Symbol::new(&e,"public_presale");let investor=Symbol::new(&e,"private_investor");
    c.register_grant(&presale,&buyer,&(1000*UNIT));
    assert!(c.try_register_grant(&presale,&buyer,&UNIT).is_err());
    let other=Address::generate(&e);
    assert!(c.try_register_grant(&presale,&other,&(10_000_000*UNIT)).is_err());
    assert!(c.try_register_grant(&investor,&buyer,&UNIT).is_err());
    assert!(c.try_claim_grant(&presale,&buyer).is_err());
    c.open_investor_round(&1,&200,&300);
    e.ledger().set_timestamp(200);let digest=soroban_sdk::BytesN::from_array(&e,&[1;32]);
    c.register_investor(&1,&buyer,&(1000*UNIT),&200,&digest);
    assert!(c.try_register_investor(&1,&other,&UNIT,&200,&digest).is_err());
    assert!(c.try_register_investor(&1,&other,&(1_000_000*UNIT),&200,&soroban_sdk::BytesN::from_array(&e,&[2;32])).is_err());
    e.ledger().set_timestamp(1000);c.close_investor_round(&1);
    assert_eq!(c.claim_grant(&presale,&buyer),100*UNIT);
    assert!(c.try_claim_grant(&presale,&buyer).is_err());
    assert!(c.try_register_grant(&presale,&other,&UNIT).is_err());
    e.ledger().set_timestamp(200+30*MONTH);
    assert_eq!(c.claim_investor(&1,&buyer),500*UNIT);
    assert_eq!(c.claim_grant(&presale,&buyer),900*UNIT);
    assert_eq!(c.pool_state(&presale).unwrap().released,1000*UNIT);
    assert_eq!(c.pool_state(&investor).unwrap().released,500*UNIT);
    assert_eq!(c.total_supply(),100_000_000*UNIT);assert_eq!(c.balance(&buyer),1500*UNIT);
    assert_eq!(c.balance(&id)+c.balance(&buyer),c.total_supply());
}

#[test]
fn airdrop_reserves_and_returns_only_unused_funds(){
    let e=Env::default();e.mock_all_auths();e.ledger().set_timestamp(100);
    let id=e.register(GrowToken,(Address::generate(&e),Address::generate(&e),1000u64));
    let c=GrowTokenClient::new(&e,&id);let a=Address::generate(&e);let b=Address::generate(&e);
    let digest=soroban_sdk::BytesN::from_array(&e,&[3;32]);
    let campaign=c.create_airdrop(&0,&(1000*UNIT),&(100*UNIT),&1000,&2000,&digest);
    c.register_airdrop(&campaign,&a,&(100*UNIT));c.register_airdrop(&campaign,&b,&(50*UNIT));
    assert!(c.try_register_airdrop(&campaign,&a,&UNIT).is_err());assert!(c.try_claim_airdrop(&campaign,&a).is_err());
    assert!(c.try_create_airdrop(&0,&(2_000_000*UNIT),&UNIT,&1000,&2000,&digest).is_err());
    e.ledger().set_timestamp(1000);assert_eq!(c.claim_airdrop(&campaign,&a),100*UNIT);
    assert!(c.try_claim_airdrop(&campaign,&a).is_err());assert!(c.try_register_airdrop(&campaign,&Address::generate(&e),&UNIT).is_err());
    e.ledger().set_timestamp(2000);c.close_airdrop(&campaign);assert!(c.try_claim_airdrop(&campaign,&b).is_err());
    let cat=c.airdrop_category(&0).unwrap();assert_eq!((cat.reserved,cat.paid),(100*UNIT,100*UNIT));
    let p=c.pool_state(&Symbol::new(&e,"airdrop")).unwrap();assert_eq!((p.assigned,p.released),(100*UNIT,100*UNIT));
    assert_eq!(c.total_supply(),100_000_000*UNIT);
}

#[test]
fn reserve_authorities_and_claims_require_auth(){
    let e=Env::default();e.ledger().set_timestamp(100);e.mock_all_auths();
    let admin=Address::generate(&e);let registrar=Address::generate(&e);let buyer=Address::generate(&e);
    let id=e.register(GrowToken,(admin,registrar,1000u64));let c=GrowTokenClient::new(&e,&id);
    let pool=Symbol::new(&e,"public_presale");c.register_grant(&pool,&buyer,&(1000*UNIT));
    e.set_auths(&[]);
    assert!(c.try_register_grant(&pool,&Address::generate(&e),&UNIT).is_err());
    assert!(c.try_open_investor_round(&1,&200,&300).is_err());
    assert!(c.try_create_airdrop(&0,&UNIT,&UNIT,&1000,&2000,&soroban_sdk::BytesN::from_array(&e,&[3;32])).is_err());
    e.ledger().set_timestamp(1000);
    assert!(c.try_claim_grant(&pool,&buyer).is_err());
    assert!(c.try_transfer(&id,&buyer,&UNIT).is_err());
    assert_eq!(c.balance(&id),100_000_000*UNIT);
    assert_eq!(c.pool_state(&pool).unwrap().released,0);
}
