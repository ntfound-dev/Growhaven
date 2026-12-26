//! Native-test convenience only: exercise the real numeric wire API, not a separate dispatch.
use crate::*;
use soroban_sdk::{IntoVal,Val};
#[derive(Clone,Copy,Debug,Eq,PartialEq)]
#[repr(u32)]
pub(crate) enum OpU32U32{
    CancelNft = 1,
    AssignColony = 2,
    StartBreeding = 3,
    SplitColony = 4,
    StartCompost = 5,
    InstallFence = 6,
    RemoveFence = 7,
}

#[derive(Clone,Copy,Debug,Eq,PartialEq)]
#[repr(u32)]
pub(crate) enum OpU32{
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
    EquipTool = 20,
    UnequipTool = 21,
}

#[derive(Clone,Copy,Debug,Eq,PartialEq)]
#[repr(u32)]
pub(crate) enum OpSymU32U32{
    NpcBuy = 1,
    NpcSell = 2,
}

#[derive(Clone,Copy,Debug,Eq,PartialEq)]
#[repr(u32)]
pub(crate) enum OpEmpty{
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
    GatherWood = 12,
    RecoverCapital = 13,
    CompleteSeason = 14,
    CraftVehicle = 15,
    RepairVehicle = 16,
}

#[derive(Clone,Copy,Debug,Eq,PartialEq)]
#[repr(u32)]
pub(crate) enum OpU32Sym{
    StartJob = 1,
    CraftEquipment = 2,
}

#[derive(Clone,Copy,Debug,Eq,PartialEq)]
#[repr(u32)]
pub(crate) enum OpSymU32{
    CafeMenu = 1,
    CafeQueue = 2,
    StartFeed = 3,
    RefillTrough = 4,
    DiscardStock = 5,
}

#[derive(Clone,Copy,Debug,Eq,PartialEq)]
#[repr(u32)]
pub(crate) enum OpAddrSymU32{
    CafeBuy = 1,
    CafeDine = 2,
}

#[derive(Clone,Copy,Debug,Eq,PartialEq)]
#[repr(u32)]
pub(crate) enum OpSym{
    RanchExpand = 1,
    BuyAnimal = 2,
    BuyBreedingMale = 3,
    FinishBreeding = 4,
    ClaimReferralCosmetic = 5,
    EatMeal = 6,
    Leisure = 7,
}

#[derive(Clone,Copy,Debug,Eq,PartialEq)]
#[repr(u32)]
pub(crate) enum OpU64{
    ClaimDaily = 1,
    ClaimStakeDaily = 2,
}

#[derive(Clone,Copy,Debug,Eq,PartialEq)]
#[repr(u32)]
pub(crate) enum OpU32I128U64{
    ConvertCoin = 1,
    ListGrowNft = 2,
}

#[derive(Clone,Copy,Debug,Eq,PartialEq)]
#[repr(u32)]
pub(crate) enum OpSymU32I128{
    BuyCosmeticPack = 1,
    BuyProductivePack = 2,
}

#[derive(Clone,Debug,Eq,PartialEq)]
pub(crate) enum WorldCmd{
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
    FieldBatch(u32,CropAction,Symbol),
    StartJobBatch(u32,Symbol),
    FinishJobBatch(u32),
    Rename(String),
    Visit(bool),
    Furniture(u32,bool),
    ListGrowCommodity(Symbol,u32,i128,u64),
    BuyGrowCommodity(u32,Address,Symbol,u32,i128,u64),
    GrowU32(u32,u32),
    CreateGrowOrder(Symbol,u32,i128,u64,bool),
    SetGrowOffer(Symbol,i128,u64),
    BuyGrowCafe(Address,Symbol,bool,i128,u64,u64),
    BuyGrowRepair(Address,u32,u32,i128,u64,u64),
}


