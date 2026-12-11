import {FENCES,ROADS,HOUSES,MARKET} from "../../world/layout.mjs";
import {rect,blocked,PLAYER_RADIUS} from "../../world/rooms.mjs";
export const FIELD_SLOTS=[
 ...Array.from({length:6},(_,i)=>({x:-4.7+i%3*4.7,z:-4.8-Math.floor(i/3)*4.3})),
 {x:10.5,z:-4.8},{x:10.5,z:-9.1},{x:15.1,z:-4.8},{x:15.1,z:-9.1},{x:19.5,z:-4.8},{x:19.5,z:-9.1}
];
// Existing slot IDs 0–5 stay in their original fenced grid. The six paid
// expansion IDs occupy the vacant land on either side of the village lane.
export const FULL_FIELD_SLOTS=Object.freeze([...FIELD_SLOTS.slice(0,6),{x:-5.5,z:5.4},{x:5.5,z:5.4},{x:-5.5,z:10.4},{x:10.2,z:5.4},{x:-5.5,z:15.4},{x:14.9,z:5.4}].map(Object.freeze));
export const farmFieldSlots=(full,v012=false)=>v012?V012_FIELD_SLOTS:full?FULL_FIELD_SLOTS:FIELD_SLOTS;
// Future expansion land has no slot IDs or write capability under the current realm.
export const GATE_FIELD_SITES=Object.freeze([
 {x:-10.5,z:16.4},{x:-10.5,z:21},{x:-5.5,z:22.4},
 {x:5.5,z:10.2},{x:5.5,z:15},{x:5.5,z:19.8},{x:10.2,z:20.2}
].map(Object.freeze));
// The eastern lawn is unused in Starter; Rancher retains its own barn layer.
export const EAST_MEADOW_FIELDS=Object.freeze([15,19.8].flatMap(x=>[10.2,15,20.2].map(z=>Object.freeze({x,z}))));
export const RESERVED_FIELD_SITES=Object.freeze([
 ...[-12.2,12.2].flatMap(x=>[-5.4,-10.2,-15].map(z=>Object.freeze({x,z}))),
 ...GATE_FIELD_SITES,...EAST_MEADOW_FIELDS
]);
// Native V0.1.2 expansion IDs 12–23. All positions were reserved from
// vegetation by landscapeClear; the older twelve coordinates stay unchanged.
export const V012_FIELD_SLOTS=Object.freeze([...FULL_FIELD_SLOTS,...RESERVED_FIELD_SITES.slice(0,6),...EAST_MEADOW_FIELDS]);
function splitFences(count){return FENCES.flatMap((f,index)=>{const n=count(f,index),l=f.length/n;return Array.from({length:n},(_,i)=>({...f,length:l,x:f.x+(f.vertical?0:(i+.5)*l-f.length/2),z:f.z+(f.vertical?(i+.5)*l-f.length/2:0)}));});}
export const FENCE_SLOTS=splitFences(f=>Math.ceil(f.length/2.6));
// Stable canonical IDs 0–11 cover the existing perimeter without closing the gate.
export const V012_FENCE_SLOTS=Object.freeze(splitFences((_,i)=>[4,2,2,3,1][i]).map(Object.freeze));
export function fenceBounds(i,slots=FENCE_SLOTS){const f=slots[i];if(!f)throw Error("Invalid fence");return rect(f.x,f.z,f.vertical?.24:f.length+.16,f.vertical?f.length+.16:.24)}
export function canRestoreFence(i,x,z,slots=FENCE_SLOTS){return !blocked(x,z,[fenceBounds(i,slots)],PLAYER_RADIUS+.10)}
export function segmentDistance(f,x,z){const dx=Math.abs(x-f.x),dz=Math.abs(z-f.z);return f.vertical?Math.hypot(dx,Math.max(0,dz-f.length/2)):Math.hypot(Math.max(0,dx-f.length/2),dz)}
