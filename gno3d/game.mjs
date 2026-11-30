import * as T from "three";
import {fresh,apply,load} from "./farm.mjs";
const $=id=>document.getElementById(id);
let state;try{state=load(localStorage)}catch{state=fresh()}
const scene=new T.Scene();scene.background=new T.Color(0xc2dfdd);scene.fog=new T.Fog(0xc2dfdd,32,85);
let renderer;try{renderer=new T.WebGLRenderer({antialias:true});}catch(e){$("failure").hidden=false;throw e;}
renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;$("world").append(renderer.domElement);
const camera=new T.PerspectiveCamera(49,1,.1,120);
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
box(scene,0,.005,6,3,.04,36,0xd0b68b);box(scene,0,.01,1,32,.04,2.6,0xd0b68b);
const pond=mesh(scene,new T.CylinderGeometry(4.2,4.2,.09,20),0x61aab7,-14,.025,10);pond.scale.z=.65;
let rng=121;function rand(){rng=(rng*1664525+1013904223)>>>0;return rng/4294967296}
function tree(x,z){const g=group(x,z);box(g,0,1,0,.45,2,.45,0x79583d);ball(g,0,2.7,0,1.25,0x477d46);ball(g,-.7,2.1,.3,.83,0x649c4e);ball(g,.7,2.2,-.2,.9,0x548a46)}
for(let i=0;i<44;i++){const side=i%4,a=-27+rand()*54;tree(side===0?-25:side===1?25:a,side===2?-25:side===3?25:a)}
for(let i=0;i<38;i++){const x=-20+rand()*40,z=-20+rand()*40;if(Math.abs(x)<10&&Math.abs(z)<13)continue;ball(scene,x,.15,z,.12+rand()*.2,i%2?0x9db87c:0xe9d595)}
function cottage(x,z){const g=group(x,z);box(g,0,1.3,0,4,2.6,3.5,0xe5cf9b);const roof=cone(g,0,3.3,0,3.15,2,0x9b5b45,4);roof.rotation.y=Math.PI/4;box(g,0,.7,1.78,.85,1.4,.1,0x79533b);for(const a of [-1.2,1.2])box(g,a,1.5,1.79,.72,.72,.12,0x618a9e);box(g,1.25,3.2,-.65,.5,1.6,.5,0x80594d);return g}
cottage(-9,-7);cottage(-16,-11);
const market=group(8,1);box(market,0,.55,0,3,1.1,2,0x99734c);for(const x of [-1.35,1.35])for(const z of [-.85,.85])box(market,x,1.7,z,.13,3.4,.13,0x775a40);for(let i=0;i<6;i++)box(market,-1.25+i*.5,3.15,0,.5,.2,2.5,i%2?0xeed2a3:0xb85c44);for(let i=0;i<5;i++)ball(market,-1+i*.5,1.28,.25,.24,0xe6b84e);
function fence(x,z,rot){const g=group(x,z);g.rotation.y=rot;box(g,-1.3,.5,0,.16,1,.16,0xbda279);box(g,1.3,.5,0,.16,1,.16,0xbda279);for(const y of [.36,.76])box(g,0,y,0,2.6,.13,.12,0xd3b789)}
for(let i=0;i<5;i++){fence(-6.5+i*2.65,-12,0);fence(-8,3-i*2.65,Math.PI/2)}
const plots=[];
for(let i=0;i<6;i++){const x=-4.7+(i%3)*4.7,z=-4.8-Math.floor(i/3)*4.3;const g=group(x,z);box(g,0,.13,0,3.7,.26,3.4,0x825536);for(let j=0;j<4;j++)box(g,-1.25+j*.83,.29,0,.49,.08,3.05,0x5f3d2d);const crops=[];for(let j=0;j<12;j++){const c=new T.Group();c.position.set(-1.25+(j%4)*.83,.33,-1+Math.floor(j/4));g.add(c);box(c,0,.28,0,.07,.56,.07,0x558643);const head=cone(c,0,.65,0,.16,.39,0xe1b34e,5);crops.push({c,head});}plots.push({x,z,g,crops})}
const player=group(0,5);
const body=new T.Group();player.add(body);box(body,0,.88,0,.55,.7,.36,0x376c70);ball(body,0,1.43,0,.3,0xe0a879);const hat=mesh(body,new T.CylinderGeometry(.48,.48,.08,12),0xdbb46a,0,1.58,0);mesh(body,new T.CylinderGeometry(.27,.34,.24,12),0xd4a352,0,1.72,0);
const legs=[box(body,-.15,.35,0,.22,.5,.24,0x344a51),box(body,.15,.35,0,.22,.5,.24,0x344a51)];for(const x of [-.39,.39])box(body,x,.84,0,.2,.58,.21,0xe2a778);
const ring=mesh(scene,new T.TorusGeometry(.55,.07,6,24),0xffe2a0,0,.35,0);ring.rotation.x=-Math.PI/2;ring.visible=false;
const keys=new Set();const aliases={arrowup:"w",arrowdown:"s",arrowleft:"a",arrowright:"d"};
function key(e){return aliases[e.key.toLowerCase()]||e.key.toLowerCase()}
addEventListener("keydown",e=>{const k=key(e);if(["w","a","s","d","e","q"].includes(k)){e.preventDefault();if(k==="e"&&!e.repeat)interact();else if(k==="q"&&!e.repeat)yaw+=Math.PI/2;else keys.add(k);}});addEventListener("keyup",e=>keys.delete(key(e)));addEventListener("blur",()=>keys.clear());
for(const b of document.querySelectorAll("[data-key]")){b.addEventListener("pointerdown",e=>{e.preventDefault();b.setPointerCapture(e.pointerId);keys.add(b.dataset.key)});for(const ev of ["pointerup","pointercancel","lostpointercapture"])b.addEventListener(ev,()=>keys.delete(b.dataset.key))}
let yaw=0;$("turn").onclick=()=>yaw+=Math.PI/2;
let target=null;function nearest(){let best=null,d=3.05;for(let i=0;i<plots.length;i++){const p=plots[i],v=Math.hypot(player.position.x-p.x,player.position.z-p.z);if(v<d){d=v;best={type:"plot",i,x:p.x,z:p.z}}}const v=Math.hypot(player.position.x-8,player.position.z-1);if(v<d)best={type:"market",x:8,z:1};return best}
function available(){if(!target)return null;if(target.type==="market")return "sell";const p=state.plots[target.i];return !p?"plant":Date.now()>=p.ready?"harvest":!p.watered?"water":null}
function change(a,i){try{state=apply(state,a,i);try{localStorage.setItem("growhaven-3d-v1",JSON.stringify(state))}catch{}$("notice").textContent={plant:"Wheat planted!",water:"Watered — growth accelerated.",harvest:"Harvested 2 wheat.",sell:"Harvest sold at the market.",buy:"Seed purchased."}[a]}catch(e){$("notice").textContent=e.message}}
function interact(){const a=available();if(a)change(a,target.i)}
$("action").onclick=interact;$("buy").onclick=()=>{if(target?.type==="market")change("buy")};
function ui(){const a=available(),p=target?.type==="plot"?state.plots[target.i]:null;$("coins").textContent=state.coins;$("seeds").textContent=state.seeds;$("harvest").textContent=state.wheat;$("target").textContent=target?.type==="market"?"Valley market":target?"Field "+(target.i+1)+(p&&p.ready>Date.now()?" · "+Math.ceil((p.ready-Date.now())/1000)+"s":""):"Walk near a field or market";$("action").textContent={plant:"Plant wheat",water:"Water",harvest:"Harvest",sell:"Sell wheat"}[a]||"Interact";$("action").disabled=!a||(a==="plant"&&!state.seeds)||(a==="sell"&&!state.wheat);$("buy").hidden=target?.type!=="market";$("buy").disabled=state.coins<4;$("quest").textContent=state.wheat?"Take your wheat to the market stall.":state.plots.some(Boolean)?"Water your crops or return when they are ripe.":"Plant wheat in one of your six fields."}
function resize(){renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()}addEventListener("resize",resize);resize();
const clock=new T.Clock();let angle=0,elapsed=0;
function frame(){requestAnimationFrame(frame);const dt=Math.min(clock.getDelta(),.05);angle+=(yaw-angle)*Math.min(1,dt*8);const f=(keys.has("w")?1:0)-(keys.has("s")?1:0),r=(keys.has("d")?1:0)-(keys.has("a")?1:0);let dx=r*Math.cos(angle)-f*Math.sin(angle),dz=-r*Math.sin(angle)-f*Math.cos(angle);const len=Math.hypot(dx,dz);if(len){dx/=len;dz/=len;player.position.x=T.MathUtils.clamp(player.position.x+dx*dt*4.8,-21,21);player.position.z=T.MathUtils.clamp(player.position.z+dz*dt*4.8,-21,21);body.rotation.y=Math.atan2(dx,dz);elapsed+=dt*12;legs[0].rotation.x=Math.sin(elapsed)*.55;legs[1].rotation.x=-Math.sin(elapsed)*.55}else{legs[0].rotation.x=legs[1].rotation.x=0}
const desired=new T.Vector3(player.position.x+Math.sin(angle)*8,player.position.y+6.5,player.position.z+Math.cos(angle)*8);camera.position.lerp(desired,1-Math.exp(-dt*9));camera.lookAt(player.position.x,1,player.position.z);target=nearest();ring.visible=!!target;if(target)ring.position.set(target.x,.37,target.z);
const now=Date.now();for(let i=0;i<plots.length;i++){const p=state.plots[i];for(const {c,head} of plots[i].crops){c.visible=!!p;if(p){const growth=Math.max(.25,Math.min(1,1-(p.ready-now)/45000));c.scale.setScalar(growth);head.material=mat(now>=p.ready?0xe4b342:0x84a851)}}}ui();renderer.render(scene,camera)}
camera.position.set(0,6.5,13);frame();
