import {HEN_HOUSE,HEN_FEED,HEN_WATER,HEN_NESTS} from "./ranch-layout.mjs?v=ranch16";
import {PREVIEW_EGGS,EGG_SCALE,EGG_OFFSETS,NEST_HEIGHT,NEST_RAMP_START,NEST_RAMP_END,henNestMotion,henRoutine,henYardTarget,henTroughSpot,careFlock} from "./ranch-hen-nest.mjs?v=ranch16";
import {createHenDroppings,henDroppingPoint} from "./ranch-hen-droppings.mjs?v=ranch16";
// Shared by yard and ramp. Accumulate actual travel, including short final steps.
export function henStride(b,distance,yaw,dt){
 const angle=yaw-b.g.rotation.y;
 b.g.rotation.y+=Math.atan2(Math.sin(angle),Math.cos(angle))*(1-Math.exp(-dt*16));
 b.phase=(b.phase+distance*10)%(Math.PI*2);
 b.stride+=(Math.min(1,distance/Math.max(.001,dt)) - b.stride)*(1-Math.exp(-dt*22));
 const step=.46*Math.sin(b.phase)*b.stride;
 b.feet[0].rotation.x=step;b.feet[1].rotation.x=-step;
 return Math.abs(step)*.065;
}
// Solve the head pivot from the beak tip in head space. Lift between
// contacts, with a slower rhythm at the water trough.
export function henPeckHeight(surface,pitch,lift){
 return surface+.34*Math.sin(pitch)-.035*Math.cos(pitch)+lift;
}
const clamp=v=>Math.max(0,Math.min(100,v));
export function createHenState(i){return {hunger:[45,36,62][i],thirst:[25,62,40][i],sick:false,last:0,action:null,until:0,eggAt:0,eggs:PREVIEW_EGGS};}
export function henStatus(h,t){
 const dt=Math.max(0,t-h.last);h.last=Math.max(h.last,t);h.hunger=clamp(h.hunger+dt*.32);h.thirst=clamp(h.thirst+dt*.4);
 if(h.hunger>=98&&h.thirst>=98)h.sick=true;
 if(h.action&&t>=h.until)h.action=null;
 if(!h.eggs&&h.eggAt>0&&t>=h.eggAt&&!h.sick){h.eggs=PREVIEW_EGGS;h.eggAt=0;}
 return {hunger:Math.round(h.hunger),thirst:Math.round(h.thirst),sick:h.sick,eggs:h.eggs,state:h.action??(h.sick?"sick":h.thirst>=72?"thirsty":h.hunger>=72?"hungry":"idle")};
}
export function henCare(h,action,t){
 henStatus(h,t);
 if(action==="feed"){h.hunger=10;h.action="eat";h.until=t+7;if(!h.eggs&&!h.eggAt)h.eggAt=t+45;}
 else if(action==="water"){h.thirst=8;h.action="drink";h.until=t+7;}
 else if(action==="treat"){if(!h.sick)return false;h.sick=false;h.action="recover";h.until=t+5;}
 else if(action==="eggs"){if(!h.eggs)return false;h.eggs=0;h.eggAt=0;}
 else return false;
 return true;
}
export function buildChickenCoop(T,root,block){
 const wood=0x90643e,cream=0xe8cfa4,roof=0xb77949,straw=0xcab166;
 const {x,z,w,d}=HEN_HOUSE;
 block(x,.15,z,w,.26,d,wood);
 for(let j=0;j<7;j++)block(x,.37+j*.24,z+d/2,w,.225,.14,j%2?0xa67b50:0xb28a60);
 for(const side of [-1,1]){block(x+side*(w/2-.08),.99,z,.16,1.7,d,cream);for(const dz of [-d/2+.10,d/2-.10])block(x+side*(w/2-.08),.99,z+dz,.20,1.80,.19,wood);block(x+side*(w/2-.08),.26,z,.20,.14,d,wood);}
 for(const nx of [x-4.8,x-1.55,x+1.55,x+4.8])block(nx,1.0,z-d/2,.14,1.8,.18,wood);
 const half=(d+.7)/2,slope=Math.atan(.32);for(const side of [-1,1]){block(x,2.38-half*.16,z+side*half/2,w+.65,.14,half/Math.cos(slope),roof,0,side*slope);block(x,2.38-half*.32,z+side*half,w+.7,.13,.12,wood);for(let i=1;i<5;i++){const off=half*i/5;block(x,2.45-off*.32,z+side*off,w+.61,.035,.034,0xc58a55,0,side*slope);}}
 block(x,2.43,z,w+.7,.18,.16,wood);
 const eggGeo=new T.SphereGeometry(1,10,8),eggMat=new T.MeshStandardMaterial({color:0xf5e6c9,roughness:.8}),eggs=[];
 for(const n of HEN_NESTS){
  block(n.x,.34,n.z,2.55,.17,1.0,wood);block(n.x,.46,n.z,2.36,.10,.84,straw);
  for(const side of [-1,1])block(n.x+side*1.22,.65,n.z,.12,.52,1.0,wood);
  for(const side of [-1,1])block(n.x+side*.86,.49,n.z-.48,.78,.24,.10,wood);
  for(let j=0;j<10;j++)block(n.x+(j%5-2)*.40,.53,n.z+((j*7%5)-2)*.12,.29,.018,.038,j%2?0xe1c37b:0xd6b66f,0,.06);
  const group=new T.Group();group.position.set(n.x,n.y+.025,n.z);root.add(group);
  for(const [dx,dz] of EGG_OFFSETS){const egg=new T.Mesh(eggGeo,eggMat);egg.position.set(dx,EGG_SCALE[0],dz);egg.scale.set(...EGG_SCALE);egg.rotation.set(.48,dx,dx*2);egg.castShadow=true;group.add(egg);}eggs.push(group);
  const run=NEST_RAMP_START-NEST_RAMP_END,angle=Math.atan2(NEST_HEIGHT,run);block(n.x,NEST_HEIGHT/2-.035,n.z-(NEST_RAMP_START+NEST_RAMP_END)/2,.72,.07,Math.hypot(run,NEST_HEIGHT),wood,0,-angle);
  for(let j=0;j<6;j++){const u=(j+.5)/6;block(n.x,NEST_HEIGHT*u+.025,n.z-NEST_RAMP_START+run*u,.76,.045,.07,cream,0,-angle);}
 }
 for(const [v,water] of [[HEN_FEED,false],[HEN_WATER,true]]){
  block(v.x,.11,v.z,v.w,.18,v.d,water?0x82999b:wood);
  for(const side of [-1,1]){block(v.x,.24,v.z+side*v.d/2,v.w,.22,.10,cream);block(v.x+side*v.w/2,.24,v.z,.10,.22,v.d,cream);}
 }
 const litter=createHenDroppings(T,root);
 const contents=[HEN_FEED,HEN_WATER].map((v,i)=>{const g=new T.Group();g.position.set(v.x,v.y,v.z);root.add(g);const geo=new T.BoxGeometry(1,1,1),mat=new T.MeshStandardMaterial({color:i?0x67afc2:0xd5ae53,roughness:i?.35:.9});
  if(i){const m=new T.Mesh(geo,mat);m.scale.set(v.w-.18,.035,v.d-.16);g.add(m);}else for(let j=0;j<24;j++){const m=new T.Mesh(geo,mat);m.position.set((j%6-2.5)*.25+.065*Math.sin(j*7),.015+.006*Math.cos(j*5),(Math.floor(j/6)-1.5)*.14+.038*Math.sin(j*3));m.scale.set(.085,.045,.06);m.rotation.y=j*2.4;g.add(m);}return g;});
 const geo=new T.IcosahedronGeometry(1,2),materials=new Map();
 function shape(parent,col,x,y,z,sx,sy,sz){if(!materials.has(col))materials.set(col,new T.MeshStandardMaterial({color:col,roughness:.9}));const m=new T.Mesh(geo,materials.get(col));m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=true;parent.add(m);return m;}
 function group(p,x=0,y=0,z=0){const g=new T.Group();g.position.set(x,y,z);p.add(g);return g;}
 const birds=HEN_NESTS.map((n,i)=>{
  const g=group(root,n.x,0,11.9),body=group(g),color=[0xf3e6d4,0xb77943,0xead3a5][i],dark=[0xd0bfa4,0x805033,0xb88f57][i];
  shape(body,color,0,.36,0,.28,.31,.43);shape(body,dark,0,.39,-.35,.16,.21,.28).rotation.x=-.5;
  const wings=[];const head=group(body,0,.54,.25);shape(head,color,0,.08,.04,.17,.20,.17);shape(head,0xdfab47,0,.035,.22,.075,.045,.12).name="beak";
  for(const side of [-1,1]){shape(head,0x302b25,side*.126,.12,.10,.028,.035,.026);wings.push(shape(body,dark,side*.22,.38,-.02,.13,.19,.27));}
  for(let j=0;j<3;j++)shape(head,0xb84e3f,0,.25+j%2*.04,-.05+j*.065,.065,.10,.055);
  const feet=[-1,1].map(side=>{const leg=group(body,side*.10,.21,0);shape(leg,0xd5a34b,0,-.09,0,.035,.12,.035);shape(leg,0xd5a34b,0,-.19,.05,.085,.025,.095);return leg;});
  return {g,body,head,wings,feet,n,i,phase:i,stride:0,dip:0,nest:{x:n.x,z:11.9,phase:"yard"},dropAt:8+i*4,squatUntil:0};
 });
 let preview=false,samples=[],assets=[],start=null,now=0,flock=null,flockUntil=0,liveCare=null;
 function setLiveCare(data){liveCare=data;}
 function setAnimals(count,p,portfolio){preview=p;liveCare=null;start=null;now=0;flock=null;flockUntil=0;litter.reset();samples=birds.map((_,i)=>createHenState(i));assets=portfolio?.claimed?portfolio.assets.filter(a=>a.collection==="GH_ASSET"&&a.kind==="hen"):[];birds.forEach((b,i)=>{b.dip=b.stride=0;b.phase=i;b.g.visible=i<count;b.g.position.set(b.n.x,0,11.9);b.nest={x:b.n.x,z:11.9,phase:"yard"};b.dropAt=8+i*4;b.squatUntil=0;});eggs.forEach(e=>e.visible=false);}
 function status(i){return preview&&samples[i]?henStatus(samples[i],now):null;}
 function care(i,a){if(!preview||!samples[i])return false;if(a==="feed"||a==="water"){flock=a==="feed"?"eat":"drink";flockUntil=now+14;return careFlock(samples,a,now,henCare);}return henCare(samples[i],a,now);}
 function cue(action){if(action==="feed"||action==="water"){flock=action==="feed"?"eat":"drink";flockUntil=now+14;}}
 function update(t){
  if(start===null)start=t;const next=t-start,dt=Math.min(.12,Math.max(0,next-now));now=next;if(now>=flockUntil)flock=null;
  let food=false,water=false;
  for(const b of birds){const i=b.i,a=assets[i],s=status(i);const care=liveCare?.animals?.find(x=>x.id===a?.id)?.status;const count=preview?s?.eggs??0:a&&a.price===0&&a.ready>0&&a.ready<=Date.now()/1000?(care?.legacy?2:care?2:0):0;eggs[i].visible=b.g.visible&&count>0;eggs[i].children.forEach((e,j)=>e.visible=j<count);if(!b.g.visible)continue;
   const flap=Math.pow(Math.max(0,Math.cos(now*.78+i*2)),16)*Math.sin(now*23);
   b.wings[0].rotation.z=.5*flap;b.wings[1].rotation.z=-.5*flap;
   const mode=preview?s.state:"idle",routine=henRoutine(now,i,mode,count,flock);food=food||(preview?s.hunger<72||routine==="eat":!!care&&care.fed>Date.now()/1000);water=water||(preview?s.thirst<72||routine==="drink":(liveCare?.water??0)>0);
   const target=routine==="eat"?HEN_FEED:routine==="drink"?HEN_WATER:null;
   const oldX=b.g.position.x,oldZ=b.g.position.z;
   if(b.nest.phase==="yard"){b.nest.x=b.g.position.x;b.nest.z=b.g.position.z;}
   const nest=henNestMotion(b.nest,b.n,routine==="brood",dt);
   if(nest){
    const travel=Math.hypot(nest.x-b.g.position.x,nest.z-b.g.position.z);
    const heading=b.nest.phase==="approach"&&travel>0?Math.atan2(nest.x-oldX,nest.z-oldZ):nest.yaw;
    const bob=henStride(b,travel,heading,dt);
    b.g.position.set(nest.x,nest.y,nest.z);
    b.body.position.y=nest.brood?-.17:bob;
    b.dip=0;b.head.position.y=.54;b.head.rotation.x=nest.brood?.14+.035*Math.sin(now*2):.06;
    b.feet[0].visible=b.feet[1].visible=!nest.brood;
    continue;
   }
   b.g.position.y=0;b.feet[0].visible=b.feet[1].visible=true;
   if(preview&&!flock&&routine==="walk"&&now>=b.dropAt){const spot=henDroppingPoint(b.g.position.x,b.g.position.z,b.g.rotation.y);if(spot){litter.drop(spot);b.squatUntil=now+.48;b.dropAt=now+18+i*3;}}
   if(!flock&&now<b.squatUntil){b.body.position.y=-.075;b.head.rotation.x=.10;b.feet.forEach(l=>l.rotation.x=-.20);continue;}
   const destination=target?henTroughSpot(target,i):routine==="rest"?{x:b.g.position.x,z:b.g.position.z}:henYardTarget(now,i);
   const dx=destination.x-b.g.position.x,dz=destination.z-b.g.position.z,dist=Math.hypot(dx,dz),step=Math.min(1,dist<.04?1:1.8*dt/dist);
   b.g.position.x+=dx*step;b.g.position.z+=dz*step;
   const heading=dist>.07?Math.atan2(dx,dz):target?Math.PI:b.g.rotation.y;
   const bob=henStride(b,dist*step,heading,dt);
   const peck=target&&dist<.10&&Math.cos(b.g.rotation.y)<-.85;
   b.dip+=((peck?1:0)-b.dip)*(1-Math.exp(-dt*14));
   const drinking=routine==="drink";
   const pulse=.5+.5*Math.sin(now*(drinking?5:10)+i*2.2);
   const down=.28+.46*pulse;
   const surface=drinking?HEN_WATER.y+.0175:HEN_FEED.y+.03;
   const lift=(1-pulse)*(drinking?.18:.22);
   b.head.position.y=.54+(henPeckHeight(surface,down,lift)-.54)*b.dip;
   b.head.rotation.x=.12*Math.sin(now*3+i)*(1-b.dip)+down*b.dip;
   b.body.position.y=routine==="rest"?-.10:bob;
  }
  contents[0].visible=food;contents[1].visible=water;
 }
 setAnimals(0,false,null);return {eggs,setAnimals,setLiveCare,status,care,cue,update,nearestLitter:litter.nearest,getLitter:litter.get,collectLitter:litter.collect,litterCount:litter.count};
}
