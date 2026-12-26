use super::*;

// These helpers serialize the same numeric opcode and arguments used by wallet transport.
pub(crate) fn run_command(c:&WorldClient<'_>,owner:&Address,cmd:&WorldCmd)->WorldResult{
    let(op,args)=crate::test_commands::encode(&c.env,cmd.clone());c.execute(owner,&op,&args)
}
pub(crate) fn try_command(c:&WorldClient<'_>,owner:&Address,cmd:&WorldCmd)->Result<WorldResult,()>{
    let(op,args)=crate::test_commands::encode(&c.env,cmd.clone());match c.try_execute(owner,&op,&args){Ok(Ok(v))=>Ok(v),_=>Err(())}
}

// Assert the typed response for every positive command call.
pub(crate) fn command_done(r:WorldResult){assert_eq!(r,WorldResult::Done);}
pub(crate) fn command_number(r:WorldResult)->u32{match r{WorldResult::Number(v)=>v,_=>panic!("wrong command result")}}
pub(crate) fn command_stake(r:WorldResult)->StakePosition{match r{WorldResult::Stake(v)=>v,_=>panic!("wrong command result")}}
pub(crate) fn command_amount(r:WorldResult)->i128{match r{WorldResult::Amount(v)=>v,_=>panic!("wrong command result")}}


// Direct module clients: same wire types as World uses internally.
fn rules<'a>(c:&'a WorldClient<'_>)->crate::rules::RulesClient<'a>{crate::rules::RulesClient::new(&c.env,&c.contract_addr(&2))}
fn commerce<'a>(c:&'a WorldClient<'_>)->crate::market::CommerceClient<'a>{crate::market::CommerceClient::new(&c.env,&c.contract_addr(&1))}
fn ranking<'a>(c:&'a WorldClient<'_>)->crate::ranking::RankClient<'a>{crate::ranking::RankClient::new(&c.env,&c.contract_addr(&3))}
fn settlement<'a>(c:&'a WorldClient<'_>)->crate::staking::SettlementClient<'a>{crate::staking::SettlementClient::new(&c.env,&c.contract_addr(&4))}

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
        StakeConfig::TokenTreasury(t,a)=>growhaven_settlement::StakeConfig::TokenTreasury(t,a),
    };
    let settlement=e.register(growhaven_settlement::Settlement,(world.clone(),config));
    let commerce=e.register(growhaven_commerce::Commerce,(world.clone(),settlement.clone()));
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
    assert!(!(c.stat(&4)!=0));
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
        command_done(crate::test::run_command(&c,&a,&WorldCmd::CreateCharacter((*(&name)).clone(),(*(&Gender::Female)).clone())));let p=c.player(&a).unwrap();
        assert_eq!(p.coin, 0);
        assert_eq!(p.role, RoleState::Unselected);
        assert!(!c.username_available(&name));
        command_done(crate::test::run_command(&c,&a,&WorldCmd::StartProfession((*(role)).clone())));let p=c.player(&a).unwrap();
        assert_eq!(p.role, RoleState::Selected(role.clone()));
        assert_eq!(p.coin, 20);
        assert_eq!(p.property_id, (i + 1) as u32);
        let StarterState::Claimed(terms) = p.starter else { panic!("starter missing") };
        assert_eq!(terms, rules(&c).starter(role));
        for tool in terms.tools.iter() { assert_eq!(p.tool_charges.get(tool), Some(10)); }
        assert!(crate::test::try_command(&c,&a,&WorldCmd::StartProfession((*(&Role::Chef)).clone())).is_err());
        assert!(crate::test::try_command(&c,&a,&WorldCmd::CreateCharacter((*(&name)).clone(),(*(&Gender::Male)).clone())).is_err());
        if i == 0 {
            assert_eq!(p.inventory.get(Symbol::new(&env,"seed")), Some(12));
            command_done(crate::test::run_command(&c,&a,&WorldCmd::U32(OpU32::BuySeed,*(&2))));let after=c.player(&a).unwrap();
            assert_eq!(after.coin, 12);
            assert_eq!(after.inventory.get(Symbol::new(&env,"seed")), Some(14));
            assert!(crate::test::try_command(&c,&a,&WorldCmd::U32(OpU32::BuySeed,*(&4))).is_err());
            assert_eq!(c.player(&a).unwrap(), after);
        } else { assert!(crate::test::try_command(&c,&a,&WorldCmd::U32(OpU32::BuySeed,*(&1))).is_err()); }
    }
    assert_eq!(c.stat(&1), 80);
    assert_eq!(c.stat(&2), 8);
    assert_eq!(c.stat(&3), 72);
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
    assert!(crate::test::try_command(&c,&a,&WorldCmd::CreateCharacter((*(&String::from_str(&env, "Unapproved"))).clone(),(*(&Gender::Male)).clone())).is_err());
    assert_eq!(c.player(&a), None);
    assert_eq!(c.stat(&1), 0);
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
    for (i,role) in roles.iter().enumerate(){let a=Address::generate(&env);command_done(crate::test::run_command(&c,&a,&WorldCmd::CreateCharacter((*(&String::from_str(&env,names[i]))).clone(),(*(&Gender::Male)).clone())));command_done(crate::test::run_command(&c,&a,&WorldCmd::StartProfession((*(role)).clone())));owners.push_back(a);}
    let farmer=owners.get(0).unwrap();let rancher=owners.get(1).unwrap();let chef=owners.get(2).unwrap();let craft=owners.get(3).unwrap();
    let wheat=Symbol::new(&env,"wheat");let bread=Symbol::new(&env,"bread");let parts=Symbol::new(&env,"parts");let feed=Symbol::new(&env,"poultryFeed");
    command_done(crate::test::run_command(&c,&farmer,&WorldCmd::CropAction((*(&CropAction::Plant)).clone(),(*(&wheat)).clone())));let p=c.player(&farmer).unwrap();let CropState::Active(crop)=p.crop else { panic!("crop missing") };assert_eq!(crop.ready,1040);
    assert!(crate::test::try_command(&c,&farmer,&WorldCmd::CropAction((*(&CropAction::Harvest)).clone(),(*(&wheat)).clone())).is_err());
    command_done(crate::test::run_command(&c,&farmer,&WorldCmd::CropAction((*(&CropAction::Water)).clone(),(*(&wheat)).clone())));command_done(crate::test::run_command(&c,&farmer,&WorldCmd::CropAction((*(&CropAction::Fertilize)).clone(),(*(&wheat)).clone())));
    assert!(crate::test::try_command(&c,&chef,&WorldCmd::CropAction((*(&CropAction::Plant)).clone(),(*(&wheat)).clone())).is_err());
    assert!(crate::test::try_command(&c,&rancher,&WorldCmd::AnimalAction(*(&0),(*(&AnimalAction::Feed)).clone(),(*(&feed)).clone())).is_err());
    command_done(crate::test::run_command(&c,&rancher,&WorldCmd::AnimalAction(*(&0),(*(&AnimalAction::Water)).clone(),(*(&feed)).clone())));command_done(crate::test::run_command(&c,&rancher,&WorldCmd::AnimalAction(*(&0),(*(&AnimalAction::Feed)).clone(),(*(&feed)).clone())));
    command_done(crate::test::run_command(&c,&chef,&WorldCmd::U32Sym(OpU32Sym::StartJob,*(&0),(*(&bread)).clone())));command_done(crate::test::run_command(&c,&craft,&WorldCmd::U32Sym(OpU32Sym::StartJob,*(&0),(*(&parts)).clone())));
    assert!(crate::test::try_command(&c,&chef,&WorldCmd::U32Sym(OpU32Sym::StartJob,*(&0),(*(&bread)).clone())).is_err());assert!(crate::test::try_command(&c,&craft,&WorldCmd::U32(OpU32::CollectJob,*(&0))).is_err());
    env.ledger().set_timestamp(1060);
    command_done(crate::test::run_command(&c,&farmer,&WorldCmd::CropAction((*(&CropAction::Harvest)).clone(),(*(&wheat)).clone())));let p=c.player(&farmer).unwrap();assert_eq!(p.inventory.get(wheat.clone()),Some(3));
    assert!(crate::test::try_command(&c,&farmer,&WorldCmd::CropAction((*(&CropAction::Harvest)).clone(),(*(&wheat)).clone())).is_err());
    command_done(crate::test::run_command(&c,&rancher,&WorldCmd::AnimalAction(*(&0),(*(&AnimalAction::Collect)).clone(),(*(&feed)).clone())));let p=c.player(&rancher).unwrap();assert_eq!(p.inventory.get(Symbol::new(&env,"eggs")),Some(2));
    command_done(crate::test::run_command(&c,&rancher,&WorldCmd::AnimalAction(*(&0),(*(&AnimalAction::Manure)).clone(),(*(&feed)).clone())));assert!(crate::test::try_command(&c,&rancher,&WorldCmd::AnimalAction(*(&0),(*(&AnimalAction::Collect)).clone(),(*(&feed)).clone())).is_err());
    command_done(crate::test::run_command(&c,&chef,&WorldCmd::U32(OpU32::CollectJob,*(&0))));assert_eq!(c.player(&chef).unwrap().inventory.get(bread),Some(1));
    command_done(crate::test::run_command(&c,&craft,&WorldCmd::U32(OpU32::CollectJob,*(&0))));assert_eq!(c.player(&craft).unwrap().inventory.get(parts),Some(3));
    assert_eq!(c.stat(&3),80);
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
    command_done(crate::test::run_command(&c,&a,&WorldCmd::CreateCharacter((*(&String::from_str(&env,"NpcChef"))).clone(),(*(&Gender::Female)).clone())));
    command_done(crate::test::run_command(&c,&a,&WorldCmd::StartProfession((*(&Role::Chef)).clone())));
    let eggs=Symbol::new(&env,"eggs");let wheat=Symbol::new(&env,"wheat");
    assert_eq!(rules(&c).quote(&eggs),(15,13));
    command_done(crate::test::run_command(&c,&a,&WorldCmd::SymU32U32(OpSymU32U32::NpcSell,(*(&eggs)).clone(),*(&2),*(&13))));assert_eq!(c.player(&a).unwrap().coin,46);
    command_done(crate::test::run_command(&c,&a,&WorldCmd::SymU32U32(OpSymU32U32::NpcBuy,(*(&wheat)).clone(),*(&2),*(&7))));assert_eq!(c.player(&a).unwrap().coin,32);
    let before=c.player(&a).unwrap();
    assert!(crate::test::try_command(&c,&a,&WorldCmd::SymU32U32(OpSymU32U32::NpcBuy,(*(&wheat)).clone(),*(&1),*(&6))).is_err());
    assert!(crate::test::try_command(&c,&a,&WorldCmd::SymU32U32(OpSymU32U32::NpcSell,(*(&eggs)).clone(),*(&3),*(&13))).is_err());
    assert_eq!(c.player(&a).unwrap(),before);
    assert_eq!(c.stat(&1),46);assert_eq!(c.stat(&2),14);assert_eq!(c.stat(&3),32);
    env.ledger().set_timestamp(86400);
    command_done(crate::test::run_command(&c,&a,&WorldCmd::SymU32U32(OpSymU32U32::NpcBuy,(*(&wheat)).clone(),*(&1),*(&7))));let after=c.player(&a).unwrap();
    assert_eq!(after.npc_bought,1);assert_eq!(after.npc_sold,0);assert_eq!(after.npc_earned,0);
}

#[test]
fn coin_orders_and_barter_conserve_balances_and_stock(){
    use soroban_sdk::testutils::{Address as _,Ledger};
    let env=Env::default();env.mock_all_auths();env.ledger().set_timestamp(1000);
    let id=register_world(&env,StakeConfig::Disabled,ReviewConfig::Disabled);let c=WorldClient::new(&env,&id);
    let buyer=Address::generate(&env);let chef=Address::generate(&env);let craft=Address::generate(&env);
    for (a,name,role) in [(&buyer,"MarketFarmer",Role::Farmer),(&chef,"MarketChef",Role::Chef),(&craft,"MarketCraft",Role::Craftsman)]{
        command_done(crate::test::run_command(&c,a,&WorldCmd::CreateCharacter((*(&String::from_str(&env,name))).clone(),(*(&Gender::Female)).clone())));command_done(crate::test::run_command(&c,a,&WorldCmd::StartProfession((*(&role)).clone())));
    }
    let wheat=Symbol::new(&env,"wheat");let parts=Symbol::new(&env,"parts");let eggs=Symbol::new(&env,"eggs");
    let o=command_number(crate::test::run_command(&c,&buyer,&WorldCmd::CreateOrder((*(&wheat)).clone(),*(&2),*(&10),*(&60),*(&false))));
    let p=c.player(&buyer).unwrap();assert_eq!((p.coin,p.locked_coin,p.order_reserved),(10,10,2));
    assert!(crate::test::try_command(&c,&buyer,&WorldCmd::U32(OpU32::AcceptOrder,*(&o))).is_err());
    command_done(crate::test::run_command(&c,&chef,&WorldCmd::U32(OpU32::AcceptOrder,*(&o))));assert!(crate::test::try_command(&c,&buyer,&WorldCmd::U32(OpU32::CancelOrder,*(&o))).is_err());
    assert!(crate::test::try_command(&c,&craft,&WorldCmd::U32(OpU32::DeliverOrder,*(&o))).is_err());
    command_done(crate::test::run_command(&c,&chef,&WorldCmd::U32(OpU32::DeliverOrder,*(&o))));assert!(crate::test::try_command(&c,&chef,&WorldCmd::U32(OpU32::DeliverOrder,*(&o))).is_err());
    assert_eq!(commerce(&c).order(&o).unwrap().status,MarketStatus::Completed);
    let p=c.player(&buyer).unwrap();assert_eq!((p.coin,p.locked_coin,p.order_reserved),(10,0,0));assert_eq!(p.inventory.get(wheat.clone()),Some(2));
    assert_eq!(c.player(&chef).unwrap().coin,30);
    let custom=command_number(crate::test::run_command(&c,&buyer,&WorldCmd::CreateOrder((*(&parts)).clone(),*(&1),*(&5),*(&60),*(&true))));
    assert!(crate::test::try_command(&c,&chef,&WorldCmd::U32(OpU32::AcceptOrder,*(&custom))).is_err());command_done(crate::test::run_command(&c,&craft,&WorldCmd::U32(OpU32::AcceptOrder,*(&custom))));
    command_done(crate::test::run_command(&c,&craft,&WorldCmd::U32(OpU32::ReleaseOrder,*(&custom))));command_done(crate::test::run_command(&c,&craft,&WorldCmd::U32(OpU32::AcceptOrder,*(&custom))));
    env.ledger().set_timestamp(1060);c.expire_order(&custom);
    assert_eq!(c.player(&buyer).unwrap().coin,10);assert_eq!(c.player(&craft).unwrap().accepted_orders,0);
    let b=command_number(crate::test::run_command(&c,&buyer,&WorldCmd::CreateBarter((*(&wheat)).clone(),(*(&eggs)).clone(),*(&1),*(&1),*(&60))));
    assert_eq!(c.player(&buyer).unwrap().barter_locked,1);assert!(crate::test::try_command(&c,&buyer,&WorldCmd::U32(OpU32::AcceptBarter,*(&b))).is_err());
    command_done(crate::test::run_command(&c,&chef,&WorldCmd::U32(OpU32::AcceptBarter,*(&b))));assert!(crate::test::try_command(&c,&chef,&WorldCmd::U32(OpU32::AcceptBarter,*(&b))).is_err());
    let p=c.player(&buyer).unwrap();assert_eq!(p.inventory.get(eggs.clone()),Some(1));assert_eq!(p.barter_locked,0);
    let b=command_number(crate::test::run_command(&c,&buyer,&WorldCmd::CreateBarter((*(&eggs)).clone(),(*(&wheat)).clone(),*(&1),*(&1),*(&60))));command_done(crate::test::run_command(&c,&buyer,&WorldCmd::U32(OpU32::CancelBarter,*(&b))));
    assert_eq!(c.player(&buyer).unwrap().inventory.get(eggs),Some(1));
    assert_eq!(c.stat(&1),60);assert_eq!(c.stat(&2),0);assert_eq!(c.stat(&3),60);
}

