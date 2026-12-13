import {craftsmanRecipes,recipeInputs,collectProduction} from "../../chain/production-v012-catalog.mjs";
import {workshopStationId} from "./workshop-scene.mjs";
import {isModernSceneRealm} from "../../chain/scene-realm.mjs";
import {pickupBatch} from "./workshop-batch.mjs";
const human=item=>item.replace(/([a-z])([A-Z])/g,"$1 $2").replace(/^./,c=>c.toUpperCase());

export function renderWorkshopCatalogue({heading,tile,inv,isNFT}){
heading("Equipment catalogue");for(const [item,r] of Object.entries(craftsmanRecipes))tile(item,r.seconds+"s at "+human(r.station),null,recipeInputs(r,inv),isNFT(item)?"NFT":"");return;
}

export function renderWorkshopPickup({jobs,tile,now,button,atStation,isAtRoom,room,submit,role,d,locked,isNFT,b,choices,line,showChoice,appendBatch=()=>{}}){

  for(const [i,j] of jobs.entries())if(j.ready)tile(j.item,"Slot "+(i+1)+": "+(j.ready<=now?"Ready to collect":"In production"),button("Collect",()=>{if(workshopStationId(atStation())==="pickup"&&isAtRoom(room))submit(collectProduction(role,j.item,i,d.realm));},locked||j.ready>now||(!isNFT(j.item)&&b.used>=b.capacity)),[],isNFT(j.item)?"NFT":"","pickup:"+i);
  if(isModernSceneRealm(d.realm)&&b.primary==="Craftsman"){
   const eligible=item=>Object.hasOwn(craftsmanRecipes,item)&&!isNFT(item);
   const batch=pickupBatch(jobs,now,b.capacity-b.used,eligible);
   if(batch)appendBatch(button("Collect "+batch.count+" products",()=>{
    const fresh=pickupBatch(jobs,Math.floor(Date.now()/1000),b.capacity-b.used,eligible);
    if(!locked&&fresh?.mask===batch.mask&&workshopStationId(atStation())==="pickup"&&isAtRoom(room))submit({action:"FinishCraftBatch",args:[batch.mask]});
   },locked));
  }
  if(!choices.length)line("Nothing to collect yet. Start crafting at a workbench.");
  showChoice();return;
}
