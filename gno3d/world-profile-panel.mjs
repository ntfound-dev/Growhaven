import {renderWarehouse,warehouseView} from "./assets/warehouse-ui.mjs";
import {fullRoles,namedGoods} from "./chain/economy-contract.mjs";
import {recipes} from "./chain/world-business.mjs";
import {marketArt} from "./assets/market-art.mjs";
import {worldBag} from "./chain/world-farm.mjs";
import {WORLD_FULL_REALM} from "./chain/gno-rpc.mjs";
import {projectUnifiedFields,fieldCropName} from "./unified-fields.mjs";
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
const professionDetails=Object.freeze({
 Farmer:{detail:"Grow crops and supply the village.",icon:'<path d="M12 21V3m0 6-4-4m4 8 5-5m-5 8-5-5m5 8 5-5"/>'},
 Rancher:{detail:"Raise livestock, sell milk and eggs.",icon:'<path d="M6 8 3 5v5l3 2m12-4 3-3v5l-3 2M7 7h10l2 6-2 6H7l-2-6z"/><rect x="8" y="13" width="8" height="5" rx="2"/><path d="M9 10h.01M15 10h.01"/>'},
 Chef:{detail:"Turn farm produce into nourishing meals.",icon:'<path d="M6 15v5h12v-5M6 15a4 4 0 1 1 2-7 4 4 0 1 1 8 0 4 4 0 1 1 2 7M6 17h12"/>'},
 Craftsman:{detail:"Craft tools and useful goods.",icon:'<path d="m14 4 6 6-3 3-2-2-9 9-2-2 9-9-2-2zM4 20l-1 1"/>'}
});
const professionIcon=role=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(professionDetails[role]?.icon??'<path d="M4 20V9l8-6 8 6v11z"/>')+'</svg>';
export function journalFieldRows(view,business){
 const beds=(view?.beds??[]).map((bed,i)=>({label:"Plot "+(i+1),kind:bed.kind,crop:bed.kind==="wheat"?"wheat":bed.kind==="commercial"?bed.job.item:null,job:bed.job}));
 return {beds,overflow:(view?.overflow??[]).map(i=>({label:"Unplaced crop",kind:"commercial",crop:business.cropJobs[i].item,job:business.cropJobs[i]}))};
}
export function mountWorldPanel({doc=document,controller,onOpen=()=>{},onExpand=null,onVillageGuide=()=>{},canUseHome=()=>false,onHomeRest=()=>{},canUseWarehouse=()=>false,getFieldView=null}){
 const el=id=>doc.getElementById(id),dialog=el("world-panel"),slot=el("world-slot");
 let active="inventory",selectedRole="";
 const businessRoot=el("world-business-content");
 let businessSignature="",focusFacility="",businessArea="overview";
 for(const button of dialog.querySelectorAll("[data-world-role]")){const icon=button.querySelector(".profession-emblem");if(icon)icon.innerHTML=professionIcon(button.dataset.worldRole);}

 const itemLabel=k=>({seed:"Wheat seeds",cornSeed:"Corn seeds",vegetableSeed:"Vegetable seeds",vegetableSeeds:"Vegetable seeds",bellPepper:"Bell pepper",bellPepperSeed:"Bell pepper seeds",tool:"Tools",parts:"Parts",fence:"Fences",furniture:"Furniture"})[k]??(k.endsWith("Seed")?k.slice(0,-4).replace(/^./,c=>c.toUpperCase())+" seeds":k.replace(/^./,c=>c.toUpperCase()));
 function context(full){dialog.dataset.context=full?(focusFacility||"Journal"):"Legacy";el("journal-title").textContent=full?({Home:"Home care",Warehouse:"Warehouse",Chef:"Kitchen",Craftsman:"Workshop",Rancher:"Animal care",Bag:"Shared bag"})[focusFacility]??"Farm journal":"Farm journal";el("journal-kicker").textContent=full&&focusFacility==="Home"?"REST & WELLBEING":full&&focusFacility==="Warehouse"?"PERSONAL STORAGE":full&&focusFacility?"YOUR HOMESTEAD":"YOUR FARM";
  const nav=dialog.querySelector(".journal-tabs");nav.hidden=full&&!!focusFacility;
  for(const t of nav.querySelectorAll("[data-journal-tab]"))t.hidden=full?["production","needs"].includes(t.dataset.journalTab):t.hasAttribute("data-full-only");
  for(const t of nav.querySelectorAll("[data-business-area]")){
   t.hidden=!full;
   t.setAttribute("aria-pressed",String(active==="business"&&businessArea===t.dataset.businessArea));
  }
  const businessTab=nav.querySelector('[data-journal-tab="business"]');
  businessTab.textContent=full?"Quests":"Farm";
  el("journal-exchange").hidden=full;
  el("journal-business-title").hidden=full;
 }
 const labels={coins:"Coin",seeds:"Wheat seeds",wheat:"Wheat",cornSeeds:"Corn seeds",corn:"Corn",eggs:"Eggs",milk:"Milk",fertilizer:"Fertilizer",locked:"Reserved Coin"};
 const art={coins:'<circle cx="12" cy="12" r="8"/><path d="M12 7v10"/>',seeds:'<path d="M12 20V10m0 5C4 15 3 7 3 7c5 0 9 4 9 8m0-5c0-5 4-8 9-8 0 5-3 8-9 8"/>',wheat:'<path d="M12 22V3m0 6 4-4m-4 8 5-4m-5 8 5-4M12 9 8 5m4 8-5-4m5 8-5-4"/>',cornSeeds:'<path d="M12 20V8m0 7C4 15 4 7 4 7c5 0 8 4 8 8m0-5c0-5 4-8 8-8 0 5-3 8-8 8"/>',corn:'<ellipse cx="12" cy="11" rx="4" ry="8"/><path d="M8 10 5 15l7 7 7-7-3-5M10 6h4m-4 4h4m-4 4h4"/>',eggs:'<path d="M12 3c4 0 8 8 8 12a8 8 0 1 1-16 0c0-4 4-12 8-12Z"/>',milk:'<path d="M9 3h6v5l3 4v9H6v-9l3-4ZM9 3v3h6M6 14h12"/>',fertilizer:'<path d="m8 4 8 0-2 4 5 6v7H5v-7l5-6ZM12 18v-5m-3 1 3 3 3-3"/>',locked:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>'
 };
 function selectPage(name){active=name;dialog.scrollTop=0;for(const b of dialog.querySelectorAll("[data-journal-tab]"))b.setAttribute("aria-pressed",String(b.dataset.journalTab===active&&(active!=="business"||businessArea==="overview")));for(const p of dialog.querySelectorAll("[data-journal-page]"))p.hidden=p.dataset.journalPage!==active;}
 for(const b of dialog.querySelectorAll("[data-journal-tab]"))b.onclick=()=>{if(controller.state().scope?.realm===WORLD_FULL_REALM&&(b.dataset.journalTab==="needs"||b.dataset.journalTab==="production"))return;if(b.dataset.journalTab==="business")businessArea="overview";selectPage(b.dataset.journalTab);render();};
 for(const b of dialog.querySelectorAll("[data-business-area]:not([data-journal-tab])"))b.onclick=()=>{if(controller.state().scope?.realm!==WORLD_FULL_REALM)return;focusFacility="";businessArea=b.dataset.businessArea;selectPage("business");render();};
 function renderItems(inv,profile,full){
  const root=el("world-profile-inventory"),bag=full?worldBag(profile):null,signature=JSON.stringify([inv?Object.keys(labels).map(k=>inv[k]):null,bag]);
  if(root.dataset.signature===signature)return;root.dataset.signature=signature;
  const stock=el("journal-capacity");stock.hidden=!bag||bag.capacity===undefined;
  if(!stock.hidden){const caption=doc.createElement("span"),meter=doc.createElement("meter");caption.textContent=bag.used+" / "+bag.capacity+" items in shared storage";meter.min=0;meter.max=Math.max(1,bag.capacity);meter.value=bag.used;meter.setAttribute("aria-label","Shared storage capacity");stock.replaceChildren(caption,meter);}
  root.replaceChildren();
  if(!inv?.claimed){root.textContent="Inventory unavailable";return;}
  const extraLabels={vegetableSeed:"Vegetable seeds",vegetables:"Vegetables",wood:"Wood",breakfast:"Breakfast",bread:"Bread",soup:"Soup",tool:"Tools",parts:"Parts",fence:"Fences",furniture:"Furniture",...Object.fromEntries(namedGoods.flatMap(k=>{const name=k==="bellPepper"?"Bell pepper":k[0].toUpperCase()+k.slice(1);return [[k,name],[k+"Seed",name+" seeds"]];}))};
  const entries=[...Object.entries(labels).map(([key,label])=>[key,label,inv[key]]),...(bag?Object.entries(extraLabels).filter(([key])=>Number.isSafeInteger(bag.items[key])).map(([key,label])=>[key,label,bag.items[key]]):[])];
  root.classList.toggle("journal-categorized",full);
  const category=key=>key==="coins"||key==="locked"?"Coin":/seed/i.test(key)?"Seeds":["fertilizer","wood","tool","parts","fence","furniture"].includes(key)?"Materials & tools":["breakfast","bread","soup"].includes(key)?"Meals":"Harvest & produce";
  const groups=new Map();
  if(full)for(const name of ["Coin","Seeds","Harvest & produce","Materials & tools","Meals"]){const section=doc.createElement("section"),heading=doc.createElement("h4"),grid=doc.createElement("div");section.className="journal-bag-group";heading.textContent=name;grid.className="journal-bag-grid";section.append(heading,grid);groups.set(name,{section,grid});}
  for(const [key,label,n] of entries){if(full&&key!=="coins"&&!(n>0))continue;const tile=doc.createElement("div");tile.className="journal-item";tile.dataset.bagItem=key;
   const icon=doc.createElement("span");icon.className="journal-item-icon";const item=({seeds:"seed",cornSeeds:"cornSeed"})[key]??key;if(key!=="coins"&&key!=="locked"){const img=doc.createElement("img");img.src=marketArt(item);img.alt="";icon.append(img);}else icon.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+art[key]+'</svg>';
   const title=doc.createElement("span");title.textContent=label;const value=doc.createElement("strong");value.textContent=String(n??"—");tile.append(icon,title,value);(full?groups.get(category(key)).grid:root).append(tile);
  }
  if(full)for(const {section,grid} of groups.values())if(grid.children.length)root.append(section);
 }
 function renderNeeds(n){
  const root=el("world-profile-needs"),signature=JSON.stringify(n);if(root.dataset.signature===signature)return;root.dataset.signature=signature;root.replaceChildren();
  if(!n){root.textContent="Needs unavailable";return;}
  for(const [key,label] of [["energy","Energy"],["satiety","Food"],["hydration","Water"],...(n.happiness===undefined?[]:[["happiness","Happiness"]])]){const row=doc.createElement("div");row.className="journal-meter";const title=doc.createElement("span"),value=doc.createElement("strong"),meter=doc.createElement("meter");title.textContent=label;value.textContent=n[key]+"/100";meter.min=0;meter.max=100;meter.value=n[key];meter.setAttribute("aria-label",label);row.dataset.need=key;row.append(title,value,meter);root.append(row);}
 }
 function renderFieldJournal(b,view,now){
  const {beds,overflow}=journalFieldRows(view,b);
  const stats=doc.createElement("div");stats.className="field-journal-summary";
  const summary=doc.createElement("strong");summary.textContent=b.land.length+" / "+b.rules.maxLand+" plots";
  const water=doc.createElement("span");water.textContent="Watering can: "+b.irrigation.water+" / "+b.irrigation.capacity;stats.append(summary,water);
  const hint=doc.createElement("p");hint.className="field-journal-hint";hint.textContent="Walk to a plot to plant, water or harvest. Visit the water source to refill.";
  const list=doc.createElement("div");list.className="field-journal-list";
  const rowFor=entry=>{
   const row=doc.createElement("article"),art=doc.createElement("span"),copy=doc.createElement("div"),name=doc.createElement("strong"),state=doc.createElement("span");
   row.className="field-journal-row";art.className="field-journal-art";copy.className="field-journal-copy";
   if(entry.crop){const img=doc.createElement("img");img.alt="";img.src=marketArt(entry.crop);art.append(img);}else art.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="m3 12 9-6 9 6-9 6zM3 12v4l9 6 9-6v-4M8 9l9 6"/></svg>';
   name.textContent=entry.label+" · "+(entry.crop?fieldCropName(entry.crop):"Empty");copy.append(name);
   state.className="field-journal-state";
   if(entry.crop){state.dataset.ready=String(entry.job.ready);const care=doc.createElement("small");care.textContent=(entry.job.watered?"Watered":"Not watered")+(entry.kind==="commercial"?(entry.job.fertilized?" · Fertilized":" · Not fertilized"):"");copy.append(care);}else state.textContent="Available";
   row.append(art,copy,state);return row;
  };
  for(const entry of beds)list.append(rowFor(entry));
  businessRoot.append(stats,hint,list);
  if(overflow.length){const note=doc.createElement("p");note.className="field-journal-hint";note.textContent="Some crops are waiting for an empty physical plot. Harvest a crop to free space.";businessRoot.append(note);for(const entry of overflow)list.append(rowFor(entry));}
  updateFieldTimes(now);
 }
 function updateFieldTimes(now){
  for(const state of businessRoot.querySelectorAll("[data-ready]")){
   const left=Math.max(0,Number(state.dataset.ready)-now),label=left===0?"Ready to harvest":left<60?left+"s left":Math.floor(left/60)+"m "+left%60+"s left";
   if(state.textContent!==label)state.textContent=label;state.dataset.state=left===0?"ready":"growing";
  }
 }
 function renderProfessionSettings(b,lock){
  const card=doc.createElement("section");card.className="journal-profession-settings";
  const current=doc.createElement("div"),icon=doc.createElement("span"),copy=doc.createElement("div"),label=doc.createElement("small"),name=doc.createElement("h4"),desc=doc.createElement("p");
  current.className="journal-current-profession";icon.className="profession-emblem";icon.innerHTML=professionIcon(b.primary);label.textContent="Current profession";name.textContent=b.primary||"Not selected";desc.textContent=professionDetails[b.primary]?.detail??"Finish the starter tutorial to choose your profession.";copy.append(label,name,desc);current.append(icon,copy);card.append(current);
  if(b.primary){
   const change=doc.createElement("details"),summary=doc.createElement("summary"),list=doc.createElement("div"),confirmation=doc.createElement("div"),message=doc.createElement("p"),confirm=doc.createElement("button");
   change.className="journal-disclosure";summary.textContent="Change profession";list.className="journal-profession-choices";confirmation.className="journal-profession-confirmation";confirmation.hidden=true;confirm.type="button";confirm.textContent="Confirm change";confirmation.append(message,confirm);
   let selected="";
   const buttons=[];
   for(const role of fullRoles.filter(role=>role!==b.primary&&role!==b.secondary)){
    const button=doc.createElement("button"),emblem=doc.createElement("span"),description=doc.createElement("span"),title=doc.createElement("strong"),detail=doc.createElement("small");
    button.type="button";button.className="journal-profession-choice";button.disabled=lock;button.setAttribute("aria-pressed","false");emblem.className="profession-emblem";emblem.innerHTML=professionIcon(role);title.textContent=role;detail.textContent=professionDetails[role].detail;description.append(title,detail);button.append(emblem,description);
    button.onclick=()=>{selected=role;for(const item of buttons)item.setAttribute("aria-pressed",String(item===button));message.textContent="Switch to "+role+"? Your current profession will change. Network rules still apply.";confirmation.hidden=false;};buttons.push(button);list.append(button);
   }
   confirm.onclick=()=>{if(selected&&!lock)submit("ChangeProfession",[selected]);};
   change.append(summary,list,confirmation);card.append(change);
  }
  const privacy=doc.createElement("p");privacy.className="field-journal-hint";privacy.textContent="Farm visits are not available yet.";card.append(privacy);businessRoot.append(card);
 }
 function renderBusiness(p,lock){
  if(!businessRoot)return;
  const b=p?.business,now=Math.floor(Date.now()/1000);
  if(focusFacility==="Warehouse"){const key=JSON.stringify(["Warehouse",warehouseView(p),lock]);if(key!==businessSignature){businessSignature=key;renderWarehouse(businessRoot,p,{locked:lock,canAct:canUseWarehouse,submit:c=>submit(c.action,c.args),doc});}return;}
  businessRoot.classList.remove("warehouse-view");
  if(!focusFacility&&businessArea==="fields"&&b){
   const view=getFieldView?.()??projectUnifiedFields(b);
   const key=JSON.stringify(["fields",b.land,b.rules.maxLand,b.irrigation,view]);
   if(key!==businessSignature){businessSignature=key;businessRoot.replaceChildren();renderFieldJournal(b,view,now);}else updateFieldTimes(now);
   return;
  }
  if(!focusFacility&&businessArea==="settings"&&b){
   const key=JSON.stringify(["settings",b.primary,b.secondary,lock]);
   if(key!==businessSignature){businessSignature=key;businessRoot.replaceChildren();renderProfessionSettings(b,lock);}
   return;
  }
  const signature=JSON.stringify([b,p?.inventory,lock,b?.facilities&&Object.values(b.facilities).map(rows=>rows.map(j=>j.ready>0&&j.ready<=now)),b?.land.map(j=>j.ready>0&&j.ready<=now),b?.terms.next<=now,b?.cropJobs?.map(j=>j.ready>0&&j.ready<=now),focusFacility,businessArea]);
  if(signature===businessSignature)return;businessSignature=signature;businessRoot.replaceChildren();
  if(!b){businessRoot.textContent="Your farm details are loading. Refresh if needed.";return;}
  const inv=p.inventory,rule=b.rules,coins=inv.coins,free=b.used<b.capacity;
  const section=(title,detail)=>{const node=doc.createElement("div");node.className="world-business-card";node.dataset.facility=title;const h=doc.createElement("h4"),d=doc.createElement("p");h.textContent=title;d.textContent=detail;node.append(h,d);businessRoot.append(node);return node;};
  const action=(node,label,method,args=[],enabled=true)=>{const btn=doc.createElement("button");btn.type="button";btn.textContent=label;btn.disabled=lock||!enabled;btn.onclick=()=>submit(method,args);node.append(btn);};
  const batch=(node,title,rows,commands,items=[])=>{const wrap=doc.createElement("div");wrap.className="world-business-slot";const head=doc.createElement("strong");head.textContent=title;wrap.classList.add("journal-batch");const count=doc.createElement("small");count.textContent="0 / 3 selected";count.className="batch-count";wrap.append(head,count);const grid=doc.createElement("div");grid.className="batch-fields";wrap.append(grid);const checks=rows.map((j,i)=>{const label=doc.createElement("label"),check=doc.createElement("input");check.type="checkbox";check.disabled=lock;const name=doc.createElement("span");name.textContent=String(i+1);check.setAttribute("aria-label",title+" slot "+(i+1));label.append(check,name);grid.append(label);return check;});let picker;if(items.length){picker=doc.createElement("select");picker.setAttribute("aria-label",title+" item");for(const item of items){const o=doc.createElement("option");o.value=item;o.textContent=item;picker.append(o);}wrap.append(picker);}const controls=doc.createElement("div");controls.className="batch-actions";wrap.append(controls);const buttons=commands.map(([name,method,eligible,withItem])=>{const button=doc.createElement("button");button.type="button";button.textContent=name;button.disabled=true;button.onclick=()=>{const ids=checks.flatMap((c,i)=>c.checked?[i]:[]);if(ids.length<1||ids.length>3||!ids.every(i=>eligible(rows[i],i,picker?.value)))return;const mask=ids.reduce((n,i)=>n|(1<<i),0);submit(method,withItem?[picker.value,mask]:[mask]);};controls.append(button);return {button,eligible};});const update=()=>{const ids=checks.flatMap((c,i)=>c.checked?[i]:[]);count.textContent=ids.length+" / 3 selected";for(const c of checks)c.disabled=lock||(!c.checked&&ids.length>=3);for(const {button,eligible} of buttons)button.disabled=lock||ids.length<1||ids.length>3||!ids.every(i=>eligible(rows[i],i,picker?.value));};for(const c of checks)c.onchange=update;if(picker)picker.onchange=update;node.append(wrap);};
  const stock=section("Warehouse",b.used+" / "+b.capacity+" units · "+coins+" Coin");
  const bag=worldBag(p),meter=doc.createElement("meter");meter.className="warehouse-meter";meter.min=0;meter.max=b.capacity;meter.value=b.used;meter.setAttribute("aria-label","Warehouse capacity");stock.append(meter);
   const grid=doc.createElement("div");grid.className="warehouse-stock";for(const [item,n] of Object.entries(bag?.items??{})){if(item==="coins"||item==="locked"||!(n>0))continue;const tile=doc.createElement("div"),img=doc.createElement("img"),label=doc.createElement("span"),amount=doc.createElement("strong");img.src=marketArt(item);img.alt="";label.textContent=itemLabel(item);amount.textContent=String(n);tile.append(img,label,amount);grid.append(tile);}if(!grid.children.length)grid.textContent="Your warehouse is empty.";stock.append(grid);
  action(stock,"Upgrade warehouse · "+rule.warehouseCost+" Coin","UpgradeWarehouse",[],b.capacity<rule.maxWarehouse&&coins>=rule.warehouseCost);
  const availableStock={seed:inv.seeds,cornSeed:inv.cornSeeds,vegetableSeed:b.stock.vegetableSeeds,wheat:inv.wheat,corn:inv.corn,eggs:inv.eggs,milk:inv.milk,fertilizer:inv.fertilizer,...b.stock};const discard=doc.createElement("select");discard.setAttribute("aria-label","Stock to discard");for(const [item,n] of Object.entries(availableStock).filter(([k,n])=>n>0&&!["vegetableSeeds","equippedToolUses","placedFences","placedFurniture"].includes(k))){const option=doc.createElement("option");option.value=item;option.textContent=itemLabel(item)+" ("+n+")";discard.append(option);}const dispose=doc.createElement("button");dispose.className="discard-stock";dispose.textContent="Discard one item";dispose.disabled=lock||!discard.options.length;dispose.onclick=()=>{if(discard.value&&confirm("Permanently discard 1 "+discard.value+"? No Coin refund."))submit("DiscardStock",[discard.value,1]);};const disposal=doc.createElement("details"),disposalLabel=doc.createElement("summary");disposalLabel.textContent="Manage unwanted items";disposal.append(disposalLabel,discard,dispose);stock.append(disposal);
  const disclose=(node,label,children)=>{const detail=doc.createElement("details"),summary=doc.createElement("summary");detail.className="journal-disclosure";summary.textContent=label;detail.append(summary,...children);node.append(detail);return detail;};
  const metrics=(node,values)=>{const grid=doc.createElement("div");grid.className="journal-metrics";for(const [label,value] of values){const tile=doc.createElement("div"),name=doc.createElement("small"),amount=doc.createElement("strong");name.textContent=label;amount.textContent=String(value);tile.append(name,amount);grid.append(tile);}node.append(grid);};
  if(b.accounting){const flow=b.accounting.flow,acc=section("Farm finances","Your Coin balance and business results.");metrics(acc,[["Available",flow.coins+" Coin"],["Net earnings",flow.net+" Coin"],["Reserved",flow.locked+" Coin"]]);const rows=[];for(const r of flow.rows.filter(r=>r.net||r.npcSales||r.playerSales||r.npcPurchases||r.playerPurchases||r.investment||r.maintenance)){const row=doc.createElement("div");row.className="journal-finance-row";const name=doc.createElement("strong");name.textContent=r.role;row.append(name);metrics(row,[["Sales",r.npcSales+r.playerSales],["Purchases",r.npcPurchases+r.playerPurchases],["Investment",r.investment],["Maintenance",r.maintenance],["Net",r.net]]);rows.push(row);}if(rows.length)disclose(acc,"Transaction breakdown",rows);}
  const progress=b.progress;if(progress){
   const q=section("Progress & quests","Complete farm activities to earn Coin.");
   q.classList.add("journal-quests");
   const quest=(title,detail,reward,done,eligible,method,args,current,total)=>{
    const row=doc.createElement("article");row.className="journal-quest";
    const heading=doc.createElement("div");heading.className="journal-quest-heading";
    const name=doc.createElement("strong"),prize=doc.createElement("small");name.textContent=title;prize.textContent="+"+reward+" Coin";heading.append(name,prize);
    const hint=doc.createElement("p");hint.textContent=detail;
    const state=doc.createElement("small");state.className="quest-state";state.dataset.state=done?"done":eligible?"ready":"locked";state.textContent=done?"Completed":eligible?"Ready to claim":"Requirements not met";
    const meter=doc.createElement("progress");meter.max=Math.max(1,total);meter.value=done?meter.max:Math.min(current,meter.max);meter.setAttribute("aria-label",title+" progress");row.append(heading,hint,meter,state);
    if(!done&&eligible)action(row,"Claim reward",method,args,true);
    q.append(row);
   };
   const daily=progress.daily,questState=progress.quest,season=progress.season,owned=b.stock[season.item]??inv[season.item]??0;
   quest("Daily work",daily.work+" / "+daily.required+" farm activities"+(questState.daily<daily.reward?" · reward pool unavailable":""),daily.reward,questState.dailyDone,daily.work>=daily.required&&questState.daily>=daily.reward,"CompleteQuest",["daily"],daily.work,daily.required);
   quest("Community contribution",Math.min(b.stock.wood,3)+" / 3 wood"+(questState.community<4?" · reward pool unavailable":""),4,questState.communityDone,b.stock.wood>=3&&questState.community>=4,"CompleteQuest",["community"],b.stock.wood,3);
   quest("Seasonal harvest",Math.min(owned,season.qty)+" / "+season.qty+" "+itemLabel(season.item)+(season.remaining<season.reward?" · reward pool unavailable":""),season.reward,questState.seasonDone,season.remaining>=season.reward&&owned>=season.qty,"CompleteSeasonalQuest",[],owned,season.qty);
   const t=doc.createElement("p");t.className="journal-achievements";t.textContent="Tutorial: "+(progress.tutorial.finished?"Complete":progress.tutorial.harvest?"Sell your first wheat":"Harvest your first wheat")+" · "+progress.achievements.length+" achievements"+(progress.achievements.length?" · "+progress.achievements.join(", "):"");q.append(t);
  }
  const land=section("Land & irrigation","Manage your plots and watering supplies.");metrics(land,[["Land",b.land.length+" / "+rule.maxLand+" plots"],["Water",b.irrigation.water+" / "+b.irrigation.capacity]]);
  if(onExpand){const link=doc.createElement("button");link.type="button";link.textContent="Land expansion info";link.disabled=lock;link.onclick=()=>{dialog.close();onExpand();};land.append(link);}else action(land,"Expand land · "+rule.landCost+" Coin","ExpandLand",[],b.land.length<rule.maxLand&&coins>=rule.landCost);
  action(land,"Refill watering can","RefillWater",[],b.irrigation.water<b.irrigation.capacity);
  for(let i=6;i<b.land.length;i++){const plot=b.land[i],row=section("Expansion plot "+(i+1),!plot.ready?"Empty":plot.ready<=now?"Ready to harvest":plot.watered?"Growing · watered":"Growing");
   if(!plot.ready)action(row,"Plant wheat","Plant",[i],inv.seeds>0);else if(plot.ready<=now)action(row,"Harvest wheat","Harvest",[i],free);else if(!plot.watered)action(row,"Water wheat","Water",[i],b.irrigation.water>0);
  }
  batch(land,"Wheat batch",b.land,[["Plant","PlantBatch",j=>!j.ready&&inv.seeds>0],["Water","WaterBatch",j=>j.ready>now&&!j.watered&&b.irrigation.water>0],["Harvest","HarvestBatch",j=>j.ready>0&&j.ready<=now&&free]]);
  const crop=section("Farmer crops","Water growing crops and fertilize before harvest. Wheat only needs water.");for(const [i,j] of b.cropJobs.entries()){const row=doc.createElement("div");row.className="world-business-slot";const label=doc.createElement("strong");label.textContent="Slot "+(i+1)+" · "+(j.ready?j.item+" · "+(j.ready<=now?"Ready":"Growing"):"Empty");row.append(label);crop.append(row);if(j.ready){if(j.ready<=now)action(row,"Harvest",j.item==="corn"?"HarvestCorn":"HarvestVegetables",[i],free);else{action(row,"Water","WaterFarmerCrop",[i],!j.watered&&b.irrigation.water>0);action(row,"Fertilize",j.item==="corn"?"FertilizeCorn":"FertilizeVegetables",[i],!j.fertilized&&inv.fertilizer>0);}}else{const select=doc.createElement("select");select.setAttribute("aria-label","Crop for slot "+(i+1));for(const k of ["corn","vegetables",...namedGoods]){const o=doc.createElement("option");o.value=k;o.textContent=k;const n=k==="corn"?inv.cornSeeds:k==="vegetables"?b.stock.vegetableSeeds:b.stock[k+"Seed"];o.disabled=!n;select.append(o);}row.append(select);const btn=doc.createElement("button");btn.textContent="Plant selected crop";btn.disabled=lock||![...select.options].some(o=>!o.disabled);btn.onclick=()=>{const k=select.value;if(!k||select.selectedOptions[0]?.disabled)return;submit(k==="corn"?"PlantCorn":k==="vegetables"?"PlantVegetables":"PlantNamedCrop",k==="corn"||k==="vegetables"?[i]:[i,k]);};row.append(btn);}}
  batch(crop,"Crop batch",b.cropJobs,[["Plant","PlantFarmerBatch",(j,i,k)=>!j.ready&&(k==="corn"?inv.cornSeeds:k==="vegetables"?b.stock.vegetableSeeds:b.stock[k+"Seed"])>0,true],["Water","WaterFarmerBatch",j=>j.ready>now&&!j.watered&&b.irrigation.water>0],["Fertilize","FertilizeFarmerBatch",j=>j.ready>now&&!j.fertilized&&inv.fertilizer>0],["Harvest","HarvestFarmerBatch",j=>j.ready>0&&j.ready<=now&&free]],["corn","vegetables",...namedGoods]);
  const ranch=section("Rancher production","Feed your animals and collect their produce.");b.facilities.Rancher.forEach((j,i)=>{action(ranch,(j.ready?"Collect":"Feed")+" slot "+(i+1),j.ready?"Collect":"Feed",[i],j.ready?j.ready<=now&&free:inv.corn>0);});
  batch(ranch,"Rancher batch",b.facilities.Rancher,[["Feed","FeedBatch",j=>!j.ready&&inv.corn>0],["Collect","CollectBatch",j=>j.ready>0&&j.ready<=now&&free]]);
  const tools=section("Equipment & decoration","Manage equipped tool and installed decorations.");action(tools,"Equip tool","EquipTool",[],b.stock.tool>0&&!b.stock.equippedToolUses);action(tools,"Repair tool","RepairTool",[],b.stock.parts>0&&b.stock.equippedToolUses>0&&b.stock.equippedToolUses<=5);action(tools,"Craft farm cart","CraftVehicle");action(tools,"Repair farm cart","RepairVehicle");for(const [k,rows] of Object.entries(b.decor)){for(const [i,occupied] of rows.entries())action(tools,(occupied?"Remove ":"Place ")+k+" "+(i+1),occupied?"RemoveDecorationAt":"PlaceDecorationAt",[k,i],occupied?free:b.stock[k]>0);}
  const privacy=section("Farm permissions","Choose whether your farm is open to visitors. Visiting other farms is not available yet.");action(privacy,"Allow visits","SetVisitPermission",[true]);action(privacy,"Keep farm private","SetVisitPermission",[false]);
  const relief=section("Capital recovery","Check whether your farm qualifies for recovery support.");action(relief,"Recover capital","RecoverCapital");
  for(const r of fullRoles){const slots=b.facilities[r],licensed=b.primary===r||b.secondary===r,node=section(r+" facility",slots.length+" slots · "+(licensed?"Licensed":"Basic access"));
   if(b.primary===r)action(node,"Upgrade · "+rule.facilityCost+" Coin","UpgradeFacility",[r],slots.length<rule.maxFacility&&coins>=rule.facilityCost);
   if(r==="Craftsman")action(node,"Gather wood","GatherWood",[],b.capacity-b.used>=2);
   if(!recipes[r])continue;
   batch(node,r+" batch",r==="Chef"?b.mealJobs.slice(0,slots.length):slots,[["Start",r==="Chef"?"StartRecipeBatch":"StartCraftBatch",j=>!j.ready,true],["Collect",r==="Chef"?"FinishMealBatch":"FinishCraftBatch",j=>j.ready>0&&j.ready<=now&&free]],recipes[r].filter(x=>licensed||!["soup","furniture"].includes(x)));
   slots.forEach((job,i)=>{const j=r==="Chef"?b.mealJobs[i]:job;const row=doc.createElement("div");row.className="world-business-slot";const label=doc.createElement("strong");label.textContent="Slot "+(i+1)+" · "+(j.ready?((j.item||"Production")+" · "+(j.ready<=now?"Ready":"In progress")):"Idle");row.append(label);node.append(row);
    if(j.ready){action(row,"Collect "+(j.item||"output"),r==="Chef"?"FinishMeal":"FinishCraft",[i],j.ready<=now&&free);return;}
    const select=doc.createElement("select");select.setAttribute("aria-label",r+" recipe for slot "+(i+1));for(const item of recipes[r].filter(x=>licensed||!["soup","furniture"].includes(x))){const o=doc.createElement("option");o.value=item;o.textContent=item;select.append(o);}row.append(select);
    const btn=doc.createElement("button");btn.type="button";btn.textContent="Start production";btn.disabled=lock||(b.secondary===r&&i>0&&coins<b.terms.fee);btn.onclick=()=>submit(r==="Chef"?"StartRecipe":"StartCraft",[i,select.value]);row.append(btn);
   });
  }

  const food=section("Meals","Eat something from your bag to restore your energy and food.");for(const item of ["breakfast","bread","soup"])action(food,"Eat "+item,"EatFood",[item],b.stock[item]>0);
  const cards=[...businessRoot.children];
  const matching=focusFacility?cards.filter(n=>n.dataset.facility===focusFacility||n.dataset.facility===focusFacility+" facility"||focusFacility==="Rancher"&&n.dataset.facility==="Rancher production"):[];
  for(const card of cards)card.hidden=focusFacility?!matching.includes(card):card.dataset.facility!=="Progress & quests";
  if(!focusFacility&&businessArea==="overview"&&!progress){const empty=doc.createElement("p");empty.textContent="Quest information is not available yet.";businessRoot.append(empty);}

 }
 function render(){
  const s=controller.state(),p=s.profile,inv=p?.inventory,lock=s.busy||!!s.pending||!inv?.claimed;
  el("world-open-panel").disabled=s.busy||!!s.pending||!inv?.claimed;
  if((s.pending||s.busy)&&dialog.open)dialog.close();
  if(!dialog.open)return;
  el("world-profile-role").textContent=inv?.role||"Choose a profession";
  const full=s.scope?.realm===WORLD_FULL_REALM;context(full);if(active==="inventory")renderItems(inv,p,full);el("journal-profession").hidden=!!inv?.role;
  const tutorial=p?.business?.progress?.tutorial;const waiting=full&&tutorial&&(!tutorial.harvest||!tutorial.sold);el("profession-hint").textContent=waiting?"Harvest and sell your first wheat to unlock professions.":"Choosing a profession is free. Your Coin, crops and starter farm stay yours.";
  for(const b of dialog.querySelectorAll("[data-full-only]"))b.hidden=!full;
  context(full);if(full&&focusFacility==="Warehouse"&&active==="business"){renderBusiness(p,lock);return;}if(full&&focusFacility==="Home"&&active==="needs"){renderNeeds(p?.needs?{...p.needs,...(p.happiness?{happiness:p.happiness.happiness}:{})}:null);el("home-care-hint").hidden=false;el("home-rest-actions").hidden=false;for(const b of dialog.querySelectorAll("[data-home-rest]"))b.disabled=lock||!canUseHome();return;}for(const b of dialog.querySelectorAll("[data-world-recover]"))b.hidden=full&&b.dataset.worldRecover!=="rest";dialog.querySelector('[data-full-command="EatMeal"]').hidden=true;el("home-care-hint").hidden=!full;el("home-rest-actions").hidden=!(full&&focusFacility==="Home");for(const b of dialog.querySelectorAll("[data-home-rest]"))b.disabled=lock||!canUseHome();if(full&&active==="business")renderBusiness(p,lock);
  renderNeeds(p?.needs?{...p.needs,...(full&&p.happiness?{happiness:p.happiness.happiness}:{})}:null);
  for(const b of dialog.querySelectorAll("[data-full-command]"))b.disabled=lock||!full||(b.dataset.fullCommand==="EatMeal"&&!p?.business?.stock.breakfast);
  const i=Number(slot.value),prod=p?.production?.[i],now=Math.floor(Date.now()/1000);
  el("world-slot-state").textContent=prod?"Corn: "+(prod.ready?(prod.ready<=now?"ready":"growing"):"empty")+" · Animals: "+(prod.animalReady?(prod.animalReady<=now?"ready":"feeding"):"idle"):"Not available";
  for(const b of dialog.querySelectorAll("[data-world-role]")){b.disabled=lock||!!inv?.role||!!waiting||(b.hasAttribute("data-full-only")&&!full);b.setAttribute("aria-pressed",String(b.dataset.worldRole===selectedRole));}
  const roleButton=[...dialog.querySelectorAll("[data-world-role]")].find(b=>b.dataset.worldRole===selectedRole);el("profession-confirm").hidden=!selectedRole||!!inv?.role||!roleButton||roleButton.hidden;el("profession-choose").disabled=!roleButton||roleButton.disabled;el("profession-choice").textContent=selectedRole?"Unlock "+selectedRole+" without spending Coin. Your starter farm and shared bag stay yours.":"";el("profession-choose").textContent=selectedRole?"Choose "+selectedRole+" · Free":"Choose profession";
  const actions=productionActions(p,i,now);
  for(const b of dialog.querySelectorAll("[data-world-production]"))b.disabled=lock||!actions.includes(b.dataset.worldProduction);
  for(const b of dialog.querySelectorAll("[data-world-recover]"))b.disabled=lock||(b.dataset.worldRecover==="egg"&&!inv.eggs)||(b.dataset.worldRecover==="milk"&&!inv.milk);
 }
 function submit(action,args){const s=controller.state(),homeAction=action==="Recover"||action==="Leisure"||action==="EatMeal";if(s.busy||s.pending)return;if(s.scope?.realm===WORLD_FULL_REALM&&focusFacility==="Warehouse"&&(!canUseWarehouse()||!["UpgradeWarehouse","DiscardStock"].includes(action)))return;if(s.scope?.realm===WORLD_FULL_REALM&&homeAction){if(focusFacility!=="Home"||!canUseHome()||!(action==="Recover"&&args[0]==="rest"||action==="Leisure"&&args[0]==="relax"))return;dialog.close();void onHomeRest(action,args);return;}dialog.close();void controller.actCommand({action,args});}
 for(const b of dialog.querySelectorAll("[data-world-role]"))b.onclick=()=>{selectedRole=b.dataset.worldRole;render();};
 el("profession-choose").onclick=()=>{const b=[...dialog.querySelectorAll("[data-world-role]")].find(x=>x.dataset.worldRole===selectedRole);if(b&&!b.disabled&&!b.hidden)submit("SelectProfession",[selectedRole]);};
 for(const b of dialog.querySelectorAll("[data-world-production]"))b.onclick=()=>submit(b.dataset.worldProduction,[Number(slot.value)]);
 for(const b of dialog.querySelectorAll("[data-world-recover]"))b.onclick=()=>submit("Recover",[b.dataset.worldRecover]);
 for(const b of dialog.querySelectorAll("[data-home-rest]"))b.onclick=()=>{if(!b.disabled)submit(b.dataset.homeRest==="relax"?"Leisure":"Recover",[b.dataset.homeRest]);};
 for(const b of dialog.querySelectorAll("[data-full-command]"))b.onclick=()=>{if(controller.state().scope?.realm===WORLD_FULL_REALM)submit(b.dataset.fullCommand,b.dataset.arg?[b.dataset.arg]:[]);};
 for(const a of dialog.querySelectorAll("[data-full-market-link]"))a.onclick=e=>{e.preventDefault();const s=controller.state();if(s.busy||s.pending||s.scope?.realm!==WORLD_FULL_REALM)return;dialog.close();onVillageGuide(a.dataset.fullMarketLink);};
 slot.onchange=render;el("world-close-panel").onclick=()=>dialog.close();
 function open(page="inventory",facility=""){if(controller.state().scope?.realm===WORLD_FULL_REALM&&facility==="Warehouse"&&!canUseWarehouse())return;if(controller.state().scope?.realm===WORLD_FULL_REALM&&page==="needs"&&(facility!=="Home"||!canUseHome()))return;onOpen();selectedRole="";focusFacility=facility;businessArea="overview";businessSignature="";selectPage(page);if(!dialog.open)dialog.showModal();dialog.scrollTop=0;render();}
 el("world-open-panel").onclick=()=>open(controller.state().scope?.realm===WORLD_FULL_REALM&&controller.state().profile?.inventory?.role?"business":"inventory");
 return {render,open};
}
