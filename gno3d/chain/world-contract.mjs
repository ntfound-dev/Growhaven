import {chefRecipes} from "./production-v012-catalog.mjs";
import {workshopOrderItems} from "./estate-services-v013.mjs";
import {v013ExtraDiscardKeys} from "./inventory-v013.mjs";
import {farmerV01ActionAllowed,farmerV01Call} from "./farmer-v01-contract.mjs";
import {rancherV01ActionAllowed,rancherV01Call} from "./rancher-v01-contract.mjs";
import {chefV01ActionAllowed,chefV01Call} from "./chef-v01-contract.mjs";
import {craftsmanV01ActionAllowed,craftsmanV01Call} from "./craftsman-v01-contract.mjs";
import {WORLD_REALM,WORLD_FULL_REALM,isWorldRealm,validAddress,isFullWorldRealm,WORLD_V012_REALM,WORLD_V013_REALM,isStarterWorldRealm} from "./gno-rpc.mjs";
import {worldEconomyCall,fullRoles,fullGoods,fullSupplies,namedGoods} from "./economy-contract.mjs";
import {nftCall,isNftListingAction} from "./nft-contract.mjs";
export const categories=Object.freeze(["Farmer","Rancher","Community"]);
export const recoveryActions=Object.freeze(["rest","sleep","water","basicMeal","egg","milk"]);
const max=1000000000;
function uint(v,min=0,limit=max){
 if(typeof v==="string"&&/^\d+$/.test(v))v=Number(v);
 if(!Number.isSafeInteger(v)||v<min||v>limit)throw Error("Invalid World integer");
 return v;
}
function typed(text){
 const m=/^\("([^"\\]*)" string\)$/.exec(text.trim());
 if(!m)throw Error("Invalid World read");
 return m[1];
}
export function parseNeeds(text){
 const value=typed(text);if(value==="unclaimed")return null;
 const p=value.split("|");if(p.length!==2||p[0]!=="v1")throw Error("Unsupported needs");
 const a=p[1].split(",");if(a.length!==3)throw Error("Invalid needs");
 const [energy,satiety,hydration]=a.map(v=>uint(v,0,100));
 return {energy,satiety,hydration};
}
export function parseScores(text){
 const value=typed(text);if(value==="unclaimed")return null;
 const p=value.split("|");if(p.length!==3||p[0]!=="v1")throw Error("Unsupported scores");
 const a=p[2].split(",");if(a.length!==3)throw Error("Invalid scores");
 return {week:uint(p[1]),points:a.map(v=>uint(v,0,10000))};
}
export function parseLeaderboard(text,category){
 if(!categories.includes(category))throw Error("Invalid category");
 const p=typed(text).split("|");if(p.length<2||p.length>12||p[0]!=="v1")throw Error("Invalid leaderboard");
 const week=uint(p[1]),seen=new Set();let previous=10000;
 const rows=p.slice(2).map(row=>{
  const a=row.split(",");if(a.length!==2||!validAddress(a[0])||seen.has(a[0]))throw Error("Invalid rank owner");
  const points=uint(a[1],1,10000);if(points>previous)throw Error("Invalid rank order");
  seen.add(a[0]);previous=points;return {owner:a[0],points};
 });
 return {category,week,rows};
}
export function parseAsset(text,expected,realm=WORLD_REALM){
 const v=typed(text);if(v==="missing")return null;
 const p=v.split("|");if(p.length!==5||p[0]!=="v1"||!(realm===WORLD_V013_REALM?["hen","cow","beeColony"]:isFullWorldRealm(realm)?["hen","cow"]:["hen"]).includes(p[2])||!validAddress(p[3]))throw Error("Invalid productive asset");
 const id=uint(p[1],1);if(id!==expected)throw Error("Wrong asset ID");
 return {id,kind:p[2],owner:p[3],ready:uint(p[4],0,Number.MAX_SAFE_INTEGER)};
}
export function parseHappiness(text){
 const value=typed(text);if(value==="unclaimed")return null;
 const p=value.split("|");if(p.length!==3||p[0]!=="v1")throw Error("Invalid happiness");
 return {happiness:uint(p[1],0,100),nextLeisure:uint(p[2],0,Number.MAX_SAFE_INTEGER)};
}
// This constructs allowlisted World payloads only. It does not sign or broadcast.
// The read-only UI does not import any signer; writes require a separate release gate.
export function worldCall(account,realm,command){
 if(!validAddress(account)||!isWorldRealm(realm))throw Error("Invalid World scope");
 const {action,args}=command??{};if(!Array.isArray(args))throw Error("Invalid World command");
 const full=isFullWorldRealm(realm);
 if(realm===WORLD_V013_REALM){
  let values;
  if(action==="SetCafeOpen"&&args.length===1&&typeof args[0]==="boolean")values=[String(args[0])];
  else if(["SetCafeMenu","QueueCafeNPC"].includes(action)&&args.length===2&&Object.hasOwn(chefRecipes,args[0]))values=[args[0],String(uint(args[1],action==="QueueCafeNPC"?1:0,100))];
  else if(action==="SetWorkshopRepairPrice"&&args.length===1)values=[String(uint(args[0],0,100))];
  else if(["BuyCafeMeal","DineAtCafe"].includes(action)&&args.length===3&&validAddress(args[0])&&args[0]!==account&&Object.hasOwn(chefRecipes,args[1]))values=[args[0],args[1],String(uint(args[2],1,100))];
  else if(action==="BuyWorkshopRepair"&&args.length===5&&validAddress(args[0])&&args[0]!==account)values=[args[0],String(uint(args[1],1)),String(uint(args[2],1,100)),String(uint(args[3],0,999999999)),String(uint(args[4],0))];
  else if(action==="CreateWorkshopOrder"&&args.length===4&&workshopOrderItems.includes(args[0]))values=[args[0],String(uint(args[1],1,3)),String(uint(args[2],1,100000)),String(uint(args[3],60,604800))];
  else if(["BuyCafeMeal","DineAtCafe","BuyWorkshopRepair","CreateWorkshopOrder"].includes(action))throw Error("Invalid Coin service command");
  else if(["SetCafeOpen","SetCafeMenu","QueueCafeNPC","SetWorkshopRepairPrice"].includes(action))throw Error("Invalid estate management command");
  else if(["BuyBreedingMale","FinishLivestockBreeding"].includes(action)&&args.length===1&&["hen","cow"].includes(args[0]))values=[args[0]];
  else if(action==="StartLivestockBreeding"&&args.length===2&&String(args[0])!==String(args[1]))values=args.map(v=>String(uint(v,1,1000000000)));
  else if(["RenewQueen","UnassignColony"].includes(action)&&args.length===1)values=[String(uint(args[0],1,1000000000))];
  else if(["AssignColony","SplitColony"].includes(action)&&args.length===2)values=args.map(v=>String(uint(v,1,1000000000)));
  else if(["BuyBeehive","BuyBeeColony"].includes(action)&&args.length===0)values=[];
  else if(action==="BuyRanchExpansion"&&args.length===1&&["coopExpansion","barnExpansion","apiaryLand"].includes(args[0]))values=[args[0]];
  else if(["BuyBreedingMale","FinishLivestockBreeding","StartLivestockBreeding","RenewQueen","UnassignColony","AssignColony","SplitColony","BuyBeehive","BuyBeeColony","BuyRanchExpansion"].includes(action))throw Error("Invalid ranch NFT command");
  else if(["EquipProfessionalTool","UnequipProfessionalTool"].includes(action)&&args.length===1)values=[String(uint(args[0],1))];
  else if(["InstallFenceNFT","RemoveFenceNFT"].includes(action)&&args.length===2)values=[String(uint(args[0],1)),String(uint(args[1],0,11))];
  else if(action==="FinishFenceNFT"&&args.length===1)values=[String(uint(args[0],0,23))];
  else if(action==="QualifyReferral"&&args.length===0)values=[];
  else if(action==="ClaimReferralCosmetic"&&args.length===1&&["referral_banner","referral_crest"].includes(args[0]))values=[args[0]];
  else if(["EquipProfessionalTool","UnequipProfessionalTool","InstallFenceNFT","RemoveFenceNFT","FinishFenceNFT","QualifyReferral","ClaimReferralCosmetic"].includes(action))throw Error("Invalid V0.1.3 command");
  if(values)return {messages:[{type:"/vm.m_call",value:{caller:account,send:"",pkg_path:realm,func:action,args:values}}]};
  if(["PlaceDecorationAt","RemoveDecorationAt"].includes(action)&&args[0]==="fence")throw Error("Use the NFT fence commands");
 }
 if(isStarterWorldRealm(realm)){
  if(["ConvertCoin","ChangeProfession"].includes(action))throw Error("Use the V0.1.2 Marketplace or profession rules");
  // Repair spends owned Parts and requires ordinary wallet approval, never a delegated grant.
  if(action==="RepairFarmTool"){
   if(args.length!==1)throw Error("Invalid equipment repair");
   return {messages:[{type:"/vm.m_call",value:{caller:account,send:"",pkg_path:realm,func:action,args:[String(uint(args[0],1))]}}]};
  }
  if(action==="ClaimProfessionStarter"){
   if(args.length)throw Error("Unexpected arguments");
   return {messages:[{type:"/vm.m_call",value:{caller:account,send:"",pkg_path:realm,func:action,args:[]}}]};
  }
  // New production ABIs are validated before constructing calls to this exact realm.
  for(const [allowed,builder] of [[farmerV01ActionAllowed,farmerV01Call],[rancherV01ActionAllowed,rancherV01Call],[chefV01ActionAllowed,chefV01Call],[craftsmanV01ActionAllowed,craftsmanV01Call]])if(allowed(action))return builder(account,realm,command);
 }
 if(full&&isNftListingAction(action))return nftCall(account,realm,command);
 const crops=["corn","vegetables",...namedGoods];
 const mask=(v,limit)=>{const n=uint(v,1,(1<<limit)-1);if(n.toString(2).replace(/0/g,"").length>3)throw Error("Batch limit is three");return n;};
 let values;
 // Extended commands are explicitly restricted to the independently verified Full realm.
 if(full){
  switch(action){
   case "ConvertCoin":
    if(args.length!==3)throw Error("Invalid conversion quote");values=[uint(args[0],1,60),uint(args[1],1000,1000000),uint(args[2],1000000,10000000)];if(values[2]%1000000!==0)throw Error("Invalid GROW quote");break;
   case "CompleteSeasonalQuest":case "FinalizeLeaderboard":case "EquipTool":case "RepairTool":case "CraftVehicle":case "RepairVehicle":case "RefillWater":case "ExpandLand":case "UpgradeWarehouse":case "RecoverCapital":case "GatherWood":case "EatMeal":case "BuyCow":
    if(args.length!==0)throw Error("Unexpected arguments");values=[];break;
   case "UpgradeFacility":case "ChangeProfession":case "OpenSecondBusiness":case "ChangeSecondBusiness":
    if(args.length!==1||!fullRoles.includes(args[0]))throw Error("Invalid profession");values=args;break;
   case "PlantNamedCrop":if(args.length!==2||!namedGoods.includes(args[1]))throw Error("Invalid named crop");values=[uint(args[0],0,5),args[1]];break;
   case "WaterFarmerCrop":if(args.length!==1)throw Error("Invalid slot");values=[uint(args[0],0,5)];break;
   case "PlantBatch":case "WaterBatch":case "HarvestBatch":if(args.length!==1)throw Error("Invalid batch");values=[mask(args[0],12)];break;
   case "WaterFarmerBatch":case "FertilizeFarmerBatch":case "HarvestFarmerBatch":case "FeedBatch":case "CollectBatch":case "FinishMealBatch":case "FinishCraftBatch":if(args.length!==1)throw Error("Invalid batch");values=[mask(args[0],6)];break;
   case "PlantFarmerBatch":case "StartRecipeBatch":case "StartCraftBatch":if(args.length!==2||!(action==="PlantFarmerBatch"?crops:action==="StartRecipeBatch"?["breakfast","bread","soup"]:["tool","fence","parts","furniture"]).includes(args[0]))throw Error("Invalid batch item");values=[args[0],mask(args[1],6)];break;
   case "DiscardStock":if(args.length!==2||![...fullGoods,...fullSupplies,...(realm===WORLD_V013_REALM?v013ExtraDiscardKeys:[])].includes(args[0]))throw Error("Invalid stock");values=[args[0],uint(args[1],1,240)];break;
   case "PlaceDecorationAt":case "RemoveDecorationAt":if(args.length!==2||!["fence","furniture"].includes(args[0]))throw Error("Invalid decoration");values=[args[0],uint(args[1],0,args[0]==="fence"?11:5)];break;
   case "SetVisitPermission":if(args.length!==1||typeof args[0]!=="boolean")throw Error("Invalid permission");values=args;break;
   case "CompleteQuest":if(args.length!==1||!["daily","community"].includes(args[0]))throw Error("Invalid quest");values=args;break;
   case "CloseSecondBusiness":
    if(args.length!==0)throw Error("Unexpected arguments");values=[];break;
   case "Leisure":
    if(args.length!==1||!["relax","townFeed"].includes(args[0]))throw Error("Invalid leisure");values=args;break;
   case "StartRecipe":case "StartCraft":
    if(args.length!==2||!(action==="StartRecipe"?["breakfast","bread","soup"]:["tool","fence","parts","furniture"]).includes(args[1]))throw Error("Invalid recipe");values=[uint(args[0],0,5),args[1]];break;
   case "FinishMeal":case "FinishCraft":case "PlantVegetables":case "FertilizeVegetables":case "HarvestVegetables":
    if(args.length!==1)throw Error("Invalid facility slot");values=[uint(args[0],0,5)];break;
   case "EatFood":
    if(args.length!==1||!["breakfast","bread","soup"].includes(args[0]))throw Error("Invalid food");values=args;break;
   case "FeedCow":case "CollectCow":
    if(args.length!==1)throw Error("Invalid asset ID");values=[uint(args[0],1)];break;
  }
  if(values)return {messages:[{type:"/vm.m_call",value:{caller:account,send:"",pkg_path:realm,func:action,args:values.map(String)}}]};
 }
 switch(action){
 case "Plant":case "Water":case "Harvest":
  if(args.length!==1)throw Error("Invalid plot");values=[uint(args[0],0,full?11:5)];break;
 case "BuySeed":case "SellWheat":case "BuyHen":
  if(args.length!==0)throw Error("Unexpected arguments");values=[];break;
 case "Recover":
  if(args.length!==1||!recoveryActions.includes(args[0]))throw Error("Invalid recovery");values=args;break;
 case "FeedHen":case "CollectHen":
  if(args.length!==1)throw Error("Invalid asset ID");values=[uint(args[0],1)];break;
 case "TransferAsset":
  if(args.length!==2||!validAddress(args[1])||args[1]===account)throw Error("Invalid recipient");
  values=[uint(args[0],1),args[1]];break;
 default:return worldEconomyCall(account,realm,command);
 }
 return {messages:[{type:"/vm.m_call",value:{caller:account,send:"",pkg_path:realm,func:action,args:values.map(String)}}]};
}
