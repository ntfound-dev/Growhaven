import {FIELD_SLOTS,FENCE_SLOTS,fenceBounds} from "./build.mjs";
import {ROADS,HOUSES,MARKET} from "./layout.mjs";
import {rect,blocked,PLAYER_RADIUS} from "./rooms.mjs";
export const GRASS_MS=90000,TREE_MS=240000,FEED_MS=60000;
export const BARN={x:15,z:13,w:9,d:9};
export const GATE={x:15,z:8.5};
export const TROUGH={x:17.8,z:12.4};
export const GRASS_PATCHES=[{x:4,z:8},{x:5,z:12},{x:5,z:17},{x:10,z:6.5},{x:19.5,z:6.5},{x:9,z:19},{x:15,z:19},{x:20,z:19},{x:-5,z:6},{x:-5,z:11},{x:-8,z:17},{x:5,z:-15},{x:12,z:-15},{x:18,z:-15}];
export const TREES=[{x:-5,z:19},{x:-9,z:8},{x:6,z:20},{x:20,z:3.5},{x:20,z:-19},{x:9,z:-19},{x:-3,z:-17},{x:-11,z:-16}];
export const pastureDefaults=()=>({grass:0,wood:0,grassCut:GRASS_PATCHES.map(()=>0),treeCut:TREES.map(()=>0),fedAt:[0,0]});
const valid=(v)=>Number.isSafeInteger(v)&&v>=0;
export function normalizeNature(s){
 const v=s.nature??{},d=pastureDefaults();
 for(const k of ["grass","wood"])if(valid(v[k]))d[k]=v[k];
 for(const k of ["grassCut","treeCut","fedAt"])if(Array.isArray(v[k])&&v[k].length===d[k].length&&v[k].every(valid))d[k]=v[k];
 return d;
}
export function grassGrowth(cut,now){return cut?Math.max(0,Math.min(1,(now-cut)/GRASS_MS)):1}
export function treeGrowth(cut,now){return cut?Math.max(0,Math.min(1,(now-cut)/TREE_MS)):1}
export function canFeed(n,now){return n.grass>=1&&n.fedAt.some(t=>!t||now-t>=FEED_MS)}
export function natureAction(state,action,i,now=Date.now()){
 const s=structuredClone(state),n=s.nature=normalizeNature(s);
 if(action==="feed"){
  const cow=n.fedAt.findIndex(t=>!t||now-t>=FEED_MS);
  if(cow<0||n.grass<1)throw Error("Need grass and a hungry cow");
  n.grass--;n.fedAt[cow]=now;return s;
 }
 if(!Number.isInteger(i)||i<0)throw Error("Invalid target");
 if(action==="mow"){
  if(i>=GRASS_PATCHES.length||grassGrowth(n.grassCut[i],now)<.80)throw Error("Grass is still growing");
  n.grassCut[i]=now;n.grass+=2;return s;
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
 rect(11.8,15.5,1.05,1.3),rect(18.2,15.5,1.05,1.3),rect(TROUGH.x,TROUGH.z,1.0,1.8)];
 return a;
}
export function landscapeClear(x,z,r=.35){
 const reserved=[...ROADS.map(v=>rect(v.x,v.z,v.w,v.d)),...HOUSES.map(v=>rect(v.x,v.z,7.4,6.8)),...FIELD_SLOTS.map(v=>rect(v.x,v.z,3.95,3.65)),...FENCE_SLOTS.map((_,i)=>fenceBounds(i)),rect(MARKET.x,MARKET.z,4,3),rect(-14,10,9,6),rect(BARN.x,BARN.z,BARN.w+.5,BARN.d+.5)];
 return !blocked(x,z,reserved,r);
}
export function activeFieldCount(state){return Math.min(state.plots.length,FIELD_SLOTS.length)}
