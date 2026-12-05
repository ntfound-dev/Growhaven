import {fullRoles} from "./chain/economy-contract.mjs";
import {recipes} from "./chain/world-business.mjs";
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
 const businessRoot=el("world-business-content");
 let businessSignature="";
 const labels={coins:"Coin",seeds:"Wheat seeds",wheat:"Wheat",cornSeeds:"Corn seeds",corn:"Corn",eggs:"Eggs",milk:"Milk",fertilizer:"Fertilizer",locked:"Escrow Coin"};
 const art={coins:'<circle cx="12" cy="12" r="8"/><path d="M12 7v10"/>',seeds:'<path d="M12 20V10m0 5C4 15 3 7 3 7c5 0 9 4 9 8m0-5c0-5 4-8 9-8 0 5-3 8-9 8"/>',wheat:'<path d="M12 22V3m0 6 4-4m-4 8 5-4m-5 8 5-4M12 9 8 5m4 8-5-4m5 8-5-4"/>',cornSeeds:'<path d="M12 20V8m0 7C4 15 4 7 4 7c5 0 8 4 8 8m0-5c0-5 4-8 8-8 0 5-3 8-8 8"/>',corn:'<ellipse cx="12" cy="11" rx="4" ry="8"/><path d="M8 10 5 15l7 7 7-7-3-5M10 6h4m-4 4h4m-4 4h4"/>',eggs:'<path d="M12 3c4 0 8 8 8 12a8 8 0 1 1-16 0c0-4 4-12 8-12Z"/>',milk:'<path d="M9 3h6v5l3 4v9H6v-9l3-4ZM9 3v3h6M6 14h12"/>',fertilizer:'<path d="m8 4 8 0-2 4 5 6v7H5v-7l5-6ZM12 18v-5m-3 1 3 3 3-3"/>',locked:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>'
 };
 function selectPage(name){active=name;for(const b of dialog.querySelectorAll("[data-journal-tab]"))b.setAttribute("aria-pressed",String(b.dataset.journalTab===active));for(const p of dialog.querySelectorAll("[data-journal-page]"))p.hidden=p.dataset.journalPage!==active;}
 for(const b of dialog.querySelectorAll("[data-journal-tab]"))b.onclick=()=>{selectPage(b.dataset.journalTab);render();};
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
 function renderBusiness(p,lock){
  if(!businessRoot)return;
  const b=p?.business,now=Math.floor(Date.now()/1000);
  const signature=JSON.stringify([b,p?.inventory,lock,b?.facilities&&Object.values(b.facilities).map(rows=>rows.map(j=>j.ready>0&&j.ready<=now)),b?.land.map(j=>j.ready>0&&j.ready<=now),b?.terms.next<=now]);
  if(signature===businessSignature)return;businessSignature=signature;businessRoot.replaceChildren();
  if(!b){businessRoot.textContent="Live business state unavailable. Refresh your farm.";return;}
  const inv=p.inventory,rule=b.rules,coins=inv.coins,free=b.used<b.capacity;
  const section=(title,detail)=>{const node=doc.createElement("div");node.className="world-business-card";const h=doc.createElement("h4"),d=doc.createElement("p");h.textContent=title;d.textContent=detail;node.append(h,d);businessRoot.append(node);return node;};
  const action=(node,label,method,args=[],enabled=true)=>{const btn=doc.createElement("button");btn.type="button";btn.textContent=label;btn.disabled=lock||!enabled;btn.onclick=()=>submit(method,args);node.append(btn);};
  const stock=section("Warehouse",b.used+" / "+b.capacity+" units · "+coins+" Coin");
  const items=doc.createElement("p");items.textContent=Object.entries(b.stock).map(([k,v])=>k+": "+v).join(" · ");stock.append(items);
  action(stock,"Upgrade warehouse · "+rule.warehouseCost+" Coin","UpgradeWarehouse",[],b.capacity<rule.maxWarehouse&&coins>=rule.warehouseCost);
  const land=section("Land & irrigation",b.land.length+" / "+rule.maxLand+" plots · Water "+b.irrigation.water+" / "+b.irrigation.capacity);
  action(land,"Expand land · "+rule.landCost+" Coin","ExpandLand",[],b.land.length<rule.maxLand&&coins>=rule.landCost);
  action(land,"Refill watering can","RefillWater",[],b.irrigation.water<b.irrigation.capacity);
  for(let i=6;i<b.land.length;i++){const plot=b.land[i],row=section("Expansion plot "+(i+1),!plot.ready?"Empty":plot.ready<=now?"Ready to harvest":plot.watered?"Growing · watered":"Growing");
   if(!plot.ready)action(row,"Plant wheat","Plant",[i],inv.seeds>0);else if(plot.ready<=now)action(row,"Harvest wheat","Harvest",[i],free);else if(!plot.watered)action(row,"Water wheat","Water",[i],b.irrigation.water>0);
  }
  const roles=section("Profession & second business",(b.primary||"Not selected")+" · Secondary: "+(b.secondary||"None")+" · "+b.terms.fee+" Coin per secondary commercial batch");
  if(b.primary){for(const r of fullRoles.filter(r=>r!==b.primary&&r!==b.secondary)){action(roles,"Change to "+r,"ChangeProfession",[r]);action(roles,(b.secondary?"Replace secondary with ":"Open secondary ")+r+" · "+b.terms.cost+" Coin",b.secondary?"ChangeSecondBusiness":"OpenSecondBusiness",[r],coins>=b.terms.cost&&now>=b.terms.next&&(!b.secondary||b.terms.idle));}if(b.secondary)action(roles,"Close "+b.secondary,"CloseSecondBusiness",[],b.terms.idle&&now>=b.terms.next);}
  for(const r of fullRoles){const slots=b.facilities[r],licensed=b.primary===r||b.secondary===r,node=section(r+" facility",slots.length+" slots · "+(licensed?"Licensed":"Basic access"));
   if(b.primary===r)action(node,"Upgrade · "+rule.facilityCost+" Coin","UpgradeFacility",[r],slots.length<rule.maxFacility&&coins>=rule.facilityCost);
   if(r==="Craftsman")action(node,"Gather wood","GatherWood",[],b.capacity-b.used>=2);
   if(!recipes[r])continue;
   slots.forEach((job,i)=>{const j=r==="Chef"?b.mealJobs[i]:job;const row=doc.createElement("div");row.className="world-business-slot";const label=doc.createElement("strong");label.textContent="Slot "+(i+1)+" · "+(j.ready?((j.item||"Production")+" · "+(j.ready<=now?"Ready":"In progress")):"Idle");row.append(label);node.append(row);
    if(j.ready){action(row,"Collect "+(j.item||"output"),r==="Chef"?"FinishMeal":"FinishCraft",[i],j.ready<=now&&free);return;}
    const select=doc.createElement("select");select.setAttribute("aria-label",r+" recipe for slot "+(i+1));for(const item of recipes[r].filter(x=>licensed||!["soup","furniture"].includes(x))){const o=doc.createElement("option");o.value=item;o.textContent=item;select.append(o);}row.append(select);
    const btn=doc.createElement("button");btn.type="button";btn.textContent="Start production";btn.disabled=lock||(b.secondary===r&&i>0&&coins<b.terms.fee);btn.onclick=()=>submit(r==="Chef"?"StartRecipe":"StartCraft",[i,select.value]);row.append(btn);
   });
  }
  const food=section("Meals","Consume actual inventory to recover character needs.");for(const item of ["breakfast","bread","soup"])action(food,"Eat "+item,"EatFood",[item],b.stock[item]>0);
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
  if(full&&active==="business")renderBusiness(p,lock);
  renderNeeds(p?.needs?{...p.needs,...(full&&p.happiness?{happiness:p.happiness.happiness}:{})}:null);
  for(const b of dialog.querySelectorAll("[data-full-command]"))b.disabled=lock||!full||(b.dataset.fullCommand==="EatMeal"&&!p?.business?.stock.breakfast);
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
 for(const a of dialog.querySelectorAll("[data-full-market-link]"))a.onclick=e=>{const s=controller.state();if(s.busy||s.pending||s.scope?.realm!==WORLD_FULL_REALM)e.preventDefault();};
 slot.onchange=render;el("world-close-panel").onclick=()=>dialog.close();
 el("world-open-panel").onclick=()=>{onOpen();selectPage("inventory");dialog.showModal();render();};
 return {render};
}