#[test]
fn starter_nft_ownership_and_locked_transfer(){
    use soroban_sdk::testutils::Address as _;
    let env=Env::default();env.mock_all_auths();
    let id=register_world(&env,StakeConfig::Disabled,ReviewConfig::Disabled);let c=WorldClient::new(&env,&id);
    let a=Address::generate(&env);let b=Address::generate(&env);
    command_done(crate::test::run_command(&c,&a,&WorldCmd::CreateCharacter((*(&String::from_str(&env,"NftRanch"))).clone(),(*(&Gender::Female)).clone())));let p=c.player(&a).unwrap();
    assert_eq!(c.balance(&a),1);
    assert_eq!(c.owner_of(&p.character_nft),a);
    assert_eq!(c.asset(&p.character_nft).unwrap().class,AssetClass::Character);
    command_done(crate::test::run_command(&c,&a,&WorldCmd::StartProfession((*(&Role::Rancher)).clone())));let p=c.player(&a).unwrap();
    assert_eq!(c.balance(&a),6);
    assert_eq!(c.owner_of(&p.property_nft),a);
    assert_eq!(c.asset(&p.property_nft).unwrap().class,AssetClass::Property);
    for (_,tid) in p.tool_nfts.iter(){assert_eq!(c.owner_of(&tid),a);assert_eq!(c.asset(&tid).unwrap().class,AssetClass::Tool);}
    for (_,tid) in p.animal_nfts.iter(){assert_eq!(c.owner_of(&tid),a);assert_eq!(c.asset(&tid).unwrap().class,AssetClass::Animal);}
    assert!(c.try_transfer(&a,&b,&p.character_nft).is_err());
    assert!(c.try_transfer_from(&a,&a,&b,&p.property_nft).is_err());
    assert!(c.try_approve(&a,&b,&p.property_nft,&100).is_err());
    assert!(c.try_approve_for_all(&a,&b,&100).is_err());
    assert!(crate::test::try_command(&c,&a,&WorldCmd::StartProfession((*(&Role::Farmer)).clone())).is_err());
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
        command_done(crate::test::run_command(&c,who,&WorldCmd::CreateCharacter((*(&String::from_str(&env,name))).clone(),(*(&Gender::Female)).clone())));command_done(crate::test::run_command(&c,who,&WorldCmd::StartProfession((*(&Role::Rancher)).clone())));
    }
    let p=c.player(&a).unwrap();let hen=p.animal_nfts.get(0).unwrap();
    let feed=Symbol::new(&env,"poultryFeed");
    command_done(crate::test::run_command(&c,&a,&WorldCmd::AnimalAction(*(&0),(*(&AnimalAction::Water)).clone(),(*(&feed)).clone())));
    command_done(crate::test::run_command(&c,&a,&WorldCmd::AnimalAction(*(&0),(*(&AnimalAction::Feed)).clone(),(*(&feed)).clone())));
    assert!(crate::test::try_command(&c,&a,&WorldCmd::ListNft(*(&hen),*(&7),*(&60))).is_err());
    env.ledger().set_timestamp(1060);
    command_done(crate::test::run_command(&c,&a,&WorldCmd::AnimalAction(*(&0),(*(&AnimalAction::Collect)).clone(),(*(&feed)).clone())));command_done(crate::test::run_command(&c,&a,&WorldCmd::AnimalAction(*(&0),(*(&AnimalAction::Manure)).clone(),(*(&feed)).clone())));
    let before=c.player(&a).unwrap().animals.get(0).unwrap();
    let nonce=command_number(crate::test::run_command(&c,&a,&WorldCmd::ListNft(*(&hen),*(&7),*(&60))));
    assert!(c.try_transfer(&a,&b,&hen).is_err());
    assert!(crate::test::try_command(&c,&a,&WorldCmd::AnimalAction(*(&0),(*(&AnimalAction::Water)).clone(),(*(&feed)).clone())).is_err());
    assert!(crate::test::try_command(&c,&b,&WorldCmd::BuyNft(*(&hen),*(&nonce),*(&6))).is_err());
    command_done(crate::test::run_command(&c,&b,&WorldCmd::BuyNft(*(&hen),*(&nonce),*(&7))));
    assert_eq!(c.owner_of(&hen),b);assert_eq!(c.player(&b).unwrap().animals.get(2),Some(before));
    assert_eq!(c.player(&a).unwrap().animal_nfts.get(0),None);
    assert!(crate::test::try_command(&c,&b,&WorldCmd::BuyNft(*(&hen),*(&nonce),*(&7))).is_err());
    assert_eq!(c.player(&a).unwrap().coin,27);assert_eq!(c.player(&b).unwrap().coin,13);assert_eq!(c.stat(&3),40);
    c.transfer(&b,&a,&hen);assert_eq!(c.owner_of(&hen),a);
}

#[test]
fn craftsman_equipment_mint_sale_and_repair(){
    use soroban_sdk::testutils::{Address as _,Ledger};
    let env=Env::default();env.mock_all_auths();env.ledger().set_timestamp(1000);
    let id=register_world(&env,StakeConfig::Disabled,ReviewConfig::Disabled);let c=WorldClient::new(&env,&id);
    let a=Address::generate(&env);let b=Address::generate(&env);let d=Address::generate(&env);
    for (who,name,role) in [(&a,"ToolMaker",Role::Craftsman),(&b,"ToolFarmer",Role::Farmer),(&d,"ToolHolder",Role::Chef)]{
        command_done(crate::test::run_command(&c,who,&WorldCmd::CreateCharacter((*(&String::from_str(&env,name))).clone(),(*(&Gender::Male)).clone())));command_done(crate::test::run_command(&c,who,&WorldCmd::StartProfession((*(&role)).clone())));
    }
    let hoe=Symbol::new(&env,"hoe");let parts=Symbol::new(&env,"parts");
    let plank=Symbol::new(&env,"plank");let iron=Symbol::new(&env,"ironIngot");
    assert_eq!(rules(&c).equipment(&hoe).unwrap().max_uses,50);
    assert!(crate::test::try_command(&c,&a,&WorldCmd::U32Sym(OpU32Sym::CraftEquipment,*(&0),(*(&hoe)).clone())).is_err());
    command_done(crate::test::run_command(&c,&a,&WorldCmd::U32Sym(OpU32Sym::StartJob,*(&0),(*(&plank)).clone())));command_done(crate::test::run_command(&c,&a,&WorldCmd::U32Sym(OpU32Sym::StartJob,*(&1),(*(&iron)).clone())));
    assert!(crate::test::try_command(&c,&a,&WorldCmd::U32Sym(OpU32Sym::CraftEquipment,*(&0),(*(&hoe)).clone())).is_err());
    env.ledger().set_timestamp(1100);command_done(crate::test::run_command(&c,&a,&WorldCmd::U32(OpU32::CollectJob,*(&0))));command_done(crate::test::run_command(&c,&a,&WorldCmd::U32(OpU32::CollectJob,*(&1))));
    command_done(crate::test::run_command(&c,&a,&WorldCmd::U32Sym(OpU32Sym::CraftEquipment,*(&0),(*(&hoe)).clone())));
    assert!(crate::test::try_command(&c,&a,&WorldCmd::U32(OpU32::FinishEquipment,*(&0))).is_err());
    env.ledger().set_timestamp(1160);let new_tool=command_number(crate::test::run_command(&c,&a,&WorldCmd::U32(OpU32::FinishEquipment,*(&0))));
    assert!(crate::test::try_command(&c,&a,&WorldCmd::U32(OpU32::FinishEquipment,*(&0))).is_err());
    assert_eq!(c.owner_of(&new_tool),a);assert_eq!(c.player(&a).unwrap().tool_charges.get(hoe.clone()),Some(50));
    let old_tool=c.player(&b).unwrap().tool_nfts.get(hoe.clone()).unwrap();
    let order=command_number(crate::test::run_command(&c,&b,&WorldCmd::CreateOrder((*(&parts)).clone(),*(&1),*(&3),*(&60),*(&true))));command_done(crate::test::run_command(&c,&a,&WorldCmd::U32(OpU32::AcceptOrder,*(&order))));command_done(crate::test::run_command(&c,&a,&WorldCmd::U32(OpU32::DeliverOrder,*(&order))));
    assert_eq!(command_number(crate::test::run_command(&c,&b,&WorldCmd::U32(OpU32::RepairEquipment,*(&old_tool)))),20);
    command_done(crate::test::run_command(&c,&b,&WorldCmd::U32(OpU32::UnequipTool,*(&old_tool))));
    c.transfer(&b,&d,&old_tool);
    command_done(crate::test::run_command(&c,&a,&WorldCmd::U32(OpU32::UnequipTool,*(&new_tool))));
    let nonce=command_number(crate::test::run_command(&c,&a,&WorldCmd::ListNft(*(&new_tool),*(&5),*(&60))));command_done(crate::test::run_command(&c,&b,&WorldCmd::BuyNft(*(&new_tool),*(&nonce),*(&5))));
    assert_eq!(c.owner_of(&new_tool),b);assert_eq!(c.player(&b).unwrap().tool_charges.get(hoe.clone()),Some(50));
    assert_eq!(c.player(&d).unwrap().tool_charges.get(hoe),Some(20));
    assert_eq!(c.stat(&3),60);
}

#[test]
fn cafe_queue_and_expansion_preserve_economy(){
    use soroban_sdk::testutils::{Address as _,Ledger};
    let e=Env::default();e.mock_all_auths();e.ledger().set_timestamp(1000);
    let id=register_world(&e,StakeConfig::Disabled,ReviewConfig::Disabled);let c=WorldClient::new(&e,&id);
    let chef=Address::generate(&e);let buyer=Address::generate(&e);
    for (a,name,role) in [(&chef,"CafeChef",Role::Chef),(&buyer,"CafeBuyer",Role::Farmer)]{
        command_done(crate::test::run_command(&c,a,&WorldCmd::CreateCharacter((*(&String::from_str(&e,name))).clone(),(*(&Gender::Female)).clone())));command_done(crate::test::run_command(&c,a,&WorldCmd::StartProfession((*(&role)).clone())));
    }
    let bread=Symbol::new(&e,"bread");let eggs=Symbol::new(&e,"eggs");
    command_done(crate::test::run_command(&c,&chef,&WorldCmd::U32Sym(OpU32Sym::StartJob,*(&0),(*(&bread)).clone())));command_done(crate::test::run_command(&c,&chef,&WorldCmd::U32Sym(OpU32Sym::StartJob,*(&1),(*(&bread)).clone())));command_done(crate::test::run_command(&c,&chef,&WorldCmd::U32Sym(OpU32Sym::StartJob,*(&2),(*(&bread)).clone())));
    e.ledger().set_timestamp(1100);for slot in 0..3{command_done(crate::test::run_command(&c,&chef,&WorldCmd::U32(OpU32::CollectJob,*(&slot))));}
    command_done(crate::test::run_command(&c,&chef,&WorldCmd::SymU32(OpSymU32::CafeMenu,(*(&bread)).clone(),*(&30))));command_done(crate::test::run_command(&c,&chef,&WorldCmd::CafeOpen(*(&true))));
    let ticket=command_number(crate::test::run_command(&c,&chef,&WorldCmd::SymU32(OpSymU32::CafeQueue,(*(&bread)).clone(),*(&30))));
    assert!(crate::test::try_command(&c,&chef,&WorldCmd::U32(OpU32::CafeServe,*(&ticket))).is_err());
    e.ledger().set_timestamp(1115);command_done(crate::test::run_command(&c,&chef,&WorldCmd::U32(OpU32::CafeServe,*(&ticket))));
    assert!(crate::test::try_command(&c,&chef,&WorldCmd::U32(OpU32::CafeServe,*(&ticket))).is_err());
    assert_eq!(c.player(&chef).unwrap().npc_earned,30);
    command_done(crate::test::run_command(&c,&chef,&WorldCmd::SymU32(OpSymU32::CafeMenu,(*(&bread)).clone(),*(&10))));command_done(crate::test::run_command(&c,&buyer,&WorldCmd::AddrSymU32(OpAddrSymU32::CafeBuy,(*(&chef)).clone(),(*(&bread)).clone(),*(&10))));
    assert_eq!(c.stat(&3),70);assert_eq!(c.player(&buyer).unwrap().coin,10);
    assert_eq!(c.player(&chef).unwrap().coin,60);
    let expansion=command_number(crate::test::run_command(&c,&chef,&WorldCmd::Empty(OpEmpty::ExpandFacility)));
    assert_eq!(c.owner_of(&expansion),chef);assert_eq!(c.player(&chef).unwrap().facility_slots,4);
    assert!(c.try_transfer(&chef,&buyer,&expansion).is_err());
    command_done(crate::test::run_command(&c,&chef,&WorldCmd::SymU32U32(OpSymU32U32::NpcSell,(*(&eggs)).clone(),*(&3),*(&13))));
    assert_eq!(command_number(crate::test::run_command(&c,&chef,&WorldCmd::Empty(OpEmpty::UpgradeWarehouse))),72);
    assert_eq!(c.player(&chef).unwrap().npc_earned,69);
    assert_eq!(c.stat(&1),109);assert_eq!(c.stat(&2),90);assert_eq!(c.stat(&3),19);
}

#[test]
fn apiary_nfts_and_species_capacity(){
    use soroban_sdk::testutils::{Address as _,Ledger};
    let e=Env::default();e.mock_all_auths();e.ledger().set_timestamp(1000);
    let id=register_world(&e,StakeConfig::Disabled,ReviewConfig::Disabled);let c=WorldClient::new(&e,&id);
    let ranch=Address::generate(&e);let farmer=Address::generate(&e);
    for (a,name,role) in [(&ranch,"ApiaryRanch",Role::Rancher),(&farmer,"FlowerFarmer",Role::Farmer)]{
        command_done(crate::test::run_command(&c,a,&WorldCmd::CreateCharacter((*(&String::from_str(&e,name))).clone(),(*(&Gender::Female)).clone())));command_done(crate::test::run_command(&c,a,&WorldCmd::StartProfession((*(&role)).clone())));
    }
    let hen=Symbol::new(&e,"hen");let cow=Symbol::new(&e,"cow");let bee=Symbol::new(&e,"beeColony");
    assert_eq!(c.ranch_capacity(&ranch,&hen),3);assert_eq!(c.ranch_capacity(&ranch,&cow),3);assert_eq!(c.ranch_capacity(&ranch,&bee),3);
    assert!(crate::test::try_command(&c,&farmer,&WorldCmd::Empty(OpEmpty::BuyColony)).is_err());assert!(crate::test::try_command(&c,&ranch,&WorldCmd::Sym(OpSym::RanchExpand,(*(&bee)).clone())).is_err());
    let feed=Symbol::new(&e,"poultryFeed");let flower=Symbol::new(&e,"flower");let seed=Symbol::new(&e,"flowerSeed");
    command_done(crate::test::run_command(&c,&farmer,&WorldCmd::SymU32U32(OpSymU32U32::NpcBuy,(*(&seed)).clone(),*(&1),*(&5))));command_done(crate::test::run_command(&c,&farmer,&WorldCmd::CropAction((*(&CropAction::Plant)).clone(),(*(&flower)).clone())));
    command_done(crate::test::run_command(&c,&ranch,&WorldCmd::AnimalAction(*(&0),(*(&AnimalAction::Water)).clone(),(*(&feed)).clone())));command_done(crate::test::run_command(&c,&ranch,&WorldCmd::AnimalAction(*(&0),(*(&AnimalAction::Feed)).clone(),(*(&feed)).clone())));
    e.ledger().set_timestamp(1060);command_done(crate::test::run_command(&c,&ranch,&WorldCmd::AnimalAction(*(&0),(*(&AnimalAction::Collect)).clone(),(*(&feed)).clone())));
    command_done(crate::test::run_command(&c,&ranch,&WorldCmd::SymU32U32(OpSymU32U32::NpcSell,(*(&Symbol::new(&e,"eggs"))).clone(),*(&2),*(&13))));
    let hive=command_number(crate::test::run_command(&c,&ranch,&WorldCmd::Empty(OpEmpty::BuyHive)));let colony=command_number(crate::test::run_command(&c,&ranch,&WorldCmd::Empty(OpEmpty::BuyColony)));assert_eq!(c.owner_of(&colony),ranch);
    command_done(crate::test::run_command(&c,&ranch,&WorldCmd::U32U32(OpU32U32::AssignColony,*(&colony),*(&hive))));assert!(crate::test::try_command(&c,&ranch,&WorldCmd::ListNft(*(&hive),*(&4),*(&60))).is_err());assert!(crate::test::try_command(&c,&ranch,&WorldCmd::ListNft(*(&colony),*(&4),*(&60))).is_err());command_done(crate::test::run_command(&c,&ranch,&WorldCmd::U32(OpU32::ApiaryWater,*(&2))));
    assert!(crate::test::try_command(&c,&ranch,&WorldCmd::BeeAction(*(&colony),(*(&BeeAction::Feed)).clone())).is_err());
    e.ledger().set_timestamp(1120);command_done(crate::test::run_command(&c,&farmer,&WorldCmd::CropAction((*(&CropAction::Harvest)).clone(),(*(&flower)).clone())));
    let order=command_number(crate::test::run_command(&c,&ranch,&WorldCmd::CreateOrder((*(&flower)).clone(),*(&1),*(&2),*(&60),*(&false))));command_done(crate::test::run_command(&c,&farmer,&WorldCmd::U32(OpU32::AcceptOrder,*(&order))));command_done(crate::test::run_command(&c,&farmer,&WorldCmd::U32(OpU32::DeliverOrder,*(&order))));
    command_done(crate::test::run_command(&c,&ranch,&WorldCmd::BeeAction(*(&colony),(*(&BeeAction::Feed)).clone())));
    assert!(crate::test::try_command(&c,&ranch,&WorldCmd::U32(OpU32::UnassignColony,*(&colony))).is_err());assert!(crate::test::try_command(&c,&ranch,&WorldCmd::BeeAction(*(&colony),(*(&BeeAction::Honey)).clone())).is_err());
    e.ledger().set_timestamp(1195);command_done(crate::test::run_command(&c,&ranch,&WorldCmd::BeeAction(*(&colony),(*(&BeeAction::Honey)).clone())));command_done(crate::test::run_command(&c,&ranch,&WorldCmd::BeeAction(*(&colony),(*(&BeeAction::Wax)).clone())));
    let p=c.player(&ranch).unwrap();
    assert_eq!(p.inventory.get(Symbol::new(&e,"honey")),Some(2));assert_eq!(p.inventory.get(Symbol::new(&e,"beeswax")),Some(1));
    assert!(crate::test::try_command(&c,&ranch,&WorldCmd::BeeAction(*(&colony),(*(&BeeAction::Honey)).clone())).is_err());
    command_done(crate::test::run_command(&c,&ranch,&WorldCmd::U32(OpU32::UnassignColony,*(&colony))));
    let n=command_number(crate::test::run_command(&c,&ranch,&WorldCmd::ListNft(*(&hive),*(&4),*(&60))));assert!(crate::test::try_command(&c,&ranch,&WorldCmd::U32U32(OpU32U32::AssignColony,*(&colony),*(&hive))).is_err());command_done(crate::test::run_command(&c,&ranch,&WorldCmd::U32U32(OpU32U32::CancelNft,*(&hive),*(&n))));
    assert_eq!(c.stat(&1),66);assert_eq!(c.stat(&2),43);assert_eq!(c.stat(&3),23);
}

