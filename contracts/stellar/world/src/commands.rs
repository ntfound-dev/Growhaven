//! Typed World commands. Shared payload shapes decode once; opcodes are stable ABI.
//! Domain functions remain authoritative for authorization and economic invariants.
use crate::*;

#[contracttype]
#[derive(Clone,Copy,Debug,Eq,PartialEq)]
#[repr(u32)]
pub enum OpU32U32{
    CancelNft = 1,
    AssignColony = 2,
    StartBreeding = 3,
    SplitColony = 4,
    StartCompost = 5,
    InstallFence = 6,
    RemoveFence = 7,
}

#[contracttype]
#[derive(Clone,Copy,Debug,Eq,PartialEq)]
#[repr(u32)]
pub enum OpU32{
    BuySeed = 1,
    CollectJob = 2,
    AcceptOrder = 3,
    DeliverOrder = 4,
    ReleaseOrder = 5,
    CancelOrder = 6,
    AcceptBarter = 7,
    CancelBarter = 8,
    FinishEquipment = 9,
    RepairEquipment = 10,
    CafeServe = 11,
    CafeCancel = 12,
    UnassignColony = 13,
    ApiaryWater = 14,
    EquipCosmetic = 15,
    UnequipCosmetic = 16,
    FinishFence = 17,
    RemoveLamp = 18,
    SetRepairPrice = 19,
}

#[contracttype]
#[derive(Clone,Copy,Debug,Eq,PartialEq)]
#[repr(u32)]
pub enum OpSymU32U32{
    NpcBuy = 1,
    NpcSell = 2,
}

#[contracttype]
#[derive(Clone,Copy,Debug,Eq,PartialEq)]
#[repr(u32)]
pub enum OpEmpty{
    RefillWater = 1,
    UpgradeWarehouse = 2,
    ExpandFacility = 3,
    BuyHive = 4,
    BuyColony = 5,
    ExpandLand = 6,
    CollectFeed = 7,
    CollectCompost = 8,
    ResetWardrobe = 9,
    QualifyReferral = 10,
    GatherKitchenWater = 11,
}

#[contracttype]
#[derive(Clone,Copy,Debug,Eq,PartialEq)]
#[repr(u32)]
pub enum OpU32Sym{
    StartJob = 1,
    CraftEquipment = 2,
}

#[contracttype]
#[derive(Clone,Copy,Debug,Eq,PartialEq)]
#[repr(u32)]
pub enum OpSymU32{
    CafeMenu = 1,
    CafeQueue = 2,
    StartFeed = 3,
    RefillTrough = 4,
}

#[contracttype]
#[derive(Clone,Copy,Debug,Eq,PartialEq)]
#[repr(u32)]
pub enum OpAddrSymU32{
    CafeBuy = 1,
    CafeDine = 2,
}

#[contracttype]
#[derive(Clone,Copy,Debug,Eq,PartialEq)]
#[repr(u32)]
pub enum OpSym{
    RanchExpand = 1,
    BuyAnimal = 2,
    BuyBreedingMale = 3,
    FinishBreeding = 4,
    ClaimReferralCosmetic = 5,
    EatMeal = 6,
}

#[contracttype]
#[derive(Clone,Copy,Debug,Eq,PartialEq)]
#[repr(u32)]
pub enum OpU64{
    ClaimDaily = 1,
    ClaimStakeDaily = 2,
}

#[contracttype]
#[derive(Clone,Copy,Debug,Eq,PartialEq)]
#[repr(u32)]
pub enum OpU32I128U64{
    ConvertCoin = 1,
    ListGrowNft = 2,
}

#[contracttype]
#[derive(Clone,Copy,Debug,Eq,PartialEq)]
#[repr(u32)]
pub enum OpSymU32I128{
    BuyCosmeticPack = 1,
    BuyProductivePack = 2,
}

