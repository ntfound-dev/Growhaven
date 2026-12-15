use super::*;

#[test]
fn nine_pools_and_supply() {
    let env = Env::default();
    let id = env.register(GrowPolicy, ());
    let c = GrowPolicyClient::new(&env, &id);
    let rows = c.allocations();
    assert_eq!(rows.len(), 9);
    assert_eq!(rows.iter().map(|a| a.amount).sum::<i128>(), c.supply_target());
    assert_eq!(c.decimals(), 6);
}

#[test]
fn vesting_boundaries_and_closed_generic_pools() {
    let env = Env::default();
    let id = env.register(GrowPolicy, ());
    let c = GrowPolicyClient::new(&env, &id);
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
