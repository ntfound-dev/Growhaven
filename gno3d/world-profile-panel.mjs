// Pure eligibility hints; the existing World contract remains authoritative.
export function productionActions(profile,slot,now){
 if(!profile?.inventory.claimed||!Number.isInteger(slot)||slot<0||slot>2)return [];
 const inv=profile.inventory,p=profile.production?.[slot];if(!p)return [];
 const out=[],crop=slot<(inv.role==="Farmer"?3:1),animal=slot<(inv.role==="Rancher"?3:1);
 if(crop&&!p.ready&&inv.cornSeeds>0)out.push("PlantCorn");
 if(crop&&p.ready>now&&!p.fertilized&&inv.fertilizer>0)out.push("FertilizeCorn");
 if(crop&&p.ready>0&&p.ready<=now)out.push("HarvestCorn");
 if(animal&&!p.animalReady&&inv.corn>0)out.push("Feed");
 if(animal&&p.animalReady>0&&p.animalReady<=now)out.push("Collect");
 return out;
}
export function mountWorldPanel({doc=document,controller,onOpen=()=>{}}){
 const el=id=>doc.getElementById(id),dialog=el("world-panel"),slot=el("world-slot");
 function render(){
  const s=controller.state(),p=s.profile,inv=p?.inventory,lock=s.busy||!!s.pending||!inv?.claimed;
  el("world-open-panel").disabled=s.busy||!!s.pending||!inv?.claimed;
  if((s.pending||s.busy)&&dialog.open)dialog.close();
  if(!dialog.open)return;
  el("world-profile-role").textContent=inv?.role||"Choose a profession";
  el("world-profile-inventory").textContent=inv?.claimed?["cornSeeds","corn","eggs","milk","fertilizer"].map(k=>k+": "+inv[k]).join(" · "):"Not available";
  const n=p?.needs;el("world-profile-needs").textContent=n?"Energy "+n.energy+" · Satiety "+n.satiety+" · Hydration "+n.hydration:"Not available";
  const i=Number(slot.value),prod=p?.production?.[i],now=Math.floor(Date.now()/1000);
  el("world-slot-state").textContent=prod?"Corn: "+(prod.ready?(prod.ready<=now?"ready":"growing"):"empty")+" · Animals: "+(prod.animalReady?(prod.animalReady<=now?"ready":"feeding"):"idle"):"Not available";
  for(const b of dialog.querySelectorAll("[data-world-role]"))b.disabled=lock||!!inv?.role;
  const actions=productionActions(p,i,now);
  for(const b of dialog.querySelectorAll("[data-world-production]"))b.disabled=lock||!actions.includes(b.dataset.worldProduction);
  for(const b of dialog.querySelectorAll("[data-world-recover]"))b.disabled=lock||(b.dataset.worldRecover==="egg"&&!inv.eggs)||(b.dataset.worldRecover==="milk"&&!inv.milk);
 }
 function submit(action,args){if(controller.state().busy||controller.state().pending)return;dialog.close();void controller.actCommand({action,args});}
 for(const b of dialog.querySelectorAll("[data-world-role]"))b.onclick=()=>submit("SelectProfession",[b.dataset.worldRole]);
 for(const b of dialog.querySelectorAll("[data-world-production]"))b.onclick=()=>submit(b.dataset.worldProduction,[Number(slot.value)]);
 for(const b of dialog.querySelectorAll("[data-world-recover]"))b.onclick=()=>submit("Recover",[b.dataset.worldRecover]);
 slot.onchange=render;el("world-close-panel").onclick=()=>dialog.close();
 el("world-open-panel").onclick=()=>{onOpen();dialog.showModal();render();};
 return {render};
}
