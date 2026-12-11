import {renderEstateManagement} from "./estate-management-ui.mjs";
import {isModernSceneRealm} from "../chain/scene-realm.mjs";
// Render V0.1.2 production only. All writes go through the existing wallet/session controller.
import {chefRecipes,craftsmanRecipes,recipeInputs,collectProduction} from "../chain/production-v012-catalog.mjs";
import {workshopStationId} from "../professions/craftsman/workshop-scene.mjs";
import {estateRecipeAt} from "./estate-landscape.mjs";
const human=item=>item.replace(/([a-z])([A-Z])/g,"$1 $2").replace(/^./,c=>c.toUpperCase());
export function renderEstateProduction({doc,body,d,inv,role,tab,slot,setSlot,setTab,locked,atStation,isAtRoom,submit,artFor,button,renderWarehouse,render,choice=null,setChoice=()=>{},equipment=null,atOutdoor=()=>null,outdoor=()=>[]}){
 const chef=role==="Chef",room=chef?"well":"workshop",catalog=chef?chefRecipes:craftsmanRecipes,b=d.business;
 const section=doc.createElement("section");section.className="estate-production";
 const make=(tag,text,cls)=>{const e=doc.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;};
 const point=atOutdoor(),recipeAt=(item,r)=>estateRecipeAt(item,r,atOutdoor(),outdoor());
 if(point)tab=point.tab??(chef?"cook":"craft");
 const nav=make("nav",undefined,"estate-production-tabs");
 for(const [id,label] of [...(chef?[["cook","Recipes"],["food","Meals"],["drinks","Drinks"],["stock","Pantry"]]:[["craft","Workshop"],["stock","Materials"],["catalog","Catalogue"]]),...(isModernSceneRealm(d.realm)?[["manage","Manage"]]:[])]){if(point&&id!==tab)continue;const a=button(label,()=>setTab(id));a.setAttribute("aria-pressed",String(tab===id));nav.append(a);}section.append(nav);body.append(section);
 const line=(text,cls)=>section.append(make("p",text,cls));
 const heading=(text)=>section.append(make("h3",text));
 if(!isAtRoom(room)){line("Walk inside to use your workplace.");return;}
 if(tab==="manage"&&isModernSceneRealm(d.realm)){renderEstateManagement({doc,section,d,inv,role,locked,isAtRoom,submit,button});return;}
 if(!b||!(chef?b.kitchenStock:b.workshopStock)){line("Production inventory unavailable. Refresh your bag.");return;}
 const jobs=chef?(b.mealJobs??[]).slice(0,b.facilities?.Chef?.length??0):b.facilities?.Craftsman??[];
 const station=workshopStationId(atStation()),now=Math.floor(Date.now()/1000);
 if(tab!=="stock"){const stats=make("div",undefined,"estate-production-stats");stats.append(make("span",b.used+"/"+b.capacity+" storage"));section.append(stats);}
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
 if(chef&&(tab==="food"||tab==="drinks")){
  heading(tab==="food"?"Meals from your pantry":"Drinks from your pantry");
  const names=Object.keys(catalog).filter(k=>(catalog[k].station==="drink")===(tab==="drinks")&&(inv[k]??0)>0);
  if(!names.length)line("Nothing prepared yet. Cook a meal or drink from the recipe book.");
  for(const item of names)tile(item,(inv[item]??0)+" available",button(tab==="food"?"Eat":"Drink",()=>{if(isAtRoom(room))submit({action:"EatFood",args:[item]});},locked));
  const recovery=tab==="food"?"basicMeal":"water",fallback=button(tab==="food"?"Eat basic meal":"Drink water",()=>{if(isAtRoom(room))submit({action:"Recover",args:[recovery]});},locked);if(!choices.length)fallback.classList.add("estate-primary");showChoice();section.append(fallback);return;
 }
 if(!chef&&tab==="catalog"){heading("Equipment catalogue");for(const [item,r] of Object.entries(catalog))tile(item,r.seconds+"s at "+human(r.station),null,recipeInputs(r,inv),isNFT(item)?"NFT":"");return;}
 heading(point?point.label:chef?"Cooking stations":station==="pickup"?"Pickup counter":station?human(station)+" bench":"Production");
 if(!jobs.length){line("Production stations unavailable.");return;}
 if(!chef&&station==="pickup"){
  for(const [i,j] of jobs.entries())if(j.ready)tile(j.item,"Slot "+(i+1)+": "+(j.ready<=now?"Ready to collect":"In production"),button("Collect",()=>{if(workshopStationId(atStation())==="pickup"&&isAtRoom(room))submit(collectProduction(role,j.item,i,d.realm));},locked||j.ready>now||(!isNFT(j.item)&&b.used>=b.capacity)),[],isNFT(j.item)?"NFT":"","pickup:"+i);
  if(!choices.length)line("Nothing to collect yet. Start crafting at a workbench.");
  showChoice();return;
 }
 const slots=make("nav",undefined,"estate-production-slots");for(const [i,j] of jobs.entries()){const a=button("Station "+(i+1)+": "+(!j.ready?"Free":j.ready<=now?"Ready":"Working"),()=>setSlot(i));a.setAttribute("aria-pressed",String(i===slot));slots.append(a);}section.append(slots);

 const job=jobs[slot];if(!job){line("Select a station.");return;}
 if(job.ready){tile(job.item,job.ready<=now?"Ready to collect":"Finishes in "+Math.max(0,job.ready-now)+"s",chef?button("Collect",()=>{if(isAtRoom(room)&&(!atOutdoor()||recipeAt(job.item,catalog[job.item])))submit(collectProduction(role,job.item,slot,d.realm));},locked||job.ready>now||b.used>=b.capacity||!!point&&!recipeAt(job.item,catalog[job.item])):null,[],isNFT(job.item)?"NFT":"");if(!chef)line("Collect finished goods at Pickup.");else showChoice();return;}
 if(chef&&!point){const next=b.kitchenStock.nextWater;section.append(button("Gather recipe water",()=>{if(isAtRoom(room))submit({action:"GatherKitchenWater",args:[]});},locked||now<next||b.used>=b.capacity));}
 const entries=Object.entries(catalog).filter(([item,r])=>(chef||r.station===station)&&recipeAt(item,r));
 if(!entries.length){line("Walk to a marked production bench to craft equipment.");return;}
 heading(chef?"Choose a recipe":"Recipes at this bench");
 for(const [item,r] of entries){const req=recipeInputs(r,inv),enough=req.every(x=>x.owned>=x.required),duplicate=!nftFence(item)&&r.nft&&jobs.some(j=>j.ready&&j.item===item);
  tile(item,r.seconds+"s base time",button(duplicate?"In progress":!enough?"Missing items":chef?"Cook":"Craft",()=>{if(isAtRoom(room)&&recipeAt(item,r)&&(chef||workshopStationId(atStation())===r.station))submit({action:chef?"StartRecipe":"StartCraft",args:[slot,item]});},locked||!enough||duplicate),req,isNFT(item)?"NFT":"");
 }
 showChoice();
}