#[test]
fn breeding_reserves_capacity_and_mints_only_after_incubation(){
    use soroban_sdk::testutils::{Address as _,Ledger};
    let e=Env::default();e.mock_all_auths();e.ledger().set_timestamp(1000);
    let id=register_world(&e,StakeConfig::Disabled,ReviewConfig::Disabled);let c=WorldClient::new(&e,&id);
    let a=Address::generate(&e);command_done(crate::test::run_command(&c,&a,&WorldCmd::CreateCharacter((*(&String::from_str(&e,"BreedRanch"))).clone(),(*(&Gender::Female)).clone())));command_done(crate::test::run_command(&c,&a,&WorldCmd::StartProfession((*(&Role::Rancher)).clone())));
    let hen=Symbol::new(&e,"hen");let feed=Symbol::new(&e,"poultryFeed");let eggs=Symbol::new(&e,"eggs");
    let mother=c.player(&a).unwrap().animal_nfts.get(0).unwrap();
    let father=command_number(crate::test::run_command(&c,&a,&WorldCmd::Sym(OpSym::BuyBreedingMale,(*(&hen)).clone())));
    command_done(crate::test::run_command(&c,&a,&WorldCmd::AnimalAction(*(&0),(*(&AnimalAction::Water)).clone(),(*(&feed)).clone())));command_done(crate::test::run_command(&c,&a,&WorldCmd::AnimalAction(*(&0),(*(&AnimalAction::Feed)).clone(),(*(&feed)).clone())));
    e.ledger().set_timestamp(1060);command_done(crate::test::run_command(&c,&a,&WorldCmd::AnimalAction(*(&0),(*(&AnimalAction::Collect)).clone(),(*(&feed)).clone())));command_done(crate::test::run_command(&c,&a,&WorldCmd::AnimalAction(*(&0),(*(&AnimalAction::Manure)).clone(),(*(&feed)).clone())));
    command_done(crate::test::run_command(&c,&a,&WorldCmd::SymU32U32(OpSymU32U32::NpcSell,(*(&eggs)).clone(),*(&1),*(&13))));
    command_done(crate::test::run_command(&c,&a,&WorldCmd::U32U32(OpU32U32::StartBreeding,*(&mother),*(&father))));
    assert!(crate::test::try_command(&c,&a,&WorldCmd::ListNft(*(&mother),*(&5),*(&60))).is_err());
    assert!(crate::test::try_command(&c,&a,&WorldCmd::Sym(OpSym::BuyAnimal,(*(&hen)).clone())).is_err());
    assert!(crate::test::try_command(&c,&a,&WorldCmd::Sym(OpSym::FinishBreeding,(*(&hen)).clone())).is_err());
    e.ledger().set_timestamp(4660);let child=command_number(crate::test::run_command(&c,&a,&WorldCmd::Sym(OpSym::FinishBreeding,(*(&hen)).clone())));
    assert_eq!(c.owner_of(&child),a);
    let p=c.player(&a).unwrap();let slot=p.animal_nfts.iter().find(|(_,id)|*id==child).unwrap().0;
    let state=p.animals.get(slot).unwrap();assert_eq!(state.mature_at,91060);assert_eq!(state.growth_feeds,0);
    assert!(p.breeding.is_empty());assert!(crate::test::try_command(&c,&a,&WorldCmd::Sym(OpSym::FinishBreeding,(*(&hen)).clone())).is_err());
    command_done(crate::test::run_command(&c,&a,&WorldCmd::AnimalAction(*(&slot),(*(&AnimalAction::Water)).clone(),(*(&feed)).clone())));command_done(crate::test::run_command(&c,&a,&WorldCmd::AnimalAction(*(&slot),(*(&AnimalAction::Feed)).clone(),(*(&feed)).clone())));
    assert_eq!(c.player(&a).unwrap().animals.get(slot).unwrap().ready,0);
    assert_eq!(c.stat(&3),15);
}

#[test]
fn land_expansion_weather_and_compost(){
    use soroban_sdk::testutils::{Address as _,Ledger};
    let e=Env::default();e.mock_all_auths();e.ledger().set_timestamp(1000);
    let id=register_world(&e,StakeConfig::Disabled,ReviewConfig::Disabled);let c=WorldClient::new(&e,&id);
    let a=Address::generate(&e);let b=Address::generate(&e);
    command_done(crate::test::run_command(&c,&a,&WorldCmd::CreateCharacter((*(&String::from_str(&e,"LandFarmer"))).clone(),(*(&Gender::Female)).clone())));command_done(crate::test::run_command(&c,&a,&WorldCmd::StartProfession((*(&Role::Farmer)).clone())));
    command_done(crate::test::run_command(&c,&b,&WorldCmd::CreateCharacter((*(&String::from_str(&e,"CompostRanch"))).clone(),(*(&Gender::Male)).clone())));command_done(crate::test::run_command(&c,&b,&WorldCmd::StartProfession((*(&Role::Rancher)).clone())));
    let wheat=Symbol::new(&e,"wheat");let corn=Symbol::new(&e,"corn");
    assert!(crate::test::try_command(&c,&a,&WorldCmd::Empty(OpEmpty::ExpandLand)).is_err());assert!(crate::test::try_command(&c,&a,&WorldCmd::FieldAction(*(&1),(*(&CropAction::Plant)).clone(),(*(&wheat)).clone())).is_err());
    for i in 0..4u64{e.ledger().set_timestamp(1000+i*60);command_done(crate::test::run_command(&c,&a,&WorldCmd::CropAction((*(&CropAction::Plant)).clone(),(*(&wheat)).clone())));e.ledger().set_timestamp(1050+i*60);command_done(crate::test::run_command(&c,&a,&WorldCmd::CropAction((*(&CropAction::Harvest)).clone(),(*(&wheat)).clone())));}
    command_done(crate::test::run_command(&c,&a,&WorldCmd::SymU32U32(OpSymU32U32::NpcSell,(*(&wheat)).clone(),*(&8),*(&6))));
    let land=command_number(crate::test::run_command(&c,&a,&WorldCmd::Empty(OpEmpty::ExpandLand)));assert_eq!(c.owner_of(&land),a);
    command_done(crate::test::run_command(&c,&a,&WorldCmd::FieldAction(*(&1),(*(&CropAction::Plant)).clone(),(*(&corn)).clone())));
    command_done(crate::test::run_command(&c,&a,&WorldCmd::CropAction((*(&CropAction::Plant)).clone(),(*(&wheat)).clone())));
    let p=c.player(&a).unwrap();assert!(matches!(p.crop,CropState::Active(_)));assert!(matches!(p.extra_crops.get(1),Some(CropState::Active(_))));
    assert_eq!(rules(&c).weather().0,Weather::Rain);assert_eq!(c.field_environment(&a,&1).unwrap().fertility,70);
    let feed=Symbol::new(&e,"poultryFeed");command_done(crate::test::run_command(&c,&b,&WorldCmd::AnimalAction(*(&0),(*(&AnimalAction::Water)).clone(),(*(&feed)).clone())));command_done(crate::test::run_command(&c,&b,&WorldCmd::AnimalAction(*(&0),(*(&AnimalAction::Feed)).clone(),(*(&feed)).clone())));
    e.ledger().set_timestamp(1330);command_done(crate::test::run_command(&c,&b,&WorldCmd::AnimalAction(*(&0),(*(&AnimalAction::Manure)).clone(),(*(&feed)).clone())));
    command_done(crate::test::run_command(&c,&b,&WorldCmd::U32U32(OpU32U32::StartCompost,*(&1),*(&0))));assert!(crate::test::try_command(&c,&b,&WorldCmd::Empty(OpEmpty::CollectCompost)).is_err());
    e.ledger().set_timestamp(1390);command_done(crate::test::run_command(&c,&b,&WorldCmd::Empty(OpEmpty::CollectCompost)));assert!(crate::test::try_command(&c,&b,&WorldCmd::Empty(OpEmpty::CollectCompost)).is_err());
    assert_eq!(c.player(&b).unwrap().inventory.get(Symbol::new(&e,"fertilizer")),Some(1));
}

#[test]
fn referrals_are_immutable_and_wardrobe_is_cosmetic_only(){
    use soroban_sdk::testutils::Address as _;
    let e=Env::default();e.mock_all_auths();let id=register_world(&e,StakeConfig::Disabled,ReviewConfig::Disabled);let c=WorldClient::new(&e,&id);
    let a=Address::generate(&e);let b=Address::generate(&e);let d=Address::generate(&e);
    command_done(crate::test::run_command(&c,&a,&WorldCmd::CreateCharacter((*(&String::from_str(&e,"ReferralOne"))).clone(),(*(&Gender::Female)).clone())));
    assert!(crate::test::try_command(&c,&b,&WorldCmd::CreateCharacterRef((*(&String::from_str(&e,"ReferralTwo"))).clone(),(*(&Gender::Male)).clone(),*(&3))).is_err());
    command_done(crate::test::run_command(&c,&b,&WorldCmd::CreateCharacterRef((*(&String::from_str(&e,"ReferralTwo"))).clone(),(*(&Gender::Male)).clone(),*(&1))));
    assert!(crate::test::try_command(&c,&b,&WorldCmd::CreateCharacterRef((*(&String::from_str(&e,"ReferralTwo"))).clone(),(*(&Gender::Male)).clone(),*(&0))).is_err());
    command_done(crate::test::run_command(&c,&d,&WorldCmd::CreateCharacterRef((*(&String::from_str(&e,"ReferralThree"))).clone(),(*(&Gender::Male)).clone(),*(&1))));
    assert_eq!(c.referral(&b).unwrap().parent,1);assert_eq!(c.referral(&a).unwrap().invited,2);
    let page=c.referral_history(&a,&0,&1);assert_eq!((page.total,page.next),(2,1));assert_eq!(page.children.get(0).unwrap().id,2);
    let pack=Symbol::new(&e,"founder");assert_eq!(rules(&c).cosmetic_pack(&pack).unwrap().2.len(),9);
    let before=c.player(&a).unwrap();
    e.as_contract(&id,||social::mint_pack(&e,&a,&pack).unwrap());
    assert_eq!(c.player(&a).unwrap(),before);
    let w=c.wardrobe(&a);let cape=w.items.iter().find(|(_,k)|*k==Symbol::new(&e,"founderCape")).unwrap().0;
    let badge=w.items.iter().find(|(_,k)|*k==Symbol::new(&e,"founderBadge")).unwrap().0;
    command_done(crate::test::run_command(&c,&a,&WorldCmd::U32(OpU32::EquipCosmetic,*(&cape))));assert!(c.try_transfer(&a,&b,&cape).is_err());
    command_done(crate::test::run_command(&c,&a,&WorldCmd::U32(OpU32::UnequipCosmetic,*(&5))));c.transfer(&a,&b,&cape);
    assert_eq!(c.owner_of(&cape),b);assert!(c.try_transfer(&a,&b,&badge).is_err());
    assert!(crate::test::try_command(&c,&a,&WorldCmd::U32(OpU32::EquipCosmetic,*(&cape))).is_err());
    assert!(e.as_contract(&id,||social::mint_pack(&e,&a,&pack)).is_err());
    assert_eq!(c.stat(&3),0);
}

#[test]
fn referral_storage_does_not_overwrite_nft_owners(){
    use soroban_sdk::testutils::Address as _;
    let e=Env::default();e.mock_all_auths();let id=register_world(&e,StakeConfig::Disabled,ReviewConfig::Disabled);let c=WorldClient::new(&e,&id);
    let a=Address::generate(&e);let b=Address::generate(&e);
    command_done(crate::test::run_command(&c,&a,&WorldCmd::CreateCharacter((*(&String::from_str(&e,"NamespaceA"))).clone(),(*(&Gender::Female)).clone())));
    command_done(crate::test::run_command(&c,&a,&WorldCmd::StartProfession((*(&Role::Farmer)).clone())));let p=c.player(&a).unwrap();
    command_done(crate::test::run_command(&c,&b,&WorldCmd::CreateCharacterRef((*(&String::from_str(&e,"NamespaceB"))).clone(),(*(&Gender::Male)).clone(),*(&1))));
    assert_eq!(c.owner_of(&p.property_nft),a);
    assert_eq!(c.referral(&b).unwrap().parent,1);
    command_done(crate::test::run_command(&c,&a,&WorldCmd::CropAction((*(&CropAction::Plant)).clone(),(*(&Symbol::new(&e,"wheat"))).clone())));
}
#[test]
fn daily_request_requires_production_and_cross_role_trade(){
    use soroban_sdk::testutils::{Address as _,Ledger};
    let e=Env::default();e.mock_all_auths();e.ledger().set_timestamp(1000);
    let id=register_world(&e,StakeConfig::Disabled,ReviewConfig::Disabled);let c=WorldClient::new(&e,&id);
    let chef=Address::generate(&e);let farmer=Address::generate(&e);
    command_done(crate::test::run_command(&c,&chef,&WorldCmd::CreateCharacter((*(&String::from_str(&e,"DailyChef"))).clone(),(*(&Gender::Female)).clone())));command_done(crate::test::run_command(&c,&chef,&WorldCmd::StartProfession((*(&Role::Chef)).clone())));
    command_done(crate::test::run_command(&c,&farmer,&WorldCmd::CreateCharacter((*(&String::from_str(&e,"DailyFarmer"))).clone(),(*(&Gender::Male)).clone())));command_done(crate::test::run_command(&c,&farmer,&WorldCmd::StartProfession((*(&Role::Farmer)).clone())));
    let req=c.daily_request(&chef).unwrap();
    assert!(crate::test::try_command(&c,&chef,&WorldCmd::CompleteDaily(*(&req.day),(*(&req.item)).clone())).is_err());
    let bread=Symbol::new(&e,"bread");command_done(crate::test::run_command(&c,&chef,&WorldCmd::U32Sym(OpU32Sym::StartJob,*(&0),(*(&bread)).clone())));command_done(crate::test::run_command(&c,&chef,&WorldCmd::U32Sym(OpU32Sym::StartJob,*(&1),(*(&req.item)).clone())));
    e.ledger().set_timestamp(1100);command_done(crate::test::run_command(&c,&chef,&WorldCmd::U32(OpU32::CollectJob,*(&0))));command_done(crate::test::run_command(&c,&chef,&WorldCmd::U32(OpU32::CollectJob,*(&1))));
    let order=command_number(crate::test::run_command(&c,&farmer,&WorldCmd::CreateOrder((*(&bread)).clone(),*(&1),*(&5),*(&60),*(&false))));command_done(crate::test::run_command(&c,&chef,&WorldCmd::U32(OpU32::AcceptOrder,*(&order))));command_done(crate::test::run_command(&c,&chef,&WorldCmd::U32(OpU32::DeliverOrder,*(&order))));
    command_done(crate::test::run_command(&c,&chef,&WorldCmd::CompleteDaily(*(&req.day),(*(&req.item)).clone())));assert!(crate::test::try_command(&c,&chef,&WorldCmd::CompleteDaily(*(&req.day),(*(&req.item)).clone())).is_err());
    assert!(crate::test::try_command(&c,&chef,&WorldCmd::U64(OpU64::ClaimDaily,*(&req.day))).is_err());
    let prior=c.stat(&3);
    e.ledger().set_timestamp(86400);assert_eq!(command_number(crate::test::run_command(&c,&chef,&WorldCmd::U64(OpU64::ClaimDaily,*(&req.day)))),3);
    assert_eq!(c.stat(&3),prior+3);assert!(crate::test::try_command(&c,&chef,&WorldCmd::U64(OpU64::ClaimDaily,*(&req.day))).is_err());
    assert_eq!(c.daily_allocation(&req.day).unwrap().remaining,0);
}

