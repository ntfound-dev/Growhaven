import {WORKSHOP_RECIPES,workshopStationId,workshopCanCraft} from "./workshop-scene.mjs?v=workshop50";

// Earlier-world workshop presentation; transaction authorization remains with the caller.
export function renderWorkshopPanel({doc,body,d,inv,selected,full,locked,isAtRoom,submit,section,line,button,render,renderWarehouse,itemName,chefNav,chefTile,state,atWorkshopStation}){
  if(full&&selected.id==="workshop"){
   const physical=workshopStationId(atWorkshopStation()),current=physical===state.workshopStation?physical:null,infoStation=current?WORKSHOP_RECIPES[current]:null;
   const inside=isAtRoom("workshop"),outdoor=current==="yard-saw"||current==="yard-fence";
   if(!inside&&!outdoor){line(body,"Walk to a workbench inside the workshop.");return;}
   const canUse=(id)=>isAtRoom("workshop")&&workshopStationId(atWorkshopStation())===id;
   const stockPoint=()=>isAtRoom("workshop")&&["materials","storage"].includes(workshopStationId(atWorkshopStation()));
   const b=d.business,info=d.workshop??(b?.facilities?.Craftsman?{jobs:b.facilities.Craftsman,terms:b.terms}:null);
   chefNav([["craft","Production"],["stock","Warehouse"],["catalog","Catalog"]],state.workshopTab,v=>{state.workshopTab=v;});
   if(state.workshopTab==="stock"){const sec=section("Workshop warehouse");sec.className="chef-content";line(sec,stockPoint()?"Shared materials and finished goods.":"Move to the material rack or finished-goods shelf to manage stock.");const view=doc.createElement("div");sec.append(view);renderWarehouse(view,d,{locked,canAct:stockPoint,submit:c=>{if(stockPoint())void submit(c);},doc});return;}
   if(state.workshopTab==="catalog"){const sec=section("Equipment catalogue");sec.className="chef-content";line(sec,"Additional equipment requires the next contract release.");for(const [key,station] of Object.entries(WORKSHOP_RECIPES)){if(!station.live.length&&!station.planned.length)continue;const group=doc.createElement("div");group.className="workshop-catalog-group";chefTile(group,null,station.title,[...station.live.map(item=>itemName(item)+" (available)"),...station.planned].join(" · "),null);sec.append(group);}return;}
   const sec=section(infoStation?.title??"Choose a work station");sec.className="chef-content village-kitchen";
   if(!info||!b){line(sec,"Workshop state unavailable. Sync your bag.");return;}
   line(sec,inv.coins+" Coin · "+b.used+"/"+b.capacity+" storage");
   const jobs=info.jobs;
   if(current==="pickup"){
    line(sec,"Collect completed products here.");
    let active=0;for(const [i,job] of jobs.entries()){if(!job.ready)continue;active++;const ready=job.ready<=Math.floor(Date.now()/1000);chefTile(sec,job.item,itemName(job.item),"Slot "+(i+1)+(ready?" · Ready to collect":" · Crafting"),button(ready?"Collect":"Crafting",()=>{if(canUse("pickup"))void submit({action:"FinishCraft",args:[i]});},locked||!ready||b.used>=b.capacity||!canUse("pickup")));}
    if(!active)line(sec,"No active production.");return;
   }
   if(current==="materials"||current==="storage"){line(sec,"Open the Warehouse tab to store or retrieve goods.");sec.append(button("Open warehouse",()=>{state.workshopTab="stock";render();}));return;}
   if(!infoStation){line(sec,"Walk to Tools, Woodworking, Assembly or Furniture to start production. Use the Pickup counter to collect completed goods.");
    for(const [i,job] of jobs.entries())if(job.ready)chefTile(sec,job.item,itemName(job.item),"Slot "+(i+1)+(job.ready<=Math.floor(Date.now()/1000)?" · Ready at pickup":" · Crafting"),null);
    if(b.primary==="Craftsman"&&b.rules)sec.append(button("Upgrade workshop · "+b.rules.facilityCost+" Coin",()=>{if(isAtRoom("workshop"))void submit({action:"UpgradeFacility",args:["Craftsman"]});},locked||jobs.length>=b.rules.maxFacility||inv.coins<b.rules.facilityCost));return;}
   const licensed=b.primary==="Craftsman"||b.secondary==="Craftsman",costs={tool:{wood:3},fence:{wood:2},parts:{wood:2},furniture:{wood:3,parts:1}};
   if(infoStation.live.length){
    const available=jobs.map((job,i)=>({job,i})).filter(({job})=>!job.ready);if(!available.some(({i})=>i===state.workshopSlot))state.workshopSlot=available[0]?.i??0;
    line(sec,"Choose a free production slot. All stations share your licensed capacity.");
    const slots=doc.createElement("nav");slots.className="chef-tabs";slots.setAttribute("aria-label","Production slots");
    for(const [i,job] of jobs.entries()){const btn=button("Slot "+(i+1)+(job.ready?" · Busy":""),()=>{state.workshopSlot=i;render();},!!job.ready);btn.setAttribute("aria-pressed",String(state.workshopSlot===i));slots.append(btn);}sec.append(slots);
    if(!available.length)line(sec,"All slots are occupied. Collect completed goods at Pickup.");
    for(const item of infoStation.live){const req=Object.entries(costs[item]),fee=b.secondary==="Craftsman"&&state.workshopSlot>0?(info.terms?.fee??Infinity):0,enough=req.every(([key,n])=>(inv[key]??0)>=n)&&inv.coins>=fee,allowed=item!=="furniture"||licensed;
     const action=button(!allowed?"Craftsman required":!available.length?"No free slot":!enough?"Missing materials":"Craft",()=>{if(canUse(current)&&workshopCanCraft(current,item)&&!jobs[state.workshopSlot]?.ready)void submit({action:"StartCraft",args:[state.workshopSlot,item]});},locked||!enough||!allowed||!available.length||!canUse(current));
     chefTile(sec,item,itemName(item),req.map(([key,n])=>itemName(key)+" "+(inv[key]??0)+"/"+n).join(" · ")+" · 60s"+(fee>0&&Number.isFinite(fee)?" · "+fee+" Coin":""),action);
    }
   }
   if(infoStation.planned.length){const future=doc.createElement("div");future.className="workshop-catalog-group";line(future,"Planned recipes · not available on the current realm.");for(const name of infoStation.planned)chefTile(future,null,name,"Next contract release",null);sec.append(future);}
  }
}
