// Presentation coordinates and a local nest routine. No blockchain writes.
export const PREVIEW_EGGS=4;
export const EGG_SCALE=Object.freeze([.072,.102,.072]);
export const EGG_OFFSETS=Object.freeze([[-.20,-.08],[.20,-.08],[-.10,.10],[.11,.11]].map(Object.freeze));
export const NEST_RAMP_START=1.32;
export const NEST_RAMP_END=.18;
export const NEST_HEIGHT=.52;
export function nestElevation(n,x,z){
 if(Math.abs(x-n.x)>.32)return 0;
 return NEST_HEIGHT*Math.max(0,Math.min(1,(z-(n.z-NEST_RAMP_START))/(NEST_RAMP_START-NEST_RAMP_END)));
}
export function wantsNest(t,i,mode,eggs){
 // Staggered rest/brooding visits; hungry, sick and active care take precedence.
 return mode==="idle"&&eggs>0&&((t+i*8)%36)<17;
}
export function henNestMotion(b,n,wants,dt){
 const step=(x,z)=>{const dx=x-b.x,dz=z-b.z,d=Math.hypot(dx,dz),k=d<.025?1:Math.min(1,1.35*dt/d);b.x+=dx*k;b.z+=dz*k;return d<.075;};
 const foot=n.z-NEST_RAMP_START,top=n.z-NEST_RAMP_END;
 if(b.phase==="yard"&&wants)b.phase="approach";
 if(b.phase==="yard")return null;
 if(!wants&&(b.phase==="approach")){b.phase="yard";return null;}
 if(!wants&&(b.phase==="climb"||b.phase==="brood"))b.phase="descend";
 if(b.phase==="approach"&&step(n.x,foot))b.phase="climb";
 else if(b.phase==="climb"&&step(n.x,top)){b.phase="brood";b.x=n.x;b.z=top;}
 else if(b.phase==="descend"&&step(n.x,foot))b.phase="yard";
 return {x:b.x,z:b.z,y:nestElevation(n,b.x,b.z),brood:b.phase==="brood",yaw:b.phase==="descend"||b.phase==="brood"?Math.PI:0,walking:b.phase!=="brood"};
}

/** Ambient motion is separate from wallet balances and canonical health. */
export function henRoutine(t,i,mode,eggs,flock=null){
 if(flock==="eat"||flock==="drink")return flock;
 if(mode==="eat"||mode==="drink")return mode;
 if(mode==="sick")return (Math.max(0,t)%12)<8?"rest":"walk";
 if(mode==="recover")return "walk";
 const phase=(Math.max(0,t)+i*13)%54;
 if(phase<10)return "walk";
 if(phase<20)return "eat";
 if(phase<24)return "walk";
 if(phase<34)return "drink";
 if(phase<49&&eggs>0)return "brood";
 return "walk";
}
// Wide unobstructed lane behind the two troughs. Keeps paths clear of the house.
export function henYardTarget(t,i){
 const points=[[-16.2,11.9],[-13.3,11.85],[-10.7,11.9],[-7.8,11.85],[-12,12.05]];
 const [x,z]=points[(Math.floor(Math.max(0,t)/3)+i*2)%points.length];
 return {x,z};
}
export function henTroughSpot(v,i){return {x:v.x+(i-1)*.48,z:v.z+.65};}
export function careFlock(states,action,t,care){
 if(action!=="feed"&&action!=="water")return false;
 let changed=false;for(const h of states)changed=care(h,action,t)||changed;return changed;
}
