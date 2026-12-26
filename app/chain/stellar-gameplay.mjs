import {professionEquipment} from "./profession-equipment.mjs";
import {projectStellarApiary} from "./stellar-apiary-view.mjs";
import {professionEntryV013} from "./release-route.mjs";

import {warehouseView} from "./stellar-estate-view.mjs";
import {animalCards,fieldCards,jobCards} from "./stellar-production-view.mjs";

export function stellarHome(profile){
 if(!(Number(profile?.propertyId)>0))return null;
 const route=professionEntryV013(profile);
 return route?route+"&network=stellar":null;
}

function ranchProfile(player,animals,stock){
 const apiary=projectStellarApiary(player.apiary);
 const slots=apiary.slots.map(({hive,colony,status})=>{
  const raw=player.apiary.colonies[colony];
  return {hive,colony,status:status?{...status,wax:raw.wax_ready,smoke:Number(raw.last_smoke),watered:Number(raw.watered_until),lastQueen:Number(raw.last_queen)}:null};
 });
 const assets=animals.map(a=>({collection:"GH_ASSET",kind:a.kind,id:a.id,
  status:{...a,manure:Number(a.manure_ready??0),amount:a.manure_amount??0,
   fed:Number(a.fed_until??0),watered:Number(a.watered_until??0)},
  growth:{sex:a.male?"male":"female",stage:Number(a.mature_at)>0&&(Number(a.mature_at)>Date.now()/1000||a.growth_feeds<3)?"juvenile":"adult",
   matureAt:Number(a.mature_at??0),feeds:a.growth_feeds??0,lastBreed:Number(a.last_breed??0)}}));
 const livestock=kind=>{
  const installed=player.workshop?.installed?.[kind+"Trough"]===true,job=player.breeding?.[kind];
  return {kind,walletApproval:true,animals:assets.filter(a=>a.kind===kind),trough:{installed},
   breeding:{mother:job?.mother??0,father:job?.father??0,ready:Number(job?.ready??0)},
   water:player.workshop?.[kind+"_water"]??0,capacity:installed?18:12};
 };
 const unassigned=apiary.colonies.filter(c=>!c.hive&&!c.ready&&!c.waxReady);
 const split={hives:apiary.hives.filter(h=>!h.colony).map(h=>h.id),
  parents:apiary.colonies.filter(c=>c.hive&&!c.ready&&!c.waxReady&&!c.sick&&c.health>=80&&c.strength>=80&&c.population>=1600&&c.hunger<=35&&c.thirst<=35).map(c=>c.id)};
 const {feed,compost}=player.processing??{};
 return {portfolio:{claimed:true,assets},hen:livestock("hen"),cow:livestock("cow"),
  apiary:{kind:"apiary",walletApproval:true,slots,unassigned,split,water:apiary.water,honey:stock.honey??0,wax:stock.beeswax??0},
  production:{feed:{kind:feed?.output??"",amount:feed?.amount??0,ready:Number(feed?.ready??0),stock},
   compost:{ready:Number(compost?.ready??0),amount:compost?.amount??0,hen:stock.henManure??0,cow:stock.cowManure??0,fertilizer:stock.fertilizer??0}}};
}

function cafeProfile(player,stock){
 const cafe=player.cafe;
 if(!cafe)return null;
 const now=Math.floor(Date.now()/1000);
 const tickets=Object.values(cafe.tickets??{}).map(t=>({...t,ready:Number(t.ready),until:Number(t.until)})).filter(t=>t.until>now);
 const today=Number(cafe.day)===Math.floor(now/86400);
 const earned=today?cafe.npc_revenue:0;
 const installed=player.workshop?.installed?.cafeTable===true;
 return {
  state:{open:cafe.open,reputation:cafe.reputation,revenue:Number(cafe.revenue),playerOrders:Number(cafe.player_orders),
   npcCount:today?cafe.npc_count:0,npcRevenue:earned,nextNPC:Number(cafe.next_npc)},
  installations:{cafeTable:{installed}},
  // Simulation checks item-specific NPC caps and the world budget before approval.
  menu:Object.entries(cafe.menu??{}).map(([item,price])=>({item,price,stock:stock[item]??0,cap:null})),
  demand:{limit:6,coinLimit:60,remaining:Math.max(0,60-earned)},
  queue:{tickets,occupied:tickets.length,nextArrival:Number(cafe.next_arrival),capacity:0}
 };
}

