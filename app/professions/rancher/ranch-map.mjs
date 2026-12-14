import {CATTLE_BARN,CHICKEN_RUN,APIARY,COW_STALLS,HEN_HOUSE,HEN_FEED,HEN_WATER,BEE_HIVES,BEE_WATER,RANCH_GATES,RANCH_PROCESS_STATIONS,RANCH_APPROACHES,ranchFenceSegments} from "./ranch-layout.mjs";
const district=(s,name)=>({...s,name,kind:"barn",labelInside:true});
export function ranchMapFeatures({productionStations=false,annexes=[],gateProgress={}}={}){
 const places=[district(CATTLE_BARN,"Cattle barn"),district(CHICKEN_RUN,"Chicken coop"),district(APIARY,"Apiary"),...annexes.map(a=>({id:"annex-"+a.kind,name:a.label,x:a.x,z:a.z,w:a.w,d:a.d,kind:"annex",labelInside:true}))];
 if(productionStations)for(const s of RANCH_PROCESS_STATIONS)places.push({id:s.zone,name:s.zone==="compost"?"Compost":s.label,x:s.fixtureX,z:s.fixtureZ,w:s.w,d:s.d,kind:"production",labelSide:"north"});
 const fittings=[...COW_STALLS.map(s=>({...s,kind:"stall"})),{...HEN_HOUSE,kind:"shed"},{...HEN_FEED,kind:"feed"},{...HEN_WATER,kind:"water"},...BEE_HIVES.map(h=>({...h,kind:"hive"})),{...BEE_WATER,kind:"water"}];
 const fences=[CATTLE_BARN,CHICKEN_RUN,APIARY].flatMap(ranchFenceSegments);
 const gates=RANCH_GATES.map(g=>({id:g.id,x:g.x,z:g.z,w:g.width,d:.35,open:(gateProgress[g.id]??0)>=.97}));
 return {places,fittings,fences,gates};
}

export function ranchGuideDestinations({productionStations=false,annexes=[],portal}={}){
 const destinations=RANCH_APPROACHES.map((p,i)=>({id:["cattle","chicken","apiary"][i],name:["Cattle barn","Chicken coop","Apiary"][i],x:p.x,z:p.z}));
 if(productionStations)for(const p of RANCH_PROCESS_STATIONS)destinations.push({id:p.zone,name:p.label,x:p.x,z:p.z});
 for(const a of annexes)if(Number.isFinite(a.px)&&Number.isFinite(a.pz))destinations.push({id:"annex-"+a.kind,name:a.label,x:a.px,z:a.pz});
 if(portal)destinations.push({id:"village",name:"Village gate",x:portal.x,z:portal.z});
 return destinations;
}
