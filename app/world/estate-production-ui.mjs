import {renderChefPantry} from "../professions/chef/pantry-panel.mjs";
import {chefWorkstation,chefRecipeStationLabel} from "../professions/chef/chef-workstations.mjs?rev=chef-workflow-7";
import {renderWorkshopCatalogue,renderWorkshopPickup} from "../professions/craftsman/workshop-output-panel.mjs";
import {partsBatch} from "../professions/craftsman/workshop-batch.mjs";
import {renderEstateManagement} from "./estate-management-ui.mjs?rev=workshop-office";
import {isModernSceneRealm} from "../chain/scene-realm.mjs";
// Render V0.1.2 production only. All writes go through the existing wallet/session controller.
import {chefRecipes,craftsmanRecipes,recipeInputs,collectProduction} from "../chain/production-v012-catalog.mjs";
import {workshopStationId} from "../professions/craftsman/workshop-scene.mjs";
import {estateRecipeAt} from "./estate-landscape.mjs";
import {workshopRecipeAt,workshopStockGroup,workshopJobHere,canGatherTimber} from "../professions/craftsman/workshop-workstations.mjs";
const human=item=>item.replace(/([a-z])([A-Z])/g,"$1 $2").replace(/^./,c=>c.toUpperCase());
export function chefNeedRows(needs){
 if(!needs||typeof needs!=="object")return [];
 return [["energy","Energy"],["satiety","Food"],["hydration","Water"]]
  .filter(([key])=>Number.isSafeInteger(needs[key])&&needs[key]>=0&&needs[key]<=100)
  .map(([key,label])=>({key,label,value:needs[key]}));
}
export function chefSlotLabel(job,index,now){
 const label="Slot "+(index+1);
 if(!job?.ready)return label+" · Free";
 const item=job.item?human(job.item):"Meal";
 return job.ready<=now?label+" · "+item+" · Ready":label+" · "+item+" · "+Math.max(1,job.ready-now)+"s";
}

