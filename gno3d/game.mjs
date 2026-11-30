import * as T from "three";
import {fresh,apply,load,growth,FIELD_COST,MAX_FIELDS,beginWork,advanceWork,transfer,withBasket,basketVisible} from "./farm.mjs";
import {FIELD_SLOTS,FENCE_SLOTS,fenceBounds,canRestoreFence,segmentDistance} from "./build.mjs";
import {stick,approach,angleDelta,worldInput} from "./controls.mjs";
import {rect,blocked,moveWithCollision,insideRoom,doorCanClose,doorStep,doorPassable,cameraHit,roomWalls,doorColliders,canCrossRoom,PLAYER_RADIUS} from "./rooms.mjs";
import {ROADS,FENCES,HOUSES,MARKET} from "./layout.mjs";
import {makeWorkRoute,routePoint,routeClear,cropOrder,workedCount,carriedWheat} from "./workpath.mjs";
const $=id=>document.getElementById(id);
let state;try{state=load(localStorage)}catch{state=fresh()}
const scene=new T.Scene();scene.background=new T.Color(0xc2dfdd);scene.fog=new T.Fog(0xc2dfdd,32,85);
let renderer;try{renderer=new T.WebGLRenderer({antialias:true});}catch(e){$("failure").hidden=false;throw e;}
renderer.setPixelRatio(Math.min(devicePixelRatio,matchMedia("(pointer: coarse)").matches?1.35:1.8));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;$("world").append(renderer.domElement);
const camera=new T.PerspectiveCamera(54,1,.1,120);
scene.add(new T.HemisphereLight(0xfff6d8,0x627c50,2.5));
const sun=new T.DirectionalLight(0xffe4b7,2.4);sun.position.set(-13,25,12);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-25,right:25,top:25,bottom:-25,near:1,far:65});sun.shadow.bias=-.0005;scene.add(sun);
const mats=new Map();
function mat(c){if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,roughness:.88}));return mats.get(c)}
function mesh(parent,g,c,x,y,z){const m=new T.Mesh(g,mat(c));m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m}
function box(p,x,y,z,w,h,d,c){return mesh(p,new T.BoxGeometry(w,h,d),c,x,y,z)}
function cone(p,x,y,z,r,h,c,n=7){return mesh(p,new T.ConeGeometry(r,h,n),c,x,y,z)}
function ball(p,x,y,z,r,c){return mesh(p,new T.IcosahedronGeometry(r,1),c,x,y,z)}
function group(x,z){const g=new T.Group();g.position.set(x,0,z);scene.add(g);return g}
box(scene,0,-.25,0,62,.5,62,0x87af65);
for(const road of ROADS)box(scene,road.x,.015,road.z,road.w,.035,road.d,0xd0b68b);
const pond=mesh(scene,new T.CylinderGeometry(4.2,4.2,.09,20),0x61aab7,-14,.025,10);pond.scale.z=.65;
let rng=121;function rand(){rng=(rng*1664525+1013904223)>>>0;return rng/4294967296}
function tree(x,z){const g=group(x,z);box(g,0,1,0,.45,2,.45,0x79583d);ball(g,0,2.7,0,1.25,0x477d46);ball(g,-.7,2.1,.3,.83,0x649c4e);ball(g,.7,2.2,-.2,.9,0x548a46)}
for(let i=0;i<44;i++){const side=i%4,a=-27+rand()*54;tree(side===0?-25:side===1?25:a,side===2?-25:side===3?25:a)}
for(let i=0;i<38;i++){const x=-20+rand()*40,z=-20+rand()*40;if(Math.abs(x)<10&&Math.abs(z)<13)continue;ball(scene,x,.15,z,.12+rand()*.2,i%2?0x9db87c:0xe9d595)}
const houses=[],obstacles=[];
function cottage(x,z,name,variant){
 const g=group(x,z),shell=new T.Group(),roof=new T.Group(),furniture=new T.Group();
 g.add(shell,roof,furniture);
 const w=6.2,d=5.6,h=2.85,front=d/2,doorW=1.65,th=.22;
 const room={x,z,w,d,front,doorW,name,warehouse:variant,g,roof,shell,furniture,walls:[],colliders:[],open:false,progress:0};
 function wall(side,cx,cy,cz,ww,hh,dd){
 const m=box(shell,cx,cy,cz,ww,hh,dd,0xe5cf9b);
 room.walls.push({side,m});
 // A permanent solid lower wall remains visible even in camera cutaway.
 if(hh>1){box(g,cx,.29,cz,ww,.58,dd+.02,0xc9ac7d);box(g,cx,.59,cz,ww,.055,dd+.055,0xe9d2a5)}
 return m
}
 function solid(cx,cz,ww,dd){room.colliders.push(rect(x+cx,z+cz,ww,dd))}
 // Floor with wooden planks, threshold and foundation.
 box(g,0,.035,0,w,.08,d,0x9e7750);
 for(let i=0;i<10;i++)box(g,-w/2+.31+i*.62,.082,0,.607,.02,d-.2,i%3===0?0xc2a177:0xb79669);
 box(g,0,.045,front+.31,doorW+.6,.09,.65,0xb5a18a);
 // Four walls; front has a real doorway, not a painted-on door.
 wall("back",0,h/2,-d/2,w,h,th);
 for(const s of [-1,1]){
  const side=s<0?"left":"right";wall(side,s*w/2,h/2,0,th,h,d);
  const fw=(w-doorW)/2,cx=s*(doorW/2+fw/2);
  wall("front",cx,h/2,front,fw,h,th);
 }
 wall("front",0,2.58,front,doorW,.54,th);
 room.colliders.push(...roomWalls(room));
 const trim=new T.Group();g.add(trim);
 for(const s of [-1,1]){room.walls.push({side:"front",m:box(trim,s*(doorW/2+.05),1.18,front,.13,2.36,.32,0x77543c)});box(trim,s*(doorW/2+.05),.29,front,.13,.58,.32,0x77543c)}
 room.walls.push({side:"front",m:box(trim,0,2.36,front,doorW+.3,.16,.32,0x77543c)});
 const hinge=new T.Group();hinge.position.set(-doorW/2,0,front);g.add(hinge);room.hinge=hinge;
 box(hinge,doorW/2,1.15,0,doorW-.06,2.25,.13,0x8e5e3c);
 for(const yy of [.32,1.14,1.94])box(hinge,doorW/2,yy,.08,doorW-.15,.09,.035,0x6f462e);
 ball(hinge,doorW-.22,1.12,.12,.085,0xe5b956);ball(hinge,doorW-.22,1.12,-.12,.085,0xe5b956);
 // Gable roof: two slopes, ridge and chimney. Roof is removed in cutaway mode.
 const slope=Math.atan2(1.45,w/2+.32),length=Math.hypot(w/2+.32,1.45);
 for(const s of [-1,1]){const r=box(roof,s*(w/2+.32)/2,h+.64,0,length,.20,d+.65,variant?0x68847a:0xad6244);r.rotation.z=-s*slope}
 box(roof,0,h+1.41,0,.17,.19,d+.68,0x79523e);
 if(!variant)box(roof,1.45,h+.89,-.85,.55,1.55,.55,0x815a46);
 // Close the exposed gables with triangular wall panels.
 const shape=new T.Shape();shape.moveTo(-w/2,0);shape.lineTo(w/2,0);shape.lineTo(0,1.38);shape.closePath();
 for(const side of [-1,1]){const panel=mesh(roof,new T.ExtrudeGeometry(shape,{depth:.12,bevelEnabled:false}),variant?0xb28b5e:0xe5cf9b,0,h,side*(d/2)-.06)}
 if(variant){
  box(g,0,2.60,front+.20,1.76,.30,.11,0x785438);
  const signCanvas=document.createElement("canvas");signCanvas.width=256;signCanvas.height=48;const sc=signCanvas.getContext("2d");sc.fillStyle="#785438";sc.fillRect(0,0,256,48);sc.fillStyle="#f5e6bb";sc.font="bold 28px sans-serif";sc.textAlign="center";sc.textBaseline="middle";sc.fillText("STORAGE",128,24);
  const st=new T.CanvasTexture(signCanvas);st.colorSpace=T.SRGBColorSpace;const sign=new T.Mesh(new T.PlaneGeometry(1.68,.29),new T.MeshBasicMaterial({map:st}));sign.position.set(0,2.60,front+.27);g.add(sign);
 }
 for(const s of [-1,1]){const win=box(shell,s*1.86,1.65,front+.13,1.02,.86,.10,0x6a99a3);room.walls.push({side:"front",m:win});for(const yy of [-.44,.44])room.walls.push({side:"front",m:box(shell,s*1.86,1.65+yy,front+.19,1.16,.08,.10,0xf0d6a0)});room.walls.push({side:"front",m:box(shell,s*1.86,1.65,front+.19,.08,.86,.10,0xf0d6a0)})}
 // Interior furniture sits on the same walkable world, with independent collision.
 if(!variant){
 box(furniture,-1.8,.34,-1.6,1.52,.51,1.8,0x805b41);box(furniture,-1.8,.67,-1.6,1.42,.22,1.72,0xf2e6ce);box(furniture,-1.8,.83,-1.97,1.28,.18,.58,0xe7eee4);box(furniture,-1.8,.81,-1.23,1.42,.13,1.04,variant?0x658c84:0xb96c55);box(furniture,-1.8,.85,-2.48,1.55,1.02,.16,0x6c4d38);solid(-2.04,-1.72,1.99,2.05);
 box(furniture,1.95,.53,-1.95,1.38,.96,.91,0x996c47);box(furniture,1.95,1.04,-1.95,1.51,.13,1.03,0xc79d62);solid(2.12,-2.06,1.76,1.36);
 for(let i=0;i<3;i++)box(furniture,1.95,.33+i*.29,-1.45,1.15,.23,.06,0xb38353);
 box(furniture,2.04,.69,.38,1.37,.13,1.06,0xc89b61);for(const xx of [1.5,2.58])for(const zz of [0,.76])box(furniture,xx,.36,zz,.12,.60,.12,0x845b41);solid(2.14,.38,1.72,1.16);
 const vase=mesh(furniture,new T.CylinderGeometry(.12,.17,.25,9),0x6e9790,2.18,.9,.34);ball(furniture,2.18,1.12,.34,.20,0x71964a);
 box(furniture,0,.108,-.33,1.42,.015,1.62,0x69877a);for(const s of [-1,1])box(furniture,s*.63,.12,-.33,.08,.015,1.45,0xe3c58b);
 }else{
  // Walkable storage room: racks at the rear and sides, open central aisle.
  const stored={wheat:[],seeds:[]};room.stored=stored;
  for(const side of [-1,1]){
   const xx=side*2.17;
   for(const zz of [-2.24,-.75])for(const yy of [.10,1.12])box(furniture,xx,yy,zz,.98,.13,1.45,0xa77b4a);
   for(const dx of [-.48,.48])for(const zz of [-2.95,-1.52,-.03])box(furniture,xx+dx,.82,zz+.25,.11,1.63,.11,0x745337);
   solid(xx,-1.48,1.14,2.90);
  }
  const counter=group(x,z);g.remove(counter);scene.remove(counter);g.add(counter);counter.position.set(0,0,-2.06);
  box(counter,0,.43,0,1.30,.70,.84,0x92704a);box(counter,0,.84,0,1.48,.14,.96,0xd1ae76);solid(0,-2.06,1.48,.96);
  for(let i=0;i<6;i++){
   const sack=new T.Group();furniture.add(sack);sack.position.set(-2.17,.32+Math.floor(i/3)*1.02,-2.20+(i%3)*.52);
   const bag=ball(sack,0,0,0,.25,0xd5b780);bag.scale.set(.9,1.17,.9);box(sack,0,.24,0,.15,.09,.15,0x987340);stored.wheat.push(sack);
   const crate=new T.Group();furniture.add(crate);crate.position.set(2.17,.34+Math.floor(i/3)*1.02,-2.20+(i%3)*.52);
   box(crate,0,0,0,.43,.40,.43,0xa97b49);for(const yy of [-.12,.12])box(crate,0,yy,.225,.43,.065,.03,0xe0b17a);stored.seeds.push(crate);
  }
  room.storagePoint={x,z:z-.77};
 }
 const lamp=new T.PointLight(0xffd6a0,6,8,2);lamp.position.set(0,2.2,-.6);lamp.visible=false;g.add(lamp);room.lamp=lamp;
 houses.push(room);obstacles.push(...room.colliders);
}
for(const h of HOUSES)cottage(h.x,h.z,h.name,h.variant);
const market=group(MARKET.x,MARKET.z);box(market,0,.55,0,3,1.1,2,0x99734c);for(const x of [-1.35,1.35])for(const z of [-.85,.85])box(market,x,1.7,z,.13,3.4,.13,0x775a40);for(let i=0;i<6;i++)box(market,-1.25+i*.5,3.15,0,.5,.2,2.5,i%2?0xeed2a3:0xb85c44);for(let i=0;i<5;i++)ball(market,-1+i*.5,1.28,.25,.24,0xe6b84e);
// The same slot data drives the render geometry, collision and save state.
const fences=FENCE_SLOTS.map((f,i)=>{
 const node=group(f.x,f.z);node.rotation.y=f.vertical?Math.PI/2:0;
 for(const x of [-f.length/2,f.length/2])box(node,x,.5,0,.16,1,.16,0xbda279);
 for(const y of [.36,.76])box(node,0,y,0,f.length,.13,.12,0xd3b789);
 const ghost=group(f.x,f.z);ghost.rotation.y=node.rotation.y;
 const marker=box(ghost,0,.045,0,f.length,.025,.13,0xb5cb86);marker.castShadow=false;
 node.visible=state.fences[i];ghost.visible=false;
 return {...f,node,ghost};
});
obstacles.push(rect(MARKET.x,MARKET.z,3,2),rect(-14,10,6.5,3.9));
let buildMode=null;
const soilCanvas=document.createElement("canvas");soilCanvas.width=soilCanvas.height=128;
const ctx=soilCanvas.getContext("2d");ctx.fillStyle="#d2b097";ctx.fillRect(0,0,128,128);
for(let j=0;j<2600;j++){const v=rand();ctx.fillStyle=v>.5?"#7d503533":"#f8e0bd55";const r=1+rand()*2;ctx.fillRect(rand()*128,rand()*128,r,r*.65)}
const soilTexture=new T.CanvasTexture(soilCanvas);soilTexture.colorSpace=T.SRGBColorSpace;soilTexture.wrapS=soilTexture.wrapT=T.RepeatWrapping;soilTexture.repeat.set(2,2);
const drySoil=new T.MeshStandardMaterial({color:0x8d5738,map:soilTexture,roughness:1}),wetSoil=new T.MeshStandardMaterial({color:0x513825,map:soilTexture,roughness:1});
const stemGeo=new T.CylinderGeometry(.025,.04,.64,5),leafGeo=new T.SphereGeometry(.16,5,3),grainGeo=new T.ConeGeometry(.105,.26,6);
const stemMat=mat(0x66853e),leafMat=mat(0x699b43),grainMat=new T.MeshStandardMaterial({color:0xffffff,roughness:.86});
const dummy=new T.Object3D(),grainGreen=new T.Color(0x95b64d),grainGold=new T.Color(0xe3b64d);
const plots=FIELD_SLOTS.map((slot,i)=>{
 const {x,z}=slot,node=group(x,z),ghost=group(x,z),crops=[];
 // Low earth bed, weathered edging and rounded raised furrows rather than tall boards.
 box(node,0,.065,0,3.72,.13,3.42,0x785337);
 for(const xx of [-1.79,1.79])box(node,xx,.11,0,.11,.13,3.42,0xa27d51);
 for(const zz of [-1.65,1.65])box(node,0,.11,zz,3.5,.13,.11,0xa27d51);
 const soil=box(node,0,.095,0,3.46,.13,3.17,0x8d5738);soil.material=drySoil;
 const rows=[];
 for(let j=0;j<4;j++){const ridge=mesh(node,new T.CylinderGeometry(.27,.27,2.97,8),0x946044,-1.2+j*.8,.19,0);ridge.rotation.x=Math.PI/2;ridge.scale.set(1,1,.30);ridge.material=drySoil;rows.push(ridge)}
 // Small clods are instanced to keep the mobile draw count low.
 const clods=new T.InstancedMesh(new T.IcosahedronGeometry(.045,0),mat(0xa47a51),24);
 for(let j=0;j<24;j++){dummy.position.set((rand()-.5)*3.2,.16,(rand()-.5)*2.95);dummy.rotation.set(rand(),rand()*6,0);dummy.scale.set(1+rand(),.55,1);dummy.updateMatrix();clods.setMatrixAt(j,dummy.matrix)}node.add(clods);
 const stems=new T.InstancedMesh(stemGeo,stemMat,16),leaves=new T.InstancedMesh(leafGeo,leafMat,32),grains=new T.InstancedMesh(grainGeo,grainMat,48);
 for(const obj of [stems,leaves,grains]){obj.castShadow=true;obj.receiveShadow=true;obj.frustumCulled=false;obj.count=0;node.add(obj)}
 for(let j=0;j<16;j++)crops.push({x:-1.2+j%4*.8+(rand()-.5)*.12,z:-1.16+Math.floor(j/4)*.77+(rand()-.5)*.12});
 const outline=new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(3.72,.035,3.42)),new T.LineBasicMaterial({color:0xf5e2a0}));outline.position.y=.045;ghost.add(outline);
 node.visible=i<state.plots.length;ghost.visible=false;
 return {x,z,g:node,ghost,soil,rows,stems,leaves,grains,crops};
});
function refreshBuild(){
 fences.forEach((f,i)=>{f.node.visible=state.fences[i];f.ghost.visible=buildMode==="fence"&&!state.fences[i]});
 plots.forEach((p,i)=>{p.g.visible=i<state.plots.length;p.ghost.visible=buildMode==="field"&&i===state.plots.length});
}
function setInstance(obj,index,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0){
 dummy.position.set(x,y,z);dummy.rotation.set(rx,ry,rz);dummy.scale.set(sx,sy,sz);dummy.updateMatrix();obj.setMatrixAt(index,dummy.matrix);
}
function updateCrops(now){
 for(let i=0;i<state.plots.length;i++){
  const p=state.plots[i],v=plots[i],stage=growth(p,now);
  const active=work?.index===i&&work.route?work:null,done=active?workedCount(active):0;
  const order=active?cropOrder(active.route.reverse):[];
  const visited=new Set(order.slice(0,done));
  v.soil.material=p?.watered?wetSoil:drySoil;
  for(let r=0;r<v.rows.length;r++)v.rows[r].material=p?.watered||(active?.action==="water"&&order.slice(0,done).some(j=>j%4===r))?wetSoil:drySoil;
  const indices=Array.from({length:16},(_,j)=>j).filter(j=>p?!(active?.action==="harvest"&&visited.has(j)):active?.action==="plant"&&visited.has(j));
  const n=indices.length;v.stems.count=n;v.leaves.count=n*2;v.grains.count=stage>=.56?n*3:0;
  for(let j=0;j<n;j++){const c=v.crops[indices[j]],height=.12+stage*.80;
   setInstance(v.stems,j,c.x,.18+height/2,c.z,1,height/.64,1,0,j*.4);
   for(let k=0;k<2;k++){const sign=k?1:-1;setInstance(v.leaves,j*2+k,c.x+sign*height*.12,.18+height*(.36+k*.19),c.z,.45+stage*.55,.25,.42+stage*.30,0,j*.5,sign*.66)}
   if(stage>=.56)for(let k=0;k<3;k++){setInstance(v.grains,j*3+k,c.x+(k-1)*.055,.18+height+.065+Math.abs(k-1)*-.025,c.z,.65+stage*.35,.55+stage*.45,.7,0,j*.3,(k-1)*.26);v.grains.setColorAt(j*3+k,stage>=1?grainGold:grainGreen)}
  }
  for(const obj of [v.stems,v.leaves,v.grains]){obj.instanceMatrix.needsUpdate=true;if(obj.instanceColor)obj.instanceColor.needsUpdate=true}
 }
}
refreshBuild();
const player=group(0,5);
const body=new T.Group();player.add(body);box(body,0,.88,0,.55,.7,.36,0x376c70);ball(body,0,1.43,0,.3,0xe0a879);const hat=mesh(body,new T.CylinderGeometry(.48,.48,.08,12),0xdbb46a,0,1.58,0);mesh(body,new T.CylinderGeometry(.27,.34,.24,12),0xd4a352,0,1.72,0);
const legs=[],arms=[];
for(const x of [-.15,.15]){const g=new T.Group();g.position.set(x,.64,0);body.add(g);box(g,0,-.24,0,.22,.47,.24,0x344a51);box(g,0,-.48,.07,.25,.14,.36,0x604936);legs.push(g)}
for(const x of [-.39,.39]){const g=new T.Group();g.position.set(x,1.1,0);body.add(g);box(g,0,-.16,0,.22,.28,.25,0x376c70);box(g,0,-.36,0,.18,.25,.19,0xe2a778);arms.push(g)}
// Woven harvest basket, attached to the back, with visible bundles tied to inventory.
const basket=new T.Group();body.add(basket);basket.position.set(0,.79,-.37);
const basketBody=mesh(basket,new T.CylinderGeometry(.31,.23,.49,12),0xb68a4c,0,0,0);
const basketTop=mesh(basket,new T.CylinderGeometry(.28,.28,.025,12),0x785333,0,.25,0);
for(let j=0;j<5;j++){const r=mesh(basket,new T.TorusGeometry(.235+j*.017,.022,5,12),j%2?0xe0b57b:0x926236,0,-.19+j*.095,0);r.rotation.x=Math.PI/2}
const straps=new T.Group();body.add(straps);for(const x of [-.20,.20]){box(straps,x,.96,.195,.055,.43,.035,0x8b6945);box(straps,x,.63,-.07,.055,.05,.48,0x8b6945)}
const bundles=[];
for(let i=0;i<7;i++){
 const b=new T.Group();basket.add(b);b.position.set((i%3-1)*.145,.24+Math.floor(i/3)*.045,(Math.floor(i/3)-1)*.14);b.rotation.z=(i%3-1)*.17;
 for(let j=0;j<3;j++){const xx=(j-1)*.045;box(b,xx,.14,0,.024,.32,.024,0xbfa352);const ear=mesh(b,new T.CapsuleGeometry(.041,.13,2,5),0xe5bf58,xx,.31,0);ear.rotation.z=(j-1)*.15}
 bundles.push(b);
}
function updateBasket(){
 const count=carriedWheat(state.wheat,work);basket.visible=straps.visible=basketVisible(state,work);
 for(let i=0;i<bundles.length;i++)bundles[i].visible=i<Math.min(7,Math.ceil(count*1.5));
}