pub(crate) fn encode(e:&Env,cmd:WorldCmd)->(u32,Vec<Val>){
    let mut args=Vec::new(e);
    let opcode=match cmd{
        WorldCmd::ListNft(v0,v1,v2)=>{args.push_back(v0.into_val(e));args.push_back(v1.into_val(e));args.push_back(v2.into_val(e));257},
        WorldCmd::BuyNft(v0,v1,v2)=>{args.push_back(v0.into_val(e));args.push_back(v1.into_val(e));args.push_back(v2.into_val(e));513},
        WorldCmd::U32U32(op,v0,v1)=>{args.push_back(v0.into_val(e));args.push_back(v1.into_val(e));768+(op as u32)},
        WorldCmd::CreateCharacter(v0,v1)=>{args.push_back(v0.into_val(e));args.push_back(v1.into_val(e));1025},
        WorldCmd::StartProfession(v0)=>{args.push_back(v0.into_val(e));1281},
        WorldCmd::U32(op,v0)=>{args.push_back(v0.into_val(e));1536+(op as u32)},
        WorldCmd::SymU32U32(op,v0,v1,v2)=>{args.push_back(v0.into_val(e));args.push_back(v1.into_val(e));args.push_back(v2.into_val(e));1792+(op as u32)},
        WorldCmd::CropAction(v0,v1)=>{args.push_back(v0.into_val(e));args.push_back(v1.into_val(e));2049},
        WorldCmd::Empty(op)=>{2304+(op as u32)},
        WorldCmd::U32Sym(op,v0,v1)=>{args.push_back(v0.into_val(e));args.push_back(v1.into_val(e));2560+(op as u32)},
        WorldCmd::AnimalAction(v0,v1,v2)=>{args.push_back(v0.into_val(e));args.push_back(v1.into_val(e));args.push_back(v2.into_val(e));2817},
        WorldCmd::Recover(v0)=>{args.push_back(v0.into_val(e));3073},
        WorldCmd::CreateOrder(v0,v1,v2,v3,v4)=>{args.push_back(v0.into_val(e));args.push_back(v1.into_val(e));args.push_back(v2.into_val(e));args.push_back(v3.into_val(e));args.push_back(v4.into_val(e));3329},
        WorldCmd::CreateBarter(v0,v1,v2,v3,v4)=>{args.push_back(v0.into_val(e));args.push_back(v1.into_val(e));args.push_back(v2.into_val(e));args.push_back(v3.into_val(e));args.push_back(v4.into_val(e));3585},
        WorldCmd::CafeOpen(v0)=>{args.push_back(v0.into_val(e));3841},
        WorldCmd::SymU32(op,v0,v1)=>{args.push_back(v0.into_val(e));args.push_back(v1.into_val(e));4096+(op as u32)},
        WorldCmd::AddrSymU32(op,v0,v1,v2)=>{args.push_back(v0.into_val(e));args.push_back(v1.into_val(e));args.push_back(v2.into_val(e));4352+(op as u32)},
        WorldCmd::Sym(op,v0)=>{args.push_back(v0.into_val(e));4608+(op as u32)},
        WorldCmd::BeeAction(v0,v1)=>{args.push_back(v0.into_val(e));args.push_back(v1.into_val(e));4865},
        WorldCmd::FieldAction(v0,v1,v2)=>{args.push_back(v0.into_val(e));args.push_back(v1.into_val(e));args.push_back(v2.into_val(e));5121},
        WorldCmd::CreateCharacterRef(v0,v1,v2)=>{args.push_back(v0.into_val(e));args.push_back(v1.into_val(e));args.push_back(v2.into_val(e));5377},
        WorldCmd::CompleteDaily(v0,v1)=>{args.push_back(v0.into_val(e));args.push_back(v1.into_val(e));5633},
        WorldCmd::U64(op,v0)=>{args.push_back(v0.into_val(e));5888+(op as u32)},
        WorldCmd::StakeGrow(v0)=>{args.push_back(v0.into_val(e));6145},
        WorldCmd::PlaceLamp(v0,v1,v2)=>{args.push_back(v0.into_val(e));args.push_back(v1.into_val(e));args.push_back(v2.into_val(e));6401},
        WorldCmd::BuyRepair(v0,v1,v2,v3,v4)=>{args.push_back(v0.into_val(e));args.push_back(v1.into_val(e));args.push_back(v2.into_val(e));args.push_back(v3.into_val(e));args.push_back(v4.into_val(e));6657},
        WorldCmd::InstallWorkshop(v0,v1)=>{args.push_back(v0.into_val(e));args.push_back(v1.into_val(e));6913},
        WorldCmd::U32I128U64(op,v0,v1,v2)=>{args.push_back(v0.into_val(e));args.push_back(v1.into_val(e));args.push_back(v2.into_val(e));7168+(op as u32)},
        WorldCmd::BuyGrowNft(v0,v1,v2)=>{args.push_back(v0.into_val(e));args.push_back(v1.into_val(e));args.push_back(v2.into_val(e));7425},
        WorldCmd::SymU32I128(op,v0,v1,v2)=>{args.push_back(v0.into_val(e));args.push_back(v1.into_val(e));args.push_back(v2.into_val(e));7680+(op as u32)},
        WorldCmd::FieldBatch(v0,v1,v2)=>{args.push_back(v0.into_val(e));args.push_back(v1.into_val(e));args.push_back(v2.into_val(e));7937},
        WorldCmd::StartJobBatch(v0,v1)=>{args.push_back(v0.into_val(e));args.push_back(v1.into_val(e));7938},
        WorldCmd::FinishJobBatch(v0)=>{args.push_back(v0.into_val(e));7939},
        WorldCmd::Rename(v0)=>{args.push_back(v0.into_val(e));8193},
        WorldCmd::Visit(v0)=>{args.push_back(v0.into_val(e));8449},
        WorldCmd::Furniture(v0,v1)=>{args.push_back(v0.into_val(e));args.push_back(v1.into_val(e));8705},
        WorldCmd::ListGrowCommodity(v0,v1,v2,v3)=>{args.push_back(v0.into_val(e));args.push_back(v1.into_val(e));args.push_back(v2.into_val(e));args.push_back(v3.into_val(e));8961},
        WorldCmd::BuyGrowCommodity(v0,v1,v2,v3,v4,v5)=>{args.push_back(v0.into_val(e));args.push_back(v1.into_val(e));args.push_back(v2.into_val(e));args.push_back(v3.into_val(e));args.push_back(v4.into_val(e));args.push_back(v5.into_val(e));9217},
        WorldCmd::GrowU32(op,v0)=>{args.push_back(v0.into_val(e));9472+op},
        WorldCmd::CreateGrowOrder(v0,v1,v2,v3,v4)=>{args.push_back(v0.into_val(e));args.push_back(v1.into_val(e));args.push_back(v2.into_val(e));args.push_back(v3.into_val(e));args.push_back(v4.into_val(e));9729},
        WorldCmd::SetGrowOffer(v0,v1,v2)=>{args.push_back(v0.into_val(e));args.push_back(v1.into_val(e));args.push_back(v2.into_val(e));9985},
        WorldCmd::BuyGrowCafe(v0,v1,v2,v3,v4,v5)=>{args.push_back(v0.into_val(e));args.push_back(v1.into_val(e));args.push_back(v2.into_val(e));args.push_back(v3.into_val(e));args.push_back(v4.into_val(e));args.push_back(v5.into_val(e));10241},
        WorldCmd::BuyGrowRepair(v0,v1,v2,v3,v4,v5)=>{args.push_back(v0.into_val(e));args.push_back(v1.into_val(e));args.push_back(v2.into_val(e));args.push_back(v3.into_val(e));args.push_back(v4.into_val(e));args.push_back(v5.into_val(e));10497},
    };
    (opcode,args)
}
