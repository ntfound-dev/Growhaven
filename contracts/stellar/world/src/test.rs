use super::*;

#[test]
fn starter_policy() {
    let env = Env::default();
    let id = env.register(World, ());
    let c = WorldClient::new(&env, &id);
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
    let id = env.register(World, ());
    let c = WorldClient::new(&env, &id);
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
    let id = env.register(World, ());
    let c = WorldClient::new(&env, &id);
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

#[test]
fn permanent_roles_starter_and_coin_conservation() {
    use soroban_sdk::testutils::Address as _;
    let env = Env::default();
    env.mock_all_auths();
    let id = env.register(World, ());
    let c = WorldClient::new(&env, &id);
    for (i, role) in [Role::Farmer, Role::Rancher, Role::Chef, Role::Craftsman].iter().enumerate() {
        let a = Address::generate(&env);
        let name = String::from_str(&env, ["FarmerOne", "RancherOne", "ChefOne", "CraftOne"][i]);
        let p = c.create_character(&a, &name, &Gender::Female);
        assert_eq!(p.coin, 0);
        assert_eq!(p.role, None);
        assert!(!c.username_available(&name));
        let p = c.start_profession(&a, role);
        assert_eq!(p.role, Some(role.clone()));
        assert_eq!(p.coin, 20);
        assert_eq!(p.property_id, (i + 1) as u32);
        let terms = p.starter.unwrap();
        assert_eq!(terms, c.starter_terms(role));
        for tool in terms.tools.iter() { assert_eq!(p.tool_charges.get(tool), Some(10)); }
        assert!(c.try_start_profession(&a, &Role::Chef).is_err());
        assert!(c.try_create_character(&a, &name, &Gender::Male).is_err());
        if i == 0 {
            assert_eq!(p.inventory.get(Symbol::new(&env,"seed")), Some(12));
            let after = c.buy_seed(&a, &2);
            assert_eq!(after.coin, 12);
            assert_eq!(after.inventory.get(Symbol::new(&env,"seed")), Some(14));
            assert!(c.try_buy_seed(&a, &4).is_err());
            assert_eq!(c.player(&a).unwrap(), after);
        } else { assert!(c.try_buy_seed(&a, &1).is_err()); }
    }
    assert_eq!(c.coin_issued(), 80);
    assert_eq!(c.coin_spent(), 8);
    assert_eq!(c.coin_outstanding(), 72);
    assert!(!c.username_available(&String::from_str(&env, "FARMERONE")));
    assert!(!c.username_available(&String::from_str(&env, "admin")));
}

#[test]
fn writes_require_wallet_authorization() {
    use soroban_sdk::testutils::Address as _;
    let env = Env::default();
    let id = env.register(World, ());
    let c = WorldClient::new(&env, &id);
    let a = Address::generate(&env);
    assert!(c.try_create_character(&a, &String::from_str(&env, "Unapproved"), &Gender::Male).is_err());
    assert_eq!(c.player(&a), None);
    assert_eq!(c.coin_issued(), 0);
}