#[test]
fn wealth_rank_tracks_decreases_and_escrow(){
    use soroban_sdk::testutils::Address as _;
    let e=Env::default();e.mock_all_auths();let id=register_world(&e,StakeConfig::Disabled,ReviewConfig::Disabled);let c=WorldClient::new(&e,&id);
    let a=Address::generate(&e);let b=Address::generate(&e);let d=Address::generate(&e);
    for (o,name,role) in [(&a,"RankFarmer",Role::Farmer),(&b,"RankChef",Role::Chef),(&d,"RankCraft",Role::Craftsman)]{
        command_done(crate::test::run_command(&c,o,&WorldCmd::CreateCharacter((*(&String::from_str(&e,name))).clone(),(*(&Gender::Female)).clone())));command_done(crate::test::run_command(&c,o,&WorldCmd::StartProfession((*(&role)).clone())));
    }
    let w=Symbol::new(&e,"Wealth");let eggs=Symbol::new(&e,"eggs");let wheat=Symbol::new(&e,"wheat");
    assert_eq!(ranking(&c).page(&w,&0,&0,&3).get(0).unwrap().owner,a);
    command_done(crate::test::run_command(&c,&b,&WorldCmd::SymU32U32(OpSymU32U32::NpcSell,(*(&eggs)).clone(),*(&1),*(&13))));assert_eq!(c.rank_position(&b,&w,&0).unwrap().position,1);
    let order=command_number(crate::test::run_command(&c,&b,&WorldCmd::CreateOrder((*(&wheat)).clone(),*(&1),*(&10),*(&60),*(&false))));assert_eq!(c.rank_position(&b,&w,&0).unwrap().points,33);
    command_done(crate::test::run_command(&c,&b,&WorldCmd::U32(OpU32::CancelOrder,*(&order))));command_done(crate::test::run_command(&c,&b,&WorldCmd::SymU32U32(OpSymU32U32::NpcBuy,(*(&wheat)).clone(),*(&2),*(&7))));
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
    command_done(crate::test::run_command(&c,&owner,&WorldCmd::CreateCharacter((*(&String::from_str(&e,"StakeFarmer"))).clone(),(*(&Gender::Female)).clone())));command_done(crate::test::run_command(&c,&owner,&WorldCmd::StartProfession((*(&Role::Farmer)).clone())));
    let n=10_000_000i128;
    assert!(crate::test::try_command(&c,&owner,&WorldCmd::StakeGrow(*(&n))).is_err());
    grow.approve(&owner,&c.contract_addr(&4),&n,&1000);
    let pos=command_stake(crate::test::run_command(&c,&owner,&WorldCmd::StakeGrow(*(&n))));assert_eq!(settlement(&c).custody().unwrap().principal,n);
    assert_eq!(grow.balance(&c.contract_addr(&4)),n);assert_eq!(grow.allowance(&owner,&c.contract_addr(&4)),0);
    assert!(crate::test::try_command(&c,&owner,&WorldCmd::StakeGrow(*(&n))).is_err());assert!(settlement(&c).try_unstake(&owner,&n,&pos.unlock).is_err());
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
    command_done(crate::test::run_command(&c,&owner,&WorldCmd::CreateCharacter((*(&String::from_str(&e,"ConvertFarmer"))).clone(),(*(&Gender::Female)).clone())));command_done(crate::test::run_command(&c,&owner,&WorldCmd::StartProfession((*(&Role::Farmer)).clone())));
    grow.approve(&owner,&c.contract_addr(&4),&10_000_000,&1000);let pos=command_stake(crate::test::run_command(&c,&owner,&WorldCmd::StakeGrow(*(&10_000_000))));
    assert!(c.conversion_quote(&owner,&1).is_none());
    grow.approve(&owner,&c.contract_addr(&4),&1000,&1000);settlement(&c).fund(&owner,&1000);
    let q=c.conversion_quote(&owner,&10).unwrap();assert_eq!(q.amount,1000);
    assert_eq!(command_amount(crate::test::run_command(&c,&owner,&WorldCmd::U32I128U64(OpU32I128U64::ConvertCoin,*(&10),*(&q.amount),*(&q.nonce)))),1000);
    assert!(crate::test::try_command(&c,&owner,&WorldCmd::U32I128U64(OpU32I128U64::ConvertCoin,*(&10),*(&q.amount),*(&q.nonce))).is_err());
    let custody=settlement(&c).custody().unwrap();assert_eq!((custody.principal,custody.conversion,custody.balance),(10_000_000,0,10_000_000));
    assert_eq!(settlement(&c).state().coin_spent,10);assert_eq!(c.stat(&3),10);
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
    command_done(crate::test::run_command(&c,&chef,&WorldCmd::CreateCharacter((*(&String::from_str(&e,"BonusChef"))).clone(),(*(&Gender::Female)).clone())));command_done(crate::test::run_command(&c,&chef,&WorldCmd::StartProfession((*(&Role::Chef)).clone())));
    command_done(crate::test::run_command(&c,&farmer,&WorldCmd::CreateCharacter((*(&String::from_str(&e,"BonusFarmer"))).clone(),(*(&Gender::Male)).clone())));command_done(crate::test::run_command(&c,&farmer,&WorldCmd::StartProfession((*(&Role::Farmer)).clone())));
    grow.approve(&chef,&c.contract_addr(&4),&10_000_000,&1000);let pos=command_stake(crate::test::run_command(&c,&chef,&WorldCmd::StakeGrow(*(&10_000_000))));
    e.ledger().set_timestamp(88400);
    let req=c.daily_request(&chef).unwrap();let bread=Symbol::new(&e,"bread");
    command_done(crate::test::run_command(&c,&chef,&WorldCmd::U32Sym(OpU32Sym::StartJob,*(&0),(*(&bread)).clone())));command_done(crate::test::run_command(&c,&chef,&WorldCmd::U32Sym(OpU32Sym::StartJob,*(&1),(*(&req.item)).clone())));
    e.ledger().set_timestamp(88500);command_done(crate::test::run_command(&c,&chef,&WorldCmd::U32(OpU32::CollectJob,*(&0))));command_done(crate::test::run_command(&c,&chef,&WorldCmd::U32(OpU32::CollectJob,*(&1))));
    let order=command_number(crate::test::run_command(&c,&farmer,&WorldCmd::CreateOrder((*(&bread)).clone(),*(&1),*(&5),*(&60),*(&false))));command_done(crate::test::run_command(&c,&chef,&WorldCmd::U32(OpU32::AcceptOrder,*(&order))));command_done(crate::test::run_command(&c,&chef,&WorldCmd::U32(OpU32::DeliverOrder,*(&order))));
    let energy=c.player(&chef).unwrap().energy;command_done(crate::test::run_command(&c,&chef,&WorldCmd::CompleteDaily(*(&req.day),(*(&req.item)).clone())));
    assert_eq!(c.player(&chef).unwrap().energy,(energy+3).min(100));
    assert!(c.stake_daily_entry(&chef,&req.day).is_some());assert!(crate::test::try_command(&c,&chef,&WorldCmd::U64(OpU64::ClaimStakeDaily,*(&req.day))).is_err());
    e.ledger().set_timestamp(pos.unlock);settlement(&c).unstake(&chef,&pos.amount,&pos.unlock);
    // No eligible expenditure occurred; zero entitlement is terminal.
    assert_eq!(command_number(crate::test::run_command(&c,&chef,&WorldCmd::U64(OpU64::ClaimStakeDaily,*(&req.day)))),0);assert!(crate::test::try_command(&c,&chef,&WorldCmd::U64(OpU64::ClaimStakeDaily,*(&req.day))).is_err());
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
    for (o,name,role) in [(&a,"GrowFarmer",Role::Farmer),(&b,"GrowChef",Role::Chef)]{command_done(crate::test::run_command(&c,o,&WorldCmd::CreateCharacter((*(&String::from_str(&e,name))).clone(),(*(&Gender::Female)).clone())));command_done(crate::test::run_command(&c,o,&WorldCmd::StartProfession((*(&role)).clone())));}
    let pack=Symbol::new(&e,"villageStyle");let price=5_000_000i128;
    assert!(crate::test::try_command(&c,&a,&WorldCmd::SymU32I128(OpSymU32I128::BuyCosmeticPack,(*(&pack)).clone(),*(&1),*(&price))).is_err());assert_eq!(c.wardrobe(&a).items.len(),0);
    grow.approve(&a,&c.contract_addr(&4),&price,&1000);command_done(crate::test::run_command(&c,&a,&WorldCmd::SymU32I128(OpSymU32I128::BuyCosmeticPack,(*(&pack)).clone(),*(&1),*(&price))));
    assert_eq!(grow.balance(&treasury),price);assert_eq!(c.wardrobe(&a).items.len(),3);
    let nft=c.wardrobe(&a).items.iter().next().unwrap().0;let amount=2_000_000i128;
    let nonce=command_number(crate::test::run_command(&c,&a,&WorldCmd::U32I128U64(OpU32I128U64::ListGrowNft,*(&nft),*(&amount),*(&60))));assert!(crate::test::try_command(&c,&a,&WorldCmd::U32(OpU32::EquipCosmetic,*(&nft))).is_err());
    assert!(crate::test::try_command(&c,&b,&WorldCmd::BuyGrowNft(*(&nft),*(&nonce),*(&amount))).is_err());assert_eq!(c.owner_of(&nft),a);
    grow.approve(&b,&c.contract_addr(&4),&amount,&1000);command_done(crate::test::run_command(&c,&b,&WorldCmd::BuyGrowNft(*(&nft),*(&nonce),*(&amount))));
    assert_eq!(c.owner_of(&nft),b);assert_eq!(grow.balance(&a),97_000_000);assert!(crate::test::try_command(&c,&b,&WorldCmd::BuyGrowNft(*(&nft),*(&nonce),*(&amount))).is_err());
    let k=Symbol::new(&e,"farmerBasic");let cost=15_000_000i128;grow.approve(&a,&c.contract_addr(&4),&cost,&1000);
    command_done(crate::test::run_command(&c,&a,&WorldCmd::SymU32I128(OpSymU32I128::BuyProductivePack,(*(&k)).clone(),*(&1),*(&cost))));assert_eq!(c.player(&a).unwrap().land_nfts.len(),2);
    assert_eq!(c.productive_claim(&a).unwrap().amount,cost);assert!(crate::test::try_command(&c,&a,&WorldCmd::SymU32I128(OpSymU32I128::BuyProductivePack,(*(&k)).clone(),*(&1),*(&cost))).is_err());
    assert!(c.productive_pack(&Symbol::new(&e,"farmerPlus")).unwrap().available);
    let lamp=c.lamp(&a).unwrap();command_done(crate::test::run_command(&c,&a,&WorldCmd::PlaceLamp(*(&lamp.id),(*(&Symbol::new(&e,"plot"))).clone(),*(&1))));assert!(c.try_transfer(&a,&b,&lamp.id).is_err());command_done(crate::test::run_command(&c,&a,&WorldCmd::U32(OpU32::RemoveLamp,*(&lamp.id))));
    assert_eq!(grow.balance(&treasury),20_000_000);assert_eq!(c.stat(&3),40);assert_eq!(settlement(&c).custody().unwrap().balance,0);
}

#[test]
fn fence_nft_protection_and_transfer_guards(){
    use soroban_sdk::testutils::{Address as _,Ledger};
    let e=Env::default();e.mock_all_auths();e.ledger().set_timestamp(1800);
    let id=register_world(&e,StakeConfig::Disabled,ReviewConfig::Disabled);let c=WorldClient::new(&e,&id);
    let a=Address::generate(&e);let b=Address::generate(&e);
    for (o,name,role) in [(&a,"FenceMaker",Role::Craftsman),(&b,"FenceFarmer",Role::Farmer)]{command_done(crate::test::run_command(&c,o,&WorldCmd::CreateCharacter((*(&String::from_str(&e,name))).clone(),(*(&Gender::Female)).clone())));command_done(crate::test::run_command(&c,o,&WorldCmd::StartProfession((*(&role)).clone())));}
    let fence=Symbol::new(&e,"fence");let wheat=Symbol::new(&e,"wheat");command_done(crate::test::run_command(&c,&a,&WorldCmd::U32Sym(OpU32Sym::StartJob,*(&0),(*(&fence)).clone())));
    assert!(crate::test::try_command(&c,&a,&WorldCmd::U32(OpU32::FinishFence,*(&0))).is_err());
    e.ledger().set_timestamp(1860);assert!(crate::test::try_command(&c,&a,&WorldCmd::U32(OpU32::CollectJob,*(&0))).is_err());let token=command_number(crate::test::run_command(&c,&a,&WorldCmd::U32(OpU32::FinishFence,*(&0))));
    let n=command_number(crate::test::run_command(&c,&a,&WorldCmd::ListNft(*(&token),*(&4),*(&60))));command_done(crate::test::run_command(&c,&b,&WorldCmd::BuyNft(*(&token),*(&n),*(&4))));
    assert_eq!(c.owner_of(&token),b);command_done(crate::test::run_command(&c,&b,&WorldCmd::U32U32(OpU32U32::InstallFence,*(&token),*(&0))));
    assert!(crate::test::try_command(&c,&b,&WorldCmd::ListNft(*(&token),*(&4),*(&60))).is_err());assert!(c.try_transfer(&b,&a,&token).is_err());
    command_done(crate::test::run_command(&c,&b,&WorldCmd::CropAction((*(&CropAction::Plant)).clone(),(*(&wheat)).clone())));e.ledger().set_timestamp(1980);
    assert!(!c.field_environment(&b,&0).unwrap().pests);
    command_done(crate::test::run_command(&c,&b,&WorldCmd::U32U32(OpU32U32::RemoveFence,*(&token),*(&0))));assert!(c.field_environment(&b,&0).unwrap().pests);
    c.transfer(&b,&a,&token);assert_eq!(c.owner_of(&token),a);assert_eq!(c.stat(&3),40);
}

#[test]
fn reviewed_referral_only_rewards_independent_completed_orders(){
    use soroban_sdk::testutils::{Address as _,Ledger};
    let e=Env::default();e.mock_all_auths();e.ledger().set_timestamp(1000);
    let reviewer=Address::generate(&e);let parent=Address::generate(&e);let child=Address::generate(&e);
    let b=Address::generate(&e);let d=Address::generate(&e);
    let id=register_world(&e,StakeConfig::Disabled,ReviewConfig::Reviewer(reviewer));
    let c=WorldClient::new(&e,&id);
    command_done(crate::test::run_command(&c,&parent,&WorldCmd::CreateCharacter((*(&String::from_str(&e,"ReferralParent"))).clone(),(*(&Gender::Female)).clone())));command_done(crate::test::run_command(&c,&parent,&WorldCmd::StartProfession((*(&Role::Rancher)).clone())));
    command_done(crate::test::run_command(&c,&child,&WorldCmd::CreateCharacterRef((*(&String::from_str(&e,"ReferralChild"))).clone(),(*(&Gender::Female)).clone(),*(&1))));command_done(crate::test::run_command(&c,&child,&WorldCmd::StartProfession((*(&Role::Farmer)).clone())));
    for (o,name,role) in [(&b,"IndependentChef",Role::Chef),(&d,"IndependentCraft",Role::Craftsman)]{
        command_done(crate::test::run_command(&c,o,&WorldCmd::CreateCharacter((*(&String::from_str(&e,name))).clone(),(*(&Gender::Female)).clone())));command_done(crate::test::run_command(&c,o,&WorldCmd::StartProfession((*(&role)).clone())));
    }
    c.record_referral_review(&child,&1,&ReviewDecision::Approved,&1100);
    assert!(crate::test::try_command(&c,&child,&WorldCmd::Empty(OpEmpty::QualifyReferral)).is_err());
    let wheat=Symbol::new(&e,"wheat");command_done(crate::test::run_command(&c,&child,&WorldCmd::CropAction((*(&CropAction::Plant)).clone(),(*(&wheat)).clone())));
    e.ledger().set_timestamp(1060);command_done(crate::test::run_command(&c,&child,&WorldCmd::CropAction((*(&CropAction::Harvest)).clone(),(*(&wheat)).clone())));
    for o in [&b,&d]{let n=command_number(crate::test::run_command(&c,o,&WorldCmd::CreateOrder((*(&wheat)).clone(),*(&1),*(&2),*(&60),*(&false))));command_done(crate::test::run_command(&c,&child,&WorldCmd::U32(OpU32::AcceptOrder,*(&n))));command_done(crate::test::run_command(&c,&child,&WorldCmd::U32(OpU32::DeliverOrder,*(&n))));}
    assert!(c.referral_evidence(&child).unwrap().ready_for_review);
    e.ledger().set_timestamp(1100);assert!(crate::test::try_command(&c,&child,&WorldCmd::Empty(OpEmpty::QualifyReferral)).is_err());
    assert!(c.try_record_referral_review(&child,&1,&ReviewDecision::Approved,&1200).is_err());
    c.record_referral_review(&child,&2,&ReviewDecision::Approved,&1200);
    let supply=c.stat(&3);command_done(crate::test::run_command(&c,&child,&WorldCmd::Empty(OpEmpty::QualifyReferral)));assert!(crate::test::try_command(&c,&child,&WorldCmd::Empty(OpEmpty::QualifyReferral)).is_err());
    let r=c.referral_rewards(&parent);assert_eq!((r.valid,r.weekly,r.points),(1,1,1));
    assert_eq!(c.rank_position(&parent,&Symbol::new(&e,"AllTimeReferral"),&0).unwrap().points,1);
    assert!(crate::test::try_command(&c,&parent,&WorldCmd::Sym(OpSym::ClaimReferralCosmetic,(*(&Symbol::new(&e,"referral_banner"))).clone())).is_err());
    assert_eq!(c.stat(&3),supply);
}

