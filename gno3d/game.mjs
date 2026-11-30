import * as T from "three";
import {fresh,apply,load} from "./farm.mjs";
import {stick,approach,angleDelta,worldInput} from "./controls.mjs";
import {rect,moveWithCollision,insideRoom,doorCanClose,doorStep,doorPassable,cameraHit,roomWalls,doorColliders,canCrossRoom,PLAYER_RADIUS} from "./rooms.mjs";
import {ROADS,FENCES,HOUSES,MARKET} from "./layout.mjs";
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
 const room={x,z,w,d,front,doorW,name,g,roof,shell,furniture,walls:[],colliders:[],open:false,progress:0};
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
 box(roof,0,h+1.41,0,.17,.19,d+.68,0x79523e);box(roof,1.45,h+.89,-.85,.55,1.55,.55,0x815a46);
 for(const s of [-1,1]){const win=box(shell,s*1.86,1.65,front+.13,1.02,.86,.10,0x6a99a3);room.walls.push({side:"front",m:win});for(const yy of [-.44,.44])room.walls.push({side:"front",m:box(shell,s*1.86,1.65+yy,front+.19,1.16,.08,.10,0xf0d6a0)});room.walls.push({side:"front",m:box(shell,s*1.86,1.65,front+.19,.08,.86,.10,0xf0d6a0)})}
 // Interior furniture sits on the same walkable world, with independent collision.
 box(furniture,-1.8,.34,-1.6,1.52,.51,1.8,0x805b41);box(furniture,-1.8,.67,-1.6,1.42,.22,1.72,0xf2e6ce);box(furniture,-1.8,.83,-1.97,1.28,.18,.58,0xe7eee4);box(furniture,-1.8,.81,-1.23,1.42,.13,1.04,variant?0x658c84:0xb96c55);box(furniture,-1.8,.85,-2.48,1.55,1.02,.16,0x6c4d38);solid(-2.04,-1.72,1.99,2.05);
 box(furniture,1.95,.53,-1.95,1.38,.96,.91,0x996c47);box(furniture,1.95,1.04,-1.95,1.51,.13,1.03,0xc79d62);solid(2.12,-2.06,1.76,1.36);
 for(let i=0;i<3;i++)box(furniture,1.95,.33+i*.29,-1.45,1.15,.23,.06,0xb38353);
 box(furniture,2.04,.69,.38,1.37,.13,1.06,0xc89b61);for(const xx of [1.5,2.58])for(const zz of [0,.76])box(furniture,xx,.36,zz,.12,.60,.12,0x845b41);solid(2.14,.38,1.72,1.16);
 const vase=mesh(furniture,new T.CylinderGeometry(.12,.17,.25,9),0x6e9790,2.18,.9,.34);ball(furniture,2.18,1.12,.34,.20,0x71964a);
 box(furniture,0,.108,-.33,1.42,.015,1.62,0x69877a);for(const s of [-1,1])box(furniture,s*.63,.12,-.33,.08,.015,1.45,0xe3c58b);
 const lamp=new T.PointLight(0xffd6a0,6,8,2);lamp.position.set(0,2.2,-.6);lamp.visible=false;g.add(lamp);room.lamp=lamp;
 houses.push(room);obstacles.push(...room.colliders);
}
for(const h of HOUSES)cottage(h.x,h.z,h.name,h.variant);
const market=group(MARKET.x,MARKET.z);box(market,0,.55,0,3,1.1,2,0x99734c);for(const x of [-1.35,1.35])for(const z of [-.85,.85])box(market,x,1.7,z,.13,3.4,.13,0x775a40);for(let i=0;i<6;i++)box(market,-1.25+i*.5,3.15,0,.5,.2,2.5,i%2?0xeed2a3:0xb85c44);for(let i=0;i<5;i++)ball(market,-1+i*.5,1.28,.25,.24,0xe6b84e);
function fence(x,z,length,vertical){
 const g=group(x,z);g.rotation.y=vertical?Math.PI/2:0;
 obstacles.push(rect(x,z,vertical?.24:length+.16,vertical?length+.16:.24));
 const n=Math.max(1,Math.ceil(length/2.5));
 for(let i=0;i<=n;i++)box(g,-length/2+i*length/n,.5,0,.16,1,.16,0xbda279);
 for(const y of [.36,.76])box(g,0,y,0,length,.13,.12,0xd3b789);
}
for(const f of FENCES)fence(f.x,f.z,f.length,f.vertical);
obstacles.push(rect(MARKET.x,MARKET.z,3,2),rect(-14,10,6.5,3.9));
const plots=[];
for(let i=0;i<6;i++){const x=-4.7+(i%3)*4.7,z=-4.8-Math.floor(i/3)*4.3;const g=group(x,z);box(g,0,.13,0,3.7,.26,3.4,0x825536);for(let j=0;j<4;j++)box(g,-1.25+j*.83,.29,0,.49,.08,3.05,0x5f3d2d);const crops=[];for(let j=0;j<12;j++){const c=new T.Group();c.position.set(-1.25+(j%4)*.83,.33,-1+Math.floor(j/4));g.add(c);box(c,0,.28,0,.07,.56,.07,0x558643);const head=cone(c,0,.65,0,.16,.39,0xe1b34e,5);crops.push({c,head});}plots.push({x,z,g,crops})}
const player=group(0,5);
const body=new T.Group();player.add(body);box(body,0,.88,0,.55,.7,.36,0x376c70);ball(body,0,1.43,0,.3,0xe0a879);const hat=mesh(body,new T.CylinderGeometry(.48,.48,.08,12),0xdbb46a,0,1.58,0);mesh(body,new T.CylinderGeometry(.27,.34,.24,12),0xd4a352,0,1.72,0);
const legs=[],arms=[];
for(const x of [-.15,.15]){const g=new T.Group();g.position.set(x,.64,0);body.add(g);box(g,0,-.24,0,.22,.47,.24,0x344a51);box(g,0,-.48,.07,.25,.14,.36,0x604936);legs.push(g)}
for(const x of [-.39,.39]){const g=new T.Group();g.position.set(x,1.1,0);body.add(g);box(g,0,-.16,0,.22,.28,.25,0x376c70);box(g,0,-.36,0,.18,.25,.19,0xe2a778);arms.push(g)}
box(body,0,.9,-.21,.42,.47,.18,0x9f7449);
for(const x of [-.12,.12]){box(body,x,1.46,.267,.045,.065,.035,0x47392d)}
body.rotation.y=Math.PI;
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
addEventListener("keydown",e=>{const k=key(e);if(["w","a","s","d","e","q"].includes(k)){e.preventDefault();if(k==="e"&&!e.repeat)interact();else if(k==="q"&&!e.repeat)yaw+=Math.PI/2;else if("wasd".includes(k))keys.add(k)}});
addEventListener("keyup",e=>keys.delete(key(e)));
function clearInput(){keys.clear();resetStick();dragId=null}
addEventListener("blur",clearInput);document.addEventListener("visibilitychange",()=>{if(document.hidden)clearInput()});
$("turn").onclick=()=>yaw+=Math.PI/2;
let zoomed=false;$("zoom").onclick=()=>{zoomed=!zoomed;zoom=zoomed?1.32:1};
let noticeUntil=performance.now()+4500;
function notify(message){$("notice").textContent=message;$("notice").classList.add("visible");noticeUntil=performance.now()+3200}
let target=null,currentRoom=null;
function nearest(){
 let door=null,doorDistance=2.5;
 for(const house of houses){const d=Math.hypot(player.position.x-house.x,player.position.z-(house.z+house.front));if(d<doorDistance){doorDistance=d;door={type:"door",house,x:house.x,z:house.z+house.front}}}
 if(door)return door;
 if(currentRoom)return null;
 let best=null,d=3.05;for(let i=0;i<plots.length;i++){const p=plots[i],v=Math.hypot(player.position.x-p.x,player.position.z-p.z);if(v<d){d=v;best={type:"plot",i,x:p.x,z:p.z}}}const v=Math.hypot(player.position.x-MARKET.x,player.position.z-MARKET.z);if(v<d)best={type:"market",x:MARKET.x,z:MARKET.z};return best}
