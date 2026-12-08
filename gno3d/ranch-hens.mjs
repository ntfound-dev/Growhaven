import {HEN_HOUSE,HEN_FEED,HEN_WATER,HEN_NESTS} from "./ranch-layout.mjs?v=ranch11";
const clamp=v=>Math.max(0,Math.min(100,v));
export function createHenState(i){return {hunger:[79,36,62][i],thirst:[25,82,40][i],sick:i===2,last:0,action:null,until:0,eggAt:0,eggs:2};}
export function henStatus(h,t){
 const dt=Math.max(0,t-h.last);h.last=Math.max(h.last,t);h.hunger=clamp(h.hunger+dt*.32);h.thirst=clamp(h.thirst+dt*.4);
 if(h.hunger>=98&&h.thirst>=98)h.sick=true;
 if(h.action&&t>=h.until)h.action=null;
 if(!h.eggs&&h.eggAt>0&&t>=h.eggAt&&!h.sick){h.eggs=2;h.eggAt=0;}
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
 block(x,.18,z,w,.32,d,wood);block(x,.99,z+d/2,w,1.7,.16,wood);
 for(const side of [-1,1])block(x+side*(w/2-.08),.99,z,.16,1.7,d,cream);
 for(const nx of [x-4.8,x-1.55,x+1.55,x+4.8])block(nx,1.0,z-d/2,.14,1.8,.18,wood);
 for(const side of [-1,1])for(let i=0;i<7;i++){const off=(i+.5)*(d+.7)/14;block(x,2.38-off*.32,z+side*off,w+.65,.13,.29,i%2?roof:0xa76a43,0,side*.30);}
 block(x,2.43,z,w+.7,.18,.16,wood);
 const eggGeo=new T.SphereGeometry(1,10,8),eggMat=new T.MeshStandardMaterial({color:0xf5e6c9,roughness:.8}),eggs=[];
 for(const n of HEN_NESTS){
  block(n.x,.34,n.z,2.55,.17,1.0,wood);block(n.x,.46,n.z,2.36,.10,.84,straw);
  for(const side of [-1,1])block(n.x+side*1.22,.65,n.z,.12,.52,1.0,wood);
  block(n.x,.49,n.z-.48,2.5,.24,.10,wood);
  for(let j=0;j<10;j++)block(n.x+(j%5-2)*.40,.53,n.z+((j*7%5)-2)*.12,.32,.025,.045,0xe1c37b,0,.12);
  const group=new T.Group();group.position.set(n.x,n.y+.10,n.z);root.add(group);
  for(const dx of [-.24,.24]){const egg=new T.Mesh(eggGeo,eggMat);egg.position.x=dx;egg.scale.set(.13,.18,.13);egg.rotation.z=dx;egg.castShadow=true;group.add(egg);}eggs.push(group);
  block(n.x,.20,n.z-.88,.72,.11,.87,wood,0,-.33);
  for(let j=0;j<4;j++)block(n.x,.08+j*.055,n.z-1.19+j*.19,.76,.055,.06,cream);
 }
 for(const [v,water] of [[HEN_FEED,false],[HEN_WATER,true]]){
  block(v.x,.11,v.z,v.w,.18,v.d,water?0x82999b:wood);
  for(const side of [-1,1]){block(v.x,.24,v.z+side*v.d/2,v.w,.22,.10,cream);block(v.x+side*v.w/2,.24,v.z,.10,.22,v.d,cream);}
 }
 const contents=[HEN_FEED,HEN_WATER].map((v,i)=>{const g=new T.Group();g.position.set(v.x,v.y,v.z);root.add(g);const geo=new T.BoxGeometry(1,1,1),mat=new T.MeshStandardMaterial({color:i?0x67afc2:0xd5ae53,roughness:i?.35:.9});
  if(i){const m=new T.Mesh(geo,mat);m.scale.set(v.w-.18,.035,v.d-.16);g.add(m);}else for(let j=0;j<24;j++){const m=new T.Mesh(geo,mat);m.position.set(((j*13%23)/22-.5)*1.48,.015,((j*7%23)/22-.5)*.53);m.scale.set(.085,.045,.06);m.rotation.y=j*2.4;g.add(m);}return g;});
 const geo=new T.IcosahedronGeometry(1,2),materials=new Map();
 function shape(parent,col,x,y,z,sx,sy,sz){if(!materials.has(col))materials.set(col,new T.MeshStandardMaterial({color:col,roughness:.9}));const m=new T.Mesh(geo,materials.get(col));m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=true;parent.add(m);return m;}
 function group(p,x=0,y=0,z=0){const g=new T.Group();g.position.set(x,y,z);p.add(g);return g;}
 const birds=HEN_NESTS.map((n,i)=>{
  const g=group(root,n.x,0,11.9),body=group(g),color=[0xf3e6d4,0xb77943,0xead3a5][i],dark=[0xd0bfa4,0x805033,0xb88f57][i];
  shape(body,color,0,.36,0,.28,.31,.43);shape(body,dark,0,.39,-.35,.16,.21,.28).rotation.x=-.5;
  const head=group(body,0,.54,.25);shape(head,color,0,.08,.04,.17,.20,.17);shape(head,0xdfab47,0,.035,.22,.075,.045,.12);
  for(const side of [-1,1]){shape(head,0x302b25,side*.126,.12,.10,.028,.035,.026);shape(body,dark,side*.22,.38,-.02,.13,.19,.27);}
  for(let j=0;j<3;j++)shape(head,0xb84e3f,0,.25+j%2*.04,-.05+j*.065,.065,.10,.055);
  const feet=[-1,1].map(side=>{const leg=group(body,side*.10,.21,0);shape(leg,0xd5a34b,0,-.09,0,.035,.12,.035);shape(leg,0xd5a34b,0,-.19,.05,.085,.025,.095);return leg;});
  return {g,body,head,feet,n,i};
 });
 let preview=false,samples=[],assets=[],start=null,now=0;
 function setAnimals(count,p,portfolio){preview=p;start=null;now=0;samples=birds.map((_,i)=>createHenState(i));assets=portfolio?.claimed?portfolio.assets.filter(a=>a.collection==="GH_ASSET"&&a.kind==="hen"):[];birds.forEach((b,i)=>b.g.visible=i<count);eggs.forEach(e=>e.visible=false);}
 function status(i){return preview&&samples[i]?henStatus(samples[i],now):null;}
 function care(i,a){return preview&&samples[i]?henCare(samples[i],a,now):false;}
 function update(t){
  if(start===null)start=t;const next=t-start,dt=Math.min(.05,Math.max(0,next-now));now=next;
  let food=false,water=false;
  for(const b of birds){const i=b.i,a=assets[i],s=status(i);eggs[i].visible=b.g.visible&&(preview?!!s?.eggs:!!(a&&a.price===0&&a.ready>0&&a.ready<=Date.now()/1000));if(!b.g.visible)continue;
   const mode=preview?s.state:"idle";food=food||!preview||s.hunger<72||mode==="eat";water=water||!preview||s.thirst<72||mode==="drink";
   const target=mode==="eat"?HEN_FEED:mode==="drink"?HEN_WATER:null;
   const x=target?target.x+(i-1)*.45:b.n.x+Math.sin(now*.45+i)*.42,z=target?target.z+.65:11.9+.28*Math.cos(now*.55+i);
   const dx=x-b.g.position.x,dz=z-b.g.position.z,dist=Math.hypot(dx,dz),step=Math.min(1,dist<.04?1:1.8*dt/dist);
   b.g.position.x+=dx*step;b.g.position.z+=dz*step;
   if(dist>.07)b.g.rotation.y=Math.atan2(dx,dz);else if(target)b.g.rotation.y=Math.atan2(target.x-b.g.position.x,target.z-b.g.position.z);
   const peck=target&&dist<.10;b.head.rotation.x=peck?.85+.16*Math.sin(now*9):.12*Math.sin(now*3+i);b.body.position.y=mode==="sick"?-.12:dist>.1?.025*Math.abs(Math.sin(now*12)):0;
   b.feet.forEach((l,j)=>l.rotation.x=dist>.10?.40*Math.sin(now*12+j*Math.PI):0);
  }
  contents[0].visible=food;contents[1].visible=water;
 }
 setAnimals(0,false,null);return {setAnimals,status,care,update};
}
