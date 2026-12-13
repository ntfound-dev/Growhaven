import {cowLife} from "./ranch-life.mjs?v=ranch10fix1";
import {createSampleCow,sampleCowPose,sampleCowStatus,applySampleCare} from "./ranch-player.mjs?v=ranch10fix1";
import {COW_STALLS} from "./ranch-layout.mjs?v=ranch10fix1";
import {COW_RIG,troughContact,advanceCowMotion} from "./ranch-contact.mjs?v=ranch10fix1";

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
  const neck=group(body,0,COW_RIG.neckY,COW_RIG.neckZ);shape(neck,white,0,.02,.27,.36,.48,.58);shape(neck,dark,0,.12,.05,.37,.13,.27);
  const head=group(neck,0,.02,.53);shape(head,white,0,0,0,.36,.40,.40);
  shape(head,dark,-.17,.13,.18,.20,.24,.20,low);const muzzle=shape(head,pink,0,-.22,.30,.34,.19,.24);
  const ears=[];const jaw=shape(head,white,0,-.30,.21,.25,.09,.24);
  for(const side of [-1,1]){
   const ear=group(head,side*.28,.11,-.04);ears.push(ear);shape(ear,dark,side*.1,0,0,.23,.09,.15);
   shape(ear,pink,side*.14,0,.095,.14,.045,.065);
   shape(head,0x292c28,side*.25,.045,.25,.052,.062,.042);
   shape(head,0xf8efda,side*.26,.065,.281,.018,.019,.011);
   const horn=shape(head,cream,side*.23,.38,-.10,.095,.32,.095,cone);horn.rotation.z=-side*.26;
   shape(head,0x855e59,side*.13,-.205,.49,.037,.024,.016);
  }
  const legs=[];
  for(const x of [-.39,.39])for(const z of [-.66,.55]){
   const leg=group(body,x,.78,z);shape(leg,white,0,-.19,0,.15,.44,.17,cylinder);shape(leg,dark,0,-.51,.025,.14,.34,.16,cylinder);leg.userData.hoof=shape(leg,0x413a34,0,-.705,.044,.30,.15,.32,cube);legs.push(leg);
  }
  shape(body,pink,0,.61,-.40,.40,.18,.32);for(const x of [-.335,.335])for(const z of [-.49,-.28])shape(body,pink,x,.465,z,.043,.16,.044,cylinder);
  const tail=group(body,0,1.14,-1.04);shape(tail,dark,0,-.26,-.09,.042,.31,.045,cylinder);shape(tail,dark,0,-.54,-.12,.10,.13,.07);
  const bell=shape(neck,0xc59a4a,0,-.31,-.02,.105,.13,.09,cylinder);
  const label=new T.Sprite(statusMaterial("hungry"));label.position.set(0,2.1,0);label.scale.set(1.55,.48,1);label.visible=false;g.add(label);
  return {motion:{release:0,phase:0,stride:0,x:0,z:0,yaw:0},g,body,neck,head,torso,ears,jaw,tail,legs,label,s,i};
 }
 const cows=COW_STALLS.map(cow);
 let preview=false,clockStart=null,now=0,samples=[],workingSlot=-1,workBlend=0,liveCare=null;
 function setLiveCare(data){liveCare=data;}
 function setMilking(slot,blend=0){workingSlot=slot;workBlend=Math.max(0,Math.min(1,blend));}
 function setAnimals(count,p){setMilking(-1);preview=p;liveCare=null;clockStart=null;now=0;samples=preview?cows.map((_,i)=>createSampleCow(i)):[];cows.forEach((c,i)=>{c.motion.release=c.motion.stride=c.motion.phase=0;c.g.visible=i<count;c.label.visible=false;});}
 function status(i){return preview&&samples[i]?sampleCowStatus(samples[i],now):null;}
 function care(i,action){return preview&&samples[i]?applySampleCare(samples[i],action,now):false;}
 function update(t){
  if(clockStart===null)clockStart=t;const elapsed=Math.max(0,t-clockStart);const dt=Math.max(0,Math.min(.1,elapsed-now));now=elapsed;
  for(const c of cows){if(!c.g.visible)continue;const q=preview?sampleCowPose(samples[c.i],elapsed,c.i):cowLife(elapsed,c.i,false),w=elapsed+c.i,care=liveCare?.animals?.[c.i]?.status;
   if(!preview){const valid=care&&!care.legacy;const fed=valid&&care.fed>Date.now()/1000,water=(liveCare?.water??0)>0;if(q.state==="eat"&&!fed||q.state==="drink"&&!water){Object.assign(q,{state:"idle",x:0,z:0,pitch:0,chew:0,blend:0});}if(valid&&care.sick)Object.assign(q,{state:"sick",sick:1,energy:.3,x:0,z:0,pitch:.27,chew:0});}
   const contact=troughContact(q.state,q.blend),pose=c.motion;
   advanceCowMotion(pose,contact??q,workingSlot===c.i?workBlend:0,dt);
   const ill=contact?0:q.sick*(1-pose.blend);
   c.g.rotation.y=pose.yaw;
   c.g.position.set(c.s.x+pose.x,0,c.s.z+pose.z);
   c.body.position.y=-ill*.24;c.body.rotation.z=.055*ill*Math.sin(w);c.torso.scale.y=.62*(1+.025*Math.sin(w*1.7));
   c.neck.rotation.x=pose.pitch+(contact?0:.025*Math.sin(w*1.1));c.head.rotation.y=contact?0:q.state==="hungry"?.16*Math.sin(w*3):.035*Math.sin(w);
   for(let j=0;j<2;j++)c.ears[j].rotation.z=(j?1:-1)*(.22+.32*Math.pow(Math.max(0,Math.cos(w*1.7+j)),24)*Math.sin(w*22));
   c.jaw.position.y=-.30-.045*q.chew;c.tail.rotation.z=(q.state==="hungry"?.5:.20)*Math.sin(w*2.3)*q.energy;
   for(let i=0;i<c.legs.length;i++){
    const leg=c.legs[i],phase=pose.phase+(i===1||i===2?Math.PI:0);
    const swing=.21*pose.stride*Math.sin(phase);
    const lift=.085*pose.stride*Math.max(0,Math.cos(phase));
    leg.rotation.x=ill*(i%2?.26:-.26)+swing;
    // Keep the stance hoof flat while the opposite diagonal pair lifts.
    const hoof=leg.userData.hoof;
    hoof.rotation.x=-leg.rotation.x;
    leg.position.y=.075+.705*Math.cos(leg.rotation.x)+.044*Math.sin(leg.rotation.x)+ill*.24+lift;
   }
   const status=preview?q.state:care?.sick?"sick":!care||care.legacy?"idle":care.thirst>70?"thirsty":care.hunger>70?"hungry":"idle";c.label.visible=["hungry","thirsty","sick","recover"].includes(status);
   if(c.label.visible)c.label.material=statusMaterial(status);
  }
 }
 setAnimals(0,false);return {setAnimals,setLiveCare,update,status,care,setMilking};
}
