import {STALL_FEED,STALL_WATER} from "./ranch-layout.mjs?v=ranch10fix1";
// Cow model neck pivot and lower muzzle contact in neck-local coordinates.
// The same rig values are used by the meshes, inverse pose and regression tests.
export const COW_RIG=Object.freeze({neckY:1.27,neckZ:.55,mouthY:-.29,mouthZ:1.0});
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{const t=clamp(x);return t*t*(3-2*t);};
export function mouthPosition(pose){
 const r=COW_RIG,a=pose.pitch;
 return {x:pose.x,y:r.neckY+r.mouthY*Math.cos(a)-r.mouthZ*Math.sin(a),z:pose.z+r.neckZ+r.mouthY*Math.sin(a)+r.mouthZ*Math.cos(a)};
}
export function troughContact(state,blend=1){
 const v=state==="eat"?STALL_FEED:state==="drink"?STALL_WATER:null;if(!v)return null;
 const r=COW_RIG,pitch=Math.asin((r.neckY-v.surface)/Math.hypot(r.mouthY,r.mouthZ))+Math.atan2(r.mouthY,r.mouthZ);
 const z=v.z-(r.neckZ+r.mouthY*Math.sin(pitch)+r.mouthZ*Math.cos(pitch));
 const move=smooth(blend*2),dip=smooth((blend-.25)/.75);
 return {x:v.x*move,z:z*move,pitch:pitch*dip};
}

// Blend against the cow's current activity so a cancelled milking pose can
// ease back into eating or drinking without snapping to the trough.
export function advanceCowMotion(m,pose,requested,dt){
 m.release=Math.max(requested,m.release-dt*2.5);
 const blend=smooth(m.release);
 const x=pose.x*(1-blend),z=pose.z*(1-blend)-blend,yaw=blend*Math.PI/2;
 const distance=Math.hypot(x-m.x,z-m.z,.48*(yaw-m.yaw));
 if(dt>0){
  m.phase=(m.phase+distance*8)%(2*Math.PI);
  m.stride+=(clamp(distance/dt*1.5)-m.stride)*(1-Math.exp(-dt*22));
 }
 m.x=x;m.z=z;m.yaw=yaw;m.pitch=pose.pitch*(1-blend);m.blend=blend;
}