#[contracttype]
#[derive(Clone,Debug,Eq,PartialEq)]
pub enum WorldCmd{
    ListNft(u32,u32,u64),
    BuyNft(u32,u32,u32),
    U32U32(OpU32U32,u32,u32),
    CreateCharacter(String,Gender),
    StartProfession(Role),
    U32(OpU32,u32),
    SymU32U32(OpSymU32U32,Symbol,u32,u32),
    CropAction(CropAction,Symbol),
    Empty(OpEmpty),
    U32Sym(OpU32Sym,u32,Symbol),
    AnimalAction(u32,AnimalAction,Symbol),
    Recover(Recovery),
    CreateOrder(Symbol,u32,u32,u64,bool),
    CreateBarter(Symbol,Symbol,u32,u32,u64),
    CafeOpen(bool),
    SymU32(OpSymU32,Symbol,u32),
    AddrSymU32(OpAddrSymU32,Address,Symbol,u32),
    Sym(OpSym,Symbol),
    BeeAction(u32,BeeAction),
    FieldAction(u32,CropAction,Symbol),
    CreateCharacterRef(String,Gender,u32),
    CompleteDaily(u64,Symbol),
    U64(OpU64,u64),
    StakeGrow(i128),
    PlaceLamp(u32,Symbol,u32),
    BuyRepair(Address,u32,u32,u32,u32),
    InstallWorkshop(Symbol,bool),
    U32I128U64(OpU32I128U64,u32,i128,u64),
    BuyGrowNft(u32,u32,i128),
    SymU32I128(OpSymU32I128,Symbol,u32,i128),
}

#[contracttype]
#[derive(Clone,Debug,Eq,PartialEq)]
pub enum WorldResult{Done,Number(u32),Stake(StakePosition),Amount(i128)}

