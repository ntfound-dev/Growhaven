import {FIELD_SLOTS,farmFieldSlots,RESERVED_FIELD_SITES,FENCE_SLOTS,fenceBounds} from "../professions/farmer/build.mjs";
import {farmRoads,farmHouses,farmShops,COOP} from "./layout.mjs";
import {rect,blocked,PLAYER_RADIUS,WORLD_LIMIT} from "./rooms.mjs";
import {stallBounds,milkReady} from "../professions/rancher/cattle.mjs";
import {hasGear,freeCarry,feedCapacity} from "../professions/farmer/gear.mjs";
export const GRASS_MS=90000,TREE_MS=240000,FEED_MS=60000;
export const BARN={x:15,z:13,w:9,d:9};
export const GATE={x:15,z:8.5};
export const TROUGH={x:17.8,z:12.4}; // legacy reference; active feed stations are in cattle.mjs
export const GRASS_PATCHES=[{x:4,z:23},{x:9,z:23},{x:14,z:23},{x:19,z:23},{x:23,z:18},{x:23,z:12},{x:23,z:6},{x:23,z:-5},{x:23,z:-12},{x:17,z:-23},{x:10,z:-23},{x:3,z:-23},{x:-9,z:-23},{x:-23,z:15}];
export const TREES=[{x:-23.3,z:7},{x:-23.3,z:20},{x:-12,z:23.3},{x:23.3,z:21.5},{x:23.3,z:-16},{x:22,z:-23.3},{x:0,z:-23.3},{x:-18,z:-23.3}];
export const pastureDefaults=()=>({grass:0,wood:0,grassCut:GRASS_PATCHES.map(()=>0),treeCut:TREES.map(()=>0),fedAt:[0,0],milkedAt:[0,0],tied:[true,true]});
const valid=(v)=>Number.isSafeInteger(v)&&v>=0;
export function normalizeNature(s){
 const v=s.nature??{},d=pastureDefaults();
 for(const k of ["grass","wood"])if(valid(v[k]))d[k]=v[k];
 for(const k of ["grassCut","treeCut","fedAt","milkedAt"])if(Array.isArray(v[k])&&v[k].length===d[k].length&&v[k].every(valid))d[k]=v[k];
 if(Array.isArray(v.tied)&&v.tied.length===2&&v.tied.every(x=>typeof x==="boolean"))d.tied=v.tied.slice();
 return d;
}
export function grassGrowth(cut,now){return cut?Math.max(0,Math.min(1,(now-cut)/GRASS_MS)):1}
export function treeGrowth(cut,now){return cut?Math.max(0,Math.min(1,(now-cut)/TREE_MS)):1}
export function canFeed(n,now){return n.grass>=1&&n.fedAt.some(t=>!t||now-t>=FEED_MS)}
export function natureAction(state,action,i,now=Date.now()){
 const s=structuredClone(state),n=s.nature=normalizeNature(s);
 if(action==="milk"){
  if(!hasGear(s,"milkPail"))throw Error("Buy a Milk Pail at the Tool Shed");if(freeCarry(s)<1)throw Error("Basket full · store or sell produce");
  if(!milkReady(n,i,now))throw Error("Milk is not ready");
  n.milkedAt[i]=now;s.milk=(s.milk??0)+1;if(!Number.isSafeInteger(s.milk))throw Error("Inventory limit exceeded");s.basketEquipped=true;return s
 }
 if(action==="toggleTether"){if(!Number.isInteger(i)||i<0||i>1)throw Error("Invalid cow");n.tied[i]=!n.tied[i];return s}
 if(action==="feed"||action==="feedCow"){
  const cow=action==="feedCow"?(Number.isInteger(i)&&i>=0&&i<n.fedAt.length&&(!n.fedAt[i]||now-n.fedAt[i]>=FEED_MS)?i:-1):n.fedAt.findIndex(t=>!t||now-t>=FEED_MS);
  if(cow<0||n.grass<1)throw Error("Need grass and a hungry cow");
  n.grass--;n.fedAt[cow]=now;return s;
 }
 if(!Number.isInteger(i)||i<0)throw Error("Invalid target");
 if(action==="mow"){
  if(i>=GRASS_PATCHES.length||grassGrowth(n.grassCut[i],now)<.80)throw Error("Grass is still growing");
  if(n.grass+2>feedCapacity(s))throw Error("Feed bag full · feed the cows first");n.grassCut[i]=now;n.grass+=2;return s;
 }
 if(action==="chop"){
  if(i>=TREES.length||treeGrowth(n.treeCut[i],now)<1)throw Error("Tree is still growing");
  n.treeCut[i]=now;n.wood+=3;return s;
 }
 throw Error("Invalid nature action");
}
export const gateCollider=()=>rect(GATE.x,GATE.z,2.6,.22);
export function barnColliders(){
 const a=[rect(10.5,13,.22,9),rect(19.5,13,.22,9),rect(15,17.5,9,.22),rect(11.95,8.5,2.9,.22),rect(18.05,8.5,2.9,.22),
 rect(11.75,16.25,1.05,1.3),rect(18.25,16.25,1.05,1.3),rect(15,16.96,6.5,.20),...stallBounds()];
 return a;
}
// Preserve grass IDs for offline saves while excluding the entire tuft footprint from buildings.
export const grassPatchClear=(p,full=false)=>!blocked(p.x,p.z,farmHouses(full).map(h=>rect(h.x,h.z,7.4,6.8)),1.25);
export function landscapeClear(x,z,r=.35,full=false){
 const reserved=[...farmRoads(full).map(v=>rect(v.x,v.z,v.w,v.d)),...farmHouses(full).map(v=>rect(v.x,v.z,7.4,6.8)),...farmFieldSlots(full).map(v=>rect(v.x,v.z,3.95,3.65)),...(full?RESERVED_FIELD_SITES:[]).map(v=>rect(v.x,v.z,3.95,3.65)),...FENCE_SLOTS.map((_,i)=>fenceBounds(i)),...farmShops(full).map(s=>rect(s.x,s.z,s.w+.7,s.d+.7)),rect(-14,10,10.8,7.4),rect(BARN.x,BARN.z,BARN.w+.5,BARN.d+.5),rect(COOP.x,COOP.z,COOP.w+.5,COOP.d+.5)];
 return !blocked(x,z,reserved,r);
}
export function activeFieldCount(state){return Math.min(state.plots.length,FIELD_SLOTS.length)}

