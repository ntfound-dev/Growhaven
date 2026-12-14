import {marketArt} from "../../market/market-art.mjs";
import {productionTime} from "./ranch-care-view.mjs";
export function breedingRequirements(kind){return kind==="hen"?{coins:6,item:"eggs",label:"Egg",duration:"1 hour"}:{coins:12,item:"cattleFeed",label:"Cattle feed",duration:"24 hours"};}
export function breedingBlock({kind,animals,stock,capacity,coins}){
 const req=breedingRequirements(kind);
 if(Number.isInteger(capacity)&&animals.length>=capacity)return "No free animal slot";
 if(Number.isFinite(coins)&&coins<req.coins)return "Need "+req.coins+" Coin";
 if(stock&&Number(stock[req.item]??0)<1)return "Need 1 "+req.label.toLowerCase();
 return null;
}
export function breedingIssues({kind,animals,stock,capacity,coins},{female=true,male=true}={}){
 const req=breedingRequirements(kind),issues=[];
 if(!female)issues.push("No healthy adult female available");
 if(!male)issues.push("No healthy adult male available");
 if(Number.isInteger(capacity)&&animals.length>=capacity)issues.push("No free animal slot");
 if(Number.isFinite(coins)&&coins<req.coins)issues.push("Need "+req.coins+" Coin");
 if(stock&&Number(stock[req.item]??0)<1)issues.push("Need 1 "+req.label.toLowerCase());
 return issues;
}
export function mountBreeding({parent,data,now,submit,eligible,add}){
 const b=data.breeding,kind=data.kind,species=kind==="hen"?"Hen":"Cow",req=breedingRequirements(kind);
 if(b.ready){
  add(parent,"p","Parents #"+b.mother+" and #"+b.father,"animal-state-note");
  const state=add(parent,"p",productionTime(b.ready,now),"ranch-production-state");
  if(b.ready>now)state.dataset.ranchReady=String(b.ready);
  const actions=add(parent,"div","","ranch-care-grid"),button=add(actions,"button","Collect offspring","animal-care-action ranch-primary");button.type="button";button.disabled=b.ready>now;
  // The collection control becomes enabled at the authoritative ready time.
  button.dataset.ranchUnlock=String(b.ready);button.onclick=()=>{if(!button.disabled)submit({action:"FinishLivestockBreeding",args:[kind]});};
  return;
 }
 const options=data.animals.filter(a=>eligible(a,now,kind));
 const parents=["female","male"].map(sex=>{
  const row=add(parent,"div","","ranch-parent-row"),img=add(row,"img","","ranch-item-art");img.src="./assets/nft/"+kind+".svg";img.alt="";
  const copy=add(row,"div","","ranch-stock-copy");add(copy,"strong",sex==="female"?"Mother":"Father");
  const select=add(copy,"select","");select.setAttribute("aria-label",sex==="female"?"Mother":"Father");
  const candidates=options.filter(a=>a.growth.sex===sex);
  if(!candidates.length){const o=add(select,"option","No eligible "+(sex==="female"?"mother":"father"));o.value="";select.disabled=true;}
  for(const a of candidates){const o=add(select,"option",species+" #"+a.id+" · "+a.status.health+" health");o.value=String(a.id);}
  return {select,candidates};
 });
 const cost=add(parent,"div","","ranch-breeding-cost");
 for(const [item,label,amount] of [["coins","Coin",req.coins],[req.item,req.label,1]]){
  const row=add(cost,"div","","ranch-ingredient"),img=add(row,"img","","ranch-item-art");img.src=marketArt(item);img.alt="";add(row,"span",label);add(row,"strong",String(amount));
 }
 add(parent,"p",req.duration+" · Requires healthy adult parents","animal-state-note");
 const issues=breedingIssues({kind,animals:data.animals,stock:data.feedStock,capacity:data.speciesCapacity,coins:data.coins},{female:parents[0].candidates.length>0,male:parents[1].candidates.length>0});
 const reason=issues.join(" · ");
 if(reason)add(parent,"p",reason,"ranch-care-warning");
 const actions=add(parent,"div","","ranch-care-grid"),button=add(actions,"button","Start breeding","animal-care-action ranch-primary");button.type="button";button.disabled=!!reason;
 button.onclick=()=>{const [mother,father]=parents.map(p=>Number(p.select.value));if(!button.disabled&&mother!==father&&parents[0].candidates.some(a=>a.id===mother)&&parents[1].candidates.some(a=>a.id===father))submit({action:"StartLivestockBreeding",args:[mother,father]});};
 add(parent,"p","Confirm breeding in Adena. Find breeding animals at the Livestock Exchange.","animal-state-note");
}
export function mountAnnexPicker(root,rows,label,add){
 if(rows.length<2)return ()=>{};
 const select=add(root,"select","","ranch-annex-picker");select.setAttribute("aria-label","Choose "+label.toLowerCase());
 for(const {id,title} of rows){const o=add(select,"option",title);o.value=String(id);}
 const sections=new Map();
 const refresh=()=>{for(const [id,section] of sections)section.hidden=String(id)!==select.value;};
 select.onchange=refresh;
 return (id,section)=>{sections.set(id,section);refresh();};
}

export function mountRanchPanelTabs(root,add){
 const nav=add(root,"div","","ranch-panel-tabs");nav.setAttribute("role","tablist");nav.setAttribute("aria-label","Animal management");
 const care=add(root,"div","","ranch-panel-view");care.id="ranch-panel-care";care.dataset.ranchPanel="care";care.setAttribute("role","tabpanel");
 const breeding=add(root,"div","","ranch-panel-view");breeding.id="ranch-panel-breeding";breeding.dataset.ranchPanel="breeding";breeding.setAttribute("role","tabpanel");breeding.hidden=true;
 const buttons={care:add(nav,"button","Animal care","ranch-panel-tab"),breeding:add(nav,"button","Breeding","ranch-panel-tab")};
 for(const [name,button] of Object.entries(buttons)){button.type="button";button.setAttribute("role","tab");button.setAttribute("aria-controls","ranch-panel-"+name);}
 function show(name){const isBreeding=name==="breeding";care.hidden=isBreeding;breeding.hidden=!isBreeding;for(const [key,button] of Object.entries(buttons)){const active=key===name;button.setAttribute("aria-selected",String(active));button.classList.toggle("is-active",active);}}
 buttons.care.onclick=()=>show("care");buttons.breeding.onclick=()=>show("breeding");show("care");
 return {care,breeding,show};
}
