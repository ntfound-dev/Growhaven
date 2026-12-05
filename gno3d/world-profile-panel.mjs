import {WORLD_FULL_REALM} from "./chain/gno-rpc.mjs";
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
 let active="inventory";
 const labels={coins:"Coin",seeds:"Wheat seeds",wheat:"Wheat",cornSeeds:"Corn seeds",corn:"Corn",eggs:"Eggs",milk:"Milk",fertilizer:"Fertilizer",locked:"Escrow Coin"};
 const art={coins:'<circle cx="12" cy="12" r="8"/><path d="M12 7v10"/>',seeds:'<path d="M12 20V10m0 5C4 15 3 7 3 7c5 0 9 4 9 8m0-5c0-5 4-8 9-8 0 5-3 8-9 8"/>',wheat:'<path d="M12 22V3m0 6 4-4m-4 8 5-4m-5 8 5-4M12 9 8 5m4 8-5-4m5 8-5-4"/>',cornSeeds:'<path d="M12 20V8m0 7C4 15 4 7 4 7c5 0 8 4 8 8m0-5c0-5 4-8 8-8 0 5-3 8-8 8"/>',corn:'<ellipse cx="12" cy="11" rx="4" ry="8"/><path d="M8 10 5 15l7 7 7-7-3-5M10 6h4m-4 4h4m-4 4h4"/>',eggs:'<path d="M12 3c4 0 8 8 8 12a8 8 0 1 1-16 0c0-4 4-12 8-12Z"/>',milk:'<path d="M9 3h6v5l3 4v9H6v-9l3-4ZM9 3v3h6M6 14h12"/>',fertilizer:'<path d="m8 4 8 0-2 4 5 6v7H5v-7l5-6ZM12 18v-5m-3 1 3 3 3-3"/>',locked:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>'
 };
 function selectPage(name){active=name;for(const b of dialog.querySelectorAll("[data-journal-tab]"))b.setAttribute("aria-pressed",String(b.dataset.journalTab===active));for(const p of dialog.querySelectorAll("[data-journal-page]"))p.hidden=p.dataset.journalPage!==active;}
 for(const b of dialog.querySelectorAll("[data-journal-tab]"))b.onclick=()=>selectPage(b.dataset.journalTab);
 function renderItems(inv){
  const root=el("world-profile-inventory"),signature=JSON.stringify(inv?Object.keys(labels).map(k=>inv[k]):null);
  if(root.dataset.signature===signature)return;root.dataset.signature=signature;root.replaceChildren();
  if(!inv?.claimed){root.textContent="Inventory unavailable";return;}
  for(const [key,label] of Object.entries(labels)){const tile=doc.createElement("div");tile.className="journal-item";
   const icon=doc.createElement("span");icon.className="journal-item-icon";icon.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+art[key]+'</svg>';
   const title=doc.createElement("span");title.textContent=label;const value=doc.createElement("strong");value.textContent=String(inv[key]??"—");tile.append(icon,title,value);root.append(tile);
  }
 }
 function renderNeeds(n){
  const root=el("world-profile-needs"),signature=JSON.stringify(n);if(root.dataset.signature===signature)return;root.dataset.signature=signature;root.replaceChildren();
  if(!n){root.textContent="Needs unavailable";return;}
  for(const [key,label] of [["energy","Energy"],["satiety","Food"],["hydration","Water"],...(n.happiness===undefined?[]:[["happiness","Happiness"]])]){const row=doc.createElement("div");row.className="journal-meter";const title=doc.createElement("span"),value=doc.createElement("strong"),meter=doc.createElement("meter");title.textContent=label;value.textContent=n[key]+"/100";meter.min=0;meter.max=100;meter.value=n[key];meter.setAttribute("aria-label",label);row.dataset.need=key;row.append(title,value,meter);root.append(row);}
 }
 function render(){
  const s=controller.state(),p=s.profile,inv=p?.inventory,lock=s.busy||!!s.pending||!inv?.claimed;
  el("world-open-panel").disabled=s.busy||!!s.pending||!inv?.claimed;
  if((s.pending||s.busy)&&dialog.open)dialog.close();
  if(!dialog.open)return;
  el("world-profile-role").textContent=inv?.role||"Choose a profession";
  renderItems(inv);el("journal-profession").hidden=!!inv?.role;
  const full=s.scope?.realm===WORLD_FULL_REALM;
  for(const b of dialog.querySelectorAll("[data-full-only]"))b.hidden=!full;
  renderNeeds(p?.needs?{...p.needs,...(full&&p.happiness?{happiness:p.happiness.happiness}:{})}:null);
  for(const b of dialog.querySelectorAll("[data-full-command]"))b.disabled=lock||!full;
  const i=Number(slot.value),prod=p?.production?.[i],now=Math.floor(Date.now()/1000);
  el("world-slot-state").textContent=prod?"Corn: "+(prod.ready?(prod.ready<=now?"ready":"growing"):"empty")+" · Animals: "+(prod.animalReady?(prod.animalReady<=now?"ready":"feeding"):"idle"):"Not available";
  for(const b of dialog.querySelectorAll("[data-world-role]"))b.disabled=lock||!!inv?.role||(b.hasAttribute("data-full-only")&&!full);
  const actions=productionActions(p,i,now);
  for(const b of dialog.querySelectorAll("[data-world-production]"))b.disabled=lock||!actions.includes(b.dataset.worldProduction);
  for(const b of dialog.querySelectorAll("[data-world-recover]"))b.disabled=lock||(b.dataset.worldRecover==="egg"&&!inv.eggs)||(b.dataset.worldRecover==="milk"&&!inv.milk);
 }
 function submit(action,args){if(controller.state().busy||controller.state().pending)return;dialog.close();void controller.actCommand({action,args});}
 for(const b of dialog.querySelectorAll("[data-world-role]"))b.onclick=()=>submit("SelectProfession",[b.dataset.worldRole]);
 for(const b of dialog.querySelectorAll("[data-world-production]"))b.onclick=()=>submit(b.dataset.worldProduction,[Number(slot.value)]);
 for(const b of dialog.querySelectorAll("[data-world-recover]"))b.onclick=()=>submit("Recover",[b.dataset.worldRecover]);
 for(const b of dialog.querySelectorAll("[data-full-command]"))b.onclick=()=>{if(controller.state().scope?.realm===WORLD_FULL_REALM)submit(b.dataset.fullCommand,b.dataset.arg?[b.dataset.arg]:[]);};
 slot.onchange=render;el("world-close-panel").onclick=()=>dialog.close();
 el("world-open-panel").onclick=()=>{onOpen();selectPage("inventory");dialog.showModal();render();};
 return {render};
}
