import {livestockFeeds} from "../../chain/ranch-production-v013.mjs";
import {ranchCollectionCommand} from "./ranch-collection.mjs";
const positive=n=>Number.isSafeInteger(n)&&n>0;
const human=s=>s.replace(/([A-Z])/g," $1").toLowerCase();
export function ranchStationChoices(point,ids=[],hiveId=null,colonyId=null){
 const choices=[],add=(action,args,visual,label)=>choices.push({key:JSON.stringify([action,args]),command:{action,args},visual,label});
 if(point?.type==="apiary"){
  if(point.zone==="water"){add("FillApiaryWater",[1],"beeWater","Refill apiary water");return choices;}
  if(point.zone==="annex"||!positive(hiveId)||!positive(colonyId))return choices;
  for(const [action,visual,label] of [["CollectHoney","honey","Collect honey"],["SmokeHive","smokeHive","Smoke hive"],["CollectBeeswax","honey","Collect beeswax"],["FeedBeeColony","beeCare","Feed flowers"],["WaterBeeColony","beeCare","Water colony"],["SupplementBeeColony","beeFeed","Give syrup"],["CleanHive","beeCare","Clean hive"],["TreatColony","beeTreat","Treat colony"]])add(action,[colonyId],visual,label);
  return choices;
 }
 if(point?.type!=="barn"||!["hen","cow"].includes(point.kind)||point.zone==="annex")return choices;
 const kind=point.kind,slot=point.slot,shared=kind==="hen"&&!Number.isInteger(slot),animals=shared?ids.filter(positive):[ids[slot]].filter(positive);
 const atFeed=kind==="cow"?point.zone!=="rear":point.zone==="feed";
 const atWater=kind==="cow"?point.zone!=="rear":point.zone==="water";
 if(atWater)add("FillLivestockWater",[kind,1],"water","Refill trough");
 for(const id of animals){
  const who=shared?" #"+id:"";
  if(atFeed){for(const [feed,qty] of Object.entries(livestockFeeds[kind]))add("FeedLivestock",[id,feed],"feed","Feed"+who+" · "+qty+" "+human(feed));add("TreatLivestock",[id],"treat","Treat"+who);}
  if(atWater)add("WaterLivestock",[id],"water","Give water"+who);
  if(kind==="hen"&&point.zone==="eggs")add("CollectHen",[id],"eggs","Collect eggs");
  if(kind==="cow"&&point.zone==="rear")add("CollectCow",[id],"milk","Collect milk");
  if(kind==="cow"&&point.zone==="rear"||kind==="hen"&&point.zone==="litter"){add("CollectAnimalManure",[id],"clean","Collect manure");add("CleanLivestock",[id],"clean","Clean area");}
 }
 return choices;
}
// Fresh contract reads are required for every command. The final contract checks
// capacity, cooldowns, ownership, stock and all remaining economic constraints.
export function ranchStationReady(point,choice,data,stock,now){
 const {action,args}=choice?.command??{};
 if(!data||!Number.isSafeInteger(now)||now<0)return false;
 const has=(item,qty=1)=>Number(stock?.[item])>=qty;
 if(point.type==="apiary"){
  if(data.kind!=="apiary")return false;
  if(action==="FillApiaryWater")return point.zone==="water"&&data.water<12&&has("water");
  const slot=data.slots?.[point.slot],c=slot?.status;
  if(!c||slot.colony!==args?.[0]||slot.hive!==choice.hiveId||c.hive!==slot.hive)return false;
  switch(action){
   case "CollectHoney":return c.ready>0&&c.ready<=now&&!c.wax;
   case "CollectBeeswax":return c.wax;
   case "SmokeHive":return c.ready>0&&c.ready<=now&&c.smoke<c.ready&&has("wood");
   case "FeedBeeColony":return !c.ready&&!c.wax&&!c.sick&&c.health>=40&&c.cleanliness>=25&&has("flower")&&(data.water>0||now<c.watered&&c.thirst<=35);
   case "WaterBeeColony":return data.water>0&&(now>=c.watered||c.thirst>=35);
   case "SupplementBeeColony":return c.hunger>0&&has("sugarSyrup");
   case "CleanHive":return c.cleanliness<100;
   case "TreatColony":return (c.sick||c.health<100)&&has("animalMedicine");
   default:return false;
  }
 }
 if(data.kind!==point.kind)return false;
 if(action==="FillLivestockWater")return data.water<data.capacity&&has("water");
 const a=Number.isInteger(point.slot)?data.animals?.[point.slot]:data.animals?.find(a=>a.id===args?.[0]),c=a?.status;
 if(!a||a.id!==args?.[0]||a.price!==0||!c||c.legacy||c.kind!==point.kind)return false;
 switch(action){
  case "CollectHen":case "CollectCow":return !!ranchCollectionCommand(point,data,a.id,now);
  case "FeedLivestock":return !c.ready&&!c.manure&&!c.sick&&c.health>=40&&c.thirst<=35&&now<c.watered&&now>=c.fed&&Object.hasOwn(livestockFeeds[point.kind],args[1])&&has(args[1],livestockFeeds[point.kind][args[1]]);
  case "WaterLivestock":return data.water>0&&now>=c.watered;
  case "CollectAnimalManure":return c.manure>0&&c.manure<=now&&c.amount>0;
  case "CleanLivestock":return c.cleanliness<100&&!c.manure;
  case "TreatLivestock":return (c.sick||c.health<100)&&has("animalMedicine");
  default:return false;
 }
}