export function gameplayProfile(player,role,claimed){
 const warehouse=warehouseView(player),stock={...warehouse.stock};
 const coins=player.coin??0;
 for(const [name,count] of Object.entries(warehouse.stock)){
  if(name.endsWith("Seed"))stock[name==="vegetableSeed"?"vegetableSeeds":name+"s"]=count;
 }
 const plots=fieldCards(player).map(({value:slot})=>{
  const raw=slot===0?player.crop:player.extra_crops?.[slot];
  const crop=raw?.[0]==="Active"?raw[1]:null;
  return {...crop,slot,soil:slot===0?player.soil:player.extra_soil?.[slot],fence:player.fences?.[slot],ready:Number(crop?.ready??0),started:Number(crop?.started??0)};
 });
 const jobs=jobCards(player).map(({value:i})=>{
  const job=player.jobs?.[i];
  return {...job,item:job?.item??"",ready:Number(job?.ready??0)};
 });
 const animals=animalCards(player).map(({value:slot})=>{
  const animal=player.animals[slot];
  return {...animal,id:player.animal_nfts[slot],slot,ready:Number(animal.ready??0)};
 });
 const inventory={...stock,role,claimed,coins,locked:player.locked_coin??0,seeds:stock.seed??0,wheat:stock.wheat??0};
 for(const k of ["cornSeeds","corn","eggs","milk","fertilizer"])inventory[k]??=0;
 const day=Math.floor(Date.now()/86400000);
 const sameDay=Number(player.npc_day)===day;
 const npcQuota=Number.isSafeInteger(player.npc_bought)&&Number.isSafeInteger(player.npc_sold)?{
  buy:Math.max(0,12-(sameDay?player.npc_bought:0)),
  sell:Math.min(12,Math.max(0,(role==="Farmer"?28:12)-(sameDay?player.npc_sold:0))),reset:(day+1)*86400
 }:null;
 const equipped=player.tool_equipped??{};
 const equipmentItems=warehouse.tools.filter(t=>Object.hasOwn(professionEquipment[role]??{},t.kind))
  .map(t=>({...t,max:professionEquipment[role][t.kind],equipped:equipped[t.kind]!==false}));
 const landPortfolio={assets:plots.filter(p=>p.slot>0).map(p=>({collection:"GH_PROPERTY",kind:"land",slot:p.slot,id:player.land_nfts[p.slot]}))};
 return {realm:"stellar",equipmentItems,landPortfolio,inventory,npcQuota,snapshot:{claimed,coins,seeds:inventory.seeds,wheat:inventory.wheat,plots},
  needs:{energy:player.energy,satiety:player.satiety,hydration:player.hydration,happiness:player.happiness},
  estateServices:role==="Chef"?cafeProfile(player,stock):null,
  ranch:role==="Rancher"?ranchProfile(player,animals,stock):null,assets:animals,orders:[],business:{...warehouse,stock,primary:role,land:plots,landCrops:true,cropJobs:[],
   rules:{maxLand:24,landCost:60,maxFacility:6,facilityCost:50,maxWarehouse:240,warehouseCost:40},
   facilities:{[role]:jobs},kitchenStock:role==="Chef"?{stock,nextWater:Number(player.workshop?.kitchen_water_at??0)}:null,workshopStock:role==="Craftsman"?{stock}:null,
   irrigation:{water:player.water??0,capacity:6},animals,mealJobs:role==="Chef"?jobs:[],craftJobs:role==="Craftsman"?jobs:[]}};
}

