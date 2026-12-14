import {renderChefPantry} from "../professions/chef/pantry-panel.mjs";
import {chefWorkstation,chefRecipeStationLabel} from "../professions/chef/chef-workstations.mjs";
import {renderWorkshopCatalogue,renderWorkshopPickup} from "../professions/craftsman/workshop-output-panel.mjs";
import {partsBatch} from "../professions/craftsman/workshop-batch.mjs";
import {renderEstateManagement} from "./estate-management-ui.mjs";
import {isModernSceneRealm} from "../chain/scene-realm.mjs";
// Render V0.1.2 production only. All writes go through the existing wallet/session controller.
import {chefRecipes,craftsmanRecipes,recipeInputs,collectProduction} from "../chain/production-v012-catalog.mjs";
import {workshopStationId} from "../professions/craftsman/workshop-scene.mjs";
import {estateRecipeAt} from "./estate-landscape.mjs";
const human=item=>item.replace(/([a-z])([A-Z])/g,"$1 $2").replace(/^./,c=>c.toUpperCase());
const chefStationNames=Object.freeze({stove:"Stove",oven:"Oven",prep:"Prep table",drink:"Drinks counter"});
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
 const {doc,body,d,inv,chefStation,slot,setSlot,locked,isAtRoom,submit,artFor,button,renderWarehouse,choice=null,setChoice=()=>{},equipment=null,atOutdoor=()=>null,outdoor=()=>[],openCafeOffers=()=>false}=options;
 const section=doc.createElement("section");section.className="estate-production chef-workstation-panel";
 const make=(tag,text,cls)=>{const e=doc.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;};
 const line=(text,cls)=>section.append(make("p",text,cls)),heading=text=>section.append(make("h3",text));
 const workstation=chefWorkstation(chefStation);body.append(section);
 if(!workstation){heading("Kitchen");line("Walk up to a kitchen appliance to open its own panel.","chef-station-hint");return;}
 section.dataset.chefStation=workstation.id;
 if(!isAtRoom("well")){line("Walk inside the kitchen to use this appliance.");return;}
 const b=d?.business;if(!b?.kitchenStock){line("Kitchen inventory unavailable. Refresh your bag.");return;}
 const jobs=(b.mealJobs??[]).slice(0,b.facilities?.Chef?.length??0),now=Math.floor(Date.now()/1000);
 if(workstation.kind==="service"){if(isModernSceneRealm(d.realm))renderEstateManagement({doc,section,d,inv,role:"Chef",locked,isAtRoom,submit,button,openCafeOffers});else line("Cafe service management is not available in this release.");return;}
 if(workstation.kind==="pantry"||workstation.kind==="storage"){
  line(workstation.kind==="pantry"?"Ingredient stock is shared with the kitchen pantry.":"This shelf uses the shared kitchen warehouse.");
  const view=make("div");section.append(view);renderWarehouse(view,d,{locked,canAct:()=>isAtRoom("well"),submit,doc,role:"Chef",equipment});return;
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
  heading("Meals to enjoy");renderChefPantry({tab:"food",inv,heading,line,tile,button,isAtRoom,room:"well",submit,locked,choices,showChoice,section});line("Prepared drinks are available at the Coffee Machine.");return;
 }
 if(workstation.kind==="water"){
  heading("Recipe water");const amount=b.kitchenStock.stock?.water??b.stock?.water??0,next=b.kitchenStock.nextWater??0,wait=Math.max(0,next-now);
  line("Stored water: "+amount);line(wait?"Ready to collect in "+wait+" seconds.":"Water can be collected now.");
  section.append(button(wait?"Water is not ready":"Collect recipe water",()=>{if(isAtRoom("well"))submit({action:"GatherKitchenWater",args:[]});},locked||!!wait||b.used>=b.capacity));return;
 }
 if(workstation.kind!=="recipe"){line("This appliance has no available action in this release.");return;}
 const point=atOutdoor(),recipeAt=(item,recipe)=>estateRecipeAt(item,recipe,point,outdoor());
 const entries=Object.entries(chefRecipes).filter(([item,recipe])=>recipe.station===workstation.station&&recipeAt(item,recipe));
 const fixedSlot=Number.isInteger(workstation.slot)?workstation.slot:null,activeSlot=fixedSlot??slot;
 if(!jobs.length){line("No cooking stations are available. Visit the Service Counter to review the kitchen.");return;}
 if(fixedSlot===null){line("Choose an available cooking slot.");const slots=make("nav",undefined,"estate-production-slots");
  for(const [i,job] of jobs.entries()){const a=button(chefSlotLabel(job,i,now),()=>setSlot(i));a.setAttribute("aria-pressed",String(i===activeSlot));slots.append(a);}section.append(slots);
 }else line("Production slot "+(fixedSlot+1));
 if(!Number.isInteger(activeSlot)||activeSlot<0||activeSlot>=jobs.length){line("This stove is not active yet. Kitchen capacity can be reviewed at the Service Counter.");return;}
 const job=jobs[activeSlot];
 if(job?.ready){const jobStation=chefRecipes[job.item]?.station;if(jobStation!==workstation.station){line("This slot is busy at the "+chefRecipeStationLabel(jobStation)+". Choose another free slot.");return;}
  const ready=job.ready<=now;tile(job.item,ready?"Ready to collect":"Cooking · finishes in "+Math.max(1,job.ready-now)+" seconds",ready?button("Collect meal",()=>{if(isAtRoom("well")&&recipeAt(job.item,chefRecipes[job.item]))submit(collectProduction("Chef",job.item,activeSlot,d.realm));},locked||b.used>=b.capacity||!recipeAt(job.item,chefRecipes[job.item])):null);return;
 }
 if(!entries.length){line(workstation.station==="drink"&&!point?"Drink recipes are prepared at the Drinks Pavilion outside.":"No recipes are available at this appliance in this release.");return;}
 heading("Available recipes");
 for(const [item,recipe] of entries){const req=recipeInputs(recipe,inv),enough=req.every(x=>x.owned>=x.required),duplicate=jobs.some(j=>j.ready&&j.item===item);
  tile(item,recipe.seconds+" seconds",button(duplicate?"In progress":!enough?"Missing ingredients":"Cook",()=>{if(isAtRoom("well")&&recipeAt(item,recipe))submit({action:"StartRecipe",args:[activeSlot,item]});},locked||!enough||duplicate),req);
 }
 showChoice();
}

