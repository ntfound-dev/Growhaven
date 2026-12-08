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
