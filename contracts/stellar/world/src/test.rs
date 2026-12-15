use super::*;

#[test]
fn starter_policy() {
    let env = Env::default();
    let id = env.register(WorldPolicy, ());
    let c = WorldPolicyClient::new(&env, &id);
    let f = c.starter_terms(&Role::Farmer);
    assert_eq!(f.slots, 1);
    assert_eq!(f.tools.len(), 3);
    assert_eq!(f.supplies.get(0).unwrap().quantity, 6);
    let r = c.starter_terms(&Role::Rancher);
    assert_eq!(r.animals.len(), 2);
    assert_eq!(r.supplies.get(2).unwrap().quantity, 8);
    assert_eq!(c.starter_terms(&Role::Chef).slots, 3);
    assert_eq!(c.starter_terms(&Role::Craftsman).slots, 3);
    assert_eq!(c.initial_coin(), 20);
}

#[test]
fn npc_and_closed_features() {
    let env = Env::default();
    let id = env.register(WorldPolicy, ());
    let c = WorldPolicyClient::new(&env, &id);
    assert_eq!(c.npc_remaining(&239), 1);
    assert_eq!(c.npc_remaining(&241), 0);
    assert_eq!(c.fertilizer_limit(&Role::Farmer), 4);
    assert_eq!(c.fertilizer_limit(&Role::Chef), 0);
    assert_eq!(c.emergency_food(), (15,60,20));
    assert!(!c.conversion_enabled());
    assert!(!c.paid_checkout_enabled());
}

#[test]
fn stake_warmup_and_maturity() {
    let env = Env::default();
    let id = env.register(WorldPolicy, ());
    let c = WorldPolicyClient::new(&env, &id);
    let t = c.stake_policy();
    let start = 1000u64;
    let end = start + t.lock_seconds;
    assert!(!c.stake_eligible(&t.min_atomic, &start, &end, &(start + t.warmup_seconds - 1)));
    assert!(c.stake_eligible(&t.min_atomic, &start, &end, &(start + t.warmup_seconds)));
    assert!(!c.stake_eligible(&t.min_atomic, &start, &end, &end));
    assert!(!c.stake_eligible(&(t.min_atomic - 1), &start, &end, &(end - 1)));
    assert!(!c.stake_eligible(&t.min_atomic, &start, &(end + 1), &(end - 1)));
    assert_eq!(t.normal_recycle_percent + t.stake_recycle_percent, 25);
}