for(const x of [-.12,.12]){box(body,x,1.46,.267,.045,.065,.035,0x47392d)}
body.rotation.y=Math.PI;
const tools=new T.Group();arms[1].add(tools);tools.position.set(0,-.48,.02);
const can=new T.Group();tools.add(can);box(can,0,-.02,.08,.30,.27,.27,0x6593a1);box(can,0,.03,.30,.085,.085,.30,0x6593a1);ball(can,0,.03,.46,.09,0x94b6b9);const handle=mesh(can,new T.TorusGeometry(.12,.025,5,12),0x466b76,0,.15,.06);handle.rotation.y=Math.PI/2;
const sickle=new T.Group();tools.add(sickle);box(sickle,0,-.07,0,.08,.26,.08,0x765239);const blade=mesh(sickle,new T.TorusGeometry(.17,.035,6,12,Math.PI*1.15),0xd2d9d2,.02,-.22,.10);blade.rotation.z=.5;
can.visible=sickle.visible=false;
const particles=Array.from({length:18},()=>{const m=ball(scene,0,0,0,.045,0xdab16a);m.castShadow=false;m.visible=false;return {m,age:0,life:0,from:new T.Vector3(),to:new T.Vector3()}});
let work=null,burst=-1;
const handPos=new T.Vector3();
function emitWork(a,i,count){tools.getWorldPosition(handPos);const plot=plots[i],order=cropOrder(work.route.reverse),ix=order[Math.min(15,Math.max(0,count-1))],crop=plot.crops[ix];let k=0;for(const item of particles){if(item.m.visible)continue;if(k++>=4)break;
 if(a==="harvest"){item.from.set(plot.x+crop.x,.55,plot.z+crop.z);basket.getWorldPosition(item.to);item.to.y+=.32}
 else{item.from.copy(handPos);item.to.set(plot.x+crop.x+(rand()-.5)*.22,.28,plot.z+crop.z+(rand()-.5)*.25)}
 item.age=0;item.life=.40+rand()*.25;item.m.material=mat(a==="water"?0x72b9e3:a==="harvest"?0xe8c268:0xc49657);item.m.scale.setScalar(a==="water"?.8:1);item.m.visible=true
}}
function particleFrame(dt){for(const item of particles){if(!item.m.visible)continue;item.age+=dt;const t=Math.min(1,item.age/item.life);item.m.position.lerpVectors(item.from,item.to,t);item.m.position.y+=Math.sin(t*Math.PI)*.48;if(t===1)item.m.visible=false}}

