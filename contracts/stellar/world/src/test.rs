use super::*;

// Direct module clients: same wire types as World uses internally.
fn rules<'a>(c:&'a WorldClient<'_>)->crate::rules::RulesClient<'a>{crate::rules::RulesClient::new(&c.env,&c.rules_contract())}
fn commerce<'a>(c:&'a WorldClient<'_>)->crate::market::CommerceClient<'a>{crate::market::CommerceClient::new(&c.env,&c.commerce_contract())}
fn ranking<'a>(c:&'a WorldClient<'_>)->crate::ranking::RankClient<'a>{crate::ranking::RankClient::new(&c.env,&c.ranking_contract())}
fn settlement<'a>(c:&'a WorldClient<'_>)->crate::staking::SettlementClient<'a>{crate::staking::SettlementClient::new(&c.env,&c.settlement_contract())}

pub(crate) fn register_world(e:&Env,stake:StakeConfig,review:ReviewConfig)->Address{
    use soroban_sdk::testutils::Address as _;
    let world=Address::generate(e);
    let rank=e.register(growhaven_ranking::Ranking,(world.clone(),));
    let rules=e.register(growhaven_rules::Rules,());
    let config=match stake{
        StakeConfig::Disabled=>growhaven_settlement::StakeConfig::Disabled,
        StakeConfig::Token(t)=>growhaven_settlement::StakeConfig::Token(t),
        StakeConfig::TestSettlement(t)=>growhaven_settlement::StakeConfig::TestSettlement(t),
        StakeConfig::TestCommerce(t,a)=>growhaven_settlement::StakeConfig::TestCommerce(t,a),
    };
    let settlement=e.register(growhaven_settlement::Settlement,(world.clone(),config));
    let commerce=e.register(growhaven_commerce::Commerce,(world.clone(),));
    e.register_at(&world,World,(settlement,review,rank,rules,commerce));
    world
}


#[test]
fn starter_policy() {
    let env = Env::default();
    let id = register_world(&env,StakeConfig::Disabled,ReviewConfig::Disabled);
    let c = WorldClient::new(&env, &id);
    let f = rules(&c).starter(&Role::Farmer);
    assert_eq!(f.slots, 1);
    assert_eq!(f.tools.len(), 3);
    assert_eq!(f.supplies.get(0).unwrap().quantity, 6);
    let r = rules(&c).starter(&Role::Rancher);
    assert_eq!(r.animals.len(), 2);
    assert_eq!(r.supplies.get(2).unwrap().quantity, 8);
    assert_eq!(rules(&c).starter(&Role::Chef).slots, 3);
    assert_eq!(rules(&c).starter(&Role::Craftsman).slots, 3);
    assert_eq!(rules(&c).initial_coin(), 20);
}

#[test]
fn npc_and_closed_features() {
    let env = Env::default();
    let id = register_world(&env,StakeConfig::Disabled,ReviewConfig::Disabled);
    let c = WorldClient::new(&env, &id);
    assert_eq!(rules(&c).npc_remaining(&239), 1);
    assert_eq!(rules(&c).npc_remaining(&241), 0);
    assert_eq!(rules(&c).fertilizer_limit(&Role::Farmer), 4);
    assert_eq!(rules(&c).fertilizer_limit(&Role::Chef), 0);
    assert_eq!(rules(&c).emergency_food(), (15,60,20));
    assert!(!settlement(&c).conversion_enabled());
    assert!(!c.paid_checkout_enabled());
}

#[test]
fn stake_warmup_and_maturity() {
    let env = Env::default();
    let id = register_world(&env,StakeConfig::Disabled,ReviewConfig::Disabled);
    let c = WorldClient::new(&env, &id);
    let t = rules(&c).stake_policy();
    let start = 1000u64;
    let end = start + t.lock_seconds;
    assert!(!rules(&c).stake_eligible(&t.min_atomic, &start, &end, &(start + t.warmup_seconds - 1)));
    assert!(rules(&c).stake_eligible(&t.min_atomic, &start, &end, &(start + t.warmup_seconds)));
    assert!(!rules(&c).stake_eligible(&t.min_atomic, &start, &end, &end));
    assert!(!rules(&c).stake_eligible(&(t.min_atomic - 1), &start, &end, &(end - 1)));
    assert!(!rules(&c).stake_eligible(&t.min_atomic, &start, &(end + 1), &(end - 1)));
    assert_eq!(t.normal_recycle_percent + t.stake_recycle_percent, 25);
}