function renderChefWorkstation(options){
 const {doc,body,d,inv,chefStation,tab="food",setTab=()=>{},slot,setSlot,locked,isAtRoom,atChefStation=()=>null,submit,artFor,button,renderWarehouse,choice=null,setChoice=()=>{},equipment=null,atOutdoor=()=>null,outdoor=()=>[],openCafeOffers=()=>false}=options;
 const section=doc.createElement("section");section.className="estate-production chef-workstation-panel";
 const make=(tag,text,cls)=>{const e=doc.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;};
 const line=(text,cls)=>section.append(make("p",text,cls)),heading=text=>section.append(make("h3",text));
 const workstation=chefWorkstation(chefStation);body.append(section);
 if(!workstation){heading("Choose a workstation");line("Walk up to the tool or facility you want to use.","chef-station-hint");return;}
 section.dataset.chefStation=workstation.id;
 section.dataset.panelKind=workstation.kind;
 const canUse=()=>atChefStation()===workstation.id&&(isAtRoom("well")||!!workstation.outdoor);
 if(!canUse()){line("Walk up to the "+workstation.title+" to use this panel.");return;}
 const b=d?.business;if(!b?.kitchenStock){line("Kitchen inventory unavailable. Refresh your bag.");return;}
 const jobs=(b.mealJobs??[]).slice(0,b.facilities?.Chef?.length??0),now=Math.floor(Date.now()/1000);
 const panelTabs=(items,active)=>{const nav=make("nav",undefined,"estate-production-tabs");nav.setAttribute("aria-label",workstation.kind==="service"?"Café sections":"Dining choices");for(const [id,label] of items){const a=button(label,()=>setTab(id));a.setAttribute("aria-pressed",String(active===id));nav.append(a);}section.append(nav);};
 if(workstation.kind==="service"){
  if(!isModernSceneRealm(d.realm)){line("Café service is not available in this release.");return;}
  const active=["orders","menu","manage"].includes(tab)?tab:"orders";panelTabs([["orders","Orders"],["menu","Menu"],["manage","Manage"]],active);
  renderEstateManagement({doc,section,d,inv,role:"Chef",view:active,locked,isAtRoom:()=>canUse(),submit,button,openCafeOffers});return;
 }
 if(workstation.kind==="pantry"||workstation.kind==="storage"){
  line(workstation.kind==="pantry"?"Ingredient stock is shared with the kitchen pantry.":"This shelf uses the shared kitchen warehouse.");
  heading("Shared pantry");const view=make("div");section.append(view);renderWarehouse(view,d,{locked,canAct:canUse,submit,doc,role:"Chef",equipment});return;
 }
 const choices=[];
 const tile=(item,description,action,req=[],type="")=>{
  const row=make("article",undefined,"estate-recipe"),copy=make("div",undefined,"estate-recipe-copy"),top=make("div",undefined,"estate-recipe-title");
  if(item)row.append(artFor(item));if(item)top.append(make("strong",human(item)));if(type)top.append(make("small",type,"estate-recipe-tag"));
  copy.append(top,make("p",description));
  if(req.length){const needs=make("div",undefined,"estate-ingredients");for(const r of req){const chip=make("span",human(r.item)+" "+r.owned+"/"+r.required);chip.dataset.available=String(r.owned>=r.required);needs.append(chip);}copy.append(needs);}
  row.append(copy);
  if(action){const pick=button("Choose "+human(item),()=>setChoice(item));pick.className="estate-recipe-select";pick.setAttribute("aria-pressed",String(choice===item));row.append(pick);choices.push({key:item,item,action,row});}
  section.append(row);
 };
 const showChoice=()=>{
  if(!choices.length)return;const selected=choices.find(x=>x.key===choice)??choices.find(x=>!x.action.disabled)??choices[0];
  for(const entry of choices){entry.row.dataset.selected=String(entry===selected);entry.row.querySelector(".estate-recipe-select").setAttribute("aria-pressed",String(entry===selected));}
  if(choices.length===1)selected.row.querySelector(".estate-recipe-select").hidden=true;
  const bar=make("div",undefined,"estate-choice-action");bar.append(make("strong",human(selected.item)));selected.action.classList.add("estate-primary");bar.append(selected.action);section.insertBefore(bar,choices[0].row);
 };
 if(workstation.kind==="dining"){
  const rows=chefNeedRows(d?.needs);
  if(rows.length){const needs=make("section",undefined,"chef-needs-panel"),head=make("div",undefined,"chef-needs-heading"),grid=make("div",undefined,"chef-needs-grid");head.append(make("strong","Your needs"),make("span","Live values"));
   for(const row of rows){const cell=make("div",undefined,"chef-need"),name=make("span",row.label),meter=doc.createElement("meter"),value=make("strong",row.value+"/100");meter.min=0;meter.max=100;meter.value=row.value;meter.setAttribute("aria-label",row.label);if(row.value<=25)cell.dataset.low="true";cell.append(name,meter,value);grid.append(cell);}
   needs.append(head,grid);section.append(needs);
  }
  const diningTab=tab==="drinks"?"drinks":"food";panelTabs([["food","Food"],["drinks","Drinks"]],diningTab);
  renderChefPantry({tab:diningTab,inv,heading,line,tile,button,isAtRoom:()=>canUse(),room:"well",submit,locked,choices,showChoice,section});return;
 }
  if(workstation.kind==="water"){
  heading("Recipe water");const amount=b.kitchenStock.stock?.water??b.stock?.water??0,next=b.kitchenStock.nextWater??0,wait=Math.max(0,next-now);
  line("Stored water: "+amount);line(wait?"Ready to collect in "+wait+" seconds.":"Water can be collected now.");
  section.append(button(wait?"Water is not ready":"Collect recipe water",()=>{if(canUse())submit({action:"GatherKitchenWater",args:[]});},locked||!!wait||b.used>=b.capacity));return;
 }
 if(workstation.kind!=="recipe"){line("This appliance has no available action in this release.");return;}
 const point=atOutdoor(),recipeAt=(item,recipe)=>estateRecipeAt(item,recipe,point,outdoor());
 const entries=Object.entries(chefRecipes).filter(([item,recipe])=>recipe.station===workstation.station&&recipeAt(item,recipe));
 const fixedSlot=Number.isInteger(workstation.slot)?workstation.slot:null,activeSlot=fixedSlot??slot;
 if(!jobs.length){line("No production slots are available. Visit the Café to review kitchen capacity.");return;}
 if(fixedSlot===null){line("Choose an available cooking slot.");const slots=make("nav",undefined,"estate-production-slots");
  for(const [i,job] of jobs.entries()){const a=button(chefSlotLabel(job,i,now),()=>setSlot(i));a.setAttribute("aria-pressed",String(i===activeSlot));slots.append(a);}section.append(slots);
 }else line("Production slot "+(fixedSlot+1));
 if(!Number.isInteger(activeSlot)||activeSlot<0||activeSlot>=jobs.length){line("This production slot is not active yet. Review kitchen capacity at the Café.");return;}
 const job=jobs[activeSlot];
 if(job?.ready){const jobStation=chefRecipes[job.item]?.station;if(jobStation!==workstation.station){line("This slot is busy at the "+chefRecipeStationLabel(jobStation)+". Choose another free slot.");return;}
  const ready=job.ready<=now,activity=workstation.station==="oven"?"Baking":workstation.station==="drink"||workstation.station==="prep"?"Preparing":"Cooking";tile(job.item,ready?"Ready to collect":activity+" · finishes in "+Math.max(1,job.ready-now)+" seconds",ready?button(workstation.station==="drink"?"Collect drink":"Collect meal",()=>{if(canUse()&&recipeAt(job.item,chefRecipes[job.item]))submit(collectProduction("Chef",job.item,activeSlot,d.realm));},locked||b.used>=b.capacity||!recipeAt(job.item,chefRecipes[job.item])):null);showChoice();return;
 }
 if(!entries.length){line("No recipes are available at this appliance in this release.");return;}
 heading("Available recipes");
 for(const [item,recipe] of entries){const req=recipeInputs(recipe,inv),enough=req.every(x=>x.owned>=x.required),duplicate=jobs.some(j=>j.ready&&j.item===item),actionLabel=workstation.station==="oven"?"Bake":workstation.station==="drink"||workstation.station==="prep"?"Prepare":"Cook";
  tile(item,recipe.seconds+" seconds",button(duplicate?"In progress":!enough?"Missing ingredients":actionLabel,()=>{if(canUse()&&recipeAt(item,recipe))submit({action:"StartRecipe",args:[activeSlot,item]});},locked||!enough||duplicate),req);
 }
 showChoice();
}

