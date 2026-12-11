import {isStarterSceneRealm} from "../../chain/scene-realm.mjs";
import {commercialCare,commercialCrops,worldAction,wheatQuickBatch} from "../../chain/world-farm.mjs";
import {CROPS} from "./crops.mjs";
import {WORLD_V012_REALM} from "../../chain/gno-rpc.mjs";
import {farmlandPlantable} from "./land-market.mjs";

// A render-only projection. Wheat IDs and commercial job IDs are distinct on-chain.
// Occupied wheat retains its native plot. Commercial jobs fill free physical plots;
// if an older account has more active jobs than land, the journal retains access.
export function projectUnifiedFields(business,preferred={}) {
 const land=business?.land??[],jobs=business?.cropJobs??[];
 const beds=land.map((job,index)=>({kind:job.ready?(job.item&&job.item!=="wheat"?"commercial":"wheat"):"empty",index,job,...(business?.landCrops?{source:"land"}:{})}));
 const active=jobs.map((job,index)=>({job,index})).filter(x=>x.job.ready);
 const placed=new Set(),placement={},overflow=[];
 function place(entry,at) {
  if(!Number.isInteger(at)||beds[at]?.kind!=="empty")return false;
  beds[at]={kind:"commercial",index:entry.index,job:entry.job};
  placement[entry.index]=at;placed.add(entry.index);return true;
 }
 for(const entry of active)place(entry,preferred[entry.index]);
 for(const entry of active) {
  if(placed.has(entry.index))continue;
  if(!place(entry,entry.index)&&!place(entry,beds.findIndex(b=>b.kind==="empty")))overflow.push(entry.index);
 }
 return {beds,placement,overflow};
}

export const fieldCropIds=Object.freeze(["wheat",...commercialCrops]);
export const extraLandCrops=Object.freeze(["herbal","coffee","grass","flower","fiber"]);
export const v012FieldCropIds=Object.freeze([...fieldCropIds,...extraLandCrops]);
export function fieldCropName(id) {
 return id==="bellPepper"?"Bell pepper":id==="vegetables"?"Vegetables":CROPS[id]?.name??(extraLandCrops.includes(id)?id[0].toUpperCase()+id.slice(1):id);
}
export function fieldVisualCrop(id) {
 return id==="bellPepper"?"pepper":id==="vegetables"?"lettuce":id;
}
export function fieldSeedCount(session,id) {
 const p=session?.profile,stock=p?.business?.stock;
 return id==="wheat"?session?.snapshot?.seeds??0:id==="corn"?p?.inventory?.cornSeeds??0:
  id==="vegetables"?stock?.vegetableSeeds??0:stock?.[id+"Seed"]??0;
}
export function fieldCommands(session,bed,physicalIndex,now,selected="wheat") {
 if(!bed||session?.busy||session?.pending||!session?.snapshot?.claimed)return [];
 const v012=isStarterSceneRealm(session.scope?.realm),p=session.profile;
 if(v012&&p?.business?.primary==="Farmer"){
  if(!p.business.landCrops||p.starter?.state!=="CLAIMED"||!p.propertyId)return [];
  if(bed.source==="land"){
   if(bed.kind==="empty")return farmlandPlantable(p,bed.index)&&v012FieldCropIds.includes(selected)&&fieldSeedCount(session,selected)>0?[{action:"PlantLandCrop",args:[bed.index,selected],label:"Plant"}]:[];
   if(bed.job.ready*1000<=now)return [{action:"Harvest",args:[bed.index],label:"Harvest"}];
   const actions=[];
   if(!bed.job.watered&&p.business.irrigation.water>0)actions.push({action:"Water",args:[bed.index],label:"Water"});
   if(!bed.job.fertilized&&p.inventory.fertilizer>0)actions.push({action:"FertilizeWheat",args:[bed.index],label:"Fertilize"});
   return actions;
  }
 }
 if(bed.kind==="commercial")return commercialCare(session,bed.index,now);
 if(bed.kind==="empty"&&selected!=="wheat"){
  const jobs=session.profile?.business?.cropJobs??[];
  const index=jobs[physicalIndex]&&!jobs[physicalIndex].ready?physicalIndex:jobs.findIndex(j=>!j.ready);
  return index<0?[]:commercialCare(session,index,now,selected);
 }
 const action=worldAction(session,{type:"plot",i:bed.index},now);
 if(!action)return [];
 const name={plant:"Plant",water:"Water",harvest:"Harvest"}[action];
 return name?[{action:name,args:[bed.index],label:name}]:[];
}
export function unifiedWheatBatch(session,view,index,now,selected) {
 const bed=view.beds[index];
 if(!bed||bed.kind==="commercial"||(bed.kind==="empty"&&selected!=="wheat")||(isStarterSceneRealm(session.scope?.realm)&&session.profile?.business?.primary==="Farmer"&&(!session.profile.business.landCrops||session.profile.starter?.state!=="CLAIMED"||!session.profile.propertyId)))return null;
 const batch=wheatQuickBatch(session,bed.index,now);
 return batch&&batch.ids.every(id=>view.beds[id]?.kind!=="commercial")?batch:null;
}