pub(crate) fn dispatch(env:Env,actor:Address,cmd:WorldCmd)->Result<WorldResult,WorldError>{
    match cmd{
        WorldCmd::ListNft(v0,v1,v2)=>assets::list(&env,&actor,v0,v1,v2).map(WorldResult::Number),
        WorldCmd::BuyNft(v0,v1,v2)=>assets::buy(&env,&actor,v0,v1,v2).map(|_|WorldResult::Done),
        WorldCmd::U32U32(op,v0,v1)=>match op{
            OpU32U32::CancelNft=>assets::close(&env,&actor,v0,v1,false).map(|_|WorldResult::Done),
            OpU32U32::AssignColony=>apiary::assign(&env,&actor,v0,v1).map(|_|WorldResult::Done),
            OpU32U32::StartBreeding=>ranch::start_breeding(&env,&actor,v0,v1).map(|_|WorldResult::Done),
            OpU32U32::SplitColony=>apiary::split(&env,&actor,v0,v1).map(WorldResult::Number),
            OpU32U32::StartCompost=>processing::compost(&env,&actor,v0,v1).map(|_|WorldResult::Done),
            OpU32U32::InstallFence=>fixtures::fence(&env,&actor,v0,v1,true).map(|_|WorldResult::Done),
            OpU32U32::RemoveFence=>fixtures::fence(&env,&actor,v0,v1,false).map(|_|WorldResult::Done),
        },
        WorldCmd::CreateCharacter(v0,v1)=>player::create(&env, &actor, v0, v1).map(|_| ()).map(|_|WorldResult::Done),
        WorldCmd::StartProfession(v0)=>player::start(&env, &actor, v0).map(|_| ()).map(|_|WorldResult::Done),
        WorldCmd::U32(op,v0)=>match op{
            OpU32::BuySeed=>economy::buy_seed(&env, &actor, v0).map(|_| ()).map(|_|WorldResult::Done),
            OpU32::CollectJob=>production::collect_job(&env, &actor, v0).map(|_| ()).map(|_|WorldResult::Done),
            OpU32::AcceptOrder=>market::accept_order(&env,&actor,v0).map(|_|WorldResult::Done),
            OpU32::DeliverOrder=>market::deliver_order(&env,&actor,v0).map(|_|WorldResult::Done),
            OpU32::ReleaseOrder=>market::release_order(&env,&actor,v0).map(|_|WorldResult::Done),
            OpU32::CancelOrder=>market::cancel_order(&env,&actor,v0).map(|_|WorldResult::Done),
            OpU32::AcceptBarter=>market::accept_barter(&env,&actor,v0).map(|_|WorldResult::Done),
            OpU32::CancelBarter=>market::cancel_barter(&env,&actor,v0).map(|_|WorldResult::Done),
            OpU32::FinishEquipment=>equipment::finish(&env,&actor,v0).map(WorldResult::Number),
            OpU32::RepairEquipment=>equipment::repair(&env,&actor,v0).map(WorldResult::Number),
            OpU32::CafeServe=>cafe::serve(&env,&actor,v0).map(|_|WorldResult::Done),
            OpU32::CafeCancel=>cafe::cancel(&env,&actor,v0).map(|_|WorldResult::Done),
            OpU32::UnassignColony=>apiary::unassign(&env,&actor,v0).map(|_|WorldResult::Done),
            OpU32::ApiaryWater=>apiary::water(&env,&actor,v0).map(|_|WorldResult::Done),
            OpU32::EquipCosmetic=>social::equip(&env,&actor,v0).map(|_|WorldResult::Done),
            OpU32::UnequipCosmetic=>social::unequip(&env,&actor,v0).map(|_|WorldResult::Done),
            OpU32::FinishFence=>fixtures::finish_fence(&env,&actor,v0).map(WorldResult::Number),
            OpU32::RemoveLamp=>fixtures::remove(&env,&actor,v0).map(|_|WorldResult::Done),
            OpU32::SetRepairPrice=>equipment::set_price(&env,&actor,v0).map(|_|WorldResult::Done),
        },
        WorldCmd::SymU32U32(op,v0,v1,v2)=>match op{
            OpSymU32U32::NpcBuy=>economy::buy(&env, &actor, v0, v1, v2).map(|_| ()).map(|_|WorldResult::Done),
            OpSymU32U32::NpcSell=>economy::sell(&env, &actor, v0, v1, v2).map(|_| ()).map(|_|WorldResult::Done),
        },
        WorldCmd::CropAction(v0,v1)=>production::crop_action(&env, &actor, v0, v1).map(|_| ()).map(|_|WorldResult::Done),
        WorldCmd::Empty(op)=>match op{
            OpEmpty::RefillWater=>production::refill(&env, &actor).map(|_| ()).map(|_|WorldResult::Done),
            OpEmpty::UpgradeWarehouse=>estate::warehouse(&env,&actor).map(WorldResult::Number),
            OpEmpty::ExpandFacility=>estate::facility(&env,&actor).map(WorldResult::Number),
            OpEmpty::BuyHive=>apiary::buy_hive(&env,&actor).map(WorldResult::Number),
            OpEmpty::BuyColony=>apiary::buy_colony(&env,&actor).map(WorldResult::Number),
            OpEmpty::ExpandLand=>estate::land(&env,&actor).map(WorldResult::Number),
            OpEmpty::CollectFeed=>processing::collect(&env,&actor,false).map(|_|WorldResult::Done),
            OpEmpty::CollectCompost=>processing::collect(&env,&actor,true).map(|_|WorldResult::Done),
            OpEmpty::ResetWardrobe=>social::reset(&env,&actor).map(|_|WorldResult::Done),
            OpEmpty::QualifyReferral=>social::qualify(&env,&actor).map(|_|WorldResult::Done),
            OpEmpty::GatherKitchenWater=>cafe::gather_water(&env,&actor).map(|_|WorldResult::Done),
        },
        WorldCmd::U32Sym(op,v0,v1)=>match op{
            OpU32Sym::StartJob=>production::start_job(&env, &actor, v0, v1).map(|_| ()).map(|_|WorldResult::Done),
            OpU32Sym::CraftEquipment=>equipment::start(&env,&actor,v0,v1).map(|_| ()).map(|_|WorldResult::Done),
        },
        WorldCmd::AnimalAction(v0,v1,v2)=>production::animal_action(&env, &actor, v0, v1, v2).map(|_| ()).map(|_|WorldResult::Done),
        WorldCmd::Recover(v0)=>production::recover(&env, &actor, v0).map(|_| ()).map(|_|WorldResult::Done),
        WorldCmd::CreateOrder(v0,v1,v2,v3,v4)=>market::create_order(&env,&actor,v0,v1,v2,v3,v4).map(WorldResult::Number),
        WorldCmd::CreateBarter(v0,v1,v2,v3,v4)=>market::create_barter(&env,&actor,v0,v1,v2,v3,v4).map(WorldResult::Number),
        WorldCmd::CafeOpen(v0)=>cafe::open(&env,&actor,v0).map(|_|WorldResult::Done),
        WorldCmd::SymU32(op,v0,v1)=>match op{
            OpSymU32::CafeMenu=>cafe::menu(&env,&actor,v0,v1).map(|_|WorldResult::Done),
            OpSymU32::CafeQueue=>cafe::queue(&env,&actor,v0,v1).map(WorldResult::Number),
            OpSymU32::StartFeed=>processing::feed(&env,&actor,v0,v1).map(|_|WorldResult::Done),
            OpSymU32::RefillTrough=>equipment::refill(&env,&actor,v0,v1).map(|_|WorldResult::Done),
        },
        WorldCmd::AddrSymU32(op,v0,v1,v2)=>match op{
            OpAddrSymU32::CafeBuy=>cafe::buy(&env,&actor,&v0,v1,v2).map(|_|WorldResult::Done),
            OpAddrSymU32::CafeDine=>cafe::dine(&env,&actor,&v0,v1,v2).map(|_|WorldResult::Done),
        },
        WorldCmd::Sym(op,v0)=>match op{
            OpSym::RanchExpand=>ranch::expand(&env,&actor,v0).map(WorldResult::Number),
            OpSym::BuyAnimal=>ranch::buy_animal(&env,&actor,v0).map(WorldResult::Number),
            OpSym::BuyBreedingMale=>ranch::buy_male(&env,&actor,v0).map(WorldResult::Number),
            OpSym::FinishBreeding=>ranch::finish_breeding(&env,&actor,v0).map(WorldResult::Number),
            OpSym::ClaimReferralCosmetic=>social::claim_cosmetic(&env,&actor,v0).map(WorldResult::Number),
            OpSym::EatMeal=>cafe::eat(&env,&actor,v0).map(|_| ()).map(|_|WorldResult::Done),
        },
        WorldCmd::BeeAction(v0,v1)=>apiary::act(&env,&actor,v0,v1).map(|_|WorldResult::Done),
        WorldCmd::FieldAction(v0,v1,v2)=>production::field_action(&env,&actor,v0,v1,v2).map(|_| ()).map(|_|WorldResult::Done),
        WorldCmd::CreateCharacterRef(v0,v1,v2)=>player::create_referred(&env,&actor,v0,v1,v2).map(|_| ()).map(|_|WorldResult::Done),
        WorldCmd::CompleteDaily(v0,v1)=>daily::complete(&env,&actor,v0,v1).map(|_|WorldResult::Done),
        WorldCmd::U64(op,v0)=>match op{
            OpU64::ClaimDaily=>daily::claim(&env,&actor,v0).map(WorldResult::Number),
            OpU64::ClaimStakeDaily=>daily::claim_stake(&env,&actor,v0).map(WorldResult::Number),
        },
        WorldCmd::StakeGrow(v0)=>staking::stake(&env,&actor,v0).map(WorldResult::Stake),
        WorldCmd::PlaceLamp(v0,v1,v2)=>fixtures::place(&env,&actor,v0,v1,v2).map(|_|WorldResult::Done),
        WorldCmd::BuyRepair(v0,v1,v2,v3,v4)=>equipment::buy_repair(&env,&actor,&v0,v1,v2,v3,v4).map(WorldResult::Number),
        WorldCmd::InstallWorkshop(v0,v1)=>equipment::install(&env,&actor,v0,v1).map(|_|WorldResult::Done),
        WorldCmd::U32I128U64(op,v0,v1,v2)=>match op{
            OpU32I128U64::ConvertCoin=>conversion::convert(&env,&actor,v0,v1,v2).map(WorldResult::Amount),
            OpU32I128U64::ListGrowNft=>assets::list_grow(&env,&actor,v0,v1,v2).map(WorldResult::Number),
        },
        WorldCmd::BuyGrowNft(v0,v1,v2)=>assets::buy_grow(&env,&actor,v0,v1,v2).map(|_|WorldResult::Done),
        WorldCmd::SymU32I128(op,v0,v1,v2)=>match op{
            OpSymU32I128::BuyCosmeticPack=>checkout::cosmetic(&env,&actor,v0,v1,v2).map(|_|WorldResult::Done),
            OpSymU32I128::BuyProductivePack=>checkout::productive(&env,&actor,v0,v1,v2).map(|_|WorldResult::Done),
        },
    }
}
