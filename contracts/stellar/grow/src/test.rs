use super::*;

#[test]
fn nine_pools_and_supply() {
    let env = Env::default();
    let id = env.register(GrowToken, ());
    let c = GrowTokenClient::new(&env, &id);
    let rows = c.allocations();
    assert_eq!(rows.len(), 9);
    assert_eq!(rows.iter().map(|a| a.amount).sum::<i128>(), c.supply_target());
    assert_eq!(c.decimals(), 6);
}

#[test]
fn vesting_boundaries_and_closed_generic_pools() {
    let env = Env::default();
    let id = env.register(GrowToken, ());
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
    let id = env.register(GrowToken, ());
    let c = GrowTokenClient::new(&env, &id);
    let outsider = soroban_sdk::Address::generate(&env);
    assert_eq!(c.total_supply(), 100_000_000 * UNIT);
    assert_eq!(c.balance(&id), c.total_supply());
    assert_eq!(c.balance(&outsider), 0);
    // No mocked authorization: external caller cannot spend the reserve.
    assert!(c.try_transfer(&id, &outsider.clone().into(), &1).is_err());
    assert_eq!(c.balance(&id), c.total_supply());
}