// V0.1.2 uses the same canonical land records for every crop. Legacy worlds
// retain their original wheat-only batch policy. One user click, one command.
export function unifiedFieldBatch(session,view,index,now,selected="wheat"){
 const p=session?.profile,b=p?.business;
 if(!isStarterSceneRealm(session?.scope?.realm)||b?.primary!=="Farmer")return unifiedWheatBatch(session,view,index,now,selected);
 if(!b.landCrops||p.starter?.state!=="CLAIMED"||!p.propertyId||!Number.isInteger(index)||index<0||index>=24)return null;
 const first=view.beds[index];if(first?.source!=="land"||first.index!==index)return null;
 const options=fieldCommands(session,first,index,now,selected);
 const specs={
  Plant:{action:"PlantLandCropBatch",gesture:"plant",limit:fieldSeedCount(session,selected)},
  Water:{action:"WaterBatch",gesture:"water",limit:b.irrigation?.water},
  Fertilize:{action:"FertilizeWheatBatch",gesture:"fertilize",limit:p.inventory?.fertilizer},
  Harvest:{action:"HarvestBatch",gesture:"harvest",limit:3}
 };
 const order=[index,...view.beds.map((_,i)=>i).filter(i=>i!==index).sort((a,c)=>Math.abs(a-index)-Math.abs(c-index)||a-c)];
 // Conservative upper bound from the deployed crop specs (grass 4 + fertilizer 1).
 // Actual yields and storage checks remain the contract's authority.
 const maxYield=bed=>{const item=bed.job?.item||"wheat";const base=item==="grass"?4:["corn","tomato","carrot","herbal","coffee","flower","fiber"].includes(item)?3:2;return base+(bed.job?.fertilized?1:0);};
 for(const {label} of options){
  const spec=specs[label];if(!spec||!Number.isFinite(spec.limit)||spec.limit<2)continue;
  let free=b.capacity-b.used;const ids=[];
  for(const i of order){
   if(ids.length>=Math.min(3,spec.limit))break;
   const bed=view.beds[i];if(i>=24||bed?.source!=="land"||bed.index!==i)continue;
   if(!fieldCommands(session,bed,i,now,selected).some(cmd=>cmd.label===label))continue;
   if(label==="Harvest"){const amount=maxYield(bed);if(!Number.isFinite(free)||free<amount){if(i===index)break;continue;}free-=amount;}
   ids.push(i);
  }
  if(ids.length<2)continue;
  ids.sort((a,c)=>a-c);const mask=ids.reduce((m,i)=>m|(1<<i),0);
  return {action:spec.action,args:label==="Plant"?[selected,mask]:[mask],ids,label:label+" "+ids.length+" plots",gesture:spec.gesture};
 }
 return null;
}

// Informational care status; it does not grant actions that the deployed realm forbids.
export function fieldCareHint(session,bed,now){
 if(!bed||bed.kind==="empty"||!bed.job?.ready||bed.job.ready*1000<=now)return "";
 const missing=[];
 if(!bed.job.watered&&session.profile?.business?.irrigation?.water===0)missing.push("Refill water");
 if(bed.kind==="commercial"&&!bed.job.fertilized&&session.profile?.inventory?.fertilizer===0)missing.push("Need fertilizer");
 if(missing.length)return missing.join(" · ");
 return Math.max(1,Math.ceil((bed.job.ready*1000-now)/1000))+"s"+(bed.job.watered?" · Watered":"")+(bed.job.fertilized?" · Fertilized":"");
}

export function fieldRefillAvailable(session,bed,now){
 const water=session?.profile?.business?.irrigation;
 return !!(session?.snapshot?.claimed&&!session.busy&&!session.pending&&bed&&bed.kind!=="empty"&&bed.job?.ready*1000>now&&!bed.job.watered&&water?.water===0&&water.capacity>0);
}
