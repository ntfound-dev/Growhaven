import {cowLife,workerLife} from "./ranch-life.mjs?v=ranch4";
import {COW_STALLS} from "./ranch-layout.mjs?v=ranch4";

// Reused low-poly geometry and material cache, with articulated heads and limbs.
export function createRanchActors(T,root){
 const geo=new T.IcosahedronGeometry(1,2),low=new T.IcosahedronGeometry(1,1),cube=new T.BoxGeometry(1,1,1),cylinder=new T.CylinderGeometry(1,1,1,10),cone=new T.ConeGeometry(1,1,8),materials=new Map(),labels=new Map();
 function shape(parent,color,x,y,z,sx,sy,sz,g=geo){
  if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,roughness:.88}));
  const m=new T.Mesh(g,materials.get(color));m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;
 }
 function group(parent,x=0,y=0,z=0){const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;}
 function statusMaterial(state){
  if(labels.has(state))return labels.get(state);
  const c=document.createElement("canvas");c.width=256;c.height=80;const ctx=c.getContext("2d"),styles={hungry:["Hungry","#80592f"],thirsty:["Thirsty","#3d747c"],sick:["Needs care","#a05245"],recover:["Recovering","#557549"]},s=styles[state];
  ctx.fillStyle=s[1];ctx.fillRect(0,4,256,72);ctx.strokeStyle="#f0dfbb";ctx.lineWidth=4;ctx.strokeRect(4,8,248,64);ctx.font="bold 29px sans-serif";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillStyle="#fff4db";ctx.fillText(s[0],128,40);
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;const mat=new T.SpriteMaterial({map,depthTest:true});labels.set(state,mat);return mat;
 }
 function cow(s,i){
  const g=group(root,s.x,0,s.z),body=group(g),white=0xf5ecda,dark=i%3===1?0x80503a:0x383833,pink=0xdca49a,cream=0xe6d0a9;
  const torso=shape(body,white,0,1.12,-.13,.64,.62,1.03);shape(body,white,0,1.04,.54,.52,.55,.67);
  for(const [x,y,z,sx,sy,sz] of [[.53,1.18,-.34,.18,.37,.48],[-.52,1.1,.1,.19,.34,.46],[.1,1.66,-.25,.32,.08,.38],[-.21,1.35,-.95,.27,.29,.16]])shape(body,dark,x,y,z,sx,sy,sz,low);
  const neck=group(body,0,1.27,.55);shape(neck,white,0,.02,.27,.36,.48,.58);shape(neck,dark,0,.12,.05,.37,.13,.27);
  const head=group(neck,0,.02,.53);shape(head,white,0,0,0,.36,.40,.40);
  shape(head,dark,-.17,.13,.18,.20,.24,.20,low);const muzzle=shape(head,pink,0,-.22,.30,.34,.19,.24);
  const jaw=shape(head,white,0,-.30,.21,.25,.09,.24);
  for(const side of [-1,1]){
   const ear=shape(head,dark,side*.38,.11,-.04,.23,.09,.15);ear.rotation.z=side*.22;
   shape(head,pink,side*.42,.11,.055,.14,.045,.065);
   shape(head,0x292c28,side*.25,.045,.25,.052,.062,.042);
   shape(head,0xf8efda,side*.26,.065,.281,.018,.019,.011);
   const horn=shape(head,cream,side*.23,.38,-.10,.095,.32,.095,cone);horn.rotation.z=-side*.26;
   shape(head,0x855e59,side*.13,-.205,.49,.037,.024,.016);
  }
  const legs=[];
  for(const x of [-.39,.39])for(const z of [-.66,.55]){
   const leg=group(body,x,.78,z);shape(leg,white,0,-.20,0,.15,.29,.17,cylinder);shape(leg,dark,0,-.49,.025,.16,.22,.16,cylinder);shape(leg,0x413a34,0,-.66,.06,.19,.12,.20,cube);legs.push(leg);
  }
  shape(body,pink,0,.61,-.46,.25,.18,.31);for(const x of [-.12,.12])for(const z of [-.55,-.34])shape(body,pink,x,.44,z,.043,.11,.044,cylinder);
  const tail=group(body,0,1.14,-1.04);shape(tail,dark,0,-.26,-.09,.042,.31,.045,cylinder);shape(tail,dark,0,-.54,-.12,.10,.13,.07);
  const bell=shape(neck,0xc59a4a,0,-.31,-.02,.105,.13,.09,cylinder);
  const label=new T.Sprite(statusMaterial("hungry"));label.position.set(0,2.1,0);label.scale.set(1.55,.48,1);label.visible=false;g.add(label);
  return {g,body,neck,head,torso,jaw,tail,legs,label,s,i};
 }
 const cows=COW_STALLS.map(cow);
 const npc=group(root,0,0,-8.45),hips=group(npc,0,.83,0),chest=group(hips),shirt=0x557b66,skin=0xd4a078,pants=0x67533d;
 shape(chest,shirt,0,.33,0,.32,.40,.23,cube);shape(chest,0xb68b5c,0,.29,.23,.25,.30,.035,cube);
 shape(chest,skin,0,.88,0,.25,.27,.23);shape(chest,0x946d40,0,1.06,0,.37,.045,.34,cylinder);shape(chest,0xc3a16a,0,1.16,0,.25,.14,.24,cylinder);
 for(const x of [-.09,.09])shape(chest,0x40372e,x,.91,.21,.025,.031,.02);
 const arms=[],legs=[];
 for(const side of [-1,1]){
  const arm=group(chest,side*.38,.58,0);shape(arm,shirt,0,-.15,0,.11,.20,.12,cube);shape(arm,skin,0,-.42,0,.10,.14,.105,cube);arms.push(arm);
  const leg=group(hips,side*.16,-.03,0);shape(leg,pants,0,-.26,0,.14,.29,.14,cube);shape(leg,0x584333,0,-.65,.09,.16,.13,.23,cube);legs.push(leg);
 }
 const bucket=group(arms[1],0,-.53,.13);shape(bucket,0x859c9d,0,-.14,0,.15,.16,.15,cylinder);shape(bucket,0x426f85,0,.025,0,.13,.025,.13,cylinder);
 const feed=group(arms[0],0,-.52,.12);shape(feed,0xc8ae71,0,-.12,0,.16,.19,.17,cube);
 const care=group(arms[1],0,-.52,.1);shape(care,0xe5dec9,0,-.13,0,.14,.15,.12,cube);shape(care,0xa05245,0,-.13,.126,.075,.026,.012,cube);shape(care,0xa05245,0,-.13,.128,.025,.075,.012,cube);
 let preview=false,clockStart=null;
 function setAnimals(count,p){preview=p;clockStart=null;cows.forEach((c,i)=>{c.g.visible=i<count;c.label.visible=false;});npc.visible=count>0;}
 function update(t){
  if(clockStart===null)clockStart=t;const elapsed=Math.max(0,t-clockStart);
  for(const c of cows){if(!c.g.visible)continue;const q=cowLife(elapsed,c.i,preview),w=elapsed+c.i;
   c.g.position.set(c.s.x+q.x,0,c.s.z+q.z);
   c.body.position.y=-q.sick*.24;c.body.rotation.z=.055*q.sick*Math.sin(w);c.torso.scale.y=.62*(1+.025*Math.sin(w*1.7));
   c.neck.rotation.x=q.pitch+.025*Math.sin(w*1.1);c.head.rotation.y=q.state==="hungry"?.16*Math.sin(w*3):.035*Math.sin(w);
   c.jaw.position.y=-.30-.045*q.chew;c.tail.rotation.z=(q.state==="hungry"?.5:.20)*Math.sin(w*2.3)*q.energy;
   c.legs.forEach((l,i)=>{l.rotation.x=q.sick*(i%2?.26:-.26)+(q.state==="hungry"?.07*Math.sin(w*4+i):0);});
   c.label.visible=preview&&["hungry","thirsty","sick","recover"].includes(q.state);
   if(c.label.visible)c.label.material=statusMaterial(q.state);
  }
  if(!npc.visible)return;
  const route=COW_STALLS.filter((_,i)=>cows[i].g.visible).map(s=>s.x);if(!route.length)return;
  const q=workerLife(elapsed,route),walking=q.action==="walk",step=Math.sin(q.phase*8.5);
  npc.position.set(q.x,0,q.z);npc.rotation.y=q.yaw;hips.position.y=.83+(walking?Math.abs(step)*.035:0);chest.rotation.x=q.work*.21;
  for(let i=0;i<2;i++){legs[i].rotation.x=walking?step*.53*(i?1:-1):0;arms[i].rotation.x=walking?step*.35*(i?-1:1):-q.work*(q.action==="check"?.75:1.15)+q.work*.15*Math.sin(q.phase*5);}
  bucket.visible=q.action==="water";feed.visible=q.action==="feed";care.visible=q.action==="check";
  bucket.rotation.x=q.work*.55;
 }
 setAnimals(0,false);return {setAnimals,update};
}
