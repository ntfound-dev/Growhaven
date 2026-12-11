import {rect} from "../../world/rooms.mjs";
// Extra pens stay inside the same walkable ranch map. The rail is the care point.
// Existing barn, coop, paths, doors and practice positions remain unchanged.
export const RANCH_ANNEXES=Object.freeze([
 {kind:"cow",right:"barnExpansion",base:6,x:17.8,z:-14.2,w:6.6,d:8.8,cols:3,rows:6,px:13.85,pz:-14.2,label:"Cattle annex"},
 {kind:"hen",right:"coopExpansion",base:3,x:-11,z:20.4,w:9.4,d:4.2,cols:7,rows:3,px:-5.5,pz:20.4,label:"Coop annex"},
 {kind:"honey",right:"apiaryLand",base:6,x:11,z:20.4,w:9.4,d:4.2,cols:6,rows:3,px:5.5,pz:20.4,label:"Hive annex"}
].map(Object.freeze));
const validCap=n=>[3,6,12,24].includes(n);
export const annexClearance=()=>RANCH_ANNEXES.map(s=>rect(s.x,s.z,s.w,s.d));
export function ranchAnnexPlan(estate,portfolio,apiary){
 if(!portfolio?.claimed||!Array.isArray(estate?.capacity))return [];
 return RANCH_ANNEXES.flatMap(s=>{
  const cap=estate.capacity.find(c=>c.kind===s.right)?.capacity;
  if(!validCap(cap)||cap<=s.base)return [];
  const assets=s.kind==="honey"?(apiary?.slots??[]):portfolio.assets.filter(a=>a.collection==="GH_ASSET"&&a.kind===s.kind);
  if(assets.length>cap)return [];
  const slots=Array.from({length:cap-s.base},(_,i)=>({index:s.base+i,x:s.x+((i%s.cols)-(s.cols-1)/2)*(s.w-.75)/s.cols,z:s.z+(Math.floor(i/s.cols)-(s.rows-1)/2)*(s.d-.65)/s.rows,id:s.kind==="honey"?assets[s.base+i]?.hive??null:assets[s.base+i]?.id??null}));
  return [{...s,capacity:cap,slots}];
 });
}
export const annexColliders=plan=>plan.map(s=>rect(s.x,s.z,s.w,s.d));
export function annexInteraction(plan,x,z){
 const p=plan.map(s=>({s,d:Math.hypot(x-s.px,z-s.pz)})).filter(v=>v.d<1.6).sort((a,b)=>a.d-b.d)[0]?.s;
 return p?{type:p.kind==="honey"?"apiary":"barn",kind:p.kind,zone:"annex",from:p.base,to:p.capacity,x:p.px,z:p.pz}:null;
}
export function annexRows(rows,point){
 return point?.zone==="annex"?rows.slice(point.from,point.to):rows;
}