const ring=mesh(scene,new T.TorusGeometry(.55,.07,6,24),0xffe2a0,0,.35,0);ring.rotation.x=-Math.PI/2;ring.visible=false;
const keys=new Set(),aliases={arrowup:"w",arrowdown:"s",arrowleft:"a",arrowright:"d"};
let yaw=0,angle=0,zoom=1,analog={x:0,y:0},stickId=null,dragId=null,lastDrag=0;
const pad=$("pad"),knob=$("knob"),canvas=renderer.domElement;
function key(e){return aliases[e.key.toLowerCase()]||e.key.toLowerCase()}
function resetStick(){stickId=null;analog={x:0,y:0};knob.style.transform="translate(0px,0px)";pad.classList.remove("held")}
function moveStick(e){const b=pad.getBoundingClientRect(),radius=b.width*.33;
 const dx=e.clientX-b.left-b.width/2,dy=e.clientY-b.top-b.height/2;
 analog=stick(dx,dy,radius);
 const d=Math.hypot(dx,dy),scale=d>radius?radius/d:1;
 knob.style.transform="translate("+dx*scale+"px,"+dy*scale+"px)";
}
pad.addEventListener("pointerdown",e=>{if(stickId!==null)return;e.preventDefault();stickId=e.pointerId;pad.setPointerCapture(e.pointerId);pad.classList.add("held");moveStick(e)});
pad.addEventListener("pointermove",e=>{if(e.pointerId===stickId)moveStick(e)});
for(const ev of ["pointerup","pointercancel","lostpointercapture"])pad.addEventListener(ev,e=>{if(e.pointerId===stickId)resetStick()});
canvas.addEventListener("pointerdown",e=>{if(dragId!==null)return;dragId=e.pointerId;lastDrag=e.clientX;canvas.setPointerCapture(e.pointerId)});
canvas.addEventListener("pointermove",e=>{if(dragId===e.pointerId){yaw-=(e.clientX-lastDrag)*.007;lastDrag=e.clientX}});
for(const ev of ["pointerup","pointercancel","lostpointercapture"])canvas.addEventListener(ev,e=>{if(dragId===e.pointerId)dragId=null});
canvas.addEventListener("wheel",e=>{e.preventDefault();zoom=T.MathUtils.clamp(zoom+e.deltaY*.001,.75,1.5)},{passive:false});
addEventListener("keydown",e=>{const k=key(e);if(k==="escape"&&storageOpen){closeStorage();return}if(storageOpen)return;if(["w","a","s","d","e","q"].includes(k)){e.preventDefault();if(k==="e"&&!e.repeat)interact();else if(k==="q"&&!e.repeat)yaw+=Math.PI/2;else if("wasd".includes(k))keys.add(k)}});
addEventListener("keyup",e=>keys.delete(key(e)));
function clearInput(){keys.clear();resetStick();dragId=null}
addEventListener("blur",clearInput);document.addEventListener("visibilitychange",()=>{if(document.hidden)clearInput()});
$("turn").onclick=()=>yaw+=Math.PI/2;
let zoomed=false;$("zoom").onclick=()=>{zoomed=!zoomed;zoom=zoomed?1.32:1};
let noticeUntil=performance.now()+4500;
function notify(message){$("notice").textContent=message;$("notice").classList.add("visible");noticeUntil=performance.now()+3200}
let target=null,currentRoom=null,storageOpen=false;
const warehouse=houses.find(h=>h.warehouse);
function persist(){try{localStorage.setItem("growhaven-3d-v1",JSON.stringify(state))}catch{}}
function nearStorage(){return currentRoom===warehouse&&Math.hypot(player.position.x-warehouse.storagePoint.x,player.position.z-warehouse.storagePoint.z)<1.65}
function renderStorage(){for(const item of ["wheat","seeds"]){setText("carry-"+item,state[item]);setText("stored-"+item,state.storage[item]);warehouse.stored[item].forEach((obj,i)=>obj.visible=i<Math.min(6,state.storage[item]));for(const dir of ["store","take"]){const count=dir==="store"?state[item]:state.storage[item];$(dir+"-"+item).disabled=!count;$(dir+"-all-"+item).disabled=!count}}}
function closeStorage(){storageOpen=false;$("storage-panel").hidden=true;clearInput();target=nearest();ui()}
function openStorage(){if(work||!nearStorage())return;storageOpen=true;clearInput();vx=vz=0;$("storage-panel").hidden=false;renderStorage();$("storage-close").focus()}
$("storage-close").onclick=closeStorage;
for(const item of ["wheat","seeds"])for(const dir of ["store","take"])for(const all of [false,true]){$(dir+(all?"-all":"")+"-"+item).onclick=()=>{if(!storageOpen||!nearStorage())return;const count=dir==="store"?state[item]:state.storage[item];try{state=transfer(state,dir,item,all?count:1);persist();renderStorage();updateBasket();ui();notify(dir==="store"?"Items stored":"Items collected")}catch(e){notify(e.message)}}}
$("basket-toggle").onclick=()=>{if(work||storageOpen)return;try{state=withBasket(state,!state.basketEquipped);persist();updateBasket();ui();notify(state.basketEquipped?"Basket equipped":"Basket removed")}catch(e){notify(e.message)}};
function setBuild(mode){if(work)return;if(currentRoom){notify("Go outside to build");return}buildMode=mode;refreshBuild();$("build-panel").hidden=!mode;$("build-toggle").setAttribute("aria-pressed",String(!!mode));$("build-fence").setAttribute("aria-pressed",String(mode==="fence"));$("build-field").setAttribute("aria-pressed",String(mode==="field"));target=nearest();ui()}
$("build-toggle").onclick=()=>setBuild(buildMode?null:"fence");$("build-fence").onclick=()=>setBuild("fence");$("build-field").onclick=()=>setBuild("field");
function nearest(){
 if(nearStorage())return {type:"storage",x:warehouse.storagePoint.x,z:warehouse.storagePoint.z};
 if(buildMode==="fence"){let best=null,d=2.25;for(let i=0;i<fences.length;i++){const f=fences[i],v=segmentDistance(f,player.position.x,player.position.z);if(v<d){d=v;best={type:"fence",i,x:f.x,z:f.z}}}return best}
 if(buildMode==="field"){const i=state.plots.length,p=plots[i];return p&&Math.hypot(player.position.x-p.x,player.position.z-p.z)<3.6?{type:"expand",i,x:p.x,z:p.z}:null}
 let door=null,doorDistance=2.5;
 for(const house of houses){const d=Math.hypot(player.position.x-house.x,player.position.z-(house.z+house.front));if(d<doorDistance){doorDistance=d;door={type:"door",house,x:house.x,z:house.z+house.front}}}
 if(door)return door;
 if(currentRoom)return null;
 let best=null,d=3.05;for(let i=0;i<plots.length;i++){const p=plots[i],v=Math.hypot(player.position.x-p.x,player.position.z-p.z);if(v<d){d=v;best={type:"plot",i,x:p.x,z:p.z}}}const v=Math.hypot(player.position.x-MARKET.x,player.position.z-MARKET.z);if(v<d)best={type:"market",x:MARKET.x,z:MARKET.z};return best}