export const BORDER_START=22.5, BOUNDARY_CENTER=WORLD_LIMIT+PLAYER_RADIUS+.12;
export function inBorderBand(x,z){return Math.max(Math.abs(x),Math.abs(z))>=BORDER_START}
export function boundaryRects(){const b=BOUNDARY_CENTER,d=b*2+.24;return [rect(-b,0,.24,d),rect(b,0,.24,d),rect(0,-b,d,.24),rect(0,b,d,.24)]}
// Fixed deterministic woodland in two staggered rows outside the playable area.
export function borderTrees(){
 const out=[];
 for(let side=0;side<4;side++)for(let row=0;row<2;row++)for(let i=0;i<13;i++){
  const outer=28.2+row*5.1+Math.sin(i*2.1+side)*.65;
  const along=-25.8+i*4.3+(row?1.55:0)+Math.sin(i*1.7+side)*.55;
  out.push({x:side===0?-outer:side===1?outer:along,z:side===2?-outer:side===3?outer:along,variant:(i+side+row)%9});
 }
 return out;
}
export function treeOccludes(px,pz,cx,cz,tx,tz,radius=1.85){
 const dx=cx-px,dz=cz-pz,l=dx*dx+dz*dz;if(l<.001)return false;
 const t=((tx-px)*dx+(tz-pz)*dz)/l;
 return t>0.02&&t<1.10&&Math.hypot(px+dx*t-tx,pz+dz*t-tz)<radius;
}
