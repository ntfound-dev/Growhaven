import {ranchCareMeters,ranchProductRow} from "./ranch-care-view.mjs";
import {mountBreeding,mountAnnexPicker,mountRanchPanelTabs} from "./ranch-management-ui.mjs";
import {isModernSceneRealm,isStarterSceneRealm} from "../../chain/scene-realm.mjs";
import {createRpc,validAddress} from "../../chain/gno-rpc.mjs";
import {readNftPortfolio} from "../../chain/nft-portfolio.mjs";
import {parseInstallations} from "../../chain/estate-services-v013.mjs";
import {annexRows} from "./ranch-annex-layout.mjs";
import {mountRanchProduction,mountLivestockFeed} from "./ranch-production-ui.mjs";
function rows(raw){const m=/^\("([^"\\]*)" string\)$/.exec(raw.trim());if(!m)throw Error("Invalid care state");return m[1].split("|");}
function n(s,max=Number.MAX_SAFE_INTEGER){if(!/^\d+$/.test(s)||!Number.isSafeInteger(Number(s))||Number(s)>max)throw Error("Invalid care value");return Number(s);}
function flag(s){if(s!=="true"&&s!=="false")throw Error("Invalid care flag");return s==="true";}
function v1(raw,count){const p=rows(raw);if(p.shift()!=="v1"||(count!==undefined&&p.length!==count))throw Error("Invalid care schema");return p;}
function meters(raw,count){const a=raw.split(",");if(a.length!==count)throw Error("Invalid care meters");return a.map((v,i)=>n(v,count===7&&i===6?2000:100));}
export function parseLivestock(raw){if(rows(raw).join("|")==="legacy")return {legacy:true};const [kind,m,sick,ready,manure,amount,fed,watered]=v1(raw,8);if(!["hen","cow"].includes(kind))throw Error("Invalid livestock kind");const [health,hunger,thirst,happiness,cleanliness,quality]=meters(m,6);return {kind,health,hunger,thirst,happiness,cleanliness,quality,sick:flag(sick),ready:n(ready),manure:n(manure),amount:n(amount,2),fed:n(fed),watered:n(watered)};}
export function parseApiary(raw){const [water,honey,wax,...slots]=v1(raw);if(slots.length>24)throw Error("Invalid hive capacity");const seen=new Set(),colonies=new Set();return {water:n(water,12),honey:n(honey,1000000000),wax:n(wax,1000000000),slots:slots.map(s=>{const p=s.split(",");if(p.length!==2)throw Error("Invalid hive");const hive=n(p[0],1000000000),colony=n(p[1],1000000000);if(!hive||seen.has(hive)||colony&&colonies.has(colony))throw Error("Invalid hive ownership");seen.add(hive);if(colony)colonies.add(colony);return {hive,colony};})};}
export function parseColony(raw,care){const [hive,health,population,ready,wax,lastFeed,watered]=v1(raw,7),[m,sick,smoke]=v1(care,3);const [,hunger,thirst,cleanliness,strength,quality]=meters(m,7);return {hive:n(hive,1000000000),health:n(health,100),population:n(population,2000),ready:n(ready),wax:flag(wax),lastFeed:n(lastFeed),watered:n(watered),hunger,thirst,cleanliness,strength,quality,sick:flag(sick),smoke:n(smoke)};}
export function parseBreeding(raw,kind){const p=v1(raw,2);if(!["hen","cow"].includes(kind))throw Error("Invalid species");const jobs=p.map(row=>{const a=row.split(",");if(a.length!==3)throw Error("Invalid breeding job");const [mother,father,ready]=a.map((v,i)=>n(v,i===2?Number.MAX_SAFE_INTEGER:1000000000));if(ready?(!mother||!father||mother===father):(mother||father))throw Error("Invalid breeding reservation");return {mother,father,ready};});return jobs[kind==="hen"?0:1];}
export function parseGrowth(raw){const [sex,stage,mature,feeds,last]=v1(raw,5);if(!["female","male"].includes(sex)||!["adult","juvenile"].includes(stage))throw Error("Invalid growth state");return {sex,stage,matureAt:n(mature),feeds:n(feeds,1000000000),lastBreed:n(last)};}
export function breedingEligible(a,now,kind){const c=a.status,g=a.growth,cooldown=kind==="hen"?86400:604800;return !!g&&g.stage==="adult"&&a.price!==null&&!a.price&&!a.ready&&!c.legacy&&!c.ready&&!c.manure&&!c.sick&&c.health>=80&&c.hunger<=35&&c.thirst<=35&&c.cleanliness>=50&&(!g.lastBreed||now>=g.lastBreed+cooldown);}
export async function readLiveRanch(scope,kind,rpc=createRpc(),ownedPortfolio=null){
 if(!isStarterSceneRealm(scope?.realm)||!validAddress(scope.account)||!["hen","cow","apiary"].includes(kind))throw Error("Invalid live ranch scope");
 const query=(method,arg)=>rpc.queryRealm(scope.realm,method,arg);
 if(kind==="apiary"){const state=parseApiary(await query("ApiaryState",scope.account));const slots=await Promise.all(state.slots.map(async s=>{if(!s.colony)return s;const c=parseColony(...await Promise.all([query("ColonyStatus",s.colony),query("ColonyCareState",s.colony)]));if(c.hive!==s.hive)throw Error("Hive assignment changed; sync again");if(isModernSceneRealm(scope.realm))c.lastQueen=n(v1(await query("QueenState",s.colony),1)[0]);return {...s,status:c};}));return {kind,...state,slots};}
 const [portfolio,waterRaw]=await Promise.all([ownedPortfolio??readNftPortfolio(scope.account,{realm:scope.realm,rpc}),query("LivestockWaterState",scope.account)]);if(!portfolio.claimed)throw Error("Claim your ranch first");const [hen,cow,capacity]=v1(waterRaw,3).map(v=>n(v,18));
 const animals=await Promise.all(portfolio.assets.filter(a=>a.collection==="GH_ASSET"&&a.kind===kind).map(async a=>{const status=parseLivestock(await query("LivestockStatus",a.id));if(!status.legacy&&status.kind!==kind)throw Error("Animal kind changed");const growth=isModernSceneRealm(scope.realm)?parseGrowth(await query("AnimalGrowthState",a.id)):null;return {...a,status,...(growth?{growth}:{})};}));
 const v013=isModernSceneRealm(scope.realm);
 const [breeding,installations]=v013?await Promise.all([query("BreedingState",scope.account).then(raw=>parseBreeding(raw,kind)),query("WorkshopInstallationState",scope.account).then(parseInstallations).catch(()=>null)]):[null,null];
 const installation=installations?.[kind==="hen"?"henTrough":"cowTrough"]??null;
 return {kind,water:kind==="hen"?hen:cow,capacity:installation?.capacity??capacity,animals,...(breeding?{breeding,trough:installation}:{})};
}
const WORLD_CARE_ACTIONS=new Set(["FeedLivestock","WaterLivestock","CleanLivestock","TreatLivestock","CollectHen","CollectCow","CollectAnimalManure","FeedBeeColony","WaterBeeColony","SupplementBeeColony","CleanHive","TreatColony","SmokeHive","CollectHoney","CollectBeeswax"]);
export function ranchRoutineInWorld(point,data,action,args){
 if(!Array.isArray(point?.directIds))return false;
 if(action==="FillLivestockWater"||action==="FillApiaryWater")return true;
 if(!WORLD_CARE_ACTIONS.has(action)||!point.directIds.includes(args[0]))return false;
 return !data.animals?.find(a=>a.id===args[0])?.status?.legacy;
}
export function renderLiveRanch(root,data,submit,now=Math.floor(Date.now()/1000),point=null){
 const doc=root.ownerDocument;root.replaceChildren();let careRoot=root,breedingRoot=null;
 function add(parent,tag,label,cls){const e=doc.createElement(tag);e.textContent=label;if(cls)e.className=cls;parent.append(e);return e;}
 function section(title){const s=add(careRoot,"section","","barn-pen");add(s,"strong",title);return s;}
 function act(parent,label,action,args,disabled=false){if(ranchRoutineInWorld(point,data,action,args))return;const b=add(parent,"button",label,"animal-care-action");b.type="button";b.disabled=disabled;b.dataset.careAction=action;b.onclick=()=>{if(!b.disabled)submit({action,args});};}
 function grid(s){return add(s,"div","","ranch-care-grid");}
 function careStats(parent,c){ranchCareMeters(parent,c,add);}
 function production(parent,c,label,item){ranchProductRow(parent,{item,label,ready:c.ready},now,add);}
 if(["feedMill","compost"].includes(point?.zone)){mountRanchProduction({root,production:data.production,inventory:data.feedStock,free:data.free,now,submit,station:point.zone});return;}
 const hasBreeding=!!data.breeding&&["hen","cow"].includes(data.kind)&&point?.zone!=="annex"&&point?.zone!=="water";
 if(hasBreeding){const tabs=mountRanchPanelTabs(root,add);careRoot=tabs.care;breedingRoot=tabs.breeding;}
 const waterOnly=point?.zone==="water",separateWater=point&&(data.kind==="apiary"||data.kind==="hen")&&!waterOnly;
 
 const shared=section(data.kind==="apiary"?"Apiary water":"Drinking trough");
 if(point?.zone==="annex")add(shared,"p","Expansion · "+(point.to-point.from)+" additional slots. Care for animals at this service rail.","animal-state-note");
 const water=add(shared,"div","","ranch-water-level"),capacity=data.kind==="apiary"?12:data.capacity;add(water,"strong",data.water+" / "+capacity+" water");const meter=add(water,"meter","");meter.min=0;meter.max=Math.max(1,capacity);meter.value=data.water;meter.setAttribute("aria-label","Available water");
 if(!separateWater)act(grid(shared),"Refill 1 water",data.kind==="apiary"?"FillApiaryWater":"FillLivestockWater",data.kind==="apiary"?[1]:[data.kind,1],data.water>=(data.kind==="apiary"?12:data.capacity));
 if(!separateWater&&Object.hasOwn(data,"trough")){
  const t=data.trough;
  if(!t)add(shared,"p","Trough upgrade status unavailable. Reopen to sync.","animal-state-note");
  else {const item=data.kind==="hen"?"henTrough":"cowTrough";add(shared,"p",t.installed?"Upgraded trough installed.":"Install a crafted trough to increase water capacity from 12 to 18.","animal-state-note");act(grid(shared),t.installed?"Remove upgraded trough":"Install upgraded trough",t.installed?"RemoveWorkshopItem":"InstallWorkshopItem",[item],t.installed&&data.water>12);add(shared,"p",t.installed&&data.water>12?"Use excess water before removing the trough.":data.walletApproval?"Requires wallet approval and a crafted item in your bag.":"Requires manual Adena approval. Installation requires the crafted item in your bag.","animal-state-note");}
 }
 if(waterOnly){if(!point?.separateProduction&&Object.hasOwn(data,"production"))mountRanchProduction({root:careRoot,production:data.production,inventory:data.feedStock,free:data.free,now,submit});add(careRoot,"p","Visit an animal or hive to provide care.","animal-state-note");return;}
 if(data.kind==="apiary"){
  const stored=add(shared,"div","","ranch-apiary-stock");for(const [label,count] of [["Honey stored",data.honey],["Beeswax stored",data.wax]]){const cell=add(stored,"div","","ranch-stock-copy");add(cell,"small",label);add(cell,"strong",String(count));}
  const slots=point?.zone==="annex"?annexRows(data.slots,point):point?.hiveId===undefined?data.slots:data.slots.filter(s=>s.hive===point.hiveId);
  const registerHive=point?.zone==="annex"?mountAnnexPicker(root,slots.map(s=>({id:s.hive,title:"Hive #"+s.hive})),"hive",add):()=>{};
  for(const slot of slots){const s=section("Hive #"+slot.hive);registerHive(slot.hive,s);if(!slot.status){add(s,"p","No assigned colony NFT.");if(Array.isArray(data.unassigned)){const select=add(s,"select","");select.setAttribute("aria-label","Colony for hive "+slot.hive);for(const colony of data.unassigned){const o=add(select,"option","Colony #"+colony.id);o.value=String(colony.id);}const b=add(grid(s),"button","Assign colony","animal-care-action");b.type="button";b.disabled=!select.options.length;b.onclick=()=>{if(!b.disabled)submit({action:"AssignColony",args:[Number(select.value),slot.hive]});};if(!select.options.length)add(s,"p","Buy a bee colony at the village Livestock Exchange.");}continue;}const c=slot.status,id=slot.colony;add(s,"p","Colony NFT #"+id,"animal-state-note");careStats(s,c);const colony=add(s,"div","","ranch-apiary-stock");for(const [label,value] of [["Population",c.population],["Strength",c.strength+"/100"],["Quality",c.quality+"/100"]]){const cell=add(colony,"div","","ranch-stock-copy");add(cell,"small",label);add(cell,"strong",String(value));}add(s,"h3","Production","ranch-care-heading");production(s,c,"Honey","honey");ranchProductRow(s,{item:"beeswax",label:"Beeswax",available:c.wax},now,add);const g=grid(s);
   act(g,"Feed flowers","FeedBeeColony",[id],!!c.ready||c.wax||c.sick||c.health<40||c.cleanliness<25);
   act(g,"Water colony","WaterBeeColony",[id],!data.water||(now<c.watered&&c.thirst<35));
   act(g,"Give syrup","SupplementBeeColony",[id],c.hunger===0);
   act(g,"Clean hive","CleanHive",[id],c.cleanliness===100);
   act(g,"Treat colony","TreatColony",[id],!c.sick&&c.health===100);
   act(g,"Smoke hive","SmokeHive",[id],!c.ready||c.ready>now||c.smoke>=c.ready);
   act(g,"Collect honey","CollectHoney",[id],!c.ready||c.ready>now||c.wax);
   act(g,"Collect beeswax","CollectBeeswax",[id],!c.wax);
   if(data.split?.parents.includes(id)&&data.split.hives.length){const box=add(s,"div","","barn-pen");add(box,"strong","Split colony");add(box,"p","10 Coin + 2 syrup. Moves half of the population into an owned empty hive. Seven-day cooldown; last split and syrup stock are not exposed in this view. "+(data.walletApproval?"The game checks final eligibility.":"Onyx checks final eligibility."),"animal-state-note");const pick=add(box,"select","");pick.setAttribute("aria-label","Empty hive for colony "+id);for(const hive of data.split.hives){const o=add(pick,"option","Hive #"+hive);o.value=String(hive);}const btn=add(grid(box),"button",data.walletApproval?"Review split in wallet":"Review split in Adena","animal-care-action");btn.type="button";btn.disabled=!pick.options.length;btn.onclick=()=>{const hive=Number(pick.value);if(!btn.disabled&&data.split.hives.includes(hive)&&globalThis.confirm("Split colony #"+id+" into hive #"+hive+" for 10 Coin and 2 syrup? "+(data.walletApproval?"The game checks the cooldown and supplies.":"Onyx checks the cooldown and supplies.")))submit({action:"SplitColony",args:[id,hive]});};}
   if(c.lastQueen!==undefined){act(g,"Unassign colony","UnassignColony",[id],!!c.ready||c.wax);add(s,"p","Queen renewal: 8 Coin, 2 syrup, 1 flower · 7-day cooldown","animal-state-note");act(g,"Renew queen","RenewQueen",[id],!!c.ready||c.wax||c.sick||c.health<50||!!c.lastQueen&&now<c.lastQueen+604800);}
  }if(!slots.length)add(careRoot,"p","No owned hive NFT at this point. Acquire and assign a colony before producing.");
 }else{
  if(hasBreeding){const s=add(breedingRoot,"section","","barn-pen");add(s,"strong","Breeding");mountBreeding({parent:s,data,now,submit,eligible:breedingEligible,add});}
  const animals=point?.zone==="annex"?annexRows(data.animals,point):point?.animalId===undefined?data.animals:data.animals.filter(a=>a.id===point.animalId);
  const species=data.kind==="hen"?"Hen":"Cow",registerAnimal=point?.zone==="annex"?mountAnnexPicker(root,animals.map(a=>({id:a.id,title:species+" #"+a.id+(a.growth?" · "+a.growth.sex:"")})),species,add):()=>{};
  for(const a of animals){const s=section(species+" #"+a.id),c=a.status,id=a.id;registerAnimal(id,s);if(a.price===null){add(s,"p","Listing status unavailable. Refresh to check.");continue;}if(a.price>0){add(s,"p","Listed for sale. Care is locked.");continue;}if(c.legacy){const g=grid(s);add(s,"p","Care not enabled. Complete an existing production cycle before enabling care.");act(g,"Enable care","EnableLivestockCare",[id],!!a.ready);if(a.ready)act(g,"Collect",data.kind==="hen"?"CollectHen":"CollectCow",[id],a.ready>now);continue;}
   if(a.growth)add(s,"p",a.growth.sex+" · "+a.growth.stage+(a.growth.stage==="juvenile"?" · growth feeds "+a.growth.feeds+"/3":""),"animal-state-note");
   careStats(s,c);add(s,"h3","Production","ranch-care-heading");if(!a.growth||a.growth.sex==="female"&&a.growth.stage==="adult")production(s,c,data.kind==="hen"?"Eggs":"Milk",data.kind==="hen"?"eggs":"milk");ranchProductRow(s,{item:data.kind==="hen"?"henManure":"cowManure",label:"Manure",ready:c.manure,amount:c.amount},now,add);const g=grid(s);
   act(g,"Give water","WaterLivestock",[id],!data.water||now<c.watered);
   const feedBlocked=!!c.ready||!!c.manure||c.sick||c.health<40||c.thirst>35||now>=c.watered||now<c.fed;
   if(!ranchRoutineInWorld(point,data,"FeedLivestock",[id])){if(data.feedStock)mountLivestockFeed({parent:g,kind:data.kind,id,stock:data.feedStock,disabled:feedBlocked,submit});else act(g,"Feed corn","FeedLivestock",[id,"corn"],feedBlocked);}else add(s,"p",c.sick?"Visit the feeder to treat this animal.":c.thirst>35||now>=c.watered?"Visit the trough to give water.":c.manure||c.ready?"Collect produce at its work station when ready.":now<c.fed?"Recently fed":"Visit the feeder when supplies are available.","animal-state-note");
   act(g,"Clean","CleanLivestock",[id],c.cleanliness===100||!!c.manure);
   act(g,"Treat","TreatLivestock",[id],!c.sick&&c.health===100);
   act(g,data.kind==="hen"?"Collect eggs":"Collect milk",data.kind==="hen"?"CollectHen":"CollectCow",[id],!c.ready||c.ready>now||!!a.growth&&(a.growth.sex==="male"||a.growth.stage!=="adult"));
   act(g,"Collect manure","CollectAnimalManure",[id],!c.manure||c.manure>now||!c.amount);
  }if(!animals.length)add(careRoot,"p","No owned animal NFT at this point. Sync your ranch if ownership changed.");
 }
 if(point?.separateProduction)careRoot.append(shared);
 if(data.kind==="cow"&&!point?.separateProduction&&Object.hasOwn(data,"production"))mountRanchProduction({root:careRoot,production:data.production,inventory:data.feedStock,free:data.free,now,submit});
 const priorities=["TreatLivestock","TreatColony","CollectHen","CollectCow","CollectHoney","CollectBeeswax","CollectAnimalManure","WaterLivestock","WaterBeeColony","FeedLivestock","FeedBeeColony","CleanLivestock","CleanHive","SmokeHive","FillLivestockWater","FillApiaryWater"];
 const eligible=[...careRoot.querySelectorAll(".animal-care-action:not(:disabled)")];const featured=priorities.map(name=>eligible.find(b=>b.dataset.careAction===name)).find(Boolean)??eligible[0];featured?.classList.add("ranch-primary");
 add(careRoot,"p","Reopen after a confirmed transaction to refresh care status.","animal-state-note");
}