function available(){if(!target)return null;if(target.type==="door")return target.house.open?"closeDoor":"openDoor";if(target.type==="market")return "sell";const p=state.plots[target.i];return !p?"plant":Date.now()>=p.ready?"harvest":!p.watered?"water":null}
function change(a,i){try{state=apply(state,a,i);try{localStorage.setItem("growhaven-3d-v1",JSON.stringify(state))}catch{}notify({plant:"Wheat planted",water:"Watered · growth accelerated",harvest:"+2 wheat harvested",sell:"Harvest sold at the market",buy:"Seed purchased"}[a])}catch(e){notify(e.message)}}
function interact(){
 const a=available();if(!a)return;
 if(target.type==="door"){
  const h=target.house;
  if(h.open&&!doorCanClose(h,player.position.x,player.position.z)){notify("Step clear of the doorway first");return}
  h.open=!h.open;notify(h.open?"Door opened · walk inside or outside":"Door closed");ui();return;
 }
 change(a,target.i)
}
$("action").onclick=interact;$("buy").onclick=()=>{if(target?.type==="market")change("buy")};
function setText(id,value){const el=$(id),s=String(value);if(el.textContent!==s)el.textContent=s}
function ui(){
 const a=available(),p=target?.type==="plot"?state.plots[target.i]:null;
 setText("coins",state.coins);setText("seeds",state.seeds);setText("harvest",state.wheat);
 setText("target",target?.type==="door"?target.house.name:target?.type==="market"?"Valley market":target?"Field "+(target.i+1)+(p&&p.ready>Date.now()?" · "+Math.ceil((p.ready-Date.now())/1000)+"s":""):currentRoom?"Inside · "+currentRoom.name:"Explore the valley");
 setText("action",{plant:"Plant",water:"Water",harvest:"Harvest",sell:"Sell",openDoor:"Open door",closeDoor:"Close door"}[a]||"Interact");
 $("action").disabled=!a||(a==="plant"&&!state.seeds)||(a==="sell"&&!state.wheat)||(a==="closeDoor"&&!doorCanClose(target.house,player.position.x,player.position.z));
 $("action").classList.toggle("door-action",target?.type==="door");
 setText("location",currentRoom?currentRoom.name:"The Valley");
 $("buy").hidden=target?.type!=="market";$("buy").disabled=state.coins<4;
 $("actions").classList.toggle("near",!!target);
 setText("quest",state.wheat?"Sell your wheat at the market":state.plots.some(Boolean)?"Tend your growing crops":"Plant your first wheat");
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
 const input=worldInput(kx+analog.x,ky+analog.y,angle);
 const maxSpeed=currentRoom?3.0:4.8;
 vx=approach(vx,input.x*maxSpeed,12,dt);vz=approach(vz,input.z*maxSpeed,12,dt);
 const colliders=obstacles.slice();
 for(const h of houses){
  h.progress=doorStep(h.progress,h.open,dt);h.hinge.rotation.y=h.progress*Math.PI/2;
  colliders.push(...doorColliders(h));
 }
 const oldX=player.position.x,oldZ=player.position.z;
 let next=moveWithCollision(oldX,oldZ,vx*dt,vz*dt,colliders,PLAYER_RADIUS);
 // Independent room boundary guard: only the actual open doorway permits crossing.
 if(houses.some(h=>!canCrossRoom(h,oldX,oldZ,next.x,next.z)))next={x:oldX,z:oldZ,hitX:true,hitZ:true};
 player.position.x=next.x;player.position.z=next.z;
 const speed=dt>0?Math.hypot(next.x-oldX,next.z-oldZ)/dt:0;
 if(next.hitX)vx=0;if(next.hitZ)vz=0;
 const previousRoom=currentRoom;currentRoom=houses.find(h=>insideRoom(h,next.x,next.z))||null;
 if(previousRoom!==currentRoom){notify(currentRoom?"Inside "+currentRoom.name:"Back outside");ui()}

 if(speed>.08)body.rotation.y+=angleDelta(body.rotation.y,Math.atan2(vx,vz))*(1-Math.exp(-dt*14));
 elapsed+=dt*speed*2.8;const stride=Math.min(1,speed/4.8)*.65;
 for(let i=0;i<2;i++){const swing=Math.sin(elapsed+i*Math.PI)*stride;legs[i].rotation.x=approach(legs[i].rotation.x,swing,18,dt);arms[i].rotation.x=approach(arms[i].rotation.x,-swing*.7,18,dt)}
 body.position.y=approach(body.position.y,Math.abs(Math.sin(elapsed))*stride*.075,12,dt);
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
 target=nearest();ring.visible=!!target;if(target){ring.position.set(target.x,target.type==="door"?.13:.37,target.z);ring.scale.setScalar(1+.12*Math.sin(performance.now()*.004))}
 const now=Date.now();
 if(now-lastUI>100){lastUI=now;
 for(let i=0;i<plots.length;i++){const p=state.plots[i];for(const {c,head} of plots[i].crops){c.visible=!!p;if(p){const growth=Math.max(.25,Math.min(1,1-(p.ready-now)/45000));c.scale.setScalar(growth);head.material=mat(now>=p.ready?0xe4b342:0x84a851)}}}ui()}
 renderer.render(scene,camera);
}
camera.position.set(0,7.6,14.8);frame();