#[test]
fn permanent_roles_starter_and_coin_conservation() {
    use soroban_sdk::testutils::Address as _;
    let env = Env::default();
    env.mock_all_auths();
    let id = register_world(&env,StakeConfig::Disabled,ReviewConfig::Disabled);
    let c = WorldClient::new(&env, &id);
    for (i, role) in [Role::Farmer, Role::Rancher, Role::Chef, Role::Craftsman].iter().enumerate() {
        let a = Address::generate(&env);
        let name = String::from_str(&env, ["FarmerOne", "RancherOne", "ChefOne", "CraftOne"][i]);
        c.create_character(&a, &name, &Gender::Female);let p=c.player(&a).unwrap();
        assert_eq!(p.coin, 0);
        assert_eq!(p.role, RoleState::Unselected);
        assert!(!c.username_available(&name));
        c.start_profession(&a, role);let p=c.player(&a).unwrap();
        assert_eq!(p.role, RoleState::Selected(role.clone()));
        assert_eq!(p.coin, 20);
        assert_eq!(p.property_id, (i + 1) as u32);
        let StarterState::Claimed(terms) = p.starter else { panic!("starter missing") };
        assert_eq!(terms, rules(&c).starter(role));
        for tool in terms.tools.iter() { assert_eq!(p.tool_charges.get(tool), Some(10)); }
        assert!(c.try_start_profession(&a, &Role::Chef).is_err());
        assert!(c.try_create_character(&a, &name, &Gender::Male).is_err());
        if i == 0 {
            assert_eq!(p.inventory.get(Symbol::new(&env,"seed")), Some(12));
            c.buy_seed(&a, &2);let after=c.player(&a).unwrap();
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
    let id = register_world(&env,StakeConfig::Disabled,ReviewConfig::Disabled);
    let c = WorldClient::new(&env, &id);
    let a = Address::generate(&env);
    assert!(c.try_create_character(&a, &String::from_str(&env, "Unapproved"), &Gender::Male).is_err());
    assert_eq!(c.player(&a), None);
    assert_eq!(c.coin_issued(), 0);
}

#[test]
fn starter_production_four_roles_and_replay_guards(){
    use soroban_sdk::testutils::{Address as _, Ledger};
    let env=Env::default(); env.mock_all_auths();
    env.ledger().set_timestamp(1000);
    let id=register_world(&env,StakeConfig::Disabled,ReviewConfig::Disabled); let c=WorldClient::new(&env,&id);
    let names=["FarmTest","RanchTest","ChefTest","CraftTest"];
    let roles=[Role::Farmer,Role::Rancher,Role::Chef,Role::Craftsman];
    let mut owners=Vec::new(&env);
    for (i,role) in roles.iter().enumerate(){let a=Address::generate(&env);c.create_character(&a,&String::from_str(&env,names[i]),&Gender::Male);c.start_profession(&a,role);owners.push_back(a);}
    let farmer=owners.get(0).unwrap();let rancher=owners.get(1).unwrap();let chef=owners.get(2).unwrap();let craft=owners.get(3).unwrap();
    let wheat=Symbol::new(&env,"wheat");let bread=Symbol::new(&env,"bread");let parts=Symbol::new(&env,"parts");let feed=Symbol::new(&env,"poultryFeed");
    c.crop_action(&farmer,&CropAction::Plant,&wheat);let p=c.player(&farmer).unwrap();let CropState::Active(crop)=p.crop else { panic!("crop missing") };assert_eq!(crop.ready,1040);
    assert!(c.try_crop_action(&farmer,&CropAction::Harvest,&wheat).is_err());
    c.crop_action(&farmer,&CropAction::Water,&wheat);c.crop_action(&farmer,&CropAction::Fertilize,&wheat);
    assert!(c.try_crop_action(&chef,&CropAction::Plant,&wheat).is_err());
    assert!(c.try_animal_action(&rancher,&0,&AnimalAction::Feed,&feed).is_err());
    c.animal_action(&rancher,&0,&AnimalAction::Water,&feed);c.animal_action(&rancher,&0,&AnimalAction::Feed,&feed);
    c.start_job(&chef,&0,&bread);c.start_job(&craft,&0,&parts);
    assert!(c.try_start_job(&chef,&0,&bread).is_err());assert!(c.try_collect_job(&craft,&0).is_err());
    env.ledger().set_timestamp(1060);
    c.crop_action(&farmer,&CropAction::Harvest,&wheat);let p=c.player(&farmer).unwrap();assert_eq!(p.inventory.get(wheat.clone()),Some(3));
    assert!(c.try_crop_action(&farmer,&CropAction::Harvest,&wheat).is_err());
    c.animal_action(&rancher,&0,&AnimalAction::Collect,&feed);let p=c.player(&rancher).unwrap();assert_eq!(p.inventory.get(Symbol::new(&env,"eggs")),Some(2));
    c.animal_action(&rancher,&0,&AnimalAction::Manure,&feed);assert!(c.try_animal_action(&rancher,&0,&AnimalAction::Collect,&feed).is_err());
    c.collect_job(&chef,&0);assert_eq!(c.player(&chef).unwrap().inventory.get(bread),Some(1));
    c.collect_job(&craft,&0);assert_eq!(c.player(&craft).unwrap().inventory.get(parts),Some(3));
    assert_eq!(c.coin_outstanding(),80);
}

#[test]
fn full_chef_catalog_matches_gno_base_recipes(){
    let env=Env::default();let id=register_world(&env,StakeConfig::Disabled,ReviewConfig::Disabled);let c=WorldClient::new(&env,&id);
    for (name,seconds) in [("bread",45),("breakfast",60),("soup",75),("pancake",60),("omelette",55),("tomatoSoup",65),("cabbageRolls",65),("carrotSoup",65),("gardenSalad",45),("stuffedPepper",65),("pumpkinPie",80),("cornSoup",65),("pizza",90),("sandwich",45),("mineralWater",20),("freshMilk",20),("carrotJuice",35),("tomatoJuice",35),("vegetableSmoothie",45),("pumpkinMilkshake",45),("cornMilk",40),("herbalTea",35),("coffeeDrink",45),("honeyDrink",35)] {
        let recipe=rules(&c).recipe(&Symbol::new(&env,name)).unwrap();
        assert_eq!(recipe.role,Role::Chef);assert_eq!(recipe.seconds,seconds);assert!(!recipe.inputs.is_empty());
    }
    assert!(rules(&c).recipe(&Symbol::new(&env,"unknown")).is_none());
}

#[test]
fn npc_quotes_and_daily_accounting() {
    use soroban_sdk::testutils::{Address as _, Ledger};
    let env=Env::default();env.mock_all_auths();env.ledger().set_timestamp(1000);
    let id=register_world(&env,StakeConfig::Disabled,ReviewConfig::Disabled);let c=WorldClient::new(&env,&id);
    let a=Address::generate(&env);
    c.create_character(&a,&String::from_str(&env,"NpcChef"),&Gender::Female);
    c.start_profession(&a,&Role::Chef);
    let eggs=Symbol::new(&env,"eggs");let wheat=Symbol::new(&env,"wheat");
    assert_eq!(rules(&c).quote(&eggs),(15,13));
    c.npc_sell(&a,&eggs,&2,&13);assert_eq!(c.player(&a).unwrap().coin,46);
    c.npc_buy(&a,&wheat,&2,&7);assert_eq!(c.player(&a).unwrap().coin,32);
    let before=c.player(&a).unwrap();
    assert!(c.try_npc_buy(&a,&wheat,&1,&6).is_err());
    assert!(c.try_npc_sell(&a,&eggs,&3,&13).is_err());
    assert_eq!(c.player(&a).unwrap(),before);
    assert_eq!(c.coin_issued(),46);assert_eq!(c.coin_spent(),14);assert_eq!(c.coin_outstanding(),32);
    env.ledger().set_timestamp(86400);
    c.npc_buy(&a,&wheat,&1,&7);let after=c.player(&a).unwrap();
    assert_eq!(after.npc_bought,1);assert_eq!(after.npc_sold,0);assert_eq!(after.npc_earned,0);
}

#[test]
fn coin_orders_and_barter_conserve_balances_and_stock(){
    use soroban_sdk::testutils::{Address as _,Ledger};
    let env=Env::default();env.mock_all_auths();env.ledger().set_timestamp(1000);
    let id=register_world(&env,StakeConfig::Disabled,ReviewConfig::Disabled);let c=WorldClient::new(&env,&id);
    let buyer=Address::generate(&env);let chef=Address::generate(&env);let craft=Address::generate(&env);
    for (a,name,role) in [(&buyer,"MarketFarmer",Role::Farmer),(&chef,"MarketChef",Role::Chef),(&craft,"MarketCraft",Role::Craftsman)]{
        c.create_character(a,&String::from_str(&env,name),&Gender::Female);c.start_profession(a,&role);
    }
    let wheat=Symbol::new(&env,"wheat");let parts=Symbol::new(&env,"parts");let eggs=Symbol::new(&env,"eggs");
    let o=c.create_order(&buyer,&wheat,&2,&10,&60,&false);
    let p=c.player(&buyer).unwrap();assert_eq!((p.coin,p.locked_coin,p.order_reserved),(10,10,2));
    assert!(c.try_accept_order(&buyer,&o).is_err());
    c.accept_order(&chef,&o);assert!(c.try_cancel_order(&buyer,&o).is_err());
    assert!(c.try_deliver_order(&craft,&o).is_err());
    c.deliver_order(&chef,&o);assert!(c.try_deliver_order(&chef,&o).is_err());
    assert_eq!(commerce(&c).order(&o).unwrap().status,MarketStatus::Completed);
    let p=c.player(&buyer).unwrap();assert_eq!((p.coin,p.locked_coin,p.order_reserved),(10,0,0));assert_eq!(p.inventory.get(wheat.clone()),Some(2));
    assert_eq!(c.player(&chef).unwrap().coin,30);
    let custom=c.create_order(&buyer,&parts,&1,&5,&60,&true);
    assert!(c.try_accept_order(&chef,&custom).is_err());c.accept_order(&craft,&custom);
    c.release_order(&craft,&custom);c.accept_order(&craft,&custom);
    env.ledger().set_timestamp(1060);c.expire_order(&custom);
    assert_eq!(c.player(&buyer).unwrap().coin,10);assert_eq!(c.player(&craft).unwrap().accepted_orders,0);
    let b=c.create_barter(&buyer,&wheat,&eggs,&1,&1,&60);
    assert_eq!(c.player(&buyer).unwrap().barter_locked,1);assert!(c.try_accept_barter(&buyer,&b).is_err());
    c.accept_barter(&chef,&b);assert!(c.try_accept_barter(&chef,&b).is_err());
    let p=c.player(&buyer).unwrap();assert_eq!(p.inventory.get(eggs.clone()),Some(1));assert_eq!(p.barter_locked,0);
    let b=c.create_barter(&buyer,&eggs,&wheat,&1,&1,&60);c.cancel_barter(&buyer,&b);
    assert_eq!(c.player(&buyer).unwrap().inventory.get(eggs),Some(1));
    assert_eq!(c.coin_issued(),60);assert_eq!(c.coin_spent(),0);assert_eq!(c.coin_outstanding(),60);
}

#[test]
fn starter_nft_ownership_and_locked_transfer(){
    use soroban_sdk::testutils::Address as _;
    let env=Env::default();env.mock_all_auths();
    let id=register_world(&env,StakeConfig::Disabled,ReviewConfig::Disabled);let c=WorldClient::new(&env,&id);
    let a=Address::generate(&env);let b=Address::generate(&env);
    c.create_character(&a,&String::from_str(&env,"NftRanch"),&Gender::Female);let p=c.player(&a).unwrap();
    assert_eq!(c.balance(&a),1);
    assert_eq!(c.owner_of(&p.character_nft),a);
    assert_eq!(c.asset(&p.character_nft).unwrap().class,AssetClass::Character);
    c.start_profession(&a,&Role::Rancher);let p=c.player(&a).unwrap();
    assert_eq!(c.balance(&a),6);
    assert_eq!(c.owner_of(&p.property_nft),a);
    assert_eq!(c.asset(&p.property_nft).unwrap().class,AssetClass::Property);
    for (_,tid) in p.tool_nfts.iter(){assert_eq!(c.owner_of(&tid),a);assert_eq!(c.asset(&tid).unwrap().class,AssetClass::Tool);}
    for (_,tid) in p.animal_nfts.iter(){assert_eq!(c.owner_of(&tid),a);assert_eq!(c.asset(&tid).unwrap().class,AssetClass::Animal);}
    assert!(c.try_transfer(&a,&b,&p.character_nft).is_err());
    assert!(c.try_transfer_from(&a,&a,&b,&p.property_nft).is_err());
    assert!(c.try_approve(&a,&b,&p.property_nft,&100).is_err());
    assert!(c.try_approve_for_all(&a,&b,&100).is_err());
    assert!(c.try_start_profession(&a,&Role::Farmer).is_err());
    assert_eq!(c.balance(&a),6);assert_eq!(c.balance(&b),0);
    assert_eq!(c.player(&a).unwrap(),p);
}

#[test]
fn productive_nft_listing_moves_state_and_conserves_coin(){
    use soroban_sdk::testutils::{Address as _,Ledger};
    let env=Env::default();env.mock_all_auths();env.ledger().set_timestamp(1000);
    let id=register_world(&env,StakeConfig::Disabled,ReviewConfig::Disabled);let c=WorldClient::new(&env,&id);
    let a=Address::generate(&env);let b=Address::generate(&env);
    for (who,name) in [(&a,"RanchSeller"),(&b,"RanchBuyer")]{
        c.create_character(who,&String::from_str(&env,name),&Gender::Female);c.start_profession(who,&Role::Rancher);
    }
    let p=c.player(&a).unwrap();let hen=p.animal_nfts.get(0).unwrap();
    let feed=Symbol::new(&env,"poultryFeed");
    c.animal_action(&a,&0,&AnimalAction::Water,&feed);
    c.animal_action(&a,&0,&AnimalAction::Feed,&feed);
    assert!(c.try_list_nft(&a,&hen,&7,&60).is_err());
    env.ledger().set_timestamp(1060);
    c.animal_action(&a,&0,&AnimalAction::Collect,&feed);c.animal_action(&a,&0,&AnimalAction::Manure,&feed);
    let before=c.player(&a).unwrap().animals.get(0).unwrap();
    let nonce=c.list_nft(&a,&hen,&7,&60);
    assert!(c.try_transfer(&a,&b,&hen).is_err());
    assert!(c.try_animal_action(&a,&0,&AnimalAction::Water,&feed).is_err());
    assert!(c.try_buy_nft(&b,&hen,&nonce,&6).is_err());
    c.buy_nft(&b,&hen,&nonce,&7);
    assert_eq!(c.owner_of(&hen),b);assert_eq!(c.player(&b).unwrap().animals.get(2),Some(before));
    assert_eq!(c.player(&a).unwrap().animal_nfts.get(0),None);
    assert!(c.try_buy_nft(&b,&hen,&nonce,&7).is_err());
    assert_eq!(c.player(&a).unwrap().coin,27);assert_eq!(c.player(&b).unwrap().coin,13);assert_eq!(c.coin_outstanding(),40);
    c.transfer(&b,&a,&hen);assert_eq!(c.owner_of(&hen),a);
}

#[test]
fn craftsman_equipment_mint_sale_and_repair(){
    use soroban_sdk::testutils::{Address as _,Ledger};
    let env=Env::default();env.mock_all_auths();env.ledger().set_timestamp(1000);
    let id=register_world(&env,StakeConfig::Disabled,ReviewConfig::Disabled);let c=WorldClient::new(&env,&id);
    let a=Address::generate(&env);let b=Address::generate(&env);let d=Address::generate(&env);
    for (who,name,role) in [(&a,"ToolMaker",Role::Craftsman),(&b,"ToolFarmer",Role::Farmer),(&d,"ToolHolder",Role::Chef)]{
        c.create_character(who,&String::from_str(&env,name),&Gender::Male);c.start_profession(who,&role);
    }
    let hoe=Symbol::new(&env,"hoe");let parts=Symbol::new(&env,"parts");
    let plank=Symbol::new(&env,"plank");let iron=Symbol::new(&env,"ironIngot");
    assert_eq!(rules(&c).equipment(&hoe).unwrap().max_uses,50);
    assert!(c.try_craft_equipment(&a,&0,&hoe).is_err());
    c.start_job(&a,&0,&plank);c.start_job(&a,&1,&iron);
    assert!(c.try_craft_equipment(&a,&0,&hoe).is_err());
    env.ledger().set_timestamp(1100);c.collect_job(&a,&0);c.collect_job(&a,&1);
    c.craft_equipment(&a,&0,&hoe);
    assert!(c.try_finish_equipment(&a,&0).is_err());
    env.ledger().set_timestamp(1160);let new_tool=c.finish_equipment(&a,&0);
    assert!(c.try_finish_equipment(&a,&0).is_err());
    assert_eq!(c.owner_of(&new_tool),a);assert_eq!(c.player(&a).unwrap().tool_charges.get(hoe.clone()),Some(50));
    let old_tool=c.player(&b).unwrap().tool_nfts.get(hoe.clone()).unwrap();
    let order=c.create_order(&b,&parts,&1,&3,&60,&true);c.accept_order(&a,&order);c.deliver_order(&a,&order);
    assert_eq!(c.repair_equipment(&b,&old_tool),20);
    c.transfer(&b,&d,&old_tool);
    let nonce=c.list_nft(&a,&new_tool,&5,&60);c.buy_nft(&b,&new_tool,&nonce,&5);
    assert_eq!(c.owner_of(&new_tool),b);assert_eq!(c.player(&b).unwrap().tool_charges.get(hoe.clone()),Some(50));
    assert_eq!(c.player(&d).unwrap().tool_charges.get(hoe),Some(20));
    assert_eq!(c.coin_outstanding(),60);
}

#[test]
fn cafe_queue_and_expansion_preserve_economy(){
    use soroban_sdk::testutils::{Address as _,Ledger};
    let e=Env::default();e.mock_all_auths();e.ledger().set_timestamp(1000);
    let id=register_world(&e,StakeConfig::Disabled,ReviewConfig::Disabled);let c=WorldClient::new(&e,&id);
    let chef=Address::generate(&e);let buyer=Address::generate(&e);
    for (a,name,role) in [(&chef,"CafeChef",Role::Chef),(&buyer,"CafeBuyer",Role::Farmer)]{
        c.create_character(a,&String::from_str(&e,name),&Gender::Female);c.start_profession(a,&role);
    }
    let bread=Symbol::new(&e,"bread");let eggs=Symbol::new(&e,"eggs");
    c.start_job(&chef,&0,&bread);c.start_job(&chef,&1,&bread);c.start_job(&chef,&2,&bread);
    e.ledger().set_timestamp(1100);for slot in 0..3{c.collect_job(&chef,&slot);}
    c.cafe_menu(&chef,&bread,&30);c.cafe_open(&chef,&true);
    let ticket=c.cafe_queue(&chef,&bread,&30);
    assert!(c.try_cafe_serve(&chef,&ticket).is_err());
    e.ledger().set_timestamp(1115);c.cafe_serve(&chef,&ticket);
    assert!(c.try_cafe_serve(&chef,&ticket).is_err());
    assert_eq!(c.player(&chef).unwrap().npc_earned,30);
    c.cafe_menu(&chef,&bread,&10);c.cafe_buy(&buyer,&chef,&bread,&10);
    assert_eq!(c.coin_outstanding(),70);assert_eq!(c.player(&buyer).unwrap().coin,10);
    assert_eq!(c.player(&chef).unwrap().coin,60);
    let expansion=c.expand_facility(&chef);
    assert_eq!(c.owner_of(&expansion),chef);assert_eq!(c.player(&chef).unwrap().facility_slots,4);
    assert!(c.try_transfer(&chef,&buyer,&expansion).is_err());
    c.npc_sell(&chef,&eggs,&3,&13);
    assert_eq!(c.upgrade_warehouse(&chef),72);
    assert_eq!(c.player(&chef).unwrap().npc_earned,69);
    assert_eq!(c.coin_issued(),109);assert_eq!(c.coin_spent(),90);assert_eq!(c.coin_outstanding(),19);
}

#[test]
fn apiary_nfts_and_species_capacity(){
    use soroban_sdk::testutils::{Address as _,Ledger};
    let e=Env::default();e.mock_all_auths();e.ledger().set_timestamp(1000);
    let id=register_world(&e,StakeConfig::Disabled,ReviewConfig::Disabled);let c=WorldClient::new(&e,&id);
    let ranch=Address::generate(&e);let farmer=Address::generate(&e);
    for (a,name,role) in [(&ranch,"ApiaryRanch",Role::Rancher),(&farmer,"FlowerFarmer",Role::Farmer)]{
        c.create_character(a,&String::from_str(&e,name),&Gender::Female);c.start_profession(a,&role);
    }
    let hen=Symbol::new(&e,"hen");let cow=Symbol::new(&e,"cow");let bee=Symbol::new(&e,"beeColony");
    assert_eq!(c.ranch_capacity(&ranch,&hen),3);assert_eq!(c.ranch_capacity(&ranch,&cow),3);assert_eq!(c.ranch_capacity(&ranch,&bee),3);
    assert!(c.try_buy_colony(&farmer).is_err());assert!(c.try_ranch_expand(&ranch,&bee).is_err());
    let feed=Symbol::new(&e,"poultryFeed");let flower=Symbol::new(&e,"flower");let seed=Symbol::new(&e,"flowerSeed");
    c.npc_buy(&farmer,&seed,&1,&5);c.crop_action(&farmer,&CropAction::Plant,&flower);
    c.animal_action(&ranch,&0,&AnimalAction::Water,&feed);c.animal_action(&ranch,&0,&AnimalAction::Feed,&feed);
    e.ledger().set_timestamp(1060);c.animal_action(&ranch,&0,&AnimalAction::Collect,&feed);
    c.npc_sell(&ranch,&Symbol::new(&e,"eggs"),&2,&13);
    let hive=c.buy_hive(&ranch);let colony=c.buy_colony(&ranch);assert_eq!(c.owner_of(&colony),ranch);
    c.assign_colony(&ranch,&colony,&hive);assert!(c.try_list_nft(&ranch,&hive,&4,&60).is_err());assert!(c.try_list_nft(&ranch,&colony,&4,&60).is_err());c.apiary_water(&ranch,&2);
    assert!(c.try_bee_action(&ranch,&colony,&BeeAction::Feed).is_err());
    e.ledger().set_timestamp(1120);c.crop_action(&farmer,&CropAction::Harvest,&flower);
    let order=c.create_order(&ranch,&flower,&1,&2,&60,&false);c.accept_order(&farmer,&order);c.deliver_order(&farmer,&order);
    c.bee_action(&ranch,&colony,&BeeAction::Feed);
    assert!(c.try_unassign_colony(&ranch,&colony).is_err());assert!(c.try_bee_action(&ranch,&colony,&BeeAction::Honey).is_err());
    e.ledger().set_timestamp(1195);c.bee_action(&ranch,&colony,&BeeAction::Honey);c.bee_action(&ranch,&colony,&BeeAction::Wax);
    let p=c.player(&ranch).unwrap();
    assert_eq!(p.inventory.get(Symbol::new(&e,"honey")),Some(2));assert_eq!(p.inventory.get(Symbol::new(&e,"beeswax")),Some(1));
    assert!(c.try_bee_action(&ranch,&colony,&BeeAction::Honey).is_err());
    c.unassign_colony(&ranch,&colony);
    let n=c.list_nft(&ranch,&hive,&4,&60);assert!(c.try_assign_colony(&ranch,&colony,&hive).is_err());c.cancel_nft(&ranch,&hive,&n);
    assert_eq!(c.coin_issued(),66);assert_eq!(c.coin_spent(),43);assert_eq!(c.coin_outstanding(),23);
}

#[test]
fn breeding_reserves_capacity_and_mints_only_after_incubation(){
    use soroban_sdk::testutils::{Address as _,Ledger};
    let e=Env::default();e.mock_all_auths();e.ledger().set_timestamp(1000);
    let id=register_world(&e,StakeConfig::Disabled,ReviewConfig::Disabled);let c=WorldClient::new(&e,&id);
    let a=Address::generate(&e);c.create_character(&a,&String::from_str(&e,"BreedRanch"),&Gender::Female);c.start_profession(&a,&Role::Rancher);
    let hen=Symbol::new(&e,"hen");let feed=Symbol::new(&e,"poultryFeed");let eggs=Symbol::new(&e,"eggs");
    let mother=c.player(&a).unwrap().animal_nfts.get(0).unwrap();
    let father=c.buy_breeding_male(&a,&hen);
    c.animal_action(&a,&0,&AnimalAction::Water,&feed);c.animal_action(&a,&0,&AnimalAction::Feed,&feed);
    e.ledger().set_timestamp(1060);c.animal_action(&a,&0,&AnimalAction::Collect,&feed);c.animal_action(&a,&0,&AnimalAction::Manure,&feed);
    c.npc_sell(&a,&eggs,&1,&13);
    c.start_breeding(&a,&mother,&father);
    assert!(c.try_list_nft(&a,&mother,&5,&60).is_err());
    assert!(c.try_buy_animal(&a,&hen).is_err());
    assert!(c.try_finish_breeding(&a,&hen).is_err());
    e.ledger().set_timestamp(4660);let child=c.finish_breeding(&a,&hen);
    assert_eq!(c.owner_of(&child),a);
    let p=c.player(&a).unwrap();let slot=p.animal_nfts.iter().find(|(_,id)|*id==child).unwrap().0;
    let state=p.animals.get(slot).unwrap();assert_eq!(state.mature_at,91060);assert_eq!(state.growth_feeds,0);
    assert!(p.breeding.is_empty());assert!(c.try_finish_breeding(&a,&hen).is_err());
    c.animal_action(&a,&slot,&AnimalAction::Water,&feed);c.animal_action(&a,&slot,&AnimalAction::Feed,&feed);
    assert_eq!(c.player(&a).unwrap().animals.get(slot).unwrap().ready,0);
    assert_eq!(c.coin_outstanding(),15);
}

#[test]
fn land_expansion_weather_and_compost(){
    use soroban_sdk::testutils::{Address as _,Ledger};
    let e=Env::default();e.mock_all_auths();e.ledger().set_timestamp(1000);
    let id=register_world(&e,StakeConfig::Disabled,ReviewConfig::Disabled);let c=WorldClient::new(&e,&id);
    let a=Address::generate(&e);let b=Address::generate(&e);
    c.create_character(&a,&String::from_str(&e,"LandFarmer"),&Gender::Female);c.start_profession(&a,&Role::Farmer);
    c.create_character(&b,&String::from_str(&e,"CompostRanch"),&Gender::Male);c.start_profession(&b,&Role::Rancher);
    let wheat=Symbol::new(&e,"wheat");let corn=Symbol::new(&e,"corn");
    assert!(c.try_expand_land(&a).is_err());assert!(c.try_field_action(&a,&1,&CropAction::Plant,&wheat).is_err());
    for i in 0..4u64{e.ledger().set_timestamp(1000+i*60);c.crop_action(&a,&CropAction::Plant,&wheat);e.ledger().set_timestamp(1050+i*60);c.crop_action(&a,&CropAction::Harvest,&wheat);}
    c.npc_sell(&a,&wheat,&8,&6);
    let land=c.expand_land(&a);assert_eq!(c.owner_of(&land),a);
    c.field_action(&a,&1,&CropAction::Plant,&corn);
    c.crop_action(&a,&CropAction::Plant,&wheat);
    let p=c.player(&a).unwrap();assert!(matches!(p.crop,CropState::Active(_)));assert!(matches!(p.extra_crops.get(1),Some(CropState::Active(_))));
    assert_eq!(rules(&c).weather().0,Weather::Rain);assert_eq!(c.field_environment(&a,&1).unwrap().fertility,70);
    let feed=Symbol::new(&e,"poultryFeed");c.animal_action(&b,&0,&AnimalAction::Water,&feed);c.animal_action(&b,&0,&AnimalAction::Feed,&feed);
    e.ledger().set_timestamp(1330);c.animal_action(&b,&0,&AnimalAction::Manure,&feed);
    c.start_compost(&b,&1,&0);assert!(c.try_collect_compost(&b).is_err());
    e.ledger().set_timestamp(1390);c.collect_compost(&b);assert!(c.try_collect_compost(&b).is_err());
    assert_eq!(c.player(&b).unwrap().inventory.get(Symbol::new(&e,"fertilizer")),Some(1));
}

#[test]
fn referrals_are_immutable_and_wardrobe_is_cosmetic_only(){
    use soroban_sdk::testutils::Address as _;
    let e=Env::default();e.mock_all_auths();let id=register_world(&e,StakeConfig::Disabled,ReviewConfig::Disabled);let c=WorldClient::new(&e,&id);
    let a=Address::generate(&e);let b=Address::generate(&e);let d=Address::generate(&e);
    c.create_character(&a,&String::from_str(&e,"ReferralOne"),&Gender::Female);
    assert!(c.try_create_character_ref(&b,&String::from_str(&e,"ReferralTwo"),&Gender::Male,&3).is_err());
    c.create_character_ref(&b,&String::from_str(&e,"ReferralTwo"),&Gender::Male,&1);
    assert!(c.try_create_character_ref(&b,&String::from_str(&e,"ReferralTwo"),&Gender::Male,&0).is_err());
    c.create_character_ref(&d,&String::from_str(&e,"ReferralThree"),&Gender::Male,&1);
    assert_eq!(c.referral(&b).unwrap().parent,1);assert_eq!(c.referral(&a).unwrap().invited,2);
    let page=c.referral_history(&a,&0,&1);assert_eq!((page.total,page.next),(2,1));assert_eq!(page.children.get(0).unwrap().id,2);
    let pack=Symbol::new(&e,"founder");assert_eq!(rules(&c).cosmetic_pack(&pack).unwrap().2.len(),9);
    let before=c.player(&a).unwrap();
    e.as_contract(&id,||social::mint_pack(&e,&a,&pack).unwrap());
    assert_eq!(c.player(&a).unwrap(),before);
    let w=c.wardrobe(&a);let cape=w.items.iter().find(|(_,k)|*k==Symbol::new(&e,"founderCape")).unwrap().0;
    let badge=w.items.iter().find(|(_,k)|*k==Symbol::new(&e,"founderBadge")).unwrap().0;
    c.equip_cosmetic(&a,&cape);assert!(c.try_transfer(&a,&b,&cape).is_err());
    c.unequip_cosmetic(&a,&5);c.transfer(&a,&b,&cape);
    assert_eq!(c.owner_of(&cape),b);assert!(c.try_transfer(&a,&b,&badge).is_err());
    assert!(c.try_equip_cosmetic(&a,&cape).is_err());
    assert!(e.as_contract(&id,||social::mint_pack(&e,&a,&pack)).is_err());
    assert_eq!(c.coin_outstanding(),0);
}

#[test]
fn referral_storage_does_not_overwrite_nft_owners(){
    use soroban_sdk::testutils::Address as _;
    let e=Env::default();e.mock_all_auths();let id=register_world(&e,StakeConfig::Disabled,ReviewConfig::Disabled);let c=WorldClient::new(&e,&id);
    let a=Address::generate(&e);let b=Address::generate(&e);
    c.create_character(&a,&String::from_str(&e,"NamespaceA"),&Gender::Female);
    c.start_profession(&a,&Role::Farmer);let p=c.player(&a).unwrap();
    c.create_character_ref(&b,&String::from_str(&e,"NamespaceB"),&Gender::Male,&1);
    assert_eq!(c.owner_of(&p.property_nft),a);
    assert_eq!(c.referral(&b).unwrap().parent,1);
    c.crop_action(&a,&CropAction::Plant,&Symbol::new(&e,"wheat"));
}
#[test]
fn daily_request_requires_production_and_cross_role_trade(){
    use soroban_sdk::testutils::{Address as _,Ledger};
    let e=Env::default();e.mock_all_auths();e.ledger().set_timestamp(1000);
    let id=register_world(&e,StakeConfig::Disabled,ReviewConfig::Disabled);let c=WorldClient::new(&e,&id);
    let chef=Address::generate(&e);let farmer=Address::generate(&e);
    c.create_character(&chef,&String::from_str(&e,"DailyChef"),&Gender::Female);c.start_profession(&chef,&Role::Chef);
    c.create_character(&farmer,&String::from_str(&e,"DailyFarmer"),&Gender::Male);c.start_profession(&farmer,&Role::Farmer);
    let req=c.daily_request(&chef).unwrap();
    assert!(c.try_complete_daily(&chef,&req.day,&req.item).is_err());
    let bread=Symbol::new(&e,"bread");c.start_job(&chef,&0,&bread);c.start_job(&chef,&1,&req.item);
    e.ledger().set_timestamp(1100);c.collect_job(&chef,&0);c.collect_job(&chef,&1);
    let order=c.create_order(&farmer,&bread,&1,&5,&60,&false);c.accept_order(&chef,&order);c.deliver_order(&chef,&order);
    c.complete_daily(&chef,&req.day,&req.item);assert!(c.try_complete_daily(&chef,&req.day,&req.item).is_err());
    assert!(c.try_claim_daily(&chef,&req.day).is_err());
    let prior=c.coin_outstanding();
    e.ledger().set_timestamp(86400);assert_eq!(c.claim_daily(&chef,&req.day),3);
    assert_eq!(c.coin_outstanding(),prior+3);assert!(c.try_claim_daily(&chef,&req.day).is_err());
    assert_eq!(c.daily_allocation(&req.day).unwrap().remaining,0);
}

#[test]
fn wealth_rank_tracks_decreases_and_escrow(){
    use soroban_sdk::testutils::Address as _;
    let e=Env::default();e.mock_all_auths();let id=register_world(&e,StakeConfig::Disabled,ReviewConfig::Disabled);let c=WorldClient::new(&e,&id);
    let a=Address::generate(&e);let b=Address::generate(&e);let d=Address::generate(&e);
    for (o,name,role) in [(&a,"RankFarmer",Role::Farmer),(&b,"RankChef",Role::Chef),(&d,"RankCraft",Role::Craftsman)]{
        c.create_character(o,&String::from_str(&e,name),&Gender::Female);c.start_profession(o,&role);
    }
    let w=Symbol::new(&e,"Wealth");let eggs=Symbol::new(&e,"eggs");let wheat=Symbol::new(&e,"wheat");
    assert_eq!(ranking(&c).page(&w,&0,&0,&3).get(0).unwrap().owner,a);
    c.npc_sell(&b,&eggs,&1,&13);assert_eq!(c.rank_position(&b,&w,&0).unwrap().position,1);
    let order=c.create_order(&b,&wheat,&1,&10,&60,&false);assert_eq!(c.rank_position(&b,&w,&0).unwrap().points,33);
    c.cancel_order(&b,&order);c.npc_buy(&b,&wheat,&2,&7);
    let rows=ranking(&c).page(&w,&0,&0,&3);assert_eq!(rows.len(),3);
    assert_eq!(rows.get(0).unwrap().owner,a);assert_eq!(rows.get(1).unwrap().owner,d);
    assert_eq!(c.rank_position(&b,&w,&0).unwrap().position,3);
}

#[test]
fn staking_exact_allowance_and_principal_withdrawal(){
    use soroban_sdk::testutils::{Address as _,Ledger};
    let e=Env::default();e.ledger().set_timestamp(1000);e.mock_all_auths();
    let admin=Address::generate(&e);let registrar=Address::generate(&e);let owner=Address::generate(&e);
    let token_id=e.register(grow_stellar::GrowToken,(admin,registrar,2000u64));
    let grow=grow_stellar::GrowTokenClient::new(&e,&token_id);
    let pool=Symbol::new(&e,"public_presale");grow.register_grant(&pool,&owner,&(1000_000_000i128));
    e.ledger().set_timestamp(2000);assert_eq!(grow.claim_grant(&pool,&owner),100_000_000);
    let id=register_world(&e,StakeConfig::Token(token_id.clone()),ReviewConfig::Disabled);let c=WorldClient::new(&e,&id);
    c.create_character(&owner,&String::from_str(&e,"StakeFarmer"),&Gender::Female);c.start_profession(&owner,&Role::Farmer);
    let n=10_000_000i128;
    assert!(c.try_stake_grow(&owner,&n).is_err());
    grow.approve(&owner,&c.settlement_contract(),&n,&1000);
    let pos=c.stake_grow(&owner,&n);assert_eq!(settlement(&c).custody().unwrap().principal,n);
    assert_eq!(grow.balance(&c.settlement_contract()),n);assert_eq!(grow.allowance(&owner,&c.settlement_contract()),0);
    assert!(c.try_stake_grow(&owner,&n).is_err());assert!(settlement(&c).try_unstake(&owner,&n,&pos.unlock).is_err());
    e.ledger().set_timestamp(pos.unlock);
    e.set_auths(&[]);assert!(settlement(&c).try_unstake(&owner,&n,&pos.unlock).is_err());assert_eq!(settlement(&c).custody().unwrap().principal,n);
    e.mock_all_auths();settlement(&c).unstake(&owner,&n,&pos.unlock);
    assert_eq!(grow.balance(&owner),100_000_000);assert_eq!(settlement(&c).custody().unwrap().principal,0);
    assert!(settlement(&c).try_unstake(&owner,&n,&pos.unlock).is_err());assert_eq!(grow.total_supply(),100_000_000_000_000);
}

#[test]
fn conversion_never_spends_stake_principal(){
    use soroban_sdk::testutils::{Address as _,Ledger};
    let e=Env::default();e.mock_all_auths();e.ledger().set_timestamp(1000);
    let owner=Address::generate(&e);
    let token_id=e.register(grow_stellar::GrowToken,(Address::generate(&e),Address::generate(&e),2000u64));
    let grow=grow_stellar::GrowTokenClient::new(&e,&token_id);
    let pool=Symbol::new(&e,"public_presale");grow.register_grant(&pool,&owner,&1_000_000_000i128);
    e.ledger().set_timestamp(2000);grow.claim_grant(&pool,&owner);
    let id=register_world(&e,StakeConfig::TestSettlement(token_id.clone()),ReviewConfig::Disabled);let c=WorldClient::new(&e,&id);
    c.create_character(&owner,&String::from_str(&e,"ConvertFarmer"),&Gender::Female);c.start_profession(&owner,&Role::Farmer);
    grow.approve(&owner,&c.settlement_contract(),&10_000_000,&1000);let pos=c.stake_grow(&owner,&10_000_000);
    assert!(c.conversion_quote(&owner,&1).is_none());
    grow.approve(&owner,&c.settlement_contract(),&1000,&1000);settlement(&c).fund(&owner,&1000);
    let q=c.conversion_quote(&owner,&10).unwrap();assert_eq!(q.amount,1000);
    assert_eq!(c.convert_coin(&owner,&10,&q.amount,&q.nonce),1000);
    assert!(c.try_convert_coin(&owner,&10,&q.amount,&q.nonce).is_err());
    let custody=settlement(&c).custody().unwrap();assert_eq!((custody.principal,custody.conversion,custody.balance),(10_000_000,0,10_000_000));
    assert_eq!(settlement(&c).state().coin_spent,10);assert_eq!(c.coin_outstanding(),10);
    e.ledger().set_timestamp(pos.unlock);settlement(&c).unstake(&owner,&pos.amount,&pos.unlock);
    assert_eq!(grow.balance(&owner),100_000_000);assert_eq!(grow.total_supply(),100_000_000_000_000);
}
#[test]
fn stake_reward_captures_eligibility_and_separate_recycling(){
    use soroban_sdk::testutils::{Address as _,Ledger};
    let e=Env::default();e.mock_all_auths();e.ledger().set_timestamp(1000);
    let chef=Address::generate(&e);let farmer=Address::generate(&e);
    let token_id=e.register(grow_stellar::GrowToken,(Address::generate(&e),Address::generate(&e),2000u64));
    let grow=grow_stellar::GrowTokenClient::new(&e,&token_id);
    let pool=Symbol::new(&e,"public_presale");grow.register_grant(&pool,&chef,&1_000_000_000i128);
    e.ledger().set_timestamp(2000);grow.claim_grant(&pool,&chef);
    let id=register_world(&e,StakeConfig::Token(token_id),ReviewConfig::Disabled);let c=WorldClient::new(&e,&id);
    c.create_character(&chef,&String::from_str(&e,"BonusChef"),&Gender::Female);c.start_profession(&chef,&Role::Chef);
    c.create_character(&farmer,&String::from_str(&e,"BonusFarmer"),&Gender::Male);c.start_profession(&farmer,&Role::Farmer);
    grow.approve(&chef,&c.settlement_contract(),&10_000_000,&1000);let pos=c.stake_grow(&chef,&10_000_000);
    e.ledger().set_timestamp(88400);
    let req=c.daily_request(&chef).unwrap();let bread=Symbol::new(&e,"bread");
    c.start_job(&chef,&0,&bread);c.start_job(&chef,&1,&req.item);
    e.ledger().set_timestamp(88500);c.collect_job(&chef,&0);c.collect_job(&chef,&1);
    let order=c.create_order(&farmer,&bread,&1,&5,&60,&false);c.accept_order(&chef,&order);c.deliver_order(&chef,&order);
    let energy=c.player(&chef).unwrap().energy;c.complete_daily(&chef,&req.day,&req.item);
    assert_eq!(c.player(&chef).unwrap().energy,(energy+3).min(100));
    assert!(c.stake_daily_entry(&chef,&req.day).is_some());assert!(c.try_claim_stake_daily(&chef,&req.day).is_err());
    e.ledger().set_timestamp(pos.unlock);settlement(&c).unstake(&chef,&pos.amount,&pos.unlock);
    // No eligible expenditure occurred; zero entitlement is terminal.
    assert_eq!(c.claim_stake_daily(&chef,&req.day),0);assert!(c.try_claim_stake_daily(&chef,&req.day).is_err());
}

#[test]
fn grow_checkout_and_nft_sale_atomic(){
    use soroban_sdk::testutils::{Address as _,Ledger};
    let e=Env::default();e.mock_all_auths();e.ledger().set_timestamp(1000);
    let a=Address::generate(&e);let b=Address::generate(&e);let treasury=Address::generate(&e);
    let token_id=e.register(grow_stellar::GrowToken,(Address::generate(&e),Address::generate(&e),2000u64));
    let grow=grow_stellar::GrowTokenClient::new(&e,&token_id);
    let pool=Symbol::new(&e,"public_presale");
    for o in [&a,&b]{grow.register_grant(&pool,o,&1_000_000_000i128);}
    e.ledger().set_timestamp(2000);for o in [&a,&b]{grow.claim_grant(&pool,o);}
    let id=register_world(&e,StakeConfig::TestCommerce(token_id,treasury.clone()),ReviewConfig::Disabled);let c=WorldClient::new(&e,&id);
    for (o,name,role) in [(&a,"GrowFarmer",Role::Farmer),(&b,"GrowChef",Role::Chef)]{c.create_character(o,&String::from_str(&e,name),&Gender::Female);c.start_profession(o,&role);}
    let pack=Symbol::new(&e,"villageStyle");let price=5_000_000i128;
    assert!(c.try_buy_cosmetic_pack(&a,&pack,&1,&price).is_err());assert_eq!(c.wardrobe(&a).items.len(),0);
    grow.approve(&a,&c.settlement_contract(),&price,&1000);c.buy_cosmetic_pack(&a,&pack,&1,&price);
    assert_eq!(grow.balance(&treasury),price);assert_eq!(c.wardrobe(&a).items.len(),3);
    let nft=c.wardrobe(&a).items.iter().next().unwrap().0;let amount=2_000_000i128;
    let nonce=c.list_grow_nft(&a,&nft,&amount,&60);assert!(c.try_equip_cosmetic(&a,&nft).is_err());
    assert!(c.try_buy_grow_nft(&b,&nft,&nonce,&amount).is_err());assert_eq!(c.owner_of(&nft),a);
    grow.approve(&b,&c.settlement_contract(),&amount,&1000);c.buy_grow_nft(&b,&nft,&nonce,&amount);
    assert_eq!(c.owner_of(&nft),b);assert_eq!(grow.balance(&a),97_000_000);assert!(c.try_buy_grow_nft(&b,&nft,&nonce,&amount).is_err());
    let k=Symbol::new(&e,"farmerBasic");let cost=15_000_000i128;grow.approve(&a,&c.settlement_contract(),&cost,&1000);
    c.buy_productive_pack(&a,&k,&1,&cost);assert_eq!(c.player(&a).unwrap().land_nfts.len(),2);
    assert_eq!(c.productive_claim(&a).unwrap().amount,cost);assert!(c.try_buy_productive_pack(&a,&k,&1,&cost).is_err());
    assert!(c.productive_pack(&Symbol::new(&e,"farmerPlus")).unwrap().available);
    let lamp=c.lamp(&a).unwrap();c.place_lamp(&a,&lamp.id,&Symbol::new(&e,"plot"),&1);assert!(c.try_transfer(&a,&b,&lamp.id).is_err());c.remove_lamp(&a,&lamp.id);
    assert_eq!(grow.balance(&treasury),20_000_000);assert_eq!(c.coin_outstanding(),40);assert_eq!(settlement(&c).custody().unwrap().balance,0);
}

#[test]
fn fence_nft_protection_and_transfer_guards(){
    use soroban_sdk::testutils::{Address as _,Ledger};
    let e=Env::default();e.mock_all_auths();e.ledger().set_timestamp(1800);
    let id=register_world(&e,StakeConfig::Disabled,ReviewConfig::Disabled);let c=WorldClient::new(&e,&id);
    let a=Address::generate(&e);let b=Address::generate(&e);
    for (o,name,role) in [(&a,"FenceMaker",Role::Craftsman),(&b,"FenceFarmer",Role::Farmer)]{c.create_character(o,&String::from_str(&e,name),&Gender::Female);c.start_profession(o,&role);}
    let fence=Symbol::new(&e,"fence");let wheat=Symbol::new(&e,"wheat");c.start_job(&a,&0,&fence);
    assert!(c.try_finish_fence(&a,&0).is_err());
    e.ledger().set_timestamp(1860);assert!(c.try_collect_job(&a,&0).is_err());let token=c.finish_fence(&a,&0);
    let n=c.list_nft(&a,&token,&4,&60);c.buy_nft(&b,&token,&n,&4);
    assert_eq!(c.owner_of(&token),b);c.install_fence(&b,&token,&0);
    assert!(c.try_list_nft(&b,&token,&4,&60).is_err());assert!(c.try_transfer(&b,&a,&token).is_err());
    c.crop_action(&b,&CropAction::Plant,&wheat);e.ledger().set_timestamp(1980);
    assert!(!c.field_environment(&b,&0).unwrap().pests);
    c.remove_fence(&b,&token,&0);assert!(c.field_environment(&b,&0).unwrap().pests);
    c.transfer(&b,&a,&token);assert_eq!(c.owner_of(&token),a);assert_eq!(c.coin_outstanding(),40);
}

#[test]
fn reviewed_referral_only_rewards_independent_completed_orders(){
    use soroban_sdk::testutils::{Address as _,Ledger};
    let e=Env::default();e.mock_all_auths();e.ledger().set_timestamp(1000);
    let reviewer=Address::generate(&e);let parent=Address::generate(&e);let child=Address::generate(&e);
    let b=Address::generate(&e);let d=Address::generate(&e);
    let id=register_world(&e,StakeConfig::Disabled,ReviewConfig::Reviewer(reviewer));
    let c=WorldClient::new(&e,&id);
    c.create_character(&parent,&String::from_str(&e,"ReferralParent"),&Gender::Female);c.start_profession(&parent,&Role::Rancher);
    c.create_character_ref(&child,&String::from_str(&e,"ReferralChild"),&Gender::Female,&1);c.start_profession(&child,&Role::Farmer);
    for (o,name,role) in [(&b,"IndependentChef",Role::Chef),(&d,"IndependentCraft",Role::Craftsman)]{
        c.create_character(o,&String::from_str(&e,name),&Gender::Female);c.start_profession(o,&role);
    }
    c.record_referral_review(&child,&1,&ReviewDecision::Approved,&1100);
    assert!(c.try_qualify_referral(&child).is_err());
    let wheat=Symbol::new(&e,"wheat");c.crop_action(&child,&CropAction::Plant,&wheat);
    e.ledger().set_timestamp(1060);c.crop_action(&child,&CropAction::Harvest,&wheat);
    for o in [&b,&d]{let n=c.create_order(o,&wheat,&1,&2,&60,&false);c.accept_order(&child,&n);c.deliver_order(&child,&n);}
    assert!(c.referral_evidence(&child).unwrap().ready_for_review);
    e.ledger().set_timestamp(1100);assert!(c.try_qualify_referral(&child).is_err());
    assert!(c.try_record_referral_review(&child,&1,&ReviewDecision::Approved,&1200).is_err());
    c.record_referral_review(&child,&2,&ReviewDecision::Approved,&1200);
    let supply=c.coin_outstanding();c.qualify_referral(&child);assert!(c.try_qualify_referral(&child).is_err());
    let r=c.referral_rewards(&parent);assert_eq!((r.valid,r.weekly,r.points),(1,1,1));
    assert_eq!(c.rank_position(&parent,&Symbol::new(&e,"AllTimeReferral"),&0).unwrap().points,1);
    assert!(c.try_claim_referral_cosmetic(&parent,&Symbol::new(&e,"referral_banner")).is_err());
    assert_eq!(c.coin_outstanding(),supply);
}

#[test]
fn weekly_cash_and_unique_trade_peer_ranking(){
    use soroban_sdk::testutils::{Address as _,Ledger};
    let e=Env::default();e.mock_all_auths();e.ledger().set_timestamp(1000);
    let id=register_world(&e,StakeConfig::Disabled,ReviewConfig::Disabled);let c=WorldClient::new(&e,&id);
    let a=Address::generate(&e);let b=Address::generate(&e);
    c.create_character(&a,&String::from_str(&e,"CashFarmer"),&Gender::Male);c.start_profession(&a,&Role::Farmer);
    c.create_character(&b,&String::from_str(&e,"CashChef"),&Gender::Female);c.start_profession(&b,&Role::Chef);
    let earnings=Symbol::new(&e,"WeeklyEarnings");let community=Symbol::new(&e,"Community");let wheat=Symbol::new(&e,"wheat");
    c.npc_buy(&a,&Symbol::new(&e,"seed"),&1,&4);
    assert_eq!(c.rank_position(&a,&earnings,&0).unwrap().points,-4);
    let cancelled=c.create_order(&a,&wheat,&1,&2,&60,&false);
    c.cancel_order(&a,&cancelled);
    assert_eq!(c.rank_position(&a,&earnings,&0).unwrap().points,-4);
    for _ in 0..2{
        let n=c.create_order(&a,&wheat,&1,&2,&60,&false);c.accept_order(&b,&n);c.deliver_order(&b,&n);
    }
    assert_eq!(c.rank_position(&a,&earnings,&0).unwrap().points,-8);
    assert_eq!(c.rank_position(&b,&earnings,&0).unwrap().points,4);
    assert_eq!(c.rank_position(&a,&community,&0).unwrap().points,1);
    assert_eq!(c.rank_position(&b,&community,&0).unwrap().points,1);
    assert!(ranking(&c).try_finalize(&earnings,&0).is_err());
    e.ledger().set_timestamp(604800);
    assert_eq!(ranking(&c).finalize(&earnings,&0).unwrap().owner,b);
    assert_eq!(ranking(&c).wins(&b,&earnings),1);assert!(ranking(&c).try_finalize(&earnings,&0).is_err());
    assert!(ranking(&c).page(&earnings,&1,&0,&10).is_empty());
    assert_eq!(c.rank_position(&a,&earnings,&0).unwrap().points,-8);
}

#[test]
fn expansion_and_apiary_transfers_reserve_capacity(){
    use soroban_sdk::testutils::{Address as _,Ledger};
    let e=Env::default();e.mock_all_auths();e.ledger().set_timestamp(1000);
    let id=register_world(&e,StakeConfig::Disabled,ReviewConfig::Disabled);let c=WorldClient::new(&e,&id);
    let a=Address::generate(&e);let b=Address::generate(&e);let f=Address::generate(&e);let h=Address::generate(&e);
    for (o,n,role) in [(&a,"MoveRanchOne",Role::Rancher),(&b,"MoveRanchTwo",Role::Rancher),(&f,"MoveFarmOne",Role::Farmer),(&h,"MoveFarmTwo",Role::Farmer)]{c.create_character(o,&String::from_str(&e,n),&Gender::Male);c.start_profession(o,&role);}
    // Native fixture funding uses the actual checked Coin issuance ledger.
    e.as_contract(&id,||{for o in [&a,&f]{let mut p=player::read(&e,o).unwrap();player::credit_coin(&mut p,200).unwrap();player::record_issue(&e,200).unwrap();player::save(&e,o,&p);}});
    let land=c.expand_land(&f);let land2=c.expand_land(&f);
    assert!(c.try_list_nft(&f,&land,&3,&60).is_err());
    let nonce=c.list_nft(&f,&land2,&3,&60);
    assert!(c.try_field_action(&f,&2,&CropAction::Plant,&Symbol::new(&e,"wheat")).is_err());
    assert!(c.try_expand_land(&f).is_err());
    c.buy_nft(&h,&land2,&nonce,&3);assert_eq!(c.owner_of(&land2),h);assert_eq!(c.player(&h).unwrap().land_nfts.get(1),Some(land2));
    let bee=Symbol::new(&e,"beeColony");let right=c.ranch_expand(&a,&bee);
    let hive=c.buy_hive(&a);let colony=c.buy_colony(&a);
    let n=c.list_nft(&a,&right,&5,&60);assert_eq!(c.ranch_capacity(&a,&bee),3);
    c.buy_nft(&b,&right,&n,&5);assert_eq!(c.ranch_capacity(&b,&bee),6);
    c.transfer(&a,&b,&hive);c.transfer(&a,&b,&colony);
    assert_eq!(c.owner_of(&colony),b);c.assign_colony(&b,&colony,&hive);
    assert!(c.try_transfer(&b,&a,&hive).is_err());assert!(c.try_transfer(&b,&a,&colony).is_err());
    assert_eq!(c.coin_outstanding(),262);
}

#[test]
fn paid_repair_and_cafe_dining_conserve_coin(){
    use soroban_sdk::testutils::{Address as _,Ledger};
    let e=Env::default();e.mock_all_auths();e.ledger().set_timestamp(1000);
    let id=register_world(&e,StakeConfig::Disabled,ReviewConfig::Disabled);let c=WorldClient::new(&e,&id);
    let a=Address::generate(&e);let b=Address::generate(&e);let d=Address::generate(&e);
    for (o,name,role) in [(&a,"RepairFarmer",Role::Farmer),(&b,"RepairMaker",Role::Craftsman),(&d,"DiningChef",Role::Chef)]{c.create_character(o,&String::from_str(&e,name),&Gender::Female);c.start_profession(o,&role);}
    let tool=c.player(&a).unwrap().tool_nfts.get(Symbol::new(&e,"hoe")).unwrap();
    c.set_repair_price(&b,&4);
    let q=c.repair_quote(&b,&tool).unwrap();assert_eq!(q.uses,10);
    assert_eq!(c.buy_repair(&a,&b,&tool,&q.price,&q.nonce,&q.uses),20);
    assert!(c.try_buy_repair(&a,&b,&tool,&q.price,&q.nonce,&q.uses).is_err());
    assert_eq!(c.player(&b).unwrap().inventory.get(Symbol::new(&e,"parts")),Some(1));
    let bread=Symbol::new(&e,"bread");c.start_job(&d,&0,&bread);e.ledger().set_timestamp(1100);c.collect_job(&d,&0);
    c.crop_action(&a,&CropAction::Plant,&Symbol::new(&e,"wheat"));
    c.cafe_menu(&d,&bread,&5);c.cafe_open(&d,&true);
    let before=c.player(&a).unwrap().satiety;c.cafe_dine(&a,&d,&bread,&5);
    assert_eq!(c.player(&a).unwrap().satiety,(before+30).min(100));
    assert_eq!(c.player(&a).unwrap().inventory.get(bread.clone()),None);
    assert!(c.try_cafe_dine(&a,&d,&bread,&5).is_err());
    assert_eq!(c.coin_outstanding(),60);
}

#[test]
fn authorization_regression_market_and_equipment(){
    use soroban_sdk::testutils::{Address as _,Ledger};
    let e=Env::default();e.ledger().set_timestamp(1000);e.mock_all_auths();
    let id=register_world(&e,StakeConfig::Disabled,ReviewConfig::Disabled);let c=WorldClient::new(&e,&id);
    let a=Address::generate(&e);let b=Address::generate(&e);
    c.create_character(&a,&String::from_str(&e,"AuditFarmer"),&Gender::Female);c.start_profession(&a,&Role::Farmer);
    c.create_character(&b,&String::from_str(&e,"AuditCraft"),&Gender::Male);c.start_profession(&b,&Role::Craftsman);
    let tool=c.player(&a).unwrap().tool_nfts.get(Symbol::new(&e,"hoe")).unwrap();
    c.set_repair_price(&b,&3);
    let q=c.repair_quote(&b,&tool).unwrap();
    let order=c.create_order(&a,&Symbol::new(&e,"parts"),&1,&2,&60,&false);
    let before_a=c.player(&a);let before_b=c.player(&b);
    e.set_auths(&[]);
    assert!(c.try_start_profession(&a,&Role::Chef).is_err());
    assert!(c.try_npc_buy(&a,&Symbol::new(&e,"seed"),&1,&4).is_err());
    assert!(c.try_crop_action(&a,&CropAction::Plant,&Symbol::new(&e,"wheat")).is_err());
    assert!(c.try_transfer(&a,&b,&tool).is_err());
    assert!(c.try_list_nft(&a,&tool,&3,&60).is_err());
    assert!(c.try_cancel_order(&a,&order).is_err());
    assert!(c.try_accept_order(&b,&order).is_err());
    assert!(c.try_set_repair_price(&b,&0).is_err());
    assert!(c.try_buy_repair(&a,&b,&tool,&q.price,&q.nonce,&q.uses).is_err());
    assert_eq!(c.player(&a),before_a);assert_eq!(c.player(&b),before_b);
    assert_eq!(c.owner_of(&tool),a);assert_eq!(c.coin_outstanding(),40);
    e.ledger().set_timestamp(1060);
    c.expire_order(&order); // permissionless expiry, fixed refund recipient
    assert_eq!(c.player(&a).unwrap().coin,20);assert_eq!(c.player(&a).unwrap().locked_coin,0);
}
#[test]
fn workshop_tool_repair_and_transfer_nonce(){
    use soroban_sdk::testutils::Address as _;
    let e=Env::default();e.mock_all_auths();
    let id=register_world(&e,StakeConfig::Disabled,ReviewConfig::Disabled);let c=WorldClient::new(&e,&id);
    let a=Address::generate(&e);let b=Address::generate(&e);
    c.create_character(&a,&String::from_str(&e,"AuditMaker"),&Gender::Female);c.start_profession(&a,&Role::Craftsman);
    c.create_character(&b,&String::from_str(&e,"AuditFarmer"),&Gender::Male);c.start_profession(&b,&Role::Farmer);
    let hammer=Symbol::new(&e,"hammer");let h=c.player(&a).unwrap().tool_nfts.get(hammer.clone()).unwrap();
    assert_eq!(c.repair_equipment(&a,&h),20);assert!(rules(&c).equipment(&hammer).is_none());
    let hoe=c.player(&b).unwrap().tool_nfts.get(Symbol::new(&e,"hoe")).unwrap();
    c.set_repair_price(&a,&2);let old=c.repair_quote(&a,&hoe).unwrap();
    c.transfer(&b,&a,&hoe);c.transfer(&a,&b,&hoe);
    let fresh=c.repair_quote(&a,&hoe).unwrap();assert_eq!(fresh.nonce,old.nonce+2);
    assert!(c.try_buy_repair(&b,&a,&hoe,&old.price,&old.nonce,&old.uses).is_err());
    assert_eq!(c.buy_repair(&b,&a,&hoe,&fresh.price,&fresh.nonce,&fresh.uses),20);
    assert_eq!(c.coin_outstanding(),40);
}

#[test]
fn coin_escrow_state_machine_48_orders(){
    use soroban_sdk::testutils::{Address as _,Ledger};
    let e=Env::default();e.mock_all_auths();e.ledger().set_timestamp(1000);
    let id=register_world(&e,StakeConfig::Disabled,ReviewConfig::Disabled);let c=WorldClient::new(&e,&id);
    let a=Address::generate(&e);let b=Address::generate(&e);
    c.create_character(&a,&String::from_str(&e,"InvariantChef"),&Gender::Female);c.start_profession(&a,&Role::Chef);
    c.create_character(&b,&String::from_str(&e,"InvariantFarmer"),&Gender::Male);c.start_profession(&b,&Role::Farmer);
    let wheat=Symbol::new(&e,"wheat");
    // Transfer the same existing commodity repeatedly; no fixture mint.
    let mut seller=a.clone();let mut buyer=b.clone();
    for i in 0..48u64{
        let now=1000+i*120;e.ledger().set_timestamp(now);
        let before_a=c.player(&a).unwrap();let before_b=c.player(&b).unwrap();
        let n=c.create_order(&buyer,&wheat,&1,&1,&60,&false);
        let p=c.player(&buyer).unwrap();assert_eq!(p.locked_coin,1);assert_eq!(p.order_reserved,1);
        match i%4{
            0=>{c.cancel_order(&buyer,&n);assert!(c.try_cancel_order(&buyer,&n).is_err());},
            1=>{c.accept_order(&seller,&n);e.ledger().set_timestamp(now+60);c.expire_order(&n);assert!(c.try_expire_order(&n).is_err());},
            2=>{c.accept_order(&seller,&n);c.release_order(&seller,&n);c.cancel_order(&buyer,&n);},
            _=>{c.accept_order(&seller,&n);c.deliver_order(&seller,&n);assert!(c.try_deliver_order(&seller,&n).is_err());core::mem::swap(&mut seller,&mut buyer);}
        }
        let pa=c.player(&a).unwrap();let pb=c.player(&b).unwrap();
        assert_eq!(u64::from(pa.coin)+u64::from(pb.coin)+u64::from(pa.locked_coin)+u64::from(pb.locked_coin),c.coin_outstanding());
        assert_eq!(c.coin_issued(),40);assert_eq!(c.coin_spent(),0);
        assert_eq!(pa.inventory.get(wheat.clone()).unwrap_or(0)+pb.inventory.get(wheat.clone()).unwrap_or(0),6);
        for p in [&pa,&pb]{assert_eq!((p.locked_coin,p.order_reserved,p.open_orders,p.accepted_orders),(0,0,0,0));}
        if i%4!=3{assert_eq!(pa.coin,before_a.coin);assert_eq!(pb.coin,before_b.coin);}
    }
}

#[test]
fn all_productive_packs_capacity_and_atomic_rollback(){
    use soroban_sdk::testutils::{Address as _,Ledger};
    let cases:[(&str,Role,u32);12]=[
        ("farmerBasic",Role::Farmer,34),("farmerPlus",Role::Farmer,45),("farmerPro",Role::Farmer,56),
        ("rancherBasic",Role::Rancher,42),("rancherPlus",Role::Rancher,58),("rancherPro",Role::Rancher,80),
        ("chefBasic",Role::Chef,48),("chefPlus",Role::Chef,66),("chefPro",Role::Chef,84),
        ("craftsmanBasic",Role::Craftsman,60),("craftsmanPlus",Role::Craftsman,92),("craftsmanPro",Role::Craftsman,124)
    ];
    for (name,role,required) in cases{
        let e=Env::default();e.mock_all_auths();e.ledger().set_timestamp(1000);
        let o=Address::generate(&e);let treasury=Address::generate(&e);
        let token=e.register(grow_stellar::GrowToken,(Address::generate(&e),Address::generate(&e),2000u64));
        let grow=grow_stellar::GrowTokenClient::new(&e,&token);
        grow.register_grant(&Symbol::new(&e,"public_presale"),&o,&1_000_000_000i128);
        e.ledger().set_timestamp(2000);grow.claim_grant(&Symbol::new(&e,"public_presale"),&o);
        let id=register_world(&e,StakeConfig::TestCommerce(token,treasury.clone()),ReviewConfig::Disabled);let c=WorldClient::new(&e,&id);
        c.create_character(&o,&String::from_str(&e,"PackAudit"),&Gender::Female);c.start_profession(&o,&role);
        let k=Symbol::new(&e,name);let spec=c.productive_pack(&k).unwrap();let before=c.player(&o).unwrap();
        let last=before.tool_nfts.iter().map(|(_,n)|n).chain(before.animal_nfts.iter().map(|(_,n)|n)).chain([before.character_nft,before.property_nft]).max().unwrap();
        let cap=c.productive_capacity(&o,&k).unwrap();assert_eq!(cap.required,required);assert_eq!(cap.warehouse,48);assert_eq!(cap.shortfall,required.saturating_sub(48));
        let cost=spec.price;let funds=grow.balance(&o);
        if cap.shortfall>0{
            grow.approve(&o,&c.settlement_contract(),&cost,&1000);
            assert!(c.try_buy_productive_pack(&o,&k,&1,&cost).is_err());
            assert_eq!(c.player(&o).unwrap(),before);assert_eq!(grow.balance(&o),funds);
            assert_eq!(grow.allowance(&o,&c.settlement_contract()),cost);assert!(c.asset(&(last+1)).is_none());assert!(c.productive_claim(&o).is_none());
            // Native fixture only: isolate checkout at sufficient capacity.
            // Public warehouse upgrades still require 40 Coin per 24 units.
            e.as_contract(&id,||{let mut p=player::read(&e,&o).unwrap();p.warehouse=48+24*((cap.shortfall+23)/24);player::save(&e,&o,&p);});
        }
        let ready=c.player(&o).unwrap();assert_eq!(c.productive_capacity(&o,&k).unwrap().shortfall,0);
        grow.approve(&o,&c.settlement_contract(),&0,&1000);
        assert!(c.try_buy_productive_pack(&o,&k,&1,&cost).is_err());
        assert_eq!(c.player(&o).unwrap(),ready);assert_eq!(grow.balance(&o),funds);assert_eq!(grow.balance(&treasury),0);
        assert!(c.asset(&(last+1)).is_none());assert!(c.lamp(&o).is_none());assert!(c.productive_claim(&o).is_none());
        grow.approve(&o,&c.settlement_contract(),&cost,&1000);
        c.buy_productive_pack(&o,&k,&1,&cost);
        let p=c.player(&o).unwrap();
        for good in spec.stock.iter(){assert_eq!(p.inventory.get(good.item.clone()).unwrap_or(0),ready.inventory.get(good.item).unwrap_or(0)+good.quantity);}
        let mut next=last+1;
        for good in spec.nfts.iter(){for _ in 0..good.quantity{let asset=c.asset(&next).unwrap();assert_eq!(asset.kind,good.item);assert_eq!(c.owner_of(&next),o);next+=1;}}
        assert_eq!(c.lamp(&o).unwrap().id,next);assert_eq!(c.owner_of(&next),o);
        assert_eq!(grow.balance(&o),funds-cost);assert_eq!(grow.balance(&treasury),cost);assert_eq!(grow.allowance(&o,&c.settlement_contract()),0);
        assert_eq!(c.productive_claim(&o).unwrap().amount,cost);assert!(c.try_buy_productive_pack(&o,&k,&1,&cost).is_err());
        assert_eq!(c.coin_outstanding(),20);assert_eq!(grow.total_supply(),100_000_000_000_000);
    }
}

#[test]
fn native_resource_sample_four_professions(){
    extern crate std;
    use soroban_sdk::testutils::{Address as _,Ledger};
    let e=Env::default();e.mock_all_auths();e.ledger().set_timestamp(1000);
    let id=register_world(&e,StakeConfig::Disabled,ReviewConfig::Disabled);let c=WorldClient::new(&e,&id);
    let roles=[Role::Farmer,Role::Rancher,Role::Chef,Role::Craftsman];
    let names=["ResourceFarm","ResourceRanch","ResourceChef","ResourceCraft"];
    let mut owners=Vec::new(&e);
    for (i,role) in roles.iter().enumerate(){
        let a=Address::generate(&e);
        c.create_character(&a,&String::from_str(&e,names[i]),&Gender::Female);
        std::println!("RESOURCE native create {:?}: {:?}",role,e.cost_estimate().resources());
        c.start_profession(&a,role);
        std::println!("RESOURCE native starter {:?}: {:?}",role,e.cost_estimate().resources());
        owners.push_back(a);
    }
    let farmer=owners.get(0).unwrap();let ranch=owners.get(1).unwrap();let chef=owners.get(2).unwrap();let craft=owners.get(3).unwrap();
    let wheat=Symbol::new(&e,"wheat");let feed=Symbol::new(&e,"poultryFeed");let bread=Symbol::new(&e,"bread");let parts=Symbol::new(&e,"parts");
    c.crop_action(&farmer,&CropAction::Plant,&wheat);
    std::println!("RESOURCE native plant: {:?}",e.cost_estimate().resources());
    c.animal_action(&ranch,&0,&AnimalAction::Water,&feed);
    c.animal_action(&ranch,&0,&AnimalAction::Feed,&feed);
    std::println!("RESOURCE native feed: {:?}",e.cost_estimate().resources());
    c.start_job(&chef,&0,&bread);std::println!("RESOURCE native chef start: {:?}",e.cost_estimate().resources());
    c.start_job(&craft,&0,&parts);std::println!("RESOURCE native craft start: {:?}",e.cost_estimate().resources());
    e.ledger().set_timestamp(1100);
    c.crop_action(&farmer,&CropAction::Harvest,&wheat);std::println!("RESOURCE native harvest: {:?}",e.cost_estimate().resources());
    c.animal_action(&ranch,&0,&AnimalAction::Collect,&feed);std::println!("RESOURCE native collect eggs: {:?}",e.cost_estimate().resources());
    c.collect_job(&chef,&0);std::println!("RESOURCE native collect chef: {:?}",e.cost_estimate().resources());
    c.collect_job(&craft,&0);std::println!("RESOURCE native collect craftsman: {:?}",e.cost_estimate().resources());
    let order=c.create_order(&chef,&wheat,&1,&2,&60,&false);
    std::println!("RESOURCE native create order: {:?}",e.cost_estimate().resources());
    c.accept_order(&farmer,&order);c.deliver_order(&farmer,&order);
    std::println!("RESOURCE native settle order: {:?}",e.cost_estimate().resources());
    assert_eq!(c.coin_outstanding(),80);
}

#[test]
fn ranking_binding_and_world_only_updates(){
    use soroban_sdk::testutils::Address as _;
    let e=Env::default();let world=register_world(&e,StakeConfig::Disabled,ReviewConfig::Disabled);
    let c=WorldClient::new(&e,&world);
    let rank=c.ranking_contract();let r=growhaven_ranking::RankingClient::new(&e,&rank);
    assert_eq!(r.world(),world);
    let other=Address::generate(&e);let category=Symbol::new(&e,"Wealth");
    let mut scores=Vec::new(&e);scores.push_back(growhaven_ranking::RankScore{category:category.clone(),period:0,points:999});
    e.set_auths(&[]);
    assert!(r.try_sync(&other,&1,&scores).is_err());
    e.mock_all_auths();
    c.create_character(&other,&String::from_str(&e,"RankBinding"),&Gender::Male);
    c.start_profession(&other,&Role::Farmer);
    assert_eq!(r.page(&category,&0,&0,&25).get(0).unwrap().points,20);
    e.set_auths(&[]);
    assert!(r.try_sync(&other,&1,&scores).is_err());
    assert_eq!(c.rank_position(&other,&category,&0).unwrap().points,20);
}

#[test]
fn immutable_rules_catalog_matches_world_consumers(){
    let e=Env::default();let id=register_world(&e,StakeConfig::Disabled,ReviewConfig::Disabled);
    let c=WorldClient::new(&e,&id);let rules=c.rules_contract();let r=growhaven_rules::RulesClient::new(&e,&rules);
    assert_eq!(r.version(),3);
    for (pack,bit,price,count) in [("villageStyle",1,5_000_000,3),("adventurer",2,15_000_000,6),("founder",4,30_000_000,9)]{
        let k=Symbol::new(&e,pack);
        let (b,p,items)=r.cosmetic_pack(&k).unwrap();
        assert_eq!((b,p,items.len()),(bit,price,count));
        let facade=e.as_contract(&id,||crate::social::pack(&e,&k)).unwrap();
        assert_eq!(facade.price,p);assert_eq!(facade.items.len(),count);
        for (x,y) in facade.items.iter().zip(items.iter()){assert_eq!(x,y);}
    }
    for (kind,slot) in [("founderHair",0),("strawHat",1),("villageShirt",2),("villageBottom",3),("founderBoots",4),("founderBadge",5)]{
        let k=Symbol::new(&e,kind);assert_eq!(r.cosmetic_slot(&k),Some(slot));assert_eq!(e.as_contract(&id,||crate::social::slot(&e,&k)),Some(slot));
    }
    let unknown=Symbol::new(&e,"unknown");
    assert!(r.cosmetic_pack(&unknown).is_none());assert!(r.cosmetic_slot(&unknown).is_none());
    for item in ["wheat","corn","vegetables","eggs","milk","fertilizer","bread","breakfast","soup","tomato","coffeeSeed"]{
        let k=Symbol::new(&e,item);assert_eq!(e.as_contract(&id,||crate::economy::quote(&e,&k)),r.quote(&k));
    }
    for (item,seconds,quantity) in [("wheat",45,2),("corn",70,3),("vegetables",55,2),("tomato",60,3)]{
        let (_,t,n)=r.crop(&Symbol::new(&e,item)).unwrap();assert_eq!((t,n),(seconds,quantity));
    }
    assert!(r.crop(&Symbol::new(&e,"unknown")).is_none());
    for (item,price) in [("farmerBasic",15_000_000),("rancherPlus",35_000_000),("chefPro",60_000_000),("craftsmanPro",60_000_000)]{
        let k=Symbol::new(&e,item);assert_eq!(r.pack(&k).unwrap().price,price);let p=c.productive_pack(&k).unwrap();assert_eq!(p.price,price);assert!(!p.available);
    }
}

#[test]
fn settlement_direct_debit_and_payout_are_not_public(){
    use soroban_sdk::testutils::{Address as _,Ledger};
    let e=Env::default();e.mock_all_auths();e.ledger().set_timestamp(1000);
    let o=Address::generate(&e);let treasury=Address::generate(&e);let outsider=Address::generate(&e);
    let t=e.register(grow_stellar::GrowToken,(Address::generate(&e),Address::generate(&e),2000u64));
    let grow=grow_stellar::GrowTokenClient::new(&e,&t);
    grow.register_grant(&Symbol::new(&e,"public_presale"),&o,&1_000_000_000);
    e.ledger().set_timestamp(2000);grow.claim_grant(&Symbol::new(&e,"public_presale"),&o);
    let id=register_world(&e,StakeConfig::TestCommerce(t,treasury),ReviewConfig::Disabled);
    let c=WorldClient::new(&e,&id);let vault=c.settlement_contract();
    let s=growhaven_settlement::SettlementClient::new(&e,&vault);
    assert_eq!(s.world(),id);
    c.create_character(&o,&String::from_str(&e,"SettlementAudit"),&Gender::Female);c.start_profession(&o,&Role::Farmer);
    grow.approve(&o,&vault,&1000,&1000);
    e.set_auths(&[]);assert!(settlement(&c).try_fund(&o,&1000).is_err());assert_eq!(s.state().available,0);assert_eq!(grow.allowance(&o,&vault),1000);
    e.mock_all_auths();settlement(&c).fund(&o,&1000);
    grow.approve(&o,&vault,&10_000_000,&1000);
    let funds=grow.balance(&o);e.set_auths(&[]);
    assert!(s.try_stake(&o,&10_000_000).is_err());
    assert!(s.try_pay(&o,&outsider,&10_000_000).is_err());
    assert!(s.try_convert(&o,&10,&1000,&0).is_err());
    assert_eq!(s.state().available,1000);assert_eq!(grow.balance(&o),funds);
    assert_eq!(c.coin_outstanding(),20);assert_eq!(grow.allowance(&o,&vault),10_000_000);
    e.mock_all_auths();let q=c.conversion_quote(&o,&10).unwrap();
    assert_eq!(c.convert_coin(&o,&10,&q.amount,&q.nonce),1000);
    assert_eq!(c.coin_outstanding(),10);assert_eq!(s.state().available,0);
    assert!(c.try_convert_coin(&o,&10,&q.amount,&q.nonce).is_err());
}

#[test]
fn commerce_direct_transition_and_failed_delivery_rollback(){
    use soroban_sdk::testutils::Address as _;
    let e=Env::default();e.mock_all_auths();
    let id=register_world(&e,StakeConfig::Disabled,ReviewConfig::Disabled);let c=WorldClient::new(&e,&id);
    let a=Address::generate(&e);let b=Address::generate(&e);let item=Symbol::new(&e,"honey");
    c.create_character(&a,&String::from_str(&e,"TradeBuyer"),&Gender::Male);c.start_profession(&a,&Role::Farmer);
    c.create_character(&b,&String::from_str(&e,"TradeSeller"),&Gender::Female);c.start_profession(&b,&Role::Chef);
    let oid=c.create_order(&a,&item,&1,&5,&60,&false);
    let m=growhaven_commerce::CommerceClient::new(&e,&c.commerce_contract());
    assert_eq!(m.world(),id);
    e.set_auths(&[]);
    assert!(m.try_change_order(&oid,&growhaven_commerce::OrderAction::Accept(b.clone())).is_err());
    assert_eq!(commerce(&c).order(&oid).unwrap().status,MarketStatus::Open);
    e.mock_all_auths();c.accept_order(&b,&oid);
    assert!(c.try_deliver_order(&b,&oid).is_err());
    assert_eq!(commerce(&c).order(&oid).unwrap().status,MarketStatus::Accepted);
    assert_eq!(c.player(&a).unwrap().locked_coin,5);assert_eq!(c.player(&b).unwrap().accepted_orders,1);
    c.release_order(&b,&oid);c.cancel_order(&a,&oid);
    assert_eq!(c.player(&a).unwrap().coin,20);assert_eq!(c.player(&a).unwrap().locked_coin,0);
}

#[test]
fn player_starter_xdr_size_by_profession(){
    extern crate std;
    use soroban_sdk::{testutils::Address as _,xdr::ToXdr};
    let e=Env::default();e.mock_all_auths();
    let id=register_world(&e,StakeConfig::Disabled,ReviewConfig::Disabled);let c=WorldClient::new(&e,&id);
    for (name,role) in [("SizeFarmer",Role::Farmer),("SizeRancher",Role::Rancher),("SizeChef",Role::Chef),("SizeCraft",Role::Craftsman)]{
        let o=Address::generate(&e);
        c.create_character(&o,&String::from_str(&e,name),&Gender::Male);
        let blank=c.player(&o).unwrap().to_xdr(&e).len();
        c.start_profession(&o,&role);
        let starter=c.player(&o).unwrap().to_xdr(&e).len();
        std::println!("PLAYER_XDR {} blank={} starter={}",name,blank,starter);
        assert!(blank<65536&&starter<65536);
    }
}

#[test]
fn production_engine_read_only_and_authoritative_world_effects(){
    use soroban_sdk::testutils::{Address as _,Ledger};
    let e=Env::default();e.mock_all_auths();e.ledger().set_timestamp(1000);
    let id=register_world(&e,StakeConfig::Disabled,ReviewConfig::Disabled);let c=WorldClient::new(&e,&id);let o=Address::generate(&e);
    c.create_character(&o,&String::from_str(&e,"EngineRanch"),&Gender::Female);c.start_profession(&o,&Role::Rancher);
    let p=c.player(&o).unwrap();let a=p.animals.get(0).unwrap();let empty=Symbol::new(&e,"");
    e.set_auths(&[]);let plan=rules(&c).animal_step(&a,&AnimalAction::Water,&empty,&false,&false);
    assert_eq!(plan.animal.thirst,0);assert_eq!(c.player(&o).unwrap(),p);
    assert!(c.try_animal_action(&o,&0,&AnimalAction::Water,&empty).is_err());
    e.mock_all_auths();c.animal_action(&o,&0,&AnimalAction::Water,&empty);
    assert_eq!(c.player(&o).unwrap().animals.get(0).unwrap(),plan.animal);
    assert!(c.try_animal_action(&o,&0,&AnimalAction::Water,&empty).is_err());
}