const equipment=new Set("hoe sickle wateringCan sprayer irrigationKit milkBucket eggBasket manureShovel beeSmoker honeyExtractor chefKnife cookingPot oven blender coffeeMachine hammer saw anvil".split(" "));
const direct={
 BuyBeehive:"buy_hive",BuyBeeColony:"buy_colony",FinishFarmTool:"finish_equipment",
 FinishFenceNFT:"finish_fence",RepairFarmTool:"repair_equipment",
 EquipCosmetic:"equip_cosmetic",UnequipCosmetic:"unequip_cosmetic",ResetWardrobe:"reset_wardrobe",
 PlaceLamp:"place_lamp",RemoveLamp:"remove_lamp",
 ExpireOrder:"expire_order",ExpireBarter:"expire_barter",
 SetWorkshopRepairPrice:"set_repair_price",BuyWorkshopRepair:"buy_repair",
 SetCafeOpen:"cafe_open",SetCafeMenu:"cafe_menu",QueueCafeNPC:"cafe_queue",ServeCafeTicket:"cafe_serve",
 CancelCafeTicket:"cafe_cancel",BuyCafeMeal:"cafe_buy",DineAtCafe:"cafe_dine",
 InstallFenceNFT:"install_fence",RemoveFenceNFT:"remove_fence",EatFood:"eat_meal",
 BuyBreedingMale:"buy_breeding_male",ExpandRanch:"ranch_expand",
 FillApiaryWater:"apiary_water",FillLivestockWater:"refill_trough",FinishLivestockBreeding:"finish_breeding",
 StartLivestockBreeding:"start_breeding",RepairEquipment:"repair_equipment",SetRepairPrice:"set_repair_price",
 BuySeed:"buy_seed",ExpandLand:"expand_land",EatMeal:"eat_meal",RefillWater:"refill_water",
 StartRecipe:"start_job",StartCraft:"start_job",FinishMeal:"collect_job",FinishCraft:"collect_job",
 UpgradeWarehouse:"upgrade_warehouse",BuyColony:"buy_colony",BuyHive:"buy_hive",
 AssignColony:"assign_colony",UnassignColony:"unassign_colony",SplitColony:"split_colony",
 StartCompost:"start_compost",CollectCompost:"collect_compost",StartRanchFeed:"start_feed",CollectRanchFeed:"collect_feed",
 AcceptOrder:"accept_order",DeliverOrder:"deliver_order",CancelOrder:"cancel_order",ReleaseOrder:"release_order",
 AcceptBarter:"accept_barter",CancelBarter:"cancel_barter",QualifyReferral:"qualify_referral",
 ClaimReferralCosmetic:"claim_referral_cosmetic",GatherKitchenWater:"gather_kitchen_water"
};
const crops={
 PlantNamedCrop:"Plant",PlantCorn:"Plant",PlantVegetables:"Plant",WaterFarmerCrop:"Water",
 FertilizeCorn:"Fertilize",FertilizeVegetables:"Fertilize",HarvestCorn:"Harvest",HarvestVegetables:"Harvest",
 PlantLandCrop:"Plant",Plant:"Plant",Water:"Water",Harvest:"Harvest",FertilizeWheat:"Fertilize",SprayCrop:"Spray",TreatCrop:"Treat",HarvestWheatWithStraw:"HarvestStraw"};
const care={FeedCow:"Feed",FeedLivestock:"Feed",FeedHen:"Feed",WaterLivestock:"Water",CollectHen:"Collect",CollectCow:"Collect",CleanLivestock:"Clean",TreatLivestock:"Treat",CollectAnimalManure:"Manure"};
const bee={RenewQueen:"Queen",FeedBeeColony:"Feed",WaterBeeColony:"Water",SupplementBeeColony:"Supplement",CleanHive:"Clean",
 TreatColony:"Treat",SmokeHive:"Smoke",CollectHoney:"Honey",CollectBeeswax:"Wax",ReplaceQueen:"Queen"};