function available(){if(work||storageOpen||!target)return null;if(target.type==="storage")return "storage";if(target.type==="fence")return state.fences[target.i]?"removeFence":"restoreFence";if(target.type==="expand")return "expand";if(target.type==="door")return target.house.open?"closeDoor":"openDoor";if(target.type==="market")return "sell";const p=state.plots[target.i];return !p?"plant":Date.now()>=p.ready?"harvest":!p.watered?"water":null}
function change(a,i){try{state=apply(state,a,i);try{localStorage.setItem("growhaven-3d-v1",JSON.stringify(state))}catch{}notify({plant:"Wheat planted",water:"Watered · growth accelerated",harvest:"+2 wheat harvested",sell:"Harvest sold at the market",buy:"Seed purchased",removeFence:"Fence removed",restoreFence:"Fence rebuilt",expand:"New field unlocked"}[a])}catch(e){notify(e.message)}}
function interact(){
 const a=available();if(!a)return;
 if(a==="storage"){openStorage();return}
 if(target.type==="fence"||target.type==="expand"){
  if(a==="restoreFence"&&!canRestoreFence(target.i,player.position.x,player.position.z)){notify("Step away from the fence first");return}
  change(a,target.i);refreshBuild();target=nearest();ui();return;
 }
 if(target.type==="door"){
  const h=target.house;
  if(h.open&&!doorCanClose(h,player.position.x,player.position.z)){notify("Step clear of the doorway first");return}
  h.open=!h.open;notify(h.open?"Door opened · walk inside or outside":"Door closed");ui();return;
 }
 if(["plant","water","harvest"].includes(a)){
  try{
   const pending=beginWork(state,a,target.i,Date.now()),plot=plots[target.i];
   const route=makeWorkRoute(plot,player.position.x,player.position.z);
   const solid=obstacles.slice();for(let i=0;i<fences.length;i++)if(state.fences[i])solid.push(fenceBounds(i));
   for(const h of houses)solid.push(...doorColliders(h));
   if(!routeClear(route,solid)){notify("Use the farm entrance and step closer to the field");return}
   work={...pending,route,approachElapsed:0,duration:route.duration};burst=0;vx=0;vz=0;resetStick();notify({plant:"Sowing row by row…",water:"Watering row by row…",harvest:"Harvesting row by row…"}[a]);ui()
  }catch(e){notify(e.message)}
 }else change(a,target.i)
}
$("action").onclick=interact;$("buy").onclick=()=>{if(target?.type==="market")change("buy")};
function setText(id,value){const el=$(id),s=String(value);if(el.textContent!==s)el.textContent=s}
function ui(){
 const a=available(),p=target?.type==="plot"?state.plots[target.i]:null;
 setText("coins",state.coins);setText("seeds",state.seeds);setText("harvest",state.wheat);
 setText("target",work?(work.approachElapsed<work.route.approachDuration?"Walking to row":"Working · "+Math.floor(work.elapsed/work.duration*100)+"%"):target?.type==="fence"?(state.fences[target.i]?"Wood fence":"Empty fence slot"):target?.type==="expand"?"New field · "+FIELD_COST+" Coin":buildMode==="field"?(state.plots.length>=MAX_FIELDS?"All fields unlocked":"Find the outlined field"):buildMode==="fence"?"Walk near a fence":target?.type==="storage"?"Storage counter":target?.type==="door"?target.house.name:target?.type==="market"?"Valley market":target?"Field "+(target.i+1)+(p&&p.ready>Date.now()?" · "+Math.ceil((p.ready-Date.now())/1000)+"s":""):currentRoom?"Inside · "+currentRoom.name:"Explore the valley");
 setText("action",work?{plant:"Sowing…",water:"Watering…",harvest:"Harvesting…"}[work.action]:{plant:"Plant",water:"Water",harvest:"Harvest",sell:"Sell",openDoor:"Open door",closeDoor:"Close door",storage:"Storage",removeFence:"Remove",restoreFence:"Rebuild",expand:"Add field"}[a]||"Interact");
 $("action").disabled=!!work||!a||(a==="expand"&&state.coins<FIELD_COST)||(a==="plant"&&!state.seeds)||(a==="sell"&&!state.wheat)||(a==="closeDoor"&&!doorCanClose(target.house,player.position.x,player.position.z));
 $("action").classList.toggle("door-action",target?.type==="door");
 setText("location",currentRoom?currentRoom.name:"The Valley");
 setText("basket-toggle",state.basketEquipped?"Unequip basket":"Equip basket");$("basket-toggle").disabled=!!work||storageOpen||state.wheat>0;$("basket-toggle").title=state.wheat>0?"Store or sell wheat before removing basket":"";renderStorage();
 $("build-toggle").disabled=!!work;setText("land-count",state.plots.length+"/"+MAX_FIELDS+" fields");$("buy").hidden=target?.type!=="market"||!!work;$("buy").disabled=state.coins<4;
 $("actions").classList.toggle("near",!!target);
 setText("quest",state.wheat?"Store wheat or sell at the market":state.plots.some(Boolean)?"Tend your growing crops":state.seeds?"Plant your first wheat":state.storage.seeds?"Collect seeds from storage":"Buy seeds at the market");
 if(performance.now()>noticeUntil)$("notice").classList.remove("visible");
}
function resize(){renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.fov=camera.aspect<.8?65:54;camera.updateProjectionMatrix()}
addEventListener("resize",resize);resize();
const clock=new T.Clock(),desired=new T.Vector3(),focus=new T.Vector3(0,1,5);
let elapsed=0,vx=0,vz=0,camZoom=1,lastUI=0;
function frame(){
 requestAnimationFrame(frame);const dt=Math.min(clock.getDelta(),.05);
 angle=approach(angle,yaw,8,dt);camZoom=approach(camZoom,zoom,5,dt);
 const kx=(keys.has("d")?1:0)-(keys.has("a")?1:0),ky=(keys.has("s")?1:0)-(keys.has("w")?1:0);
 const input=work||storageOpen?{x:0,z:0}:worldInput(kx+analog.x,ky+analog.y,angle);
 const maxSpeed=currentRoom?3.0:4.8;
 vx=approach(vx,input.x*maxSpeed,12,dt);vz=approach(vz,input.z*maxSpeed,12,dt);
 const colliders=obstacles.slice();for(let i=0;i<fences.length;i++)if(state.fences[i])colliders.push(fenceBounds(i));
 for(const h of houses){
  h.progress=doorStep(h.progress,h.open,dt);h.hinge.rotation.y=h.progress*Math.PI/2;
  colliders.push(...doorColliders(h));
 }
 const oldX=player.position.x,oldZ=player.position.z;
 let routeTime=0,approachTime=0;
 if(work){
  const remaining=Math.max(0,work.route.approachDuration-work.approachElapsed);
  approachTime=Math.min(dt,remaining);routeTime=Math.min(dt-approachTime,work.duration-work.elapsed);
  const point=routePoint(work.route,work.approachElapsed+approachTime,work.elapsed+routeTime);
  vx=dt>0?(point.x-oldX)/dt:0;vz=dt>0?(point.z-oldZ)/dt:0;
 }
 let next=moveWithCollision(oldX,oldZ,vx*dt,vz*dt,colliders,PLAYER_RADIUS);
 // Independent room boundary guard: only the actual open doorway permits crossing.
 if(houses.some(h=>!canCrossRoom(h,oldX,oldZ,next.x,next.z)))next={x:oldX,z:oldZ,hitX:true,hitZ:true};
 if(work&&(next.hitX||next.hitZ)){work=null;can.visible=sickle.visible=false;notify("Work interrupted by an obstacle");updateCrops(Date.now());ui()}
 player.position.x=next.x;player.position.z=next.z;
 const speed=dt>0?Math.hypot(next.x-oldX,next.z-oldZ)/dt:0;
 if(next.hitX)vx=0;if(next.hitZ)vz=0;
 const previousRoom=currentRoom;currentRoom=houses.find(h=>insideRoom(h,next.x,next.z))||null;
 if(previousRoom!==currentRoom){if(currentRoom&&buildMode){buildMode=null;refreshBuild();$("build-panel").hidden=true;$("build-toggle").setAttribute("aria-pressed","false")}notify(currentRoom?"Inside "+currentRoom.name:"Back outside");ui()}

 // Work route: approach a row, then walk the two aisles in a serpentine path.
 if(work){
  work.approachElapsed+=approachTime;
  const action=work.action,t=work.elapsed/work.duration,working=work.approachElapsed>=work.route.approachDuration-.00001;
  if(speed>.015)body.rotation.y+=angleDelta(body.rotation.y,Math.atan2(next.x-oldX,next.z-oldZ))*(1-Math.exp(-dt*16));
  elapsed+=dt*speed*3.2;const stride=Math.min(1,speed/2.4)*.58;
  for(let i=0;i<2;i++)legs[i].rotation.x=approach(legs[i].rotation.x,Math.sin(elapsed+i*Math.PI)*stride,18,dt);
  const swing=Math.sin(work.elapsed*Math.PI*3.3),bend=.5+.5*Math.sin(work.elapsed*Math.PI*2);
  body.rotation.x=approach(body.rotation.x,working?(action==="harvest"?.35*bend:action==="water"?.16:.09):0,14,dt);
  arms[1].rotation.x=approach(arms[1].rotation.x,working?(action==="plant"?-.65-.60*swing:action==="water"?-.9-.22*swing:-.7-.58*swing):-Math.sin(elapsed)*stride,18,dt);
  arms[1].rotation.z=approach(arms[1].rotation.z,working?(action==="plant"?-.48-.40*swing:-.20-.16*swing):0,18,dt);
  arms[0].rotation.x=approach(arms[0].rotation.x,working?(action==="harvest"?-.45*bend:.16):-Math.sin(elapsed+Math.PI)*stride,14,dt);
  body.position.y=approach(body.position.y,Math.abs(Math.sin(elapsed))*stride*.06-(working&&action==="harvest"?.075*bend:0),12,dt);
  can.visible=working&&action==="water";sickle.visible=working&&action==="harvest";
  if(working&&routeTime>0){
   const count=workedCount({...work,elapsed:work.elapsed+routeTime});
   if(count>burst){burst=count;emitWork(action,work.index,count)}
   const result=advanceWork(state,work,routeTime,Date.now());work=result.work;
   if(result.done){if(result.error)notify(result.error);else{state=result.state;try{localStorage.setItem("growhaven-3d-v1",JSON.stringify(state))}catch{}notify({plant:"Wheat planted",water:"Watered · growth accelerated",harvest:"+2 wheat in your basket"}[action])}can.visible=sickle.visible=false;updateCrops(Date.now());ui()}
  }
 }else{
  if(speed>.08)body.rotation.y+=angleDelta(body.rotation.y,Math.atan2(next.x-oldX,next.z-oldZ))*(1-Math.exp(-dt*14));
  elapsed+=dt*speed*2.8;const stride=Math.min(1,speed/4.8)*.65;
  for(let i=0;i<2;i++){const swing=Math.sin(elapsed+i*Math.PI)*stride;legs[i].rotation.x=approach(legs[i].rotation.x,swing,18,dt);arms[i].rotation.x=approach(arms[i].rotation.x,-swing*.7,18,dt);arms[i].rotation.z=approach(arms[i].rotation.z,0,18,dt)}
  body.rotation.x=approach(body.rotation.x,0,14,dt);body.position.y=approach(body.position.y,Math.abs(Math.sin(elapsed))*stride*.075,12,dt);
 }
 const onBed=plots.slice(0,state.plots.length).some(p=>Math.abs(next.x-p.x)<1.8&&Math.abs(next.z-p.z)<1.65);
 player.position.y=approach(player.position.y,currentRoom?.10:onBed?.18:0,12,dt);
 updateBasket();particleFrame(dt);
 const portrait=camera.aspect<.8,dist=(currentRoom?6.0:portrait?9.8:8.8)*camZoom,height=(currentRoom?6.8:portrait?7.6:6.2)*camZoom;
 desired.set(player.position.x+Math.sin(angle)*dist,height,player.position.z+Math.cos(angle)*dist);
 for(const h of houses){
  const inside=h===currentRoom;
  // Cut away the roof and camera-facing walls indoors; outdoors remove occluding shell
  // only when a camera-to-player segment intersects the building below its roofline.
  const hit=cameraHit(h,player.position.x,player.position.z,camera.position.x,camera.position.z,camera.position.y)||cameraHit(h,player.position.x,player.position.z,desired.x,desired.z,desired.y);
  const occludes=!inside&&hit;
  h.roof.visible=!(inside||occludes);
  const rx=desired.x-h.x,rz=desired.z-h.z;
  for(const {side,m} of h.walls){
   const facing=side==="front"?rz>0:side==="back"?rz<0:side==="left"?rx<0:rx>0;
   m.visible=!((inside||occludes)&&facing);
  }
  h.lamp.visible=inside;
 }

 camera.position.lerp(desired,1-Math.exp(-dt*7));
 focus.x=approach(focus.x,player.position.x-Math.sin(angle)*1.0,10,dt);focus.z=approach(focus.z,player.position.z-Math.cos(angle)*1.0,10,dt);camera.lookAt(focus);
 target=nearest();ring.visible=!!target&&!work;if(target){ring.position.set(target.x,target.type==="door"?.13:target.type==="plot"?.24:.13,target.z);ring.scale.setScalar((target.type==="expand"?2:1)*(1+.08*Math.sin(performance.now()*.004)))}
 const now=Date.now();
 if(now-lastUI>100){lastUI=now;
 updateCrops(now);ui()}
 renderer.render(scene,camera);
}
camera.position.set(0,7.6,14.8);frame();