#[test]
fn weekly_cash_and_unique_trade_peer_ranking(){
    use soroban_sdk::testutils::{Address as _,Ledger};
    let e=Env::default();e.mock_all_auths();e.ledger().set_timestamp(1000);
    let id=register_world(&e,StakeConfig::Disabled,ReviewConfig::Disabled);let c=WorldClient::new(&e,&id);
    let a=Address::generate(&e);let b=Address::generate(&e);
    command_done(crate::test::run_command(&c,&a,&WorldCmd::CreateCharacter((*(&String::from_str(&e,"CashFarmer"))).clone(),(*(&Gender::Male)).clone())));command_done(crate::test::run_command(&c,&a,&WorldCmd::StartProfession((*(&Role::Farmer)).clone())));
    command_done(crate::test::run_command(&c,&b,&WorldCmd::CreateCharacter((*(&String::from_str(&e,"CashChef"))).clone(),(*(&Gender::Female)).clone())));command_done(crate::test::run_command(&c,&b,&WorldCmd::StartProfession((*(&Role::Chef)).clone())));
    let earnings=Symbol::new(&e,"WeeklyEarnings");let community=Symbol::new(&e,"Community");let wheat=Symbol::new(&e,"wheat");
    command_done(crate::test::run_command(&c,&a,&WorldCmd::SymU32U32(OpSymU32U32::NpcBuy,(*(&Symbol::new(&e,"seed"))).clone(),*(&1),*(&4))));
    assert_eq!(c.rank_position(&a,&earnings,&0).unwrap().points,-4);
    let cancelled=command_number(crate::test::run_command(&c,&a,&WorldCmd::CreateOrder((*(&wheat)).clone(),*(&1),*(&2),*(&60),*(&false))));
    command_done(crate::test::run_command(&c,&a,&WorldCmd::U32(OpU32::CancelOrder,*(&cancelled))));
    assert_eq!(c.rank_position(&a,&earnings,&0).unwrap().points,-4);
    for _ in 0..2{
        let n=command_number(crate::test::run_command(&c,&a,&WorldCmd::CreateOrder((*(&wheat)).clone(),*(&1),*(&2),*(&60),*(&false))));command_done(crate::test::run_command(&c,&b,&WorldCmd::U32(OpU32::AcceptOrder,*(&n))));command_done(crate::test::run_command(&c,&b,&WorldCmd::U32(OpU32::DeliverOrder,*(&n))));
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
    for (o,n,role) in [(&a,"MoveRanchOne",Role::Rancher),(&b,"MoveRanchTwo",Role::Rancher),(&f,"MoveFarmOne",Role::Farmer),(&h,"MoveFarmTwo",Role::Farmer)]{command_done(crate::test::run_command(&c,o,&WorldCmd::CreateCharacter((*(&String::from_str(&e,n))).clone(),(*(&Gender::Male)).clone())));command_done(crate::test::run_command(&c,o,&WorldCmd::StartProfession((*(&role)).clone())));}
    // Native fixture funding uses the actual checked Coin issuance ledger.
    e.as_contract(&id,||{for o in [&a,&f]{let mut p=player::read(&e,o).unwrap();player::credit_coin(&mut p,200).unwrap();player::record_issue(&e,200).unwrap();player::save(&e,o,&p);}});
    let land=command_number(crate::test::run_command(&c,&f,&WorldCmd::Empty(OpEmpty::ExpandLand)));let land2=command_number(crate::test::run_command(&c,&f,&WorldCmd::Empty(OpEmpty::ExpandLand)));
    assert!(crate::test::try_command(&c,&f,&WorldCmd::ListNft(*(&land),*(&3),*(&60))).is_err());
    let nonce=command_number(crate::test::run_command(&c,&f,&WorldCmd::ListNft(*(&land2),*(&3),*(&60))));
    assert!(crate::test::try_command(&c,&f,&WorldCmd::FieldAction(*(&2),(*(&CropAction::Plant)).clone(),(*(&Symbol::new(&e,"wheat"))).clone())).is_err());
    assert!(crate::test::try_command(&c,&f,&WorldCmd::Empty(OpEmpty::ExpandLand)).is_err());
    command_done(crate::test::run_command(&c,&h,&WorldCmd::BuyNft(*(&land2),*(&nonce),*(&3))));assert_eq!(c.owner_of(&land2),h);assert_eq!(c.player(&h).unwrap().land_nfts.get(1),Some(land2));
    let bee=Symbol::new(&e,"beeColony");let right=command_number(crate::test::run_command(&c,&a,&WorldCmd::Sym(OpSym::RanchExpand,(*(&bee)).clone())));
    let hive=command_number(crate::test::run_command(&c,&a,&WorldCmd::Empty(OpEmpty::BuyHive)));let colony=command_number(crate::test::run_command(&c,&a,&WorldCmd::Empty(OpEmpty::BuyColony)));
    let n=command_number(crate::test::run_command(&c,&a,&WorldCmd::ListNft(*(&right),*(&5),*(&60))));assert_eq!(c.ranch_capacity(&a,&bee),3);
    command_done(crate::test::run_command(&c,&b,&WorldCmd::BuyNft(*(&right),*(&n),*(&5))));assert_eq!(c.ranch_capacity(&b,&bee),6);
    c.transfer(&a,&b,&hive);c.transfer(&a,&b,&colony);
    assert_eq!(c.owner_of(&colony),b);command_done(crate::test::run_command(&c,&b,&WorldCmd::U32U32(OpU32U32::AssignColony,*(&colony),*(&hive))));
    assert!(c.try_transfer(&b,&a,&hive).is_err());assert!(c.try_transfer(&b,&a,&colony).is_err());
    assert_eq!(c.stat(&3),262);
}

#[test]
fn paid_repair_and_cafe_dining_conserve_coin(){
    use soroban_sdk::testutils::{Address as _,Ledger};
    let e=Env::default();e.mock_all_auths();e.ledger().set_timestamp(1000);
    let id=register_world(&e,StakeConfig::Disabled,ReviewConfig::Disabled);let c=WorldClient::new(&e,&id);
    let a=Address::generate(&e);let b=Address::generate(&e);let d=Address::generate(&e);
    for (o,name,role) in [(&a,"RepairFarmer",Role::Farmer),(&b,"RepairMaker",Role::Craftsman),(&d,"DiningChef",Role::Chef)]{command_done(crate::test::run_command(&c,o,&WorldCmd::CreateCharacter((*(&String::from_str(&e,name))).clone(),(*(&Gender::Female)).clone())));command_done(crate::test::run_command(&c,o,&WorldCmd::StartProfession((*(&role)).clone())));}
    let tool=c.player(&a).unwrap().tool_nfts.get(Symbol::new(&e,"hoe")).unwrap();
    command_done(crate::test::run_command(&c,&b,&WorldCmd::U32(OpU32::SetRepairPrice,*(&4))));
    let q=c.repair_quote(&b,&tool).unwrap();assert_eq!(q.uses,10);
    assert_eq!(command_number(crate::test::run_command(&c,&a,&WorldCmd::BuyRepair((*(&b)).clone(),*(&tool),*(&q.price),*(&q.nonce),*(&q.uses)))),20);
    assert!(crate::test::try_command(&c,&a,&WorldCmd::BuyRepair((*(&b)).clone(),*(&tool),*(&q.price),*(&q.nonce),*(&q.uses))).is_err());
    assert_eq!(c.player(&b).unwrap().inventory.get(Symbol::new(&e,"parts")),Some(1));
    let bread=Symbol::new(&e,"bread");command_done(crate::test::run_command(&c,&d,&WorldCmd::U32Sym(OpU32Sym::StartJob,*(&0),(*(&bread)).clone())));e.ledger().set_timestamp(1100);command_done(crate::test::run_command(&c,&d,&WorldCmd::U32(OpU32::CollectJob,*(&0))));
    command_done(crate::test::run_command(&c,&a,&WorldCmd::CropAction((*(&CropAction::Plant)).clone(),(*(&Symbol::new(&e,"wheat"))).clone())));
    command_done(crate::test::run_command(&c,&d,&WorldCmd::SymU32(OpSymU32::CafeMenu,(*(&bread)).clone(),*(&5))));command_done(crate::test::run_command(&c,&d,&WorldCmd::CafeOpen(*(&true))));
    let before=c.player(&a).unwrap().satiety;command_done(crate::test::run_command(&c,&a,&WorldCmd::AddrSymU32(OpAddrSymU32::CafeDine,(*(&d)).clone(),(*(&bread)).clone(),*(&5))));
    assert_eq!(c.player(&a).unwrap().satiety,(before+30).min(100));
    assert_eq!(c.player(&a).unwrap().inventory.get(bread.clone()),None);
    assert!(crate::test::try_command(&c,&a,&WorldCmd::AddrSymU32(OpAddrSymU32::CafeDine,(*(&d)).clone(),(*(&bread)).clone(),*(&5))).is_err());
    assert_eq!(c.stat(&3),60);
}

#[test]
fn authorization_regression_market_and_equipment(){
    use soroban_sdk::testutils::{Address as _,Ledger};
    let e=Env::default();e.ledger().set_timestamp(1000);e.mock_all_auths();
    let id=register_world(&e,StakeConfig::Disabled,ReviewConfig::Disabled);let c=WorldClient::new(&e,&id);
    let a=Address::generate(&e);let b=Address::generate(&e);
    command_done(crate::test::run_command(&c,&a,&WorldCmd::CreateCharacter((*(&String::from_str(&e,"AuditFarmer"))).clone(),(*(&Gender::Female)).clone())));command_done(crate::test::run_command(&c,&a,&WorldCmd::StartProfession((*(&Role::Farmer)).clone())));
    command_done(crate::test::run_command(&c,&b,&WorldCmd::CreateCharacter((*(&String::from_str(&e,"AuditCraft"))).clone(),(*(&Gender::Male)).clone())));command_done(crate::test::run_command(&c,&b,&WorldCmd::StartProfession((*(&Role::Craftsman)).clone())));
    let tool=c.player(&a).unwrap().tool_nfts.get(Symbol::new(&e,"hoe")).unwrap();
    command_done(crate::test::run_command(&c,&b,&WorldCmd::U32(OpU32::SetRepairPrice,*(&3))));
    let q=c.repair_quote(&b,&tool).unwrap();
    let order=command_number(crate::test::run_command(&c,&a,&WorldCmd::CreateOrder((*(&Symbol::new(&e,"parts"))).clone(),*(&1),*(&2),*(&60),*(&false))));
    let before_a=c.player(&a);let before_b=c.player(&b);
    e.set_auths(&[]);
    assert!(crate::test::try_command(&c,&a,&WorldCmd::StartProfession((*(&Role::Chef)).clone())).is_err());
    assert!(crate::test::try_command(&c,&a,&WorldCmd::SymU32U32(OpSymU32U32::NpcBuy,(*(&Symbol::new(&e,"seed"))).clone(),*(&1),*(&4))).is_err());
    assert!(crate::test::try_command(&c,&a,&WorldCmd::CropAction((*(&CropAction::Plant)).clone(),(*(&Symbol::new(&e,"wheat"))).clone())).is_err());
    assert!(c.try_transfer(&a,&b,&tool).is_err());
    assert!(crate::test::try_command(&c,&a,&WorldCmd::ListNft(*(&tool),*(&3),*(&60))).is_err());
    assert!(crate::test::try_command(&c,&a,&WorldCmd::U32(OpU32::CancelOrder,*(&order))).is_err());
    assert!(crate::test::try_command(&c,&b,&WorldCmd::U32(OpU32::AcceptOrder,*(&order))).is_err());
    assert!(crate::test::try_command(&c,&b,&WorldCmd::U32(OpU32::SetRepairPrice,*(&0))).is_err());
    assert!(crate::test::try_command(&c,&a,&WorldCmd::BuyRepair((*(&b)).clone(),*(&tool),*(&q.price),*(&q.nonce),*(&q.uses))).is_err());
    assert_eq!(c.player(&a),before_a);assert_eq!(c.player(&b),before_b);
    assert_eq!(c.owner_of(&tool),a);assert_eq!(c.stat(&3),40);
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
    command_done(crate::test::run_command(&c,&a,&WorldCmd::CreateCharacter((*(&String::from_str(&e,"AuditMaker"))).clone(),(*(&Gender::Female)).clone())));command_done(crate::test::run_command(&c,&a,&WorldCmd::StartProfession((*(&Role::Craftsman)).clone())));
    command_done(crate::test::run_command(&c,&b,&WorldCmd::CreateCharacter((*(&String::from_str(&e,"AuditFarmer"))).clone(),(*(&Gender::Male)).clone())));command_done(crate::test::run_command(&c,&b,&WorldCmd::StartProfession((*(&Role::Farmer)).clone())));
    let hammer=Symbol::new(&e,"hammer");let h=c.player(&a).unwrap().tool_nfts.get(hammer.clone()).unwrap();
    assert_eq!(command_number(crate::test::run_command(&c,&a,&WorldCmd::U32(OpU32::RepairEquipment,*(&h)))),20);assert!(rules(&c).equipment(&hammer).is_some());
    let hoe=c.player(&b).unwrap().tool_nfts.get(Symbol::new(&e,"hoe")).unwrap();
    command_done(crate::test::run_command(&c,&a,&WorldCmd::U32(OpU32::SetRepairPrice,*(&2))));let old=c.repair_quote(&a,&hoe).unwrap();
    command_done(crate::test::run_command(&c,&b,&WorldCmd::U32(OpU32::UnequipTool,*(&hoe))));
    c.transfer(&b,&a,&hoe);c.transfer(&a,&b,&hoe);
    let fresh=c.repair_quote(&a,&hoe).unwrap();assert_eq!(fresh.nonce,old.nonce+2);
    assert!(crate::test::try_command(&c,&b,&WorldCmd::BuyRepair((*(&a)).clone(),*(&hoe),*(&old.price),*(&old.nonce),*(&old.uses))).is_err());
    assert_eq!(command_number(crate::test::run_command(&c,&b,&WorldCmd::BuyRepair((*(&a)).clone(),*(&hoe),*(&fresh.price),*(&fresh.nonce),*(&fresh.uses)))),20);
    assert_eq!(c.stat(&3),40);
}

#[test]
fn coin_escrow_state_machine_48_orders(){
    use soroban_sdk::testutils::{Address as _,Ledger};
    let e=Env::default();e.mock_all_auths();e.ledger().set_timestamp(1000);
    let id=register_world(&e,StakeConfig::Disabled,ReviewConfig::Disabled);let c=WorldClient::new(&e,&id);
    let a=Address::generate(&e);let b=Address::generate(&e);
    command_done(crate::test::run_command(&c,&a,&WorldCmd::CreateCharacter((*(&String::from_str(&e,"InvariantChef"))).clone(),(*(&Gender::Female)).clone())));command_done(crate::test::run_command(&c,&a,&WorldCmd::StartProfession((*(&Role::Chef)).clone())));
    command_done(crate::test::run_command(&c,&b,&WorldCmd::CreateCharacter((*(&String::from_str(&e,"InvariantFarmer"))).clone(),(*(&Gender::Male)).clone())));command_done(crate::test::run_command(&c,&b,&WorldCmd::StartProfession((*(&Role::Farmer)).clone())));
    let wheat=Symbol::new(&e,"wheat");
    // Transfer the same existing commodity repeatedly; no fixture mint.
    let mut seller=a.clone();let mut buyer=b.clone();
    for i in 0..48u64{
        let now=1000+i*120;e.ledger().set_timestamp(now);
        let before_a=c.player(&a).unwrap();let before_b=c.player(&b).unwrap();
        let n=command_number(crate::test::run_command(&c,&buyer,&WorldCmd::CreateOrder((*(&wheat)).clone(),*(&1),*(&1),*(&60),*(&false))));
        let p=c.player(&buyer).unwrap();assert_eq!(p.locked_coin,1);assert_eq!(p.order_reserved,1);
        match i%4{
            0=>{command_done(crate::test::run_command(&c,&buyer,&WorldCmd::U32(OpU32::CancelOrder,*(&n))));assert!(crate::test::try_command(&c,&buyer,&WorldCmd::U32(OpU32::CancelOrder,*(&n))).is_err());},
            1=>{command_done(crate::test::run_command(&c,&seller,&WorldCmd::U32(OpU32::AcceptOrder,*(&n))));e.ledger().set_timestamp(now+60);c.expire_order(&n);assert!(c.try_expire_order(&n).is_err());},
            2=>{command_done(crate::test::run_command(&c,&seller,&WorldCmd::U32(OpU32::AcceptOrder,*(&n))));command_done(crate::test::run_command(&c,&seller,&WorldCmd::U32(OpU32::ReleaseOrder,*(&n))));command_done(crate::test::run_command(&c,&buyer,&WorldCmd::U32(OpU32::CancelOrder,*(&n))));},
            _=>{command_done(crate::test::run_command(&c,&seller,&WorldCmd::U32(OpU32::AcceptOrder,*(&n))));command_done(crate::test::run_command(&c,&seller,&WorldCmd::U32(OpU32::DeliverOrder,*(&n))));assert!(crate::test::try_command(&c,&seller,&WorldCmd::U32(OpU32::DeliverOrder,*(&n))).is_err());core::mem::swap(&mut seller,&mut buyer);}
        }
        let pa=c.player(&a).unwrap();let pb=c.player(&b).unwrap();
        assert_eq!(u64::from(pa.coin)+u64::from(pb.coin)+u64::from(pa.locked_coin)+u64::from(pb.locked_coin),c.stat(&3));
        assert_eq!(c.stat(&1),40);assert_eq!(c.stat(&2),0);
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
        command_done(crate::test::run_command(&c,&o,&WorldCmd::CreateCharacter((*(&String::from_str(&e,"PackAudit"))).clone(),(*(&Gender::Female)).clone())));command_done(crate::test::run_command(&c,&o,&WorldCmd::StartProfession((*(&role)).clone())));
        let k=Symbol::new(&e,name);let spec=c.productive_pack(&k).unwrap();let before=c.player(&o).unwrap();
        let last=before.tool_nfts.iter().map(|(_,n)|n).chain(before.animal_nfts.iter().map(|(_,n)|n)).chain([before.character_nft,before.property_nft]).max().unwrap();
        let cap=c.productive_capacity(&o,&k).unwrap();assert_eq!(cap.required,required);assert_eq!(cap.warehouse,48);assert_eq!(cap.shortfall,required.saturating_sub(48));
        let cost=spec.price;let funds=grow.balance(&o);
        if cap.shortfall>0{
            grow.approve(&o,&c.contract_addr(&4),&cost,&1000);
            assert!(crate::test::try_command(&c,&o,&WorldCmd::SymU32I128(OpSymU32I128::BuyProductivePack,(*(&k)).clone(),*(&1),*(&cost))).is_err());
            assert_eq!(c.player(&o).unwrap(),before);assert_eq!(grow.balance(&o),funds);
            assert_eq!(grow.allowance(&o,&c.contract_addr(&4)),cost);assert!(c.asset(&(last+1)).is_none());assert!(c.productive_claim(&o).is_none());
            // Native fixture only: isolate checkout at sufficient capacity.
            // Public warehouse upgrades still require 40 Coin per 24 units.
            e.as_contract(&id,||{let mut p=player::read(&e,&o).unwrap();p.warehouse=48+24*((cap.shortfall+23)/24);player::save(&e,&o,&p);});
        }
        let ready=c.player(&o).unwrap();assert_eq!(c.productive_capacity(&o,&k).unwrap().shortfall,0);
        grow.approve(&o,&c.contract_addr(&4),&0,&1000);
        assert!(crate::test::try_command(&c,&o,&WorldCmd::SymU32I128(OpSymU32I128::BuyProductivePack,(*(&k)).clone(),*(&1),*(&cost))).is_err());
        assert_eq!(c.player(&o).unwrap(),ready);assert_eq!(grow.balance(&o),funds);assert_eq!(grow.balance(&treasury),0);
        assert!(c.asset(&(last+1)).is_none());assert!(c.lamp(&o).is_none());assert!(c.productive_claim(&o).is_none());
        grow.approve(&o,&c.contract_addr(&4),&cost,&1000);
        command_done(crate::test::run_command(&c,&o,&WorldCmd::SymU32I128(OpSymU32I128::BuyProductivePack,(*(&k)).clone(),*(&1),*(&cost))));
        let p=c.player(&o).unwrap();
        for good in spec.stock.iter(){assert_eq!(p.inventory.get(good.item.clone()).unwrap_or(0),ready.inventory.get(good.item).unwrap_or(0)+good.quantity);}
        let mut next=last+1;
        for good in spec.nfts.iter(){for _ in 0..good.quantity{let asset=c.asset(&next).unwrap();assert_eq!(asset.kind,good.item);assert_eq!(c.owner_of(&next),o);next+=1;}}
        assert_eq!(c.lamp(&o).unwrap().id,next);assert_eq!(c.owner_of(&next),o);
        assert_eq!(grow.balance(&o),funds-cost);assert_eq!(grow.balance(&treasury),cost);assert_eq!(grow.allowance(&o,&c.contract_addr(&4)),0);
        assert_eq!(c.productive_claim(&o).unwrap().amount,cost);assert!(crate::test::try_command(&c,&o,&WorldCmd::SymU32I128(OpSymU32I128::BuyProductivePack,(*(&k)).clone(),*(&1),*(&cost))).is_err());
        assert_eq!(c.stat(&3),20);assert_eq!(grow.total_supply(),100_000_000_000_000);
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
        command_done(crate::test::run_command(&c,&a,&WorldCmd::CreateCharacter((*(&String::from_str(&e,names[i]))).clone(),(*(&Gender::Female)).clone())));
        std::println!("RESOURCE native create {:?}: {:?}",role,e.cost_estimate().resources());
        command_done(crate::test::run_command(&c,&a,&WorldCmd::StartProfession((*(role)).clone())));
        std::println!("RESOURCE native starter {:?}: {:?}",role,e.cost_estimate().resources());
        owners.push_back(a);
    }
    let farmer=owners.get(0).unwrap();let ranch=owners.get(1).unwrap();let chef=owners.get(2).unwrap();let craft=owners.get(3).unwrap();
    let wheat=Symbol::new(&e,"wheat");let feed=Symbol::new(&e,"poultryFeed");let bread=Symbol::new(&e,"bread");let parts=Symbol::new(&e,"parts");
    command_done(crate::test::run_command(&c,&farmer,&WorldCmd::CropAction((*(&CropAction::Plant)).clone(),(*(&wheat)).clone())));
    std::println!("RESOURCE native plant: {:?}",e.cost_estimate().resources());
    command_done(crate::test::run_command(&c,&ranch,&WorldCmd::AnimalAction(*(&0),(*(&AnimalAction::Water)).clone(),(*(&feed)).clone())));
    command_done(crate::test::run_command(&c,&ranch,&WorldCmd::AnimalAction(*(&0),(*(&AnimalAction::Feed)).clone(),(*(&feed)).clone())));
    std::println!("RESOURCE native feed: {:?}",e.cost_estimate().resources());
    command_done(crate::test::run_command(&c,&chef,&WorldCmd::U32Sym(OpU32Sym::StartJob,*(&0),(*(&bread)).clone())));std::println!("RESOURCE native chef start: {:?}",e.cost_estimate().resources());
    command_done(crate::test::run_command(&c,&craft,&WorldCmd::U32Sym(OpU32Sym::StartJob,*(&0),(*(&parts)).clone())));std::println!("RESOURCE native craft start: {:?}",e.cost_estimate().resources());
    e.ledger().set_timestamp(1100);
    command_done(crate::test::run_command(&c,&farmer,&WorldCmd::CropAction((*(&CropAction::Harvest)).clone(),(*(&wheat)).clone())));std::println!("RESOURCE native harvest: {:?}",e.cost_estimate().resources());
    command_done(crate::test::run_command(&c,&ranch,&WorldCmd::AnimalAction(*(&0),(*(&AnimalAction::Collect)).clone(),(*(&feed)).clone())));std::println!("RESOURCE native collect eggs: {:?}",e.cost_estimate().resources());
    command_done(crate::test::run_command(&c,&chef,&WorldCmd::U32(OpU32::CollectJob,*(&0))));std::println!("RESOURCE native collect chef: {:?}",e.cost_estimate().resources());
    command_done(crate::test::run_command(&c,&craft,&WorldCmd::U32(OpU32::CollectJob,*(&0))));std::println!("RESOURCE native collect craftsman: {:?}",e.cost_estimate().resources());
    let order=command_number(crate::test::run_command(&c,&chef,&WorldCmd::CreateOrder((*(&wheat)).clone(),*(&1),*(&2),*(&60),*(&false))));
    std::println!("RESOURCE native create order: {:?}",e.cost_estimate().resources());
    command_done(crate::test::run_command(&c,&farmer,&WorldCmd::U32(OpU32::AcceptOrder,*(&order))));command_done(crate::test::run_command(&c,&farmer,&WorldCmd::U32(OpU32::DeliverOrder,*(&order))));
    std::println!("RESOURCE native settle order: {:?}",e.cost_estimate().resources());
    assert_eq!(c.stat(&3),80);
}

#[test]
fn ranking_binding_and_world_only_updates(){
    use soroban_sdk::testutils::Address as _;
    let e=Env::default();let world=register_world(&e,StakeConfig::Disabled,ReviewConfig::Disabled);
    let c=WorldClient::new(&e,&world);
    let rank=c.contract_addr(&3);let r=growhaven_ranking::RankingClient::new(&e,&rank);
    assert_eq!(r.world(),world);
    let other=Address::generate(&e);let category=Symbol::new(&e,"Wealth");
    let mut scores=Vec::new(&e);scores.push_back(growhaven_ranking::RankScore{category:category.clone(),period:0,points:999});
    e.set_auths(&[]);
    assert!(r.try_sync(&other,&1,&scores).is_err());
    e.mock_all_auths();
    command_done(crate::test::run_command(&c,&other,&WorldCmd::CreateCharacter((*(&String::from_str(&e,"RankBinding"))).clone(),(*(&Gender::Male)).clone())));
    command_done(crate::test::run_command(&c,&other,&WorldCmd::StartProfession((*(&Role::Farmer)).clone())));
    assert_eq!(r.page(&category,&0,&0,&25).get(0).unwrap().points,20);
    e.set_auths(&[]);
    assert!(r.try_sync(&other,&1,&scores).is_err());
    assert_eq!(c.rank_position(&other,&category,&0).unwrap().points,20);
}

#[test]
fn immutable_rules_catalog_matches_world_consumers(){
    let e=Env::default();let id=register_world(&e,StakeConfig::Disabled,ReviewConfig::Disabled);
    let c=WorldClient::new(&e,&id);let rules=c.contract_addr(&2);let r=growhaven_rules::RulesClient::new(&e,&rules);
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
    let c=WorldClient::new(&e,&id);let vault=c.contract_addr(&4);
    let s=growhaven_settlement::SettlementClient::new(&e,&vault);
    assert_eq!(s.world(),id);
    command_done(crate::test::run_command(&c,&o,&WorldCmd::CreateCharacter((*(&String::from_str(&e,"SettlementAudit"))).clone(),(*(&Gender::Female)).clone())));command_done(crate::test::run_command(&c,&o,&WorldCmd::StartProfession((*(&Role::Farmer)).clone())));
    grow.approve(&o,&vault,&1000,&1000);
    e.set_auths(&[]);assert!(settlement(&c).try_fund(&o,&1000).is_err());assert_eq!(s.state().available,0);assert_eq!(grow.allowance(&o,&vault),1000);
    e.mock_all_auths();settlement(&c).fund(&o,&1000);
    grow.approve(&o,&vault,&10_000_000,&1000);
    let funds=grow.balance(&o);e.set_auths(&[]);
    assert!(s.try_stake(&o,&10_000_000).is_err());
    assert!(s.try_pay(&o,&outsider,&10_000_000).is_err());
    assert!(s.try_payout(&outsider,&1000).is_err());
    assert!(s.try_hold(&o,&1000).is_err());
    assert!(s.try_convert(&o,&10,&1000,&0).is_err());
    assert_eq!(s.state().available,1000);assert_eq!(grow.balance(&o),funds);
    assert_eq!(c.stat(&3),20);assert_eq!(grow.allowance(&o,&vault),10_000_000);
    e.mock_all_auths();let q=c.conversion_quote(&o,&10).unwrap();
    assert_eq!(command_amount(crate::test::run_command(&c,&o,&WorldCmd::U32I128U64(OpU32I128U64::ConvertCoin,*(&10),*(&q.amount),*(&q.nonce)))),1000);
    assert_eq!(c.stat(&3),10);assert_eq!(s.state().available,0);
    assert!(crate::test::try_command(&c,&o,&WorldCmd::U32I128U64(OpU32I128U64::ConvertCoin,*(&10),*(&q.amount),*(&q.nonce))).is_err());
}

#[test]
fn commerce_direct_transition_and_failed_delivery_rollback(){
    use soroban_sdk::testutils::Address as _;
    let e=Env::default();e.mock_all_auths();
    let id=register_world(&e,StakeConfig::Disabled,ReviewConfig::Disabled);let c=WorldClient::new(&e,&id);
    let a=Address::generate(&e);let b=Address::generate(&e);let item=Symbol::new(&e,"honey");
    command_done(crate::test::run_command(&c,&a,&WorldCmd::CreateCharacter((*(&String::from_str(&e,"TradeBuyer"))).clone(),(*(&Gender::Male)).clone())));command_done(crate::test::run_command(&c,&a,&WorldCmd::StartProfession((*(&Role::Farmer)).clone())));
    command_done(crate::test::run_command(&c,&b,&WorldCmd::CreateCharacter((*(&String::from_str(&e,"TradeSeller"))).clone(),(*(&Gender::Female)).clone())));command_done(crate::test::run_command(&c,&b,&WorldCmd::StartProfession((*(&Role::Chef)).clone())));
    let oid=command_number(crate::test::run_command(&c,&a,&WorldCmd::CreateOrder((*(&item)).clone(),*(&1),*(&5),*(&60),*(&false))));
    let m=growhaven_commerce::CommerceClient::new(&e,&c.contract_addr(&1));
    assert_eq!(m.world(),id);
    e.set_auths(&[]);
    assert!(m.try_change_order(&oid,&growhaven_commerce::OrderAction::Accept(b.clone())).is_err());
    assert_eq!(commerce(&c).order(&oid).unwrap().status,MarketStatus::Open);
    e.mock_all_auths();command_done(crate::test::run_command(&c,&b,&WorldCmd::U32(OpU32::AcceptOrder,*(&oid))));
    assert!(crate::test::try_command(&c,&b,&WorldCmd::U32(OpU32::DeliverOrder,*(&oid))).is_err());
    assert_eq!(commerce(&c).order(&oid).unwrap().status,MarketStatus::Accepted);
    assert_eq!(c.player(&a).unwrap().locked_coin,5);assert_eq!(c.player(&b).unwrap().accepted_orders,1);
    command_done(crate::test::run_command(&c,&b,&WorldCmd::U32(OpU32::ReleaseOrder,*(&oid))));command_done(crate::test::run_command(&c,&a,&WorldCmd::U32(OpU32::CancelOrder,*(&oid))));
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
        command_done(crate::test::run_command(&c,&o,&WorldCmd::CreateCharacter((*(&String::from_str(&e,name))).clone(),(*(&Gender::Male)).clone())));
        let blank=c.player(&o).unwrap().to_xdr(&e).len();
        command_done(crate::test::run_command(&c,&o,&WorldCmd::StartProfession((*(&role)).clone())));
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
    command_done(crate::test::run_command(&c,&o,&WorldCmd::CreateCharacter((*(&String::from_str(&e,"EngineRanch"))).clone(),(*(&Gender::Female)).clone())));command_done(crate::test::run_command(&c,&o,&WorldCmd::StartProfession((*(&Role::Rancher)).clone())));
    let p=c.player(&o).unwrap();let a=p.animals.get(0).unwrap();let empty=Symbol::new(&e,"");
    e.set_auths(&[]);let plan=rules(&c).animal_step(&a,&AnimalAction::Water,&empty,&false,&false);
    assert_eq!(plan.animal.thirst,0);assert_eq!(c.player(&o).unwrap(),p);
    assert!(crate::test::try_command(&c,&o,&WorldCmd::AnimalAction(*(&0),(*(&AnimalAction::Water)).clone(),(*(&empty)).clone())).is_err());
    e.mock_all_auths();command_done(crate::test::run_command(&c,&o,&WorldCmd::AnimalAction(*(&0),(*(&AnimalAction::Water)).clone(),(*(&empty)).clone())));
    assert_eq!(c.player(&o).unwrap().animals.get(0).unwrap(),plan.animal);
    assert!(crate::test::try_command(&c,&o,&WorldCmd::AnimalAction(*(&0),(*(&AnimalAction::Water)).clone(),(*(&empty)).clone())).is_err());
}

#[test]
fn numeric_command_rejects_invalid_opcode_arity_and_types_without_effects(){
    use soroban_sdk::{IntoVal,testutils::Address as _};
    let e=Env::default();e.mock_all_auths();let id=register_world(&e,StakeConfig::Disabled,ReviewConfig::Disabled);let c=WorldClient::new(&e,&id);let o=Address::generate(&e);
    let mut args=Vec::<Val>::new(&e);
    assert_eq!(c.try_execute(&o,&0,&args),Err(Ok(WorldError::InvalidCommand)));
    assert_eq!(c.try_execute(&o,&1025,&args),Err(Ok(WorldError::InvalidCommand)));
    args.push_back(1u32.into_val(&e));args.push_back(2u32.into_val(&e));
    assert_eq!(c.try_execute(&o,&1025,&args),Err(Ok(WorldError::InvalidCommand)));
    assert!(c.player(&o).is_none());assert_eq!(c.stat(&1),0);
    let(op,valid)=crate::test_commands::encode(&e,WorldCmd::CreateCharacter(String::from_str(&e,"NumericAudit"),Gender::Female));
    e.set_auths(&[]);assert!(c.try_execute(&o,&op,&valid).is_err());assert!(c.player(&o).is_none());
    e.mock_all_auths();assert_eq!(c.execute(&o,&op,&valid),WorldResult::Done);
    assert!(c.player(&o).is_some());
    assert_eq!(c.try_stat(&99),Err(Ok(WorldError::InvalidCommand)));
    assert_eq!(c.try_contract_addr(&99),Err(Ok(WorldError::InvalidCommand)));
}

#[test]
fn unauthorized_numeric_commands_and_direct_ranking_leave_state_unchanged(){
    use soroban_sdk::{IntoVal,testutils::Address as _};
    let e=Env::default();e.mock_all_auths();
    let id=register_world(&e,StakeConfig::Disabled,ReviewConfig::Disabled);
    let c=WorldClient::new(&e,&id);let owner=Address::generate(&e);
    command_done(run_command(&c,&owner,&WorldCmd::CreateCharacter(String::from_str(&e,"AuthBoundary"),Gender::Female)));
    command_done(run_command(&c,&owner,&WorldCmd::StartProfession(Role::Farmer)));
    let before=c.player(&owner).unwrap();let issued=c.stat(&1);let spent=c.stat(&2);
    let mut qty=Vec::<Val>::new(&e);qty.push_back(1u32.into_val(&e));
    let empty=Vec::<Val>::new(&e);
    e.set_auths(&[]);
    // Buy seed, reset wardrobe and gather water all carry a caller-supplied actor.
    assert!(c.try_execute(&owner,&1537,&qty).is_err());
    assert!(c.try_execute(&owner,&2313,&empty).is_err());
    assert!(c.try_execute(&owner,&2315,&empty).is_err());
    let mut scores=Vec::new(&e);
    scores.push_back(crate::ranking::RankScore{category:Symbol::new(&e,"Wealth"),period:0,points:999999});
    let rank=ranking(&c);let prior=rank.position(&owner,&before.id,&Symbol::new(&e,"Wealth"),&0);
    assert!(rank.try_sync(&owner,&before.id,&scores).is_err());
    assert_eq!(rank.position(&owner,&before.id,&Symbol::new(&e,"Wealth"),&0),prior);
    assert_eq!(c.player(&owner).unwrap(),before);
    assert_eq!(c.stat(&1),issued);assert_eq!(c.stat(&2),spent);
}

#[test]
fn all_published_numeric_opcodes_reject_extra_arguments_and_unsigned_actors(){
    use soroban_sdk::{IntoVal,testutils::Address as _};
    let e=Env::default();e.mock_all_auths();
    let id=register_world(&e,StakeConfig::Disabled,ReviewConfig::Disabled);
    let c=WorldClient::new(&e,&id);let owner=Address::generate(&e);
    let fresh=Address::generate(&e);
    command_done(run_command(&c,&owner,&WorldCmd::CreateCharacter(String::from_str(&e,"WireSecurity"),Gender::Female)));
    command_done(run_command(&c,&owner,&WorldCmd::StartProfession(Role::Farmer)));
    let before=c.player(&owner).unwrap();let issued=c.stat(&1);let spent=c.stat(&2);
    let item=Symbol::new(&e,"wheat");
    let other=Symbol::new(&e,"wood");
    macro_rules! args {
        ($($v:expr),* $(,)?) => {{
            let mut v=Vec::<Val>::new(&e);
            $(v.push_back(($v).into_val(&e));)*
            v
        }};
    }
    // One correctly typed payload per published group. Domain preconditions
    // vary by operation, so rejection here is not a standalone proof of auth.
    let groups:[(u32,u32,Vec<Val>);41]=[
        (1,1,args![1u32,1u32,60u64]),
        (2,1,args![1u32,1u32,1u32]),
        (3,7,args![1u32,1u32]),
        (4,1,args![String::from_str(&e,"UnsignedNew"),Gender::Female]),
        (5,1,args![Role::Farmer]),
        (6,21,args![1u32]),
        (7,2,args![item.clone(),1u32,1u32]),
        (8,1,args![CropAction::Plant,item.clone()]),
        (9,16,Vec::new(&e)),
        (10,2,args![0u32,item.clone()]),
        (11,1,args![0u32,AnimalAction::Water,item.clone()]),
        (12,1,args![Recovery::Rest]),
        (13,1,args![item.clone(),1u32,1u32,60u64,false]),
        (14,1,args![item.clone(),other.clone(),1u32,1u32,60u64]),
        (15,1,args![true]),
        (16,4,args![item.clone(),1u32]),
        (17,2,args![fresh.clone(),item.clone(),1u32]),
        (18,6,args![item.clone()]),
        (19,1,args![0u32,BeeAction::Water]),
        (20,1,args![0u32,CropAction::Plant,item.clone()]),
        (21,1,args![String::from_str(&e,"UnsignedRef"),Gender::Female,before.id]),
        (22,1,args![1u64,item.clone()]),
        (23,2,args![1u64]),
        (24,1,args![10_000_000i128]),
        (25,1,args![1u32,item.clone(),1u32]),
        (26,1,args![fresh.clone(),1u32,1u32,1u32,1u32]),
        (27,1,args![item.clone(),true]),
        (28,2,args![1u32,100i128,60u64]),
        (29,1,args![1u32,1u32,100i128]),
        (30,2,args![item.clone(),1u32,100i128]),
        (31,3,args![1u32,CropAction::Plant,item.clone()]),
        (32,1,args![String::from_str(&e,"RenamedOne")]),
        (33,1,args![true]),
        (34,1,args![0u32,true]),
        (35,1,args![item.clone(),1u32,100i128,60u64]),
        (36,1,args![1u32,fresh.clone(),item.clone(),1u32,100i128,1060u64]),
        (37,7,args![1u32]),
        (38,1,args![item.clone(),1u32,100i128,60u64,false]),
        (39,1,args![item.clone(),100i128,60u64]),
        (40,1,args![fresh.clone(),item.clone(),false,100i128,1060u64,1u64]),
        (41,1,args![fresh.clone(),1u32,1u32,100i128,1060u64,1u64]),
    ];
    e.set_auths(&[]);
    let mut count=0;
    for (group,max,args) in groups {
        let actor=if group==4||group==5||group==21{&fresh}else{&owner};
        let mut extra=args.clone();extra.push_back(0u32.into_val(&e));
        for action in 1..=max {
            let opcode=(group<<8)|action;
            if opcode>>8>=33||matches!(opcode,1547|1548|2315|2317|2318|2319|2320|3841|4097|4098|4101|4353|4354|4614|4615){assert!(c.try_execute(actor,&opcode,&extra).is_err());}
            else{assert_eq!(c.try_execute(actor,&opcode,&extra),Err(Ok(WorldError::InvalidCommand)));}
            assert!(c.try_execute(actor,&opcode,&args).is_err(),"unsigned opcode {}",opcode);
            count+=1;
        }
        if group>=33{assert!(c.try_execute(actor,&((group<<8)|0),&args).is_err());}
        else{assert_eq!(c.try_execute(actor,&((group<<8)|0),&args),Err(Ok(WorldError::InvalidCommand)));}
        let next=(group<<8)|(max+1);
        if next>>8>=33||matches!(next,4101|4615){assert!(c.try_execute(actor,&next,&args).is_err());}
        else{assert_eq!(c.try_execute(actor,&next,&args),Err(Ok(WorldError::InvalidCommand)));}
    }
    assert_eq!(count,104);
    assert!(c.player(&fresh).is_none());
    assert_eq!(c.player(&owner).unwrap(),before);
    assert_eq!(c.stat(&1),issued);assert_eq!(c.stat(&2),spent);
}

#[test]
fn starter_replay_and_wallet_farm_are_bounded_per_address_not_per_human(){
    use soroban_sdk::testutils::Address as _;
    let e=Env::default();e.mock_all_auths();
    let id=register_world(&e,StakeConfig::Disabled,ReviewConfig::Disabled);let c=WorldClient::new(&e,&id);
    // A wallet is not proof of a unique human. This test documents the testnet
    // threat model: each distinct address can receive one starter, but cannot
    // repeat it or redeem the issued Coin for tokens in Disabled mode.
    for (name,role) in [("FarmGuard",Role::Farmer),("RanchGuard",Role::Rancher),("ChefGuard",Role::Chef),("CraftGuard",Role::Craftsman)]{
        let owner=Address::generate(&e);
        let create=WorldCmd::CreateCharacter(String::from_str(&e,name),Gender::Female);
        let start=WorldCmd::StartProfession(role);
        command_done(run_command(&c,&owner,&create));command_done(run_command(&c,&owner,&start));
        let p=c.player(&owner).unwrap();let issued=c.stat(&1);
        assert_eq!(p.coin,20);
        assert!(try_command(&c,&owner,&create).is_err());
        assert!(try_command(&c,&owner,&start).is_err());
        assert!(c.conversion_quote(&owner,&20).is_none());
        assert!(try_command(&c,&owner,&WorldCmd::U32I128U64(OpU32I128U64::ConvertCoin,20,2000,0)).is_err());
        assert_eq!(c.player(&owner).unwrap(),p);assert_eq!(c.stat(&1),issued);
    }
    assert_eq!(c.stat(&1),80);assert_eq!(c.stat(&2),0);assert_eq!(c.stat(&3),80);
}

#[test]
fn populated_player_xdr_screen_for_all_professions(){
    extern crate std;
    use soroban_sdk::{testutils::Address as _,xdr::ToXdr};
    let e=Env::default();e.mock_all_auths();
    let id=register_world(&e,StakeConfig::Disabled,ReviewConfig::Disabled);let c=WorldClient::new(&e,&id);
    for (name,role) in [("SizeMaxFarmer",Role::Farmer),("SizeMaxRanch",Role::Rancher),("SizeMaxChef",Role::Chef),("SizeMaxCraft",Role::Craftsman)]{
        let owner=Address::generate(&e);
        command_done(run_command(&c,&owner,&WorldCmd::CreateCharacter(String::from_str(&e,name),Gender::Female)));
        command_done(run_command(&c,&owner,&WorldCmd::StartProfession(role.clone())));
        let mut p=c.player(&owner).unwrap();
        // Synthetic serialization stress only. Never persist fake NFT IDs or
        // expose this fixture as a public mutation. Distinct 32-byte symbols
        // deliberately overapproximate the bounded real commodity catalog.
        p.warehouse=240;p.inventory=soroban_sdk::Map::new(&e);
        for i in 0..240u32{
            let k=std::format!("inventory____________________{:03}",i);
            p.inventory.set(Symbol::new(&e,&k),1);
        }
        if role==Role::Rancher {
            for i in 0..48u32{
                p.animals.set(i,Animal::new(&e,if i<24{"hen"}else{"cow"}));
                p.animal_nfts.set(i,1000+i);
            }
            for i in 0..24u32{
                let hive=2000+i;let colony=3000+i;
                let mut state=Colony::new();state.hive=hive;
                p.apiary.hives.set(hive,colony);p.apiary.colonies.set(colony,state);
            }
        }else if role==Role::Farmer{
            for i in 1..24u32{
                p.land_nfts.set(i,1000+i);
                p.extra_crops.set(i,CropState::Active(Crop{item:Symbol::new(&e,"wheat"),started:1,ready:100,watered:true,fertilized:true,sprayed:true,treated:true,irrigated:true}));
                p.extra_soil.set(i,100);
            }
            for i in 0..24u32{p.fences.set(2000+i,i);}
        }else{
            p.facility_slots=6;
            for i in 1..6u32{p.expansions.set(i,1000+i);}
            for i in 0..6u32{p.jobs.set(i,Job{item:Symbol::new(&e,"breakfast"),ready:100});}
        }
        let bytes=p.to_xdr(&e).len();
        std::println!("PLAYER_POPULATED_XDR {} bytes={}",name,bytes);
        // Reserve 4 KiB for ledger entry/key framing; this is a value-size
        // screen only, not a guarantee of footprint or invocation budgets.
        assert!(bytes<61_440,"populated Player exceeds conservative data-entry screen");
    }
}


// Isolated candidate only: funding is released from the player_rewards grant,
// not minted, borrowed from stakers, or taken from the investor allocation.
#[test]
fn player_reward_funded_settlement_rejects_stale_quote_with_live_reserve(){
    use soroban_sdk::testutils::{Address as _,Ledger};
    let e=Env::default();e.mock_all_auths();e.ledger().set_timestamp(1000);
    let sponsor=Address::generate(&e);let farmer=Address::generate(&e);let rancher=Address::generate(&e);
    let token=e.register(grow_stellar::GrowToken,(Address::generate(&e),Address::generate(&e),2000u64));
    let grow=grow_stellar::GrowTokenClient::new(&e,&token);
    let pool=Symbol::new(&e,"player_rewards");
    let grant=6_000_000_000i128; // 6,000 TGROW; 100 released after one 30-day month.
    for owner in [&sponsor,&farmer]{grow.register_grant(&pool,owner,&grant);}
    e.ledger().set_timestamp(2000+30*86400);
    for owner in [&sponsor,&farmer]{assert_eq!(grow.claim_grant(&pool,owner),100_000_000);}
    assert_eq!(grow.pool_state(&pool).unwrap().released,200_000_000);
    let id=register_world(&e,StakeConfig::TestSettlement(token.clone()),ReviewConfig::Disabled);
    let c=WorldClient::new(&e,&id);let vault=c.contract_addr(&4);let settle=settlement(&c);
    for (owner,name,role) in [(&farmer,"RewardFarmer",Role::Farmer),(&rancher,"RewardRancher",Role::Rancher)]{
        command_done(run_command(&c,owner,&WorldCmd::CreateCharacter(String::from_str(&e,name),Gender::Female)));
        command_done(run_command(&c,owner,&WorldCmd::StartProfession(role)));
    }
    assert!(settle.conversion_enabled());assert_eq!(c.stat(&4),0);
    assert!(c.conversion_quote(&farmer,&1).is_none());
    // Exact allowances: one larger allowance must not silently be consumed.
    let funding=1500i128;
    grow.approve(&sponsor,&vault,&(funding+1),&1000);
    assert!(settle.try_fund(&sponsor,&funding).is_err());
    assert_eq!(settle.state().available,0);assert_eq!(grow.balance(&vault),0);
    grow.approve(&sponsor,&vault,&funding,&1000);settle.fund(&sponsor,&funding);
    assert_eq!(grow.allowance(&sponsor,&vault),0);
    let principal=10_000_000i128;
    grow.approve(&farmer,&vault,&principal,&1000);
    let pos=command_stake(run_command(&c,&farmer,&WorldCmd::StakeGrow(principal)));
    let initial=settle.custody().unwrap();
    assert_eq!((initial.principal,initial.conversion,initial.balance),(principal,funding,principal+funding));
    let q=c.conversion_quote(&farmer,&5).unwrap();
    assert_eq!(q.amount,500);
    assert_eq!(command_amount(run_command(&c,&farmer,&WorldCmd::U32I128U64(OpU32I128U64::ConvertCoin,5,q.amount,q.nonce))),500);
    let next=c.conversion_quote(&farmer,&5).unwrap();
    assert_eq!(next.nonce,q.nonce+1);assert_eq!(next.available,1000);
    // The identical amount remains affordable; only the obsolete nonce rejects it.
    assert!(try_command(&c,&farmer,&WorldCmd::U32I128U64(OpU32I128U64::ConvertCoin,5,q.amount,q.nonce)).is_err());
    assert!(try_command(&c,&farmer,&WorldCmd::U32I128U64(OpU32I128U64::ConvertCoin,5,next.amount+1,next.nonce)).is_err());
    assert_eq!(c.player(&farmer).unwrap().coin,15);
    assert_eq!(settle.state().available,1000);assert_eq!(settle.state().paid,500);
    // Independent beneficiary nonce, same shared conversion reserve.
    let other=c.conversion_quote(&rancher,&10).unwrap();assert_eq!(other.nonce,0);
    assert_eq!(command_amount(run_command(&c,&rancher,&WorldCmd::U32I128U64(OpU32I128U64::ConvertCoin,10,other.amount,other.nonce))),1000);
    assert!(c.conversion_quote(&farmer,&1).is_none());
    let end=settle.custody().unwrap();
    assert_eq!((end.principal,end.conversion,end.balance),(principal,0,principal));
    let state=settle.state();assert_eq!((state.funded,state.available,state.paid,state.coin_spent),(funding,0,funding,15));
    assert_eq!(c.player(&rancher).unwrap().coin,10);
    assert_eq!(c.stat(&3),25);
    assert_eq!(grow.balance(&rancher),1000);
    assert!(settle.try_unstake(&farmer,&principal,&pos.unlock).is_err());
    e.ledger().set_timestamp(pos.unlock);
    e.set_auths(&[]);
    assert!(settle.try_unstake(&farmer,&principal,&pos.unlock).is_err());
    e.mock_all_auths();settle.unstake(&farmer,&principal,&pos.unlock);
    assert!(settle.position(&farmer).is_none());
    assert_eq!(grow.balance(&vault),0);
    assert_eq!(grow.balance(&farmer),100_000_500);
    assert_eq!(grow.balance(&sponsor),99_998_500);
    assert_eq!(grow.balance(&token)+grow.balance(&sponsor)+grow.balance(&farmer)+grow.balance(&rancher),grow.total_supply());
    assert_eq!(grow.total_supply(),100_000_000_000_000);
}

#[test]
fn v016_profession_batch_wood_equip_and_recipes(){
    use soroban_sdk::testutils::{Address as _,Ledger};
    let e=Env::default();e.mock_all_auths();e.ledger().set_timestamp(1000);
    let id=register_world(&e,StakeConfig::Disabled,ReviewConfig::Disabled);let c=WorldClient::new(&e,&id);
    let farmer=Address::generate(&e);let chef=Address::generate(&e);let maker=Address::generate(&e);let rancher=Address::generate(&e);
    for (who,name,role) in [(&farmer,"ParityFarm",Role::Farmer),(&chef,"ParityChef",Role::Chef),(&maker,"ParityCraft",Role::Craftsman),(&rancher,"ParityRanch",Role::Rancher)]{
        command_done(crate::test::run_command(&c,who,&WorldCmd::CreateCharacter((*(&String::from_str(&e,name))).clone(),(*(&Gender::Female)).clone())));
        command_done(crate::test::run_command(&c,who,&WorldCmd::StartProfession((*(&role)).clone())));
    }
    let r=rules(&c);
    for crop in ["wheat","corn","vegetables","tomato","cabbage","carrot","lettuce","bellPepper","pumpkin","herbal","coffee","grass","flower","fiber"]{
        assert!(r.crop(&Symbol::new(&e,crop)).is_some(),"{crop}");
    }
    for meal in ["bread","breakfast","soup","pancake","omelette","tomatoSoup","cabbageRolls","carrotSoup","gardenSalad","stuffedPepper","pumpkinPie","cornSoup","pizza","sandwich","mineralWater","freshMilk","carrotJuice","tomatoJuice","vegetableSmoothie","pumpkinMilkshake","cornMilk","herbalTea","coffeeDrink","honeyDrink"]{
        assert_eq!(r.recipe(&Symbol::new(&e,meal)).unwrap().role,Role::Chef);
    }
    for goods in ["tool","parts","fence","furniture","plank","ironIngot","cloth","leatherStrap","henTrough","cowTrough","cafeTable"]{
        assert_eq!(r.recipe(&Symbol::new(&e,goods)).unwrap().role,Role::Craftsman);
    }
    for tool in ["hammer","saw","anvil","hoe"]{assert!(r.equipment(&Symbol::new(&e,tool)).is_some());}
    assert_eq!(r.equipment(&Symbol::new(&e,"anvil")).unwrap().seconds,90);
    assert_eq!(r.quote(&Symbol::new(&e,"tool")),(0,12));

    let wheat=Symbol::new(&e,"wheat");
    command_done(crate::test::run_command(&c,&farmer,&WorldCmd::CropAction((*(&CropAction::Plant)).clone(),(*(&wheat)).clone())));
    let planted=c.player(&farmer).unwrap();
    assert!(crate::test::try_command(&c,&farmer,&WorldCmd::FieldBatch(*(&0),(*(&CropAction::Plant)).clone(),(*(&wheat)).clone())).is_err());
    assert!(crate::test::try_command(&c,&farmer,&WorldCmd::FieldBatch(*(&7),(*(&CropAction::Water)).clone(),(*(&wheat)).clone())).is_err());
    assert_eq!(c.player(&farmer).unwrap().crop,planted.crop);
    command_done(crate::test::run_command(&c,&farmer,&WorldCmd::FieldBatch(*(&1),(*(&CropAction::Water)).clone(),(*(&wheat)).clone())));
    e.ledger().set_timestamp(1100);
    command_done(crate::test::run_command(&c,&farmer,&WorldCmd::FieldBatch(*(&1),(*(&CropAction::Harvest)).clone(),(*(&wheat)).clone())));
    assert!(c.player(&farmer).unwrap().inventory.get(wheat.clone()).unwrap_or(0)>=2);

    let bread=Symbol::new(&e,"bread");
    let chef_before=c.player(&chef).unwrap();
    assert!(crate::test::try_command(&c,&chef,&WorldCmd::StartJobBatch(*(&15),(*(&bread)).clone())).is_err());
    assert_eq!(c.player(&chef).unwrap().inventory.get(Symbol::new(&e,"wheat")),chef_before.inventory.get(Symbol::new(&e,"wheat")));
    command_done(crate::test::run_command(&c,&chef,&WorldCmd::StartJobBatch(*(&7),(*(&bread)).clone())));
    assert_eq!(c.player(&chef).unwrap().jobs.len(),3);
    e.ledger().set_timestamp(1200);
    command_done(crate::test::run_command(&c,&chef,&WorldCmd::FinishJobBatch(*(&7))));
    assert_eq!(c.player(&chef).unwrap().inventory.get(bread),Some(3));

    let parts=Symbol::new(&e,"parts");
    command_done(crate::test::run_command(&c,&maker,&WorldCmd::StartJobBatch(*(&7),(*(&parts)).clone())));
    e.ledger().set_timestamp(1300);
    command_done(crate::test::run_command(&c,&maker,&WorldCmd::FinishJobBatch(*(&7))));
    let wood_before=c.player(&maker).unwrap().inventory.get(Symbol::new(&e,"wood")).unwrap_or(0);
    command_done(crate::test::run_command(&c,&maker,&WorldCmd::Empty(OpEmpty::GatherWood)));
    assert_eq!(c.player(&maker).unwrap().inventory.get(Symbol::new(&e,"wood")).unwrap_or(0),wood_before+2);
    command_done(crate::test::run_command(&c,&maker,&WorldCmd::U32Sym(OpU32Sym::StartJob,*(&0),(*(&Symbol::new(&e,"tool"))).clone())));
    assert!(crate::test::try_command(&c,&maker,&WorldCmd::Empty(OpEmpty::GatherWood)).is_err());
    assert!(crate::test::try_command(&c,&farmer,&WorldCmd::Empty(OpEmpty::GatherWood)).is_err());

    let hammer=c.player(&maker).unwrap().tool_nfts.get(Symbol::new(&e,"hammer")).unwrap();
    assert_eq!(c.tool_equipped(&maker).get(Symbol::new(&e,"hammer")),Some(true));
    assert!(crate::test::try_command(&c,&maker,&WorldCmd::ListNft(*(&hammer),*(&3),*(&60))).is_err());
    command_done(crate::test::run_command(&c,&maker,&WorldCmd::U32(OpU32::UnequipTool,*(&hammer))));
    assert_eq!(c.tool_equipped(&maker).get(Symbol::new(&e,"hammer")),Some(false));
    command_done(crate::test::run_command(&c,&maker,&WorldCmd::U32(OpU32::EquipTool,*(&hammer))));

    let hen=c.player(&rancher).unwrap().animal_nfts.get(0).unwrap();
    command_done(crate::test::run_command(&c,&rancher,&WorldCmd::AnimalAction(*(&0),(*(&AnimalAction::Water)).clone(),(*(&Symbol::new(&e,"water"))).clone())));
    command_done(crate::test::run_command(&c,&rancher,&WorldCmd::AnimalAction(*(&0),(*(&AnimalAction::Feed)).clone(),(*(&Symbol::new(&e,"poultryFeed"))).clone())));
    assert_eq!(c.owner_of(&hen),rancher);
    assert!(c.player(&rancher).unwrap().animals.get(0).is_some());
}

#[test]
fn v016_parity_coin_actions_and_closed_grow_paths(){
    use soroban_sdk::testutils::{Address as _,Ledger};
    let e=Env::default();e.mock_all_auths();e.ledger().set_timestamp(1000);
    let farmer=Address::generate(&e);let chef=Address::generate(&e);
    let id=register_world(&e,StakeConfig::Disabled,ReviewConfig::Disabled);let c=WorldClient::new(&e,&id);
    command_done(run_command(&c,&farmer,&WorldCmd::CreateCharacter(String::from_str(&e,"ParityFarm"),Gender::Female)));
    command_done(run_command(&c,&farmer,&WorldCmd::StartProfession(Role::Farmer)));
    command_done(run_command(&c,&chef,&WorldCmd::CreateCharacter(String::from_str(&e,"ParityChef"),Gender::Male)));
    command_done(run_command(&c,&chef,&WorldCmd::StartProfession(Role::Chef)));
    command_done(run_command(&c,&farmer,&WorldCmd::Rename(String::from_str(&e,"ParityFarm2"))));
    assert_eq!(c.player(&farmer).unwrap().username,String::from_str(&e,"ParityFarm2"));
    assert!(c.username_available(&String::from_str(&e,"ParityFarm")));
    assert!(try_command(&c,&farmer,&WorldCmd::Rename(String::from_str(&e,"ParityFarm3"))).is_err());
    assert!(c.stat(&4)==0);
    use soroban_sdk::IntoVal;
    let seed=Symbol::new(&e,"seed");
    let before=c.player(&farmer).unwrap().inventory.get(seed.clone()).unwrap();
    c.execute(&farmer,&4101,&{let mut v=Vec::new(&e);v.push_back(seed.clone().into_val(&e));v.push_back(1u32.into_val(&e));v});
    assert_eq!(c.player(&farmer).unwrap().inventory.get(seed),Some(before-1));
    c.execute(&farmer,&8449,&{let mut v=Vec::new(&e);v.push_back(true.into_val(&e));v});
}

#[test]
fn grow_commodity_order_and_service_require_live_custody(){
    use soroban_sdk::testutils::{Address as _,Ledger};
    let e=Env::default();e.mock_all_auths();e.ledger().set_timestamp(1000);
    let seller=Address::generate(&e);let buyer=Address::generate(&e);let treasury=Address::generate(&e);
    let token_id=e.register(grow_stellar::GrowToken,(Address::generate(&e),Address::generate(&e),2000u64));
    let grow=grow_stellar::GrowTokenClient::new(&e,&token_id);
    let pool=Symbol::new(&e,"public_presale");
    for o in [&seller,&buyer]{grow.register_grant(&pool,o,&1_000_000_000i128);}
    e.ledger().set_timestamp(2000);for o in [&seller,&buyer]{grow.claim_grant(&pool,o);}
    let id=register_world(&e,StakeConfig::TestCommerce(token_id,treasury),ReviewConfig::Disabled);let c=WorldClient::new(&e,&id);
    command_done(run_command(&c,&seller,&WorldCmd::CreateCharacter(String::from_str(&e,"GrowSeller"),Gender::Female)));
    command_done(run_command(&c,&seller,&WorldCmd::StartProfession(Role::Farmer)));
    command_done(run_command(&c,&buyer,&WorldCmd::CreateCharacter(String::from_str(&e,"GrowBuyer"),Gender::Male)));
    command_done(run_command(&c,&buyer,&WorldCmd::StartProfession(Role::Chef)));
    let wheat=Symbol::new(&e,"wheat");
    for i in 0..2u64{
        e.ledger().set_timestamp(2000+i*60);
        command_done(run_command(&c,&seller,&WorldCmd::CropAction(CropAction::Plant,wheat.clone())));
        command_done(run_command(&c,&seller,&WorldCmd::CropAction(CropAction::Water,wheat.clone())));
        e.ledger().set_timestamp(2040+i*60);
        command_done(run_command(&c,&seller,&WorldCmd::CropAction(CropAction::Harvest,wheat.clone())));
    }
    let vault=c.contract_addr(&4);let amount=1_000_000i128;
    assert!(c.stat(&4)!=0);
    assert!(c.player(&seller).unwrap().inventory.get(wheat.clone()).unwrap()>=2);
    let listing=command_number(run_command(&c,&seller,&WorldCmd::ListGrowCommodity(wheat.clone(),1,amount,60)));
    let listed=commerce(&c).grow_listing(&listing).unwrap();
    assert!(try_command(&c,&buyer,&WorldCmd::BuyGrowCommodity(listing,seller.clone(),wheat.clone(),1,amount,listed.deadline)).is_err());
    grow.approve(&buyer,&vault,&amount,&10_000);
    command_done(run_command(&c,&buyer,&WorldCmd::BuyGrowCommodity(listing,seller.clone(),wheat.clone(),1,amount,listed.deadline)));
    assert_eq!(grow.balance(&seller),101_000_000);assert_eq!(c.player(&buyer).unwrap().inventory.get(wheat.clone()),Some(7));
    assert!(try_command(&c,&buyer,&WorldCmd::BuyGrowCommodity(listing,seller.clone(),wheat.clone(),1,amount,listed.deadline)).is_err());
    grow.approve(&buyer,&vault,&amount,&10_000);
    let order=command_number(run_command(&c,&buyer,&WorldCmd::CreateGrowOrder(wheat.clone(),1,amount,60,false)));
    assert_eq!(settlement(&c).custody().unwrap().orders,amount);
    command_done(run_command(&c,&seller,&WorldCmd::GrowU32(3,order)));
    command_done(run_command(&c,&seller,&WorldCmd::GrowU32(4,order)));
    assert_eq!(commerce(&c).grow_order(&order).unwrap().status,5);assert_eq!(settlement(&c).custody().unwrap().orders,0);
    assert_eq!(grow.balance(&seller),102_000_000);
    grow.approve(&buyer,&vault,&amount,&10_000);
    let cancel_id=command_number(run_command(&c,&buyer,&WorldCmd::CreateGrowOrder(wheat.clone(),1,amount,60,false)));
    command_done(run_command(&c,&buyer,&WorldCmd::GrowU32(6,cancel_id)));
    assert_eq!(commerce(&c).grow_order(&cancel_id).unwrap().status,3);assert_eq!(settlement(&c).custody().unwrap().orders,0);
}

#[test]
fn vehicle_nft_craft_repair_transfer_and_wood_charges(){
    use soroban_sdk::testutils::{Address as _,Ledger};
    let e=Env::default();e.mock_all_auths();e.ledger().set_timestamp(1000);
    let id=register_world(&e,StakeConfig::Disabled,ReviewConfig::Disabled);let c=WorldClient::new(&e,&id);
    let maker=Address::generate(&e);let other=Address::generate(&e);
    command_done(run_command(&c,&maker,&WorldCmd::CreateCharacter(String::from_str(&e,"CartMaker"),Gender::Female)));
    command_done(run_command(&c,&maker,&WorldCmd::StartProfession(Role::Craftsman)));
    command_done(run_command(&c,&other,&WorldCmd::CreateCharacter(String::from_str(&e,"CartBuyer"),Gender::Male)));
    command_done(run_command(&c,&other,&WorldCmd::StartProfession(Role::Farmer)));
    command_done(run_command(&c,&maker,&WorldCmd::StartJobBatch(7,Symbol::new(&e,"parts"))));
    e.ledger().set_timestamp(1200);command_done(run_command(&c,&maker,&WorldCmd::FinishJobBatch(7)));
    for t in [1200u64,1270,1340,1410]{e.ledger().set_timestamp(t);command_done(run_command(&c,&maker,&WorldCmd::Empty(OpEmpty::GatherWood)));}
    assert!(c.player(&maker).unwrap().inventory.get(Symbol::new(&e,"parts")).unwrap()>=4);
    assert!(c.player(&maker).unwrap().inventory.get(Symbol::new(&e,"wood")).unwrap()>=8);
    e.ledger().set_timestamp(c.wood_ready(&maker));
    let cart=command_number(run_command(&c,&maker,&WorldCmd::Empty(OpEmpty::CraftVehicle)));
    assert_eq!(c.owner_of(&cart),maker);assert_eq!(commerce(&c).vehicle(&maker).unwrap().uses,10);
    assert!(try_command(&c,&maker,&WorldCmd::Empty(OpEmpty::CraftVehicle)).is_err());
    command_done(run_command(&c,&maker,&WorldCmd::Empty(OpEmpty::GatherWood)));
    assert_eq!(commerce(&c).vehicle(&maker).unwrap().uses,9);
    assert!(c.wood_ready(&maker)>e.ledger().timestamp());
    e.ledger().set_timestamp(c.wood_ready(&maker));
    let nonce=command_number(run_command(&c,&maker,&WorldCmd::ListNft(cart,10,60)));
    assert!(try_command(&c,&maker,&WorldCmd::Empty(OpEmpty::RepairVehicle)).is_err());
    command_done(run_command(&c,&other,&WorldCmd::BuyNft(cart,nonce,10)));
    assert_eq!(c.owner_of(&cart),other);assert_eq!(commerce(&c).vehicle(&other).unwrap().uses,9);assert!(commerce(&c).vehicle(&maker).is_none());
}

#[test]
fn grow_cafe_and_repair_settle_real_token_without_coin(){
    use soroban_sdk::testutils::{Address as _,Ledger};
    let e=Env::default();e.mock_all_auths();e.ledger().set_timestamp(1000);
    let chef=Address::generate(&e);let buyer=Address::generate(&e);let maker=Address::generate(&e);let treasury=Address::generate(&e);
    let token_id=e.register(grow_stellar::GrowToken,(Address::generate(&e),Address::generate(&e),2000u64));
    let grow=grow_stellar::GrowTokenClient::new(&e,&token_id);
    let pool=Symbol::new(&e,"public_presale");
    for o in [&chef,&buyer,&maker]{grow.register_grant(&pool,o,&1_000_000_000i128);}
    e.ledger().set_timestamp(2000);for o in [&chef,&buyer,&maker]{grow.claim_grant(&pool,o);}
    let id=register_world(&e,StakeConfig::TokenTreasury(token_id,treasury),ReviewConfig::Disabled);let c=WorldClient::new(&e,&id);
    for (o,name,role) in [(&chef,"GrowChef",Role::Chef),(&buyer,"GrowGuest",Role::Farmer),(&maker,"GrowMaker",Role::Craftsman)]{
        command_done(run_command(&c,o,&WorldCmd::CreateCharacter(String::from_str(&e,name),Gender::Female)));
        command_done(run_command(&c,o,&WorldCmd::StartProfession(role)));
    }
    assert!(!settlement(&c).conversion_enabled());
    let bread=Symbol::new(&e,"bread");
    command_done(run_command(&c,&chef,&WorldCmd::U32Sym(OpU32Sym::StartJob,0,bread.clone())));
    e.ledger().set_timestamp(2100);command_done(run_command(&c,&chef,&WorldCmd::U32(OpU32::CollectJob,0)));
    command_done(run_command(&c,&chef,&WorldCmd::CafeOpen(true)));
    command_done(run_command(&c,&chef,&WorldCmd::SetGrowOffer(bread.clone(),2_000_000,60)));
    let offer=commerce(&c).grow_offer(&chef,&bread).unwrap();
    let coin_before=c.player(&buyer).unwrap().coin;
    grow.approve(&buyer,&c.contract_addr(&4),&offer.amount,&10_000);
    command_done(run_command(&c,&buyer,&WorldCmd::BuyGrowCafe(chef.clone(),bread.clone(),false,offer.amount,offer.deadline,offer.revision)));
    assert_eq!(c.player(&buyer).unwrap().coin,coin_before);assert_eq!(c.player(&buyer).unwrap().inventory.get(bread),Some(1));
    assert_eq!(grow.balance(&chef),102_000_000);
    let hoe=c.player(&buyer).unwrap().tool_nfts.get(Symbol::new(&e,"hoe")).unwrap();
    command_done(run_command(&c,&buyer,&WorldCmd::U32(OpU32::UnequipTool,hoe)));
    // Reduce charges through a native write so repair has a deficit to restore.
    e.as_contract(&id,||{let mut p=player::read(&e,&buyer).unwrap();p.tool_charges.set(Symbol::new(&e,"hoe"),4);player::save(&e,&buyer,&p);});
    command_done(run_command(&c,&maker,&WorldCmd::SetGrowOffer(Symbol::new(&e,"repair"),3_000_000,60)));
    let repair=commerce(&c).grow_offer(&maker,&Symbol::new(&e,"repair")).unwrap();
    grow.approve(&buyer,&c.contract_addr(&4),&repair.amount,&10_000);
    let restored=command_number(run_command(&c,&buyer,&WorldCmd::BuyGrowRepair(maker.clone(),hoe,4,repair.amount,repair.deadline,repair.revision)));
    assert_eq!(restored,14);assert_eq!(c.player(&buyer).unwrap().tool_charges.get(Symbol::new(&e,"hoe")),Some(14));
    assert_eq!(grow.balance(&maker),103_000_000);assert_eq!(c.player(&buyer).unwrap().coin,coin_before);
}

#[test]
fn disabled_settlement_rejects_grow_and_conversion_stays_closed(){
    use soroban_sdk::testutils::Address as _;
    let e=Env::default();e.mock_all_auths();
    let id=register_world(&e,StakeConfig::Disabled,ReviewConfig::Disabled);let c=WorldClient::new(&e,&id);
    let farmer=Address::generate(&e);
    command_done(run_command(&c,&farmer,&WorldCmd::CreateCharacter(String::from_str(&e,"ClosedGrow"),Gender::Female)));
    command_done(run_command(&c,&farmer,&WorldCmd::StartProfession(Role::Farmer)));
    assert!(try_command(&c,&farmer,&WorldCmd::ListGrowCommodity(Symbol::new(&e,"wheat"),1,1_000_000,60)).is_err());
    assert!(try_command(&c,&farmer,&WorldCmd::U32I128U64(OpU32I128U64::ConvertCoin,1,100,0)).is_err());
    assert!(try_command(&c,&farmer,&WorldCmd::SymU32I128(OpSymU32I128::BuyCosmeticPack,Symbol::new(&e,"villageStyle"),1,5_000_000)).is_err());
    assert!(!settlement(&c).conversion_enabled());
}

