import {livestockFeeds} from "../../chain/ranch-production-v013.mjs";
import {ranchCollectionCommand} from "./ranch-collection.mjs";
import {livestockManureReady,livestockManureHint} from "./ranch-manure.mjs";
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
// Keep one eligibility decision for both the world HUD and transaction preflight.
export function ranchStationBlock(point,choice,data,stock,now){
 const {action,args}=choice?.command??{};
 if(!point||!action||!Array.isArray(args)||!data||!Number.isSafeInteger(now)||now<0)return "Checking care";
 const has=(item,qty=1)=>Number(stock?.[item])>=qty;
 const lacks=(item,qty=1)=>!has(item,qty)?"Need "+qty+" "+human(item):null;
 const expected=ranchStationChoices(point,data.animals?.map(a=>a.id)??[],choice.hiveId,data.slots?.[point.slot]?.colony).some(c=>c.key===JSON.stringify([action,args])&&c.visual===choice.visual);
 if(!expected)return "Use the correct work station";
 if(point.type==="apiary"){
  if(data.kind!=="apiary")return "Checking hive";
  if(action==="FillApiaryWater")return data.water>=12?"Water station full":lacks("water");
  const slot=data.slots?.[point.slot],c=slot?.status;
  if(!c||slot.colony!==args[0]||slot.hive!==choice.hiveId||c.hive!==slot.hive)return "Colony changed";
  switch(action){
   case "CollectHoney":return c.ready>0&&c.ready<=now&&!c.wax?null:"Honey not ready";
   case "CollectBeeswax":return c.wax?null:"Beeswax not ready";
   case "SmokeHive":return !c.ready||c.ready>now?"Honey not ready":c.smoke>=c.ready?"Already smoked":lacks("wood");
   case "FeedBeeColony":return c.sick||c.health<40?"Treat colony first":c.cleanliness<25?"Clean hive first":c.ready||c.wax?"Collect produce first":data.water<=0&&(now>=c.watered||c.thirst>35)?"Refill apiary water":lacks("flower");
   case "WaterBeeColony":return data.water<=0?"Refill apiary water":now<c.watered&&c.thirst<35?"Recently watered":null;
   case "SupplementBeeColony":return c.hunger<=0?"Colony already fed":lacks("sugarSyrup");
   case "CleanHive":return c.cleanliness>=100?"Hive already clean":null;
   case "TreatColony":return !c.sick&&c.health>=100?"Colony healthy":lacks("animalMedicine");
   default:return "Activity unavailable";
  }
 }
 if(data.kind!==point.kind)return "Checking livestock";
 if(action==="FillLivestockWater")return data.water>=data.capacity?"Trough full":lacks("water");
 const a=Number.isInteger(point.slot)?data.animals?.[point.slot]:data.animals?.find(a=>a.id===args[0]),c=a?.status;
 if(!a||a.id!==args[0])return "Animal changed";
 if(a.price==null)return "Listing status unavailable. Refresh to check.";
 if(a.price!==0)return "Animal listed for sale";
 if(!c||c.legacy||c.kind!==point.kind)return "Enable care in Animal care";
 switch(action){
  case "CollectHen":case "CollectCow":return ranchCollectionCommand(point,data,a.id,now)?null:a.growth&&(a.growth.sex!=="female"||a.growth.stage!=="adult")?"Adult female required":!c.ready?"No production yet":"Produce not ready";
  case "FeedLivestock":return c.sick||c.health<40?"Treat animal first":c.manure?"Collect manure first":c.ready?"Collect produce first":c.thirst>35||now>=c.watered?"Give water first":now<c.fed?"Recently fed":lacks(args[1],livestockFeeds[point.kind][args[1]]);
  case "WaterLivestock":return data.water<=0?"Refill trough first":now<c.watered?"Recently watered":null;
  case "CollectAnimalManure":return livestockManureReady(a,now)?null:livestockManureHint(c,now);
  case "CleanLivestock":return c.manure?"Collect manure first":c.cleanliness>=100?"Already clean":null;
  case "TreatLivestock":return !c.sick&&c.health>=100?"Animal healthy":lacks("animalMedicine");
  default:return "Activity unavailable";
 }
}
export function ranchStationReady(point,choice,data,stock,now){
 return ranchStationBlock(point,choice,data,stock,now)===null;
}

// Never use feed stock from another wallet or realm, including during disconnect.
export function ranchScopedStock(profile,scope,cache){
 const matches=!!scope?.account&&!!scope?.realm&&cache?.scope?.account===scope.account&&cache?.scope?.realm===scope.realm;
 return {...profile?.inventory,...profile?.business?.stock,...(matches?cache.stock:{})};
}
