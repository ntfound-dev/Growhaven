import {craftsmanRecipes,recipeInputs,collectProduction} from "../../chain/production-v012-catalog.mjs";
import {workshopStationId} from "./workshop-scene.mjs";
import {isModernSceneRealm} from "../../chain/scene-realm.mjs";
import {pickupBatch} from "./workshop-batch.mjs";
const human=item=>item.replace(/([a-z])([A-Z])/g,"$1 $2").replace(/^./,c=>c.toUpperCase());

export function renderWorkshopCatalogue({heading,tile,inv,isNFT}){
heading("Equipment catalogue");for(const [item,r] of Object.entries(craftsmanRecipes))tile(item,r.seconds+"s at "+human(r.station),null,recipeInputs(r,inv),isNFT(item)?"NFT":"");return;
}

export function renderWorkshopPickup({jobs,tile,now,button,atStation,isAtRoom,room,submit,role,d,locked,isNFT,b,line,showChoice,appendBatch=()=>{},heading=()=>{},canUse=()=>workshopStationId(atStation())==="pickup"&&isAtRoom(room)}){

  const ready=jobs.map((job,i)=>({job,i})).filter(({job})=>job.ready>0&&job.ready<=now&&Object.hasOwn(craftsmanRecipes,job.item));
  const working=jobs.map((job,i)=>({job,i})).filter(({job})=>job.ready>now&&Object.hasOwn(craftsmanRecipes,job.item));
  heading("Ready to collect");
  for(const {job:j,i} of ready){
   const disabled=locked||(!isNFT(j.item)&&b.used>=b.capacity);
   tile(j.item,"Slot "+(i+1)+" · Ready",button("Collect",()=>{if(!disabled&&canUse())submit(collectProduction(role,j.item,i,d.realm));},disabled),[],isNFT(j.item)?"NFT":"","pickup:"+i);
  }
  if(!ready.length)line("No products ready yet.");
  showChoice();
  if(isModernSceneRealm(d.realm)&&b.primary==="Craftsman"){
   const eligible=item=>Object.hasOwn(craftsmanRecipes,item)&&!isNFT(item);
   const batch=pickupBatch(jobs,now,b.capacity-b.used,eligible);
   if(batch)appendBatch(button("Collect "+batch.count+" products",()=>{
    const fresh=pickupBatch(jobs,Math.floor(Date.now()/1000),b.capacity-b.used,eligible);
    if(!locked&&fresh?.mask===batch.mask&&canUse())submit({action:"FinishCraftBatch",args:[batch.mask]});
   },locked));
  }
  if(working.length){heading("In production");for(const {job:j,i} of working)tile(j.item,"Slot "+(i+1)+" · "+Math.max(1,j.ready-now)+"s remaining",null,[],isNFT(j.item)?"NFT":"");}
  if(!ready.length&&!working.length)line("Start crafting at a workbench.");
  return;
}
