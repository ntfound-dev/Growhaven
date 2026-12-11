import {isModernSceneRealm} from "../../chain/scene-realm.mjs";
const v013=p=>isModernSceneRealm(p?.realm);
// V0.1.2 compatibility: a single starter NFT enables slot 0 in gameplay.
// Existing paid titles keep their native slots (6+). Old crops can be recovered,
// but retired starter slots cannot be replanted through this client.
// The immutable realm itself still grants six base slots.
export function singleStarterPlot(profile){
 return profile?.starter?.state==="CLAIMED"&&profile.starter.role==="Farmer"&&Number.isSafeInteger(profile.propertyId)&&profile.propertyId>0;
}
export function farmlandPlantable(profile,index){
 const land=profile?.business?.land;
 return Number.isInteger(index)&&index>=0&&index<(land?.length??0)&&(v013(profile)||!singleStarterPlot(profile)||index===0||index>=6);
}
export function farmlandVisible(profile,index,bed){
 if(farmlandPlantable(profile,index))return true;
 return !v013(profile)&&singleStarterPlot(profile)&&index>0&&index<6&&!!(profile.business?.land?.[index]?.ready||bed?.job?.ready);
}
export function farmlandPlotCount(profile){
 const count=profile?.business?.land?.length??0;
 return !v013(profile)&&singleStarterPlot(profile)?Math.max(0,count-5):count;
}
export function assertFarmlandPlantCommand(profile,command){
 if(!singleStarterPlot(profile))return;
 const {action,args}=command??{};
 if(["Plant","PlantLandCrop"].includes(action)&&!farmlandPlantable(profile,Number(args?.[0])))throw Error("This plot requires a farmland NFT");
 if(["PlantBatch","PlantLandCropBatch"].includes(action)){
  const mask=Number(args?.[action==="PlantBatch"?0:1]);
  if(!Number.isSafeInteger(mask)||mask<=0||mask>=1<<24)throw Error("Invalid farmland batch");
  for(let i=0;i<24;i++)if((mask&(1<<i))&&!farmlandPlantable(profile,i))throw Error("This plot requires a farmland NFT");
 }
}
// Paid property rights extend capacity, not ownership of specific map coordinates.
export const LAND_MARKET_URL="./village.html?realm=full&station=assets&view=land";
export function landOffer(profile){
 const b=profile?.business,inv=profile?.inventory;
 if(!inv?.claimed||!Array.isArray(b?.land))return null;
 const owned=b.land.length,max=b.rules?.maxLand,cost=b.rules?.landCost,coins=inv.coins;
 if(![owned,max,cost,coins].every(Number.isSafeInteger)||owned<0||max<owned||cost<=0||coins<0)return null;
 return {owned,max,cost,coins,missing:Math.max(0,cost-coins),enabled:owned<max&&coins>=cost};
}


// A purchased right is already part of LandState. Map its canonical index,
// never mint a second right or infer ownership from a decorative field mesh.
export function landFieldAccess(profile,index){
 const offer=landOffer(profile);
 if(!offer||!Number.isInteger(index)||index<0||index>=offer.max)return null;
 return {...offer,index,field:index+1,isOwned:farmlandPlantable(profile,index),paidCount:Math.max(0,offer.owned-(v013(profile)?1:6)),latestExpansion:offer.owned>(v013(profile)?1:6)?offer.owned-1:null};
}
export function nearestLandSlot(slots,profile,x,z,radius=3.05){
 const offer=landOffer(profile);if(!offer)return null;
 let best=null,distance=radius;
 for(let i=0;i<Math.min(offer.max,slots.length);i++){
  if(!v013(profile)&&singleStarterPlot(profile)&&i>0&&i<6&&!farmlandVisible(profile,i))continue;
  const p=slots[i],d=Math.hypot(x-p.x,z-p.z);
  if(d<distance){distance=d;best={i,x:p.x,z:p.z,owned:farmlandVisible(profile,i)};}
 }
 return best;
}
