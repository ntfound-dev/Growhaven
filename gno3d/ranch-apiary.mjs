import {BEE_HIVES,BEE_FLOWERS,BEE_WATER} from "./ranch-layout.mjs?v=ranch17";
// Practice only. The deployed contract has no honey, hive or bee-colony actions.
export const HONEY_CYCLE=75;
export function createHiveState(slot,t=0){return {health:92,nectar:slot%3===0?100:25+slot*10,smokedUntil:0,last:t};}
export function hiveStatus(h,t){const dt=Math.max(0,t-h.last);h.last=Math.max(h.last,t);h.nectar=Math.min(100,h.nectar+dt*100/HONEY_CYCLE*h.health/100);return {health:h.health,nectar:Math.floor(h.nectar),ready:h.nectar>=100,calm:t<h.smokedUntil};}
export function hiveCare(h,action,t){const s=hiveStatus(h,t);if(action==="beeCare"){h.health=Math.min(100,h.health+12);return true;}if(action==="smokeHive"){h.smokedUntil=t+45;return true;}if(action==="honey"&&s.ready&&s.calm){h.nectar=0;return true;}return false;}
export function beeFlight(h,flower,t,i){const u=(t*.24+i*.37)%2,k=u<=1?u:2-u,blend=k*k*(3-2*k);return {x:h.x+(flower.x-h.x)*blend+Math.sin(t*5+i)*.13,y:1.1+(0.48-1.1)*blend+Math.sin(Math.PI*k)*.65+Math.sin(t*7+i)*.065,z:h.z+(flower.z-h.z)*blend+Math.cos(t*4+i)*.13};}
export function buildApiary(T,root,block){
 const amber=0xd4a54c,wood=0x8f633b,cream=0xeed5a0,roof=0x916745;
 const geo=new T.BoxGeometry(1,1,1),sphere=new T.SphereGeometry(1,8,6),materials=new Map();
 function part(p,g,color,x,y,z,sx,sy,sz){if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,roughness:.85}));const m=new T.Mesh(g,materials.get(color));m.position.set(x,y,z);m.scale.set(sx,sy,sz);p.add(m);return m;}
 const caps=[],bees=[];
 for(const h of BEE_HIVES){for(const dx of [-.43,.43])for(const dz of [-.30,.30])block(h.x+dx,.24,h.z+dz,.13,.48,.13,wood);
  block(h.x,.50,h.z,1.25,.14,.96,wood);
  for(let j=0;j<3;j++){const y=.72+j*.27;block(h.x,y,h.z,1.12,.25,.82,j%2?cream:amber);block(h.x,y+.025,h.z+.43,.34,.08,.04,wood);}
  block(h.x,.56,h.z-.50,.60,.065,.28,wood);block(h.x,.64,h.z-.425,.40,.085,.035,0x473629);
  const lid=new T.Group();lid.position.set(h.x,1.48,h.z);root.add(lid);part(lid,geo,roof,0,0,0,1.29,.14,1.02);part(lid,geo,wood,0,.08,0,.20,.07,.45);caps.push(lid);
  for(let i=0;i<3;i++){const g=new T.Group();root.add(g);part(g,sphere,0xe9b23e,0,0,0,.08,.058,.11);part(g,geo,0x3f3026,0,0,-.025,.145,.088,.038);part(g,sphere,0x43372e,0,0,.09,.06,.06,.06);
   const wings=[-1,1].map(side=>{const wing=part(g,sphere,0xf2e7ce,side*.085,.055,-.015,.09,.012,.07);return {side,wing};});
   bees.push({g,wings,h,i:h.slot*3+i,flower:BEE_FLOWERS[(h.slot+i*3)%BEE_FLOWERS.length]});
  }
 }
 for(const [i,p] of BEE_FLOWERS.entries()){block(p.x,.07,p.z,.65,.10,.82,0x718447);for(let j=0;j<6;j++){const x=p.x+(j%2-.5)*.30,z=p.z+(Math.floor(j/2)-1)*.23,y=.34+(j%3)*.055;block(x,y/2,z,.045,y,.045,0x668346);const col=[0xf3cd59,0xf6e4bb,0xb68ac5][(i+j)%3];for(let k=0;k<4;k++){const a=k*Math.PI/2;block(x+Math.cos(a)*.075,y,z+Math.sin(a)*.075,.12,.065,.12,col);}block(x,y+.036,z,.08,.045,.08,0xc18d32);}}
 const w=BEE_WATER;block(w.x,.14,w.z,w.w,.24,w.d,wood);block(w.x,.28,w.z,w.w-.10,.04,w.d-.10,0x7eb5bd);for(let i=0;i<5;i++)block(w.x+(i-2)*.16,.31,w.z+(i%2-.5)*.20,.14,.09,.12,0xa5a28b);
 let samples=BEE_HIVES.map(h=>createHiveState(h.slot)),start=null,now=0,working=-1,lift=0;
 function status(i){return samples[i]?hiveStatus(samples[i],now):null;}
 function care(i,a){return samples[i]?hiveCare(samples[i],a,now):false;}
 function setWork(i,progress=0){working=i;lift=progress;}
 function update(t){if(start===null)start=t;now=Math.max(0,t-start);
  for(const h of BEE_HIVES){status(h.slot);caps[h.slot].position.y=1.48+(working===h.slot?lift*.42:0);caps[h.slot].rotation.x=working===h.slot?lift*.35:0;}
  for(const b of bees){const p=beeFlight(b.h,b.flower,now,b.i),q=beeFlight(b.h,b.flower,now+.03,b.i);b.g.position.set(p.x,p.y,p.z);b.g.rotation.y=Math.atan2(q.x-p.x,q.z-p.z);for(const {wing,side} of b.wings)wing.rotation.z=side*Math.sin(now*64+b.i)*.8;}
 }
 return {status,care,setWork,update};
}