const recovery={sleep:"Sleep",rest:"Rest",water:"Drink",basicMeal:"EmergencyMeal",bread:"Bread",egg:"Egg",milk:"Milk"};
export async function stellarCommand(wallet,profile,player,{action,args=[],expectedOwner}){
 const [first,second]=args;
 const role=profile.inventory.role;
 if(!stellarHome(profile))throw Error("Claim your starter pack first");
 // Atomic V016 batches: one paid transaction, maximum three selections. Never split a mask.
 const batches={
  PlantBatch:"Plant",WaterBatch:"Water",HarvestBatch:"Harvest",FertilizeWheatBatch:"Fertilize",
  WaterFarmerBatch:"Water",FertilizeFarmerBatch:"Fertilize",HarvestFarmerBatch:"Harvest",
  PlantLandCropBatch:"Plant",PlantFarmerBatch:"Plant",StartRecipeBatch:"start",
  StartCraftBatch:"start",FinishMealBatch:"finish",FinishCraftBatch:"finish"
 };
 if(Object.hasOwn(batches,action)){
  const named=["PlantLandCropBatch","PlantFarmerBatch","StartRecipeBatch","StartCraftBatch"].includes(action);
  const mask=Number(named?second:first);
  const bits=mask.toString(2).replace(/0/g,"").length;
  const field=["PlantBatch","WaterBatch","HarvestBatch","FertilizeWheatBatch","PlantLandCropBatch","PlantFarmerBatch","WaterFarmerBatch","FertilizeFarmerBatch","HarvestFarmerBatch"].includes(action);
  if(args.length!==(named?2:1)||!Number.isInteger(mask)||mask<=0||bits<1||bits>3)throw Error("Select one to three slots in a single Stellar batch.");
  if(field){
   const crop=crops[batches[action]]??batches[action];
   const item=action==="PlantLandCropBatch"||action==="PlantFarmerBatch"?first:action==="PlantBatch"?"wheat":"wheat";
   return ["field_batch",[mask,crop,item]];
  }
  if(batches[action]==="start")return ["start_job_batch",[mask,first]];
  return ["finish_job_batch",[mask]];
 }
 if(action==="ServeCafeNPC")throw Error("Use a queued Cafe ticket.");
 if(action==="GatherWood")return ["gather_wood",[]];
 if(action==="EquipProfessionalTool")return ["equip_tool",[first]];
 if(action==="UnequipProfessionalTool")return ["unequip_tool",[first]];
 if(action==="RenameCharacter")return ["rename_character",[first]];
 if(action==="DiscardStock")return ["discard_stock",[first,second]];
 if(action==="RecoverCapital")return ["recover_capital",[]];
 if(action==="CompleteSeasonalQuest")return ["complete_season",[]];
 if(action==="Leisure")return ["leisure",[first]];
 if(action==="SetVisitPermission")return ["set_visit",[Boolean(first)]];
 if(action==="PlaceDecoration"||action==="PlaceDecorationAt"){
  if(first==="fence")throw Error("Place fence NFTs with the existing fence controls.");
  return ["place_furniture",[action==="PlaceDecorationAt"?Number(second):0,true]];
 }
 if(action==="RemoveDecoration"){
  if(first==="fence")throw Error("Remove fence NFTs with the existing fence controls.");
  return ["place_furniture",[0,false]];
 }
 if(action==="CraftVehicle")return ["craft_vehicle",[]];
 if(action==="RepairVehicle")return ["repair_vehicle",[]];
 if(action==="ListCommodity")return ["list_grow_commodity",[first,second,BigInt(args[2]),BigInt(args[3])]];
 if(action==="BuyCommodity")return ["buy_grow_commodity",[first,second,args[2],args[3],BigInt(args[4]),BigInt(args[5])]];
 if(action==="CancelCommodity")return ["cancel_grow_commodity",[first]];
 if(action==="ExpireCommodity")return ["expire_grow_commodity",[first]];
 if(action==="CreateGrowOrder")return ["create_grow_order",[first,second,BigInt(args[2]),BigInt(args[3]),args[4]==="true"||args[4]===true]];
 if(action==="AcceptGrowOrder")return ["accept_grow_order",[first]];
 if(action==="DeliverGrowOrder")return ["deliver_grow_order",[first]];
 if(action==="ReleaseGrowOrder")return ["release_grow_order",[first]];
 if(action==="CancelGrowOrder")return ["cancel_grow_order",[first]];
 if(action==="ExpireGrowOrder")return ["expire_grow_order",[first]];
 if(action==="SetGrowCafeMenu")return ["set_grow_offer",[first,BigInt(second),BigInt(args[2])]];
 if(action==="SetGrowRepairOffer")return ["set_grow_offer",["repair",BigInt(first),BigInt(second)]];
 if(action==="BuyGrowCafeMeal")return ["buy_grow_cafe",[first,second,args[2]==="true"||args[2]===true,BigInt(args[3]),BigInt(args[4]),BigInt(args[5])]];
 if(action==="BuyGrowRepair"){
  const uses=typeof args[2]==="string"&&args[2].includes(",")?Number(String(args[2]).split(",")[1]):args[2];
  const amount=args[3]??args[2],deadline=args[4]??args[3],revision=args[5]??args[4];
  return ["buy_grow_repair",[first,second,uses,BigInt(amount),BigInt(deadline),BigInt(revision)]];
 }
 if(action==="ListNFT"){
  const token=args.length>=4?second:first,amount=args.length>=4?args[2]:second,ttl=args.length>=4?args[3]:args[2];
  return ["list_grow_nft",[token,BigInt(amount),BigInt(ttl)]];
 }
 if(action==="BuyNFT")return ["buy_grow_nft",[args.length>=4?args[2]:first,args.length>=4?args[3]:second,BigInt(args.length>=4?args[5]??args[2]:args[2])]];
 const closed=["ConvertCoin","BuyCosmeticPack","BuyProductivePack"];
 if(closed.includes(action))throw Error("This action stays closed on the current Stellar candidate.");
 const requiredRole={
  BuyBeehive:"Rancher",BuyBeeColony:"Rancher",BuyRanchExpansion:"Rancher",
  FinishFarmTool:"Craftsman",FinishFenceNFT:"Craftsman",
  SetCafeOpen:"Chef",SetCafeMenu:"Chef",QueueCafeNPC:"Chef",ServeCafeTicket:"Chef",
  GatherKitchenWater:"Chef",StartRecipe:"Chef",FinishMeal:"Chef",
  StartCraft:"Craftsman",FinishCraft:"Craftsman",SetWorkshopRepairPrice:"Craftsman",
  ExpandLand:"Farmer",BuyHen:"Rancher",BuyCow:"Rancher",ExpandRanch:"Rancher",BuyHive:"Rancher",BuyColony:"Rancher"
 };
 if(Object.hasOwn(requiredRole,action)&&role!==requiredRole[action])throw Error("Profession required");
 if(action==="BuyRanchExpansion"){
  const kinds={coopExpansion:"hen",barnExpansion:"cow",apiaryLand:"beeColony"};
  if(!Object.hasOwn(kinds,first))throw Error("Unknown ranch expansion");
  return ["ranch_expand",[kinds[first]]];
 }
 if(action==="TransferAsset"&&args.length===2)return ["transfer",[second,first]];
 const listing=/^(List|Cancel|Expire|BuyListed)(Asset|Property|Tool|Vehicle)(Listing)?$/.exec(action);
 if(listing){
  if(listing[1]==="List")return ["list_nft",[first,second,BigInt(args[2])]];
  if(listing[1]==="BuyListed"){
   if(!expectedOwner||await wallet.read("owner_of",[first])!==expectedOwner)throw Error("Listing changed");
   return ["buy_nft",args];
  }
  return [listing[1]==="Cancel"?"cancel_nft":"expire_nft",args];
 }
 if(action==="CompleteDaily")return ["complete_daily",[BigInt(first),second]];
 if(action==="ClaimDaily")return ["claim_daily",[BigInt(first)]];
 if(Object.hasOwn(crops,action)&&role==="Farmer"){
  const slot=["land","commercial","wheat"].includes(first)?second:first;
  const plot=profile.business.land.find(p=>p.slot===Number(slot));
  if(!plot)throw Error("Field unavailable");
  const kind=action.endsWith("Corn")?"corn":action.endsWith("Vegetables")?"vegetables":null;
  if(kind&&crops[action]!=="Plant"&&plot.item!==kind)throw Error("Crop changed");
  const item=crops[action]==="Plant"?(kind??(action==="Plant"?"wheat":second)):plot.item||"wheat";
  return plot.slot===0?["crop_action",[crops[action],item]]:["field_action",[plot.slot,crops[action],item]];
 }
 if(Object.hasOwn(bee,action)&&role==="Rancher")return ["bee_action",[first,bee[action]]];
 if(Object.hasOwn(care,action)&&role==="Rancher"){
  const animal=profile.assets.find(a=>a.id===first);
  if(!animal)throw Error("Animal unavailable");
  return ["animal_action",[animal.slot,care[action],second??(animal.kind==="hen"?"poultryFeed":"hay")]];
 }
 if(action==="Recover"&&Object.hasOwn(recovery,first))return ["recover",[recovery[first]]];
 if(["BuySupply","SellProduce","SellWheat"].includes(action)){
  const operation=action==="BuySupply"?"npc_buy":"npc_sell",item=action==="SellWheat"?"wheat":first;
  return [operation,[item,second??1]];
 }
 if(action==="BuyHen"||action==="BuyCow")return ["buy_animal",[action==="BuyHen"?"hen":"cow"]];
 if(action==="UpgradeFacility"&&first===role&&["Chef","Craftsman"].includes(role))return ["expand_facility",[]];
 if(action==="InstallWorkshopItem"||action==="RemoveWorkshopItem")return ["install_workshop",[first,action==="InstallWorkshopItem"]];
 if(action==="CreateOrder"||action==="CreateWorkshopOrder")return ["create_order",[first,second,args[2],BigInt(args[3]),action==="CreateWorkshopOrder"]];
 if(action==="CreateBarter")return ["create_barter",[first,second,args[2],args[3],BigInt(args[4])]];
 if(role==="Craftsman"){
  if(action==="StartCraft"&&equipment.has(second))return ["craft_equipment",args];
  if(action==="FinishCraft"){
   const item=player.jobs?.[first]?.item;
   if(equipment.has(item))return ["finish_equipment",args];
   if(item==="fence")return ["finish_fence",args];
  }
 }
 if(Object.hasOwn(direct,action)){
  return [direct[action],action==="BuySeed"?[first??1]:args];
 }
 throw Error("This action is unavailable on Stellar.");
}

export const maxFeeStroops=50000000n;
export function confirmStellar(label,{feeStroops}){
 if(!document.getElementById("stellar-confirm")){
  document.body.append(document.getElementById("stellar-approval").content.cloneNode(true));
 }
 const $=id=>document.getElementById(id);
  $('stellar-confirm-text').textContent=label;
  $('stellar-confirm-fee').textContent='Maximum network fee: '+(Number(feeStroops)/1e7).toFixed(7)+' test XLM. Your wallet will ask for approval.';
  const dialog=$('stellar-confirm');
  return new Promise(resolve=>{
    dialog.returnValue='cancel';
    dialog.addEventListener('close',()=>resolve(dialog.returnValue==='approve'),{once:true});
    dialog.showModal();
  });
}