export function renderEstateProduction({doc,body,d,inv,role,tab,slot,setSlot,setTab,locked,atStation,isAtRoom,submit,artFor,button,renderWarehouse,render,choice=null,setChoice=()=>{},equipment=null,atOutdoor=()=>null,outdoor=()=>[],openCafeOffers=()=>false,chefStation=null}){
 if(role==="Chef"){renderChefWorkstation({doc,body,d,inv,chefStation,slot,setSlot,locked,isAtRoom,submit,artFor,button,renderWarehouse,render,choice,setChoice,equipment,atOutdoor,outdoor,openCafeOffers});return;}

 const chef=role==="Chef",room=chef?"well":"workshop",catalog=chef?chefRecipes:craftsmanRecipes,b=d.business;
 const section=doc.createElement("section");section.className="estate-production";
 const make=(tag,text,cls)=>{const e=doc.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;};
 const point=atOutdoor(),recipeAt=(item,r)=>estateRecipeAt(item,r,atOutdoor(),outdoor());
 if(point)tab=point.tab??(chef?"cook":"craft");
 if(chef){
  const rows=chefNeedRows(d?.needs);
  if(rows.length){
   const needs=make("section",undefined,"chef-needs-panel"),head=make("div",undefined,"chef-needs-heading"),grid=make("div",undefined,"chef-needs-grid");
   head.append(make("strong","Character needs"),make("span","Live values"));
   for(const row of rows){
    const cell=make("div",undefined,"chef-need"),name=make("span",row.label),meter=doc.createElement("meter"),value=make("strong",row.value+"/100");
    meter.min=0;meter.max=100;meter.value=row.value;meter.setAttribute("aria-label",row.label);
    if(row.value<=25)cell.dataset.low="true";
    cell.append(name,meter,value);grid.append(cell);
   }
   needs.append(head,grid);section.append(needs);
  }
 }
 const nav=make("nav",undefined,"estate-production-tabs"+(chef?" chef-production-tabs":""));
 for(const [id,label] of [...(chef?[["cook","Recipes"],["food","Meals"],["drinks","Drinks"],["stock","Pantry"]]:[["craft","Workshop"],["stock","Materials"],["catalog","Catalogue"]]),...(isModernSceneRealm(d.realm)?[["manage","Manage"]]:[])]){if(point&&id!==tab)continue;const a=button(label,()=>setTab(id));a.setAttribute("aria-pressed",String(tab===id));nav.append(a);}section.append(nav);body.append(section);
 const line=(text,cls)=>section.append(make("p",text,cls));
 const heading=(text)=>section.append(make("h3",text));
 if(!isAtRoom(room)){line("Walk inside to use your workplace.");return;}
 if(tab==="manage"&&isModernSceneRealm(d.realm)){renderEstateManagement({doc,section,d,inv,role,locked,isAtRoom,submit,button,openCafeOffers});return;}
 if(!b||!(chef?b.kitchenStock:b.workshopStock)){line("Production inventory unavailable. Refresh your bag.");return;}
 const jobs=chef?(b.mealJobs??[]).slice(0,b.facilities?.Chef?.length??0):b.facilities?.Craftsman??[];
 const station=workshopStationId(atStation()),now=Math.floor(Date.now()/1000);
 if(tab!=="stock"){
  const stats=make("div",undefined,"estate-production-stats");
  stats.append(make("span",chef?"Storage "+b.used+"/"+b.capacity:b.used+"/"+b.capacity+" storage"));
  if(chef){
   const ready=jobs.filter(j=>j.ready&&j.ready<=now).length,working=jobs.filter(j=>j.ready>now).length,free=jobs.filter(j=>!j.ready).length;
   stats.append(make("span",free+" free · "+working+" cooking · "+ready+" ready","chef-queue-summary"));
  }
  section.append(stats);
 }
 const choices=[];
 const isNFT=item=>!!catalog[item]?.nft||isModernSceneRealm(d.realm)&&!chef&&item==="fence";
 const nftFence=item=>isModernSceneRealm(d.realm)&&!chef&&item==="fence";
 const tile=(item,description,action,req=[],type="",key=item)=>{
  const row=make("article",undefined,"estate-recipe"),copy=make("div",undefined,"estate-recipe-copy"),top=make("div",undefined,"estate-recipe-title");
  if(item)row.append(artFor(item));top.append(make("strong",human(item)));if(type)top.append(make("small",type,"estate-recipe-tag"));copy.append(top,make("p",description));
  if(req.length){const needs=make("div",undefined,"estate-ingredients");for(const r of req){const chip=make("span",human(r.item)+" "+r.owned+"/"+r.required);chip.dataset.available=String(r.owned>=r.required);needs.append(chip);}copy.append(needs);}
  row.append(copy);
  if(action){const pick=button("Choose "+human(item),()=>setChoice(key));pick.className="estate-recipe-select";pick.setAttribute("aria-pressed",String(choice===key));row.append(pick);choices.push({key,item,action,row});}
  section.append(row);
 };
 // One selected recipe gets the main action. Original handlers and disabled checks are retained.
 const showChoice=()=>{
  if(!choices.length)return;
  const selected=choices.find(x=>x.key===choice)??choices.find(x=>!x.action.disabled)??choices[0];
  for(const entry of choices){entry.row.dataset.selected=String(entry===selected);entry.row.querySelector(".estate-recipe-select").setAttribute("aria-pressed",String(entry===selected));}
  if(choices.length===1)selected.row.querySelector(".estate-recipe-select").hidden=true;
  const bar=make("div",undefined,"estate-choice-action");bar.append(make("strong",human(selected.item)));selected.action.classList.add("estate-primary");bar.append(selected.action);
  section.insertBefore(bar,choices[0].row);
 };
 if(tab==="stock"){
  heading(point?.label??(chef?"Pantry":"Workshop storage"));
  const view=make("div");section.append(view);renderWarehouse(view,d,{locked,canAct:()=>isAtRoom(room)&&(chef||["materials","storage"].includes(workshopStationId(atStation()))),submit,doc,role,equipment});return;
 }
 if(chef&&(tab==="food"||tab==="drinks")){renderChefPantry({tab,inv,heading,line,tile,button,isAtRoom,room,submit,locked,choices,showChoice,section});return;}
 if(!chef&&tab==="catalog"){renderWorkshopCatalogue({heading,tile,inv,isNFT});return;}
 heading(point?point.label:chef?"Production queue":station==="pickup"?"Pickup counter":station?human(station)+" bench":"Production");
 if(!jobs.length){line("Production stations unavailable.");return;}
 if(!chef&&station==="pickup"){renderWorkshopPickup({jobs,tile,now,button,atStation,isAtRoom,room,submit,role,d,locked,isNFT,b,choices,line,showChoice,appendBatch:action=>section.append(action)});return;}
 const slots=make("nav",undefined,"estate-production-slots");for(const [i,j] of jobs.entries()){const label=chef?chefSlotLabel(j,i,now):"Station "+(i+1)+": "+(!j.ready?"Free":j.ready<=now?"Ready":"Working"),a=button(label,()=>setSlot(i));a.setAttribute("aria-pressed",String(i===slot));slots.append(a);}section.append(slots);

 const job=jobs[slot];if(!job){line("Select a station.");return;}
 if(job.ready){tile(job.item,job.ready<=now?"Ready to collect":"Finishes in "+Math.max(0,job.ready-now)+"s",chef?button("Collect",()=>{if(isAtRoom(room)&&(!atOutdoor()||recipeAt(job.item,catalog[job.item])))submit(collectProduction(role,job.item,slot,d.realm));},locked||job.ready>now||b.used>=b.capacity||!!point&&!recipeAt(job.item,catalog[job.item])):null,[],isNFT(job.item)?"NFT":"");if(!chef)line("Collect finished goods at Pickup.");else showChoice();return;}
 if(chef&&!point){const next=b.kitchenStock.nextWater;section.append(button("Gather recipe water",()=>{if(isAtRoom(room))submit({action:"GatherKitchenWater",args:[]});},locked||now<next||b.used>=b.capacity));}
 const entries=Object.entries(catalog).filter(([item,r])=>(chef||r.station===station)&&recipeAt(item,r));
 if(!entries.length){line("Walk to a marked production bench to craft equipment.");return;}
 heading(chef?"Choose a recipe":"Recipes at this bench");
 for(const [item,r] of entries){const req=recipeInputs(r,inv),enough=req.every(x=>x.owned>=x.required),duplicate=!nftFence(item)&&r.nft&&jobs.some(j=>j.ready&&j.item===item);
  tile(item,chef?(chefStationNames[r.station]??"Kitchen")+" · "+r.seconds+"s":r.seconds+"s base time",button(duplicate?"In progress":!enough?"Missing items":chef?"Cook":"Craft",()=>{if(isAtRoom(room)&&recipeAt(item,r)&&(chef||workshopStationId(atStation())===r.station))submit({action:chef?"StartRecipe":"StartCraft",args:[slot,item]});},locked||!enough||duplicate),req,isNFT(item)?"NFT":"");
 }
 showChoice();
 // Keep the ordinary recipe action and offer an explicit batch alternative
 // only for parts at the correct bench on a supported primary workshop.
 if(!chef&&isModernSceneRealm(d.realm)&&b.primary==="Craftsman"&&!point&&station==="parts"&&entries.some(([item])=>item==="parts")&&(choice===null||choice==="parts")){
  const batch=partsBatch(jobs,slot,inv.wood);
  if(batch)section.append(button("Craft "+batch.count+" parts",()=>{
   const fresh=partsBatch(jobs,slot,inv.wood);
   if(!locked&&fresh?.mask===batch.mask&&isAtRoom(room)&&!atOutdoor()&&workshopStationId(atStation())==="parts")submit({action:"StartCraftBatch",args:["parts",batch.mask]});
  },locked));
 }
}