export function renderEstateProduction(options){
 if(options.role==="Chef"){renderChefWorkstation(options);return;}
 let {doc,body,d,inv,role,tab,slot,setSlot,setTab,locked,atStation,workshopStation=null,isAtRoom,submit,artFor,button,renderWarehouse,choice=null,setChoice=()=>{},equipment=null,atOutdoor=()=>null,outdoor=()=>[],openCafeOffers=()=>false}=options;
 const room="workshop",catalog=craftsmanRecipes,b=d.business;
 const section=doc.createElement("section");section.className="estate-production";
 const make=(tag,text,cls)=>{const e=doc.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;};
 const point=atOutdoor(),recipeAt=(item,recipe)=>workshopRecipeAt(workshopStation??workshopStationId(atStation()),item,recipe,point,outdoor());
 if(workshopStation)tab=["materials","storage"].includes(workshopStation)?"stock":"craft";
 else if(point)tab=point.tab??"craft";
 const nav=make("nav",undefined,"estate-production-tabs");
 for(const [id,label] of [["craft","Workshop"],["stock","Materials"],["catalog","Catalogue"],...(isModernSceneRealm(d.realm)?[["manage","Manage"]]:[])]){
  if(point&&id!==tab)continue;const a=button(label,()=>setTab(id));a.setAttribute("aria-pressed",String(tab===id));nav.append(a);
 }
 if(!workshopStation)section.append(nav);body.append(section);
 const line=(text,cls)=>section.append(make("p",text,cls)),heading=text=>section.append(make("h3",text));
 if(!isAtRoom(room)){line("Walk up to your workplace.");return;}
 const canUseTimber=()=>isAtRoom(room)&&atStation()==="estate-timber";
 if(workshopStation==="estate-timber"){
  if(!canUseTimber()){line("Walk up to the Timber yard.");return;}
  if(!b?.workshopStock){line("Production inventory unavailable. Refresh your bag.");return;}
  heading("Timber yard");
  const wood=b.workshopStock.stock?.wood??inv.wood;
  if(Number.isSafeInteger(wood)&&wood>=0)line("Stored wood: "+wood);
  line("Collect 2 wood. Storage: "+b.used+" / "+b.capacity+".");
  line("Wood gathering has a cooldown checked by the world.");
  const space=canGatherTimber(b);
  if(!space)line("Make room for 2 wood before gathering.");
  const gather=button("Gather wood",()=>{if(!locked&&canUseTimber()&&canGatherTimber(b))submit({action:"GatherWood",args:[]});},locked||!space);gather.classList.add("estate-primary");section.append(gather);return;
 }
 if(workshopStation&&workshopStationId(atStation())!==workshopStation){line("Walk up to the selected workstation.");return;}
 if(tab==="manage"&&isModernSceneRealm(d.realm)){renderEstateManagement({doc,section,d,inv,role,locked,isAtRoom,submit,button,openCafeOffers});return;}
 if(!b?.workshopStock){line("Production inventory unavailable. Refresh your bag.");return;}
 const jobs=b.facilities?.Craftsman??[],station=workshopStation??workshopStationId(atStation()),now=Math.floor(Date.now()/1000);
 const canUse=()=>isAtRoom(room)&&!!station&&workshopStationId(atStation())===station&&(atOutdoor()??null)===(point??null);
 if(tab==="craft"&&station==="pickup"){const stats=make("div",undefined,"estate-production-stats");stats.append(make("span",b.used+"/"+b.capacity+" storage"));section.append(stats);}
 const choices=[];
 const isNFT=item=>!!catalog[item]?.nft||isModernSceneRealm(d.realm)&&item==="fence";
 const nftFence=item=>isModernSceneRealm(d.realm)&&item==="fence";
 const tile=(item,description,action,req=[],type="",key=item)=>{
  const row=make("article",undefined,"estate-recipe"),copy=make("div",undefined,"estate-recipe-copy"),top=make("div",undefined,"estate-recipe-title");
  if(item)row.append(artFor(item));top.append(make("strong",human(item)));if(type)top.append(make("small",type,"estate-recipe-tag"));copy.append(top,make("p",description));
  if(req.length){const needs=make("div",undefined,"estate-ingredients");for(const r of req){const chip=make("span",human(r.item)+" "+r.owned+"/"+r.required);chip.dataset.available=String(r.owned>=r.required);needs.append(chip);}copy.append(needs);}
  row.append(copy);
  if(action){const pick=button("Choose "+human(item),()=>setChoice(key));pick.className="estate-recipe-select";pick.setAttribute("aria-pressed",String(choice===key));row.append(pick);choices.push({key,item,action,row});}
  section.append(row);
 };
 const showChoice=()=>{
  if(!choices.length)return;const selected=choices.find(x=>x.key===choice)??choices.find(x=>!x.action.disabled)??choices[0];
  for(const entry of choices){entry.row.dataset.selected=String(entry===selected);entry.row.querySelector(".estate-recipe-select").setAttribute("aria-pressed",String(entry===selected));}
  if(choices.length===1)selected.row.querySelector(".estate-recipe-select").hidden=true;
  const bar=make("div",undefined,"estate-choice-action");bar.append(make("strong",human(selected.item)));selected.action.classList.add("estate-primary");bar.append(selected.action);section.insertBefore(bar,choices[0].row);
 };
 if(tab==="stock"){
  const group=workshopStockGroup(station,point);
  heading(point?.label??(group==="Materials & components"?"Material rack":group==="Finished goods"?"Finished goods":"Workshop storage"));const view=make("div");section.append(view);
  line(group==="Materials & components"?"Raw materials and components ready for crafting.":group==="Finished goods"?"Completed goods in your shared bag.":"View your shared workshop inventory.");
  renderWarehouse(view,d,{locked,canAct:()=>group?canUse():isAtRoom(room)&&["materials","storage"].includes(workshopStationId(atStation())),submit,doc,role,group,allowUpgrade:!group,equipment:group==="Materials & components"?null:equipment});return;
 }
 if(tab==="catalog"){renderWorkshopCatalogue({heading,tile,inv,isNFT});return;}
 heading(station==="pickup"?"Collect your work":station?"Production slots":"Choose a workbench");
 if(!jobs.length){line("Production stations unavailable.");return;}
 if(station==="pickup"){renderWorkshopPickup({jobs,tile,now,button,atStation,isAtRoom,room,submit,role,d,locked,isNFT,b,line,showChoice,appendBatch:action=>section.append(action),heading,canUse});return;}
 const slots=make("nav",undefined,"estate-production-slots");
 for(const [i,job] of jobs.entries()){const here=workshopJobHere(station,job,catalog,point,outdoor()),label="Slot "+(i+1)+": "+(!job.ready?"Free":here?(job.ready<=now?"Ready":"Working"):"Busy elsewhere"),a=button(label,()=>setSlot(i));a.setAttribute("aria-pressed",String(i===slot));slots.append(a);}
 section.append(slots);
 const job=jobs[slot];if(!job){line("Select a station.");return;}
 if(job.ready){if(!workshopJobHere(station,job,catalog,point,outdoor())){line("This slot is busy elsewhere. Choose a free slot or visit Pickup for completed products.");return;}tile(job.item,job.ready<=now?"Ready to collect":"Finishes in "+Math.max(0,job.ready-now)+"s",null,[],isNFT(job.item)?"NFT":"");line("Collect finished goods at Pickup.");return;}
 const entries=Object.entries(catalog).filter(([item,recipe])=>recipeAt(item,recipe));
 if(!entries.length){line("Walk to a marked production bench to craft equipment.");return;}
 heading("Recipes at this bench");
 for(const [item,recipe] of entries){const req=recipeInputs(recipe,inv),enough=req.every(x=>x.owned>=x.required),duplicate=!nftFence(item)&&recipe.nft&&jobs.some(j=>j.ready&&j.item===item);
  tile(item,"Base time: "+recipe.seconds+"s (actual time may vary)",button(duplicate?"In progress":!enough?"Missing items":"Craft",()=>{if(!locked&&canUse()&&recipeAt(item,recipe))submit({action:"StartCraft",args:[slot,item]});},locked||!enough||duplicate),req,isNFT(item)?"NFT":"");
 }
 showChoice();
 if(isModernSceneRealm(d.realm)&&b.primary==="Craftsman"&&!point&&station==="parts"&&entries.some(([item])=>item==="parts")&&(choice===null||choice==="parts")){
  const batch=partsBatch(jobs,slot,inv.wood);
  if(batch)section.append(button("Craft "+batch.count+" parts",()=>{const fresh=partsBatch(jobs,slot,inv.wood);if(!locked&&fresh?.mask===batch.mask&&isAtRoom(room)&&!atOutdoor()&&workshopStationId(atStation())==="parts")submit({action:"StartCraftBatch",args:["parts",batch.mask]});},locked));
 }
}