import {BEE_HIVES,BEE_FLOWERS,BEE_WATER,beeFeeder} from "./ranch-layout.mjs?v=ranch18";
// Practice uses sample health; V0.1.2 uses confirmed ApiaryState and colony care.
import {createHiveState,hiveStatus,hiveCare,createApiaryWater,updateApiaryWater,refillApiaryWater,beeVisit} from "./ranch-bee-health.mjs?v=ranch18";
export {HONEY_CYCLE,createHiveState,hiveStatus,hiveCare} from "./ranch-bee-health.mjs?v=ranch18";
const easeFlight=t=>{const v=Math.max(0,Math.min(1,t));return v*v*(3-2*v);};
export function beeFlight(h,flower,t,i,out={}){
 const u=(t*.24+i*.37)%2,k=u<=1?u:2-u;
 const lane=i%3-1,exit=easeFlight(k/.17);
 const startX=h.x+lane*.13,startZ=h.z-.56;
 if(flower.rest){
  out.x=startX;out.y=.665+.006*Math.sin(t*3+i);out.z=startZ;
  return out;
 }
 // Clear the landing board before climbing. Cross neighbouring lids at
 // cruising height and descend vertically at the destination.
 const rise=easeFlight((k-.09)/.20),travel=easeFlight((k-.26)/.50);
 const land=easeFlight((k-.74)/.24),cruise=rise*(1-land);
 const drift=Math.sin(Math.PI*travel);
 const departure=startZ-.53*exit;
 out.x=startX+(flower.x-startX)*travel+drift*.13*Math.sin(t*4+i);
 out.z=departure+(flower.z-departure)*travel+drift*.16*Math.cos(t*3+i);
 out.y=.665+(1.42+.09*lane)*rise+cruise*.065*Math.sin(t*5+i);
 out.y+=((flower.y??.48)-out.y)*land;
 return out;
}
export function apiaryVisual(data,slot){
 const item=data?.slots?.[slot];
 return {hive:item?.hive??null,colony:item?.colony??null,sick:!!item?.status?.sick,active:!!(item?.colony&&item?.status&&item.status.population>0&&item.status.health>0)};
}
export function buildApiary(T,root,block){
 const amber=0xd4a54c,wood=0x8f633b,cream=0xeed5a0,roof=0x916745;
 const geo=new T.BoxGeometry(1,1,1),sphere=new T.SphereGeometry(1,8,6),materials=new Map();
 function part(p,g,color,x,y,z,sx,sy,sz){if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,roughness:.85}));const m=new T.Mesh(g,materials.get(color));m.position.set(x,y,z);m.scale.set(sx,sy,sz);p.add(m);return m;}
 const caps=[],bees=[],feedLevels=[],healthMarks=[],hiveBodies=[];
 for(const h of BEE_HIVES){for(const dx of [-.43,.43])for(const dz of [-.30,.30])block(h.x+dx,.24,h.z+dz,.13,.48,.13,wood);
  block(h.x,.50,h.z,1.25,.14,.96,wood);
  const hive=new T.Group();root.add(hive);hiveBodies.push(hive);
  for(let j=0;j<3;j++){const y=.72+j*.27;part(hive,geo,j%2?cream:amber,h.x,y,h.z,1.12,.25,.82);part(hive,geo,wood,h.x,y+.025,h.z+.43,.34,.08,.04);}
  part(hive,geo,wood,h.x,.56,h.z-.50,.60,.065,.28);part(hive,geo,0x473629,h.x,.64,h.z-.425,.40,.085,.035);
  const lid=new T.Group();lid.position.set(h.x,1.48,h.z);lid.userData.rest=lid.position.clone();root.add(lid);part(lid,geo,roof,0,0,0,1.29,.14,1.02);part(lid,geo,wood,0,.08,0,.20,.07,.45);lid.userData.grips=[.32,-.32].map(x=>{
   part(lid,geo,wood,x,-.055,.61,.058,.065,.31);
   return part(lid,geo,wood,x,-.095,.755,.19,.075,.07);
  });
  caps.push(lid);
  const feeder=beeFeeder(h.slot);block(feeder.x,.64,feeder.z,.36,.12,.28,wood);block(feeder.x,.74,feeder.z,.32,.08,.24,cream);const liquid=new T.Group();liquid.position.set(feeder.x,.79,feeder.z);root.add(liquid);part(liquid,geo,0xe5b86a,0,0,0,.25,.025,.17);feedLevels.push(liquid);
  const mark=new T.Group();mark.position.set(h.x+.38,1.10,h.z+.445);root.add(mark);part(mark,geo,0xb95543,0,0,0,.16,.16,.035);part(mark,geo,0xf2e7ce,0,0,.022,.10,.028,.015);part(mark,geo,0xf2e7ce,0,0,.022,.028,.10,.015);healthMarks.push(mark);
  for(let i=0;i<3;i++){const g=new T.Group();root.add(g);part(g,sphere,0xe9b23e,0,0,0,.08,.058,.11);part(g,geo,0x3f3026,0,0,-.025,.145,.088,.038);part(g,sphere,0x43372e,0,0,.09,.06,.06,.06);
   const wings=[-1,1].map(side=>{const wing=part(g,sphere,0xf2e7ce,side*.085,.055,-.015,.09,.012,.07);return {side,wing};});
   bees.push({g,wings,h,p:new T.Vector3(),q:new T.Vector3(),i:h.slot*3+i,flower:BEE_FLOWERS[(h.slot+i*3)%BEE_FLOWERS.length],cycle:-1,destination:null});
  }
 }
 for(const [i,p] of BEE_FLOWERS.entries()){block(p.x,.07,p.z,.65,.10,.82,0x718447);for(let j=0;j<6;j++){const x=p.x+(j%2-.5)*.30,z=p.z+(Math.floor(j/2)-1)*.23,y=.34+(j%3)*.055;block(x,y/2,z,.045,y,.045,0x668346);const col=[0xf3cd59,0xf6e4bb,0xb68ac5][(i+j)%3];for(let k=0;k<4;k++){const a=k*Math.PI/2;block(x+Math.cos(a)*.075,y,z+Math.sin(a)*.075,.12,.065,.12,col);}block(x,y+.036,z,.08,.045,.08,0xc18d32);}}
 const w=BEE_WATER;block(w.x,.14,w.z,w.w,.24,w.d,wood);const waterMesh=part(root,geo,0x7eb5bd,w.x,.28,w.z,w.w-.10,.04,w.d-.10);for(let i=0;i<5;i++)block(w.x+(i-2)*.16,.31,w.z+(i%2-.5)*.20,.14,.09,.12,0xa5a28b);
 let samples=BEE_HIVES.map(h=>createHiveState(h.slot)),water=createApiaryWater(),start=null,now=0,working=-1,preview=true,live=null;
 function setLive(data,isPreview=false){preview=isPreview;live=data;for(const b of bees){b.cycle=-1;b.destination=null;}if(preview){samples=BEE_HIVES.map(h=>createHiveState(h.slot));water=createApiaryWater();start=null;}}
 function status(i){if(!preview)return i===-1?{water:live?.water??0}:live?.slots?.[i]?.status??null;if(i===-1)return {water:Math.floor(water.level)};return samples[i]?hiveStatus(samples[i],now,water.level>0):null;}
 function care(i,a){if(!preview)return false;if(i===-1&&a==="beeWater")return refillApiaryWater(water,now);return samples[i]?hiveCare(samples[i],a,now,water.level>0):false;}
 function setWork(i,progress=0){
  // Apply before the hand solve, including immediate reset on interruption.
  if(working!==i&&working>=0){
   caps[working].position.copy(caps[working].userData.rest);
   caps[working].rotation.x=0;
  }
  working=i;
  const cap=caps[i];if(!cap)return;
  cap.position.z=cap.userData.rest.z-.18*progress;
  cap.position.y=cap.userData.rest.y+.055*Math.sin(progress*Math.PI);
  cap.rotation.x=-.055*progress;
 }
 function update(t){if(start===null)start=t;const previous=now;now=Math.max(0,t-start);const turn=1-Math.exp(-14*Math.max(0,now-previous));if(preview)updateApiaryWater(water,now);const level=preview?water.level:100*(live?.water??0)/12;waterMesh.visible=level>0;waterMesh.position.y=.16+.12*level/100;
  const states=BEE_HIVES.map(h=>preview?status(h.slot):live?.slots?.[h.slot]?.status??null);
  for(const h of BEE_HIVES){const s=states[h.slot],owned=apiaryVisual(live,h.slot);hiveBodies[h.slot].visible=caps[h.slot].visible=preview||!!owned.hive;hiveBodies[h.slot].userData.nftId=owned.hive;feedLevels[h.slot].visible=preview&&s.syrup>0;healthMarks[h.slot].visible=!!s&&(s.sick||s.recovering);}
  for(const b of bees){const s=states[b.h.slot];b.g.visible=preview||apiaryVisual(live,b.h.slot).active;if(!b.g.visible||!s)continue;const cycle=Math.floor((now*.24+b.i*.37)/2);if(cycle!==b.cycle||!b.destination){b.cycle=cycle;const visit=beeVisit(s,cycle,b.i,level);b.destination=visit==="rest"?{rest:true}:visit==="water"?{x:w.x+((b.i%5)-2)*.16,z:w.z+((b.i%2)-.5)*.18,y:.40}:visit==="feed"?{...beeFeeder(b.h.slot),y:.93,z:b.h.z+.68}:b.flower;}
   const p=beeFlight(b.h,b.destination,now,b.i,b.p);
   const q=beeFlight(b.h,b.destination,now+.03,b.i,b.q);
   b.g.position.copy(p);
   const dx=q.x-p.x,dz=q.z-p.z;
   if(dx*dx+dz*dz>1e-8){
    const delta=Math.atan2(dx,dz)-b.g.rotation.y;
    b.g.rotation.y+=Math.atan2(Math.sin(delta),Math.cos(delta))*turn;
   }
   const pitch=Math.max(-.4,Math.min(.4,(p.y-q.y)*6));
   b.g.rotation.x+=(pitch-b.g.rotation.x)*turn;
   const flap=b.destination.rest?.09:.8;
   for(const {wing,side} of b.wings)wing.rotation.z=side*Math.sin(now*(s.sick?25:64)+b.i)*flap;}
 }
 return {caps,status,care,setWork,update,setLive,colonyId:slot=>apiaryVisual(live,slot).colony,hiveId:slot=>apiaryVisual(live,slot).hive};
}
